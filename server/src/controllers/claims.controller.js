import { Claim } from '../models/Claim.js';
import { Report } from '../models/Report.js';
import {
  approveClaim,
  cancelApprovedClaim,
  CLAIM_POPULATE,
  confirmRecovery,
  findClaimForParticipant,
  rejectClaim,
  submitClaim,
  withdrawClaim,
} from '../services/claim.service.js';
import { AppError } from '../utils/AppError.js';
import { paginate } from '../utils/pagination.js';

async function respondWithClaim(res, claim, status = 200) {
  await claim.populate(CLAIM_POPULATE);
  res.status(status).json({ data: claim });
}

export async function createClaim(req, res) {
  const claim = await submitClaim(req.user, req.validated.params.id, req.validated.body);
  await respondWithClaim(res, claim, 201);
}

export async function listReportClaims(req, res) {
  const report = await Report.findById(req.validated.params.id).select('owner');
  if (!report) throw AppError.notFound('Report');
  if (!report.owner.equals(req.user._id)) {
    throw AppError.forbidden('Only the finder can review claims on this report');
  }

  const claims = await Claim.find({ report: report._id })
    .sort({ createdAt: -1 })
    .populate(CLAIM_POPULATE);
  res.json({ data: claims });
}

export async function listMyClaims(req, res) {
  const { role, status, page, limit } = req.validated.query;
  const filter = { [role]: req.user._id };
  if (status) filter.status = status;

  const { items, meta } = await paginate(Claim, filter, {
    page,
    limit,
    sort: { createdAt: -1, _id: -1 },
    populate: CLAIM_POPULATE,
  });
  res.json({ data: items, meta });
}

export async function getClaim(req, res) {
  const claim = await findClaimForParticipant(req.validated.params.id, req.user);
  await respondWithClaim(res, claim);
}

export async function approve(req, res) {
  const { params, body } = req.validated;
  await respondWithClaim(res, await approveClaim(req.user, params.id, body.note));
}

export async function reject(req, res) {
  const { params, body } = req.validated;
  await respondWithClaim(res, await rejectClaim(req.user, params.id, body.note));
}

export async function withdraw(req, res) {
  await respondWithClaim(res, await withdrawClaim(req.user, req.validated.params.id));
}

export async function cancel(req, res) {
  const { params, body } = req.validated;
  await respondWithClaim(res, await cancelApprovedClaim(req.user, params.id, body.note));
}

export async function confirm(req, res) {
  await respondWithClaim(res, await confirmRecovery(req.user, req.validated.params.id));
}
