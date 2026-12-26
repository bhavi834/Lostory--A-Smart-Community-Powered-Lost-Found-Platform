import { Report } from '../models/Report.js';
import { SavedReport } from '../models/SavedReport.js';
import { MAX_SAVED_SEARCHES, SavedSearch } from '../models/SavedSearch.js';
import { AppError } from '../utils/AppError.js';
import { paginate } from '../utils/pagination.js';

// Same rule as the report detail page: closed reports are visible only to their owner.
function isVisibleTo(report, user) {
  return report.status !== 'closed' || report.owner.equals(user._id);
}

export async function saveReport(req, res) {
  const report = await Report.findById(req.validated.params.id).select('owner status');
  if (!report || !isVisibleTo(report, req.user)) throw AppError.notFound('Report');

  let created = true;
  try {
    await SavedReport.create({ user: req.user._id, report: report._id });
  } catch (error) {
    if (error.code !== 11000) throw error;
    created = false;
  }
  res.status(created ? 201 : 200).json({ data: { saved: true } });
}

export async function unsaveReport(req, res) {
  await SavedReport.deleteOne({ user: req.user._id, report: req.validated.params.id });
  res.status(204).end();
}

/** Ids only, so list and detail pages can show the saved state without a request per card. */
export async function listSavedReportIds(req, res) {
  const saved = await SavedReport.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(500).select('report');
  res.json({ data: saved.map((item) => item.report.toString()) });
}

export async function listSavedReports(req, res) {
  const { page, limit } = req.validated.query;
  const { items, meta } = await paginate(
    SavedReport,
    { user: req.user._id },
    {
      page,
      limit,
      sort: { createdAt: -1, _id: -1 },
      populate: { path: 'report', populate: { path: 'owner', select: 'name' } },
    },
  );
  // A report that was deleted or closed since it was saved is returned as unavailable so the
  // person can still remove the bookmark, without leaking what the report contained.
  const data = items.map((item) => {
    const report = item.report && isVisibleTo(item.report, req.user) ? item.report : null;
    return { id: item.id, savedAt: item.createdAt, reportId: item.report?.id ?? null, report };
  });
  res.json({ data, meta });
}

export async function listSavedSearches(req, res) {
  const searches = await SavedSearch.find({ user: req.user._id }).sort({ createdAt: -1, _id: -1 }).limit(MAX_SAVED_SEARCHES);
  res.json({ data: searches });
}

export async function createSavedSearch(req, res) {
  if ((await SavedSearch.countDocuments({ user: req.user._id })) >= MAX_SAVED_SEARCHES) {
    throw AppError.invalidState(`You can keep up to ${MAX_SAVED_SEARCHES} saved searches. Delete one to add another.`);
  }
  try {
    const search = await SavedSearch.create({ ...req.validated.body, user: req.user._id });
    res.status(201).json({ data: search });
  } catch (error) {
    if (error.code === 11000) throw AppError.conflict('You already have a saved search with that name');
    throw error;
  }
}

export async function renameSavedSearch(req, res) {
  try {
    const search = await SavedSearch.findOneAndUpdate(
      { _id: req.validated.params.id, user: req.user._id },
      { name: req.validated.body.name },
      { returnDocument: 'after', runValidators: true },
    );
    if (!search) throw AppError.notFound('Saved search');
    res.json({ data: search });
  } catch (error) {
    if (error.code === 11000) throw AppError.conflict('You already have a saved search with that name');
    throw error;
  }
}

export async function deleteSavedSearch(req, res) {
  const { deletedCount } = await SavedSearch.deleteOne({ _id: req.validated.params.id, user: req.user._id });
  if (deletedCount === 0) throw AppError.notFound('Saved search');
  res.status(204).end();
}
