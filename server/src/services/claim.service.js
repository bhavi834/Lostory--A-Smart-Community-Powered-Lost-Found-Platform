import { withTransaction } from '../config/db.js';
import { ACTIVE_CLAIM_STATUSES, Claim } from '../models/Claim.js';
import { Report } from '../models/Report.js';
import { AppError } from '../utils/AppError.js';
import { notify } from './notification.service.js';

export const CLAIM_POPULATE = [
  { path: 'report', select: 'title type status' },
  { path: 'lostReport', select: 'title' },
  { path: 'claimant', select: 'name' },
  { path: 'finder', select: 'name' },
];

const ROLE_LABELS = { finder: 'the finder', claimant: 'the person who made the claim' };

/** Loads a claim for one of its two participants. Everyone else gets 404, not 403. */
export async function findClaimForParticipant(claimId, user) {
  const claim = await Claim.findById(claimId);
  const isParticipant = claim && (claim.claimant.equals(user._id) || claim.finder.equals(user._id));
  if (!isParticipant) throw AppError.notFound('Claim');
  return claim;
}

function requireRole(claim, user, role) {
  if (!claim[role].equals(user._id)) {
    throw AppError.forbidden(`Only ${ROLE_LABELS[role]} can do this`);
  }
}

function otherParty(claim, user) {
  return claim.finder.equals(user._id) ? claim.claimant : claim.finder;
}

/**
 * Moves a claim between statuses with a conditional update, so two concurrent
 * actions on the same claim cannot both succeed.
 */
async function transitionClaim(claim, from, to, changes = {}, session = null) {
  if (claim.status !== from) {
    throw AppError.invalidState(`This claim is ${claim.status}, not ${from}`);
  }
  const updated = await Claim.findOneAndUpdate(
    { _id: claim._id, status: from },
    { status: to, active: ACTIVE_CLAIM_STATUSES.includes(to), ...changes },
    { returnDocument: 'after', session },
  );
  if (!updated) {
    throw AppError.invalidState('This claim was updated by someone else. Refresh and try again.');
  }
  return updated;
}

export async function submitClaim(user, reportId, { evidence, message, lostReportId }) {
  const report = await Report.findById(reportId);
  if (!report) throw AppError.notFound('Report');
  if (report.owner.equals(user._id)) throw AppError.forbidden('You cannot claim your own report');
  if (report.type !== 'found') {
    throw AppError.invalidState('Ownership can only be claimed on found items');
  }
  if (report.status !== 'open') throw AppError.invalidState('This item is no longer accepting claims');

  if (lostReportId) {
    const ownLostReport = await Report.exists({
      _id: lostReportId,
      owner: user._id,
      type: 'lost',
      status: 'open',
    });
    if (!ownLostReport) {
      const problem = 'Link one of your own open lost reports';
      throw AppError.validation(problem, [{ path: 'lostReportId', message: problem }]);
    }
  }

  let claim;
  try {
    claim = await withTransaction(async (session) => {
      const [created] = await Claim.create(
        [
          {
            report: report._id,
            claimant: user._id,
            finder: report.owner,
            lostReport: lostReportId ?? null,
            evidence,
            message,
          },
        ],
        { session },
      );
      // Writing to the report makes a concurrent close or delete conflict with this
      // transaction, so a claim can never be left pending on a report that is no longer open.
      const { matchedCount } = await Report.updateOne(
        { _id: report._id, status: 'open' },
        { $set: { updatedAt: new Date() } },
        { session, timestamps: false },
      );
      if (matchedCount === 0) throw AppError.invalidState('This item is no longer accepting claims');
      return created;
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, 'DUPLICATE_CLAIM', 'You already have an active claim on this item');
    }
    throw err;
  }

  await notify({
    recipient: report.owner,
    actor: user._id,
    type: 'claim_submitted',
    message: `${user.name} submitted an ownership claim for "${report.title}".`,
    report: report._id,
    claim: claim._id,
  });
  return claim;
}

export async function approveClaim(user, claimId, note) {
  const claim = await findClaimForParticipant(claimId, user);
  requireRole(claim, user, 'finder');
  if (claim.status !== 'pending') {
    throw AppError.invalidState(`This claim is ${claim.status}, not pending`);
  }

  const { approved, report } = await withTransaction(async (session) => {
    // Locking the report first means only one claim per item can ever win approval.
    const lockedReport = await Report.findOneAndUpdate(
      { _id: claim.report, status: 'open' },
      { status: 'claim_approved' },
      { returnDocument: 'after', session },
    );
    if (!lockedReport) {
      throw AppError.invalidState('Another claim is already approved, or the item is no longer open');
    }
    const approvedClaim = await transitionClaim(
      claim,
      'pending',
      'approved',
      { reviewNote: note ?? null, decidedAt: new Date() },
      session,
    );
    return { approved: approvedClaim, report: lockedReport };
  });

  await notify({
    recipient: claim.claimant,
    actor: user._id,
    type: 'claim_approved',
    message: `Your claim for "${report.title}" was approved. Arrange the handover with ${user.name}.`,
    report: report._id,
    claim: claim._id,
  });
  return approved;
}

export async function rejectClaim(user, claimId, note) {
  const claim = await findClaimForParticipant(claimId, user);
  requireRole(claim, user, 'finder');
  const rejected = await transitionClaim(claim, 'pending', 'rejected', {
    reviewNote: note ?? null,
    decidedAt: new Date(),
  });

  const report = await Report.findById(claim.report).select('title');
  await notify({
    recipient: claim.claimant,
    actor: user._id,
    type: 'claim_rejected',
    message: `Your claim for "${report.title}" was not accepted.`,
    report: claim.report,
    claim: claim._id,
  });
  return rejected;
}

export async function withdrawClaim(user, claimId) {
  const claim = await findClaimForParticipant(claimId, user);
  requireRole(claim, user, 'claimant');
  const withdrawn = await transitionClaim(claim, 'pending', 'withdrawn');

  const report = await Report.findById(claim.report).select('title');
  await notify({
    recipient: claim.finder,
    actor: user._id,
    type: 'claim_withdrawn',
    message: `${user.name} withdrew their claim for "${report.title}".`,
    report: claim.report,
    claim: claim._id,
  });
  return withdrawn;
}

export async function cancelApprovedClaim(user, claimId, note) {
  const claim = await findClaimForParticipant(claimId, user);

  const { cancelled, report } = await withTransaction(async (session) => {
    const cancelledClaim = await transitionClaim(
      claim,
      'approved',
      'cancelled',
      { reviewNote: note ?? claim.reviewNote },
      session,
    );
    const reopenedReport = await Report.findOneAndUpdate(
      { _id: claim.report, status: 'claim_approved' },
      { status: 'open' },
      { returnDocument: 'after', session },
    );
    // Throwing aborts the transaction, so the claim stays approved.
    if (!reopenedReport) throw AppError.invalidState('This item is not awaiting handover');
    return { cancelled: cancelledClaim, report: reopenedReport };
  });

  await notify({
    recipient: otherParty(claim, user),
    actor: user._id,
    type: 'claim_cancelled',
    message: `${user.name} cancelled the approved claim for "${report.title}".`,
    report: claim.report,
    claim: claim._id,
  });
  return cancelled;
}

export async function confirmRecovery(user, claimId) {
  const claim = await findClaimForParticipant(claimId, user);
  const recoveredAt = new Date();
  const reason = 'The item has been returned to its owner.';

  const { recovered, report, closedClaims } = await withTransaction(async (session) => {
    const recoveredClaim = await transitionClaim(
      claim,
      'approved',
      'recovered',
      { recoveredAt },
      session,
    );
    const recoveredReport = await Report.findOneAndUpdate(
      { _id: claim.report, status: 'claim_approved' },
      { status: 'recovered', recoveredAt },
      { returnDocument: 'after', session },
    );
    if (!recoveredReport) throw AppError.invalidState('This item is not awaiting handover');
    if (claim.lostReport) {
      await Report.updateOne(
        { _id: claim.lostReport, owner: claim.claimant, status: 'open' },
        { status: 'recovered', recoveredAt },
        { session },
      );
    }
    const closed = await closePendingClaims(recoveredReport, reason, session);
    return { recovered: recoveredClaim, report: recoveredReport, closedClaims: closed };
  });

  await notifyClosedClaims(report, closedClaims, reason);
  await notify({
    recipient: otherParty(claim, user),
    actor: user._id,
    type: 'item_recovered',
    message: `"${report.title}" has been marked as recovered.`,
    report: report._id,
    claim: claim._id,
  });
  return recovered;
}

/**
 * Rejects every pending claim on a report that is leaving the open state. Runs inside the
 * caller's transaction and returns the closed claims so claimants can be told after commit.
 */
export async function closePendingClaims(report, reason, session) {
  const pending = await Claim.find({ report: report._id, status: 'pending' })
    .select('claimant')
    .session(session);
  if (pending.length === 0) return [];

  await Claim.updateMany(
    { _id: { $in: pending.map((claim) => claim._id) }, status: 'pending' },
    { status: 'rejected', active: false, reviewNote: reason, decidedAt: new Date() },
    { session },
  );
  return pending;
}

export async function notifyClosedClaims(report, closedClaims, reason) {
  await Promise.all(
    closedClaims.map((claim) =>
      notify({
        recipient: claim.claimant,
        actor: report.owner,
        type: 'claim_rejected',
        message: `Your claim for "${report.title}" was closed. ${reason}`,
        report: report._id,
        claim: claim._id,
      }),
    ),
  );
}
