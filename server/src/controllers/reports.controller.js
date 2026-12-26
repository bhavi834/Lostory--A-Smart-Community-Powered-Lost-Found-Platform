import { Claim } from '../models/Claim.js';
import { MAX_PHOTOS, Report } from '../models/Report.js';
import { SavedReport } from '../models/SavedReport.js';
import { withTransaction } from '../config/db.js';
import { closePendingClaims, notifyClosedClaims } from '../services/claim.service.js';
import { notifyPotentialMatches } from '../services/matching.service.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, paginate } from '../utils/pagination.js';
import { deletePhotos, savePhotos } from '../utils/photoStorage.js';

const OWNER_SUMMARY = { path: 'owner', select: 'name' };

// _id is the tie-breaker so pages stay stable when many reports share a timestamp.
const SORT_ORDERS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  eventDate: { eventDate: -1, _id: -1 },
};

// Transitions the owner may make directly. Claim-driven transitions live in the claims workflow.
const OWNER_STATUS_TRANSITIONS = {
  open: ['closed', 'recovered'],
  closed: ['open'],
};

async function findOwnedReport(id, user) {
  const report = await Report.findById(id);
  if (!report) throw AppError.notFound('Report');
  if (!report.owner.equals(user._id)) {
    throw AppError.forbidden('Only the person who posted this report can change it');
  }
  return report;
}

function assertOpen(report, action) {
  if (report.status !== 'open') {
    throw AppError.invalidState(`Only open reports can be ${action}`);
  }
}

export async function listReports(req, res) {
  const { q, type, category, color, city, status, owner, sort, page, limit } = req.validated.query;

  const filter = { status };
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (color) filter.color = color;
  if (owner) filter.owner = owner;
  if (city) filter['location.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i');
  if (q) filter.$text = { $search: q };

  const order = q ? { score: { $meta: 'textScore' }, ...SORT_ORDERS[sort] } : SORT_ORDERS[sort];
  const { items, meta } = await paginate(Report, filter, {
    page,
    limit,
    sort: order,
    populate: OWNER_SUMMARY,
  });
  res.json({ data: items, meta });
}

export async function listMyReports(req, res) {
  const { type, status, page, limit } = req.validated.query;
  const filter = { owner: req.user._id };
  if (type) filter.type = type;
  if (status) filter.status = status;

  const { items, meta } = await paginate(Report, filter, {
    page,
    limit,
    sort: SORT_ORDERS.newest,
    populate: OWNER_SUMMARY,
  });
  res.json({ data: items, meta });
}

export async function getReport(req, res) {
  const report = await Report.findById(req.validated.params.id).populate(OWNER_SUMMARY);
  // Closed reports are private to their owner, even when someone has the direct link.
  const hidden = report?.status === 'closed' && !report.owner._id.equals(req.user?._id);
  if (!report || hidden) throw AppError.notFound('Report');
  res.json({ data: report });
}

const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,64}$/;

function readIdempotencyKey(req) {
  const key = req.get('Idempotency-Key');
  if (key === undefined) return undefined;
  if (!IDEMPOTENCY_KEY.test(key)) {
    throw AppError.validation('Idempotency-Key must be 8 to 64 letters, digits, "-" or "_"', [
      { path: 'Idempotency-Key', message: 'Invalid idempotency key' },
    ]);
  }
  return key;
}

/**
 * Creates a report. A client may send an `Idempotency-Key` header: repeating the request with the
 * same key (a retry after a timeout, a double click) returns the report that was already created
 * with status 200 instead of creating a second one.
 */
export async function createReport(req, res) {
  const idempotencyKey = readIdempotencyKey(req);
  const findExisting = () =>
    Report.findOne({ owner: req.user._id, idempotencyKey }).populate(OWNER_SUMMARY);
  const replay = (existing) => res.status(200).json({ data: existing });

  if (idempotencyKey) {
    const existing = await findExisting();
    if (existing) return replay(existing);
  }

  const filenames = await savePhotos(req.files);

  let report;
  try {
    report = await Report.create({
      ...req.validated.body,
      owner: req.user._id,
      photos: filenames.map((filename) => ({ filename })),
      idempotencyKey,
    });
  } catch (err) {
    await deletePhotos(filenames);
    // Two identical requests raced; the unique index let only one through.
    if (err.code === 11000 && idempotencyKey) {
      const existing = await findExisting();
      if (existing) return replay(existing);
    }
    throw err;
  }

  await notifyPotentialMatches(report);
  await report.populate(OWNER_SUMMARY);
  res.status(201).json({ data: report });
}

export async function updateReport(req, res) {
  const report = await findOwnedReport(req.validated.params.id, req.user);
  assertOpen(report, 'edited');

  report.set(req.validated.body);
  await report.save();
  await notifyPotentialMatches(report);
  await report.populate(OWNER_SUMMARY);
  res.json({ data: report });
}

export async function updateReportStatus(req, res) {
  const report = await findOwnedReport(req.validated.params.id, req.user);
  const { status } = req.validated.body;

  if (!OWNER_STATUS_TRANSITIONS[report.status]?.includes(status)) {
    throw AppError.invalidState(`A ${report.status} report cannot be changed to ${status}`);
  }

  const reason = 'The person who posted it closed the report.';
  const { updated, closedClaims } = await withTransaction(async (session) => {
    // Conditional on the status we just read, so a concurrent claim approval cannot be overwritten.
    const changed = await Report.findOneAndUpdate(
      { _id: report._id, status: report.status },
      { status, recoveredAt: status === 'recovered' ? new Date() : null },
      { returnDocument: 'after', session },
    );
    if (!changed) {
      throw AppError.invalidState('This report was updated by another action. Refresh and try again.');
    }
    const closed = report.status === 'open' ? await closePendingClaims(report, reason, session) : [];
    return { updated: changed, closedClaims: closed };
  });

  await notifyClosedClaims(report, closedClaims, reason);
  await updated.populate(OWNER_SUMMARY);
  res.json({ data: updated });
}

export async function deleteReport(req, res) {
  const report = await findOwnedReport(req.validated.params.id, req.user);
  if (report.status === 'claim_approved') {
    throw AppError.invalidState('Cancel the approved claim before deleting this report');
  }

  const reason = 'The report was deleted.';
  const closedClaims = await withTransaction(async (session) => {
    const closed = await closePendingClaims(report, reason, session);
    await Claim.deleteMany({ report: report._id }, { session });
    await SavedReport.deleteMany({ report: report._id }, { session });
    // Re-checks the status inside the transaction in case a claim was approved meanwhile.
    const { deletedCount } = await Report.deleteOne(
      { _id: report._id, status: { $ne: 'claim_approved' } },
      { session },
    );
    if (deletedCount === 0) {
      throw AppError.invalidState('Cancel the approved claim before deleting this report');
    }
    return closed;
  });

  await notifyClosedClaims(report, closedClaims, reason);
  // Files are removed only after the database change is committed.
  await deletePhotos(report.photos.map((photo) => photo.filename));
  res.status(204).end();
}

export async function addReportPhotos(req, res) {
  const report = await findOwnedReport(req.validated.params.id, req.user);
  assertOpen(report, 'edited');

  const files = req.files ?? [];
  if (files.length === 0) {
    throw AppError.validation('Attach at least one photo', [
      { path: 'photos', message: 'Attach at least one photo' },
    ]);
  }
  if (report.photos.length + files.length > MAX_PHOTOS) {
    const remaining = MAX_PHOTOS - report.photos.length;
    throw AppError.validation(`This report can take ${remaining} more photo(s)`, [
      { path: 'photos', message: `A report can have at most ${MAX_PHOTOS} photos` },
    ]);
  }

  const filenames = await savePhotos(files);
  report.photos.push(...filenames.map((filename) => ({ filename })));
  try {
    await report.save();
  } catch (err) {
    await deletePhotos(filenames);
    throw err;
  }

  await report.populate(OWNER_SUMMARY);
  res.json({ data: report });
}

export async function removeReportPhoto(req, res) {
  const { id, photoId } = req.validated.params;
  const report = await findOwnedReport(id, req.user);
  assertOpen(report, 'edited');

  const photo = report.photos.id(photoId);
  if (!photo) throw AppError.notFound('Photo');

  const { filename } = photo;
  photo.deleteOne();
  await report.save();
  await deletePhotos([filename]);

  await report.populate(OWNER_SUMMARY);
  res.json({ data: report });
}
