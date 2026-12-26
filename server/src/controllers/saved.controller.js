import { withTransaction } from '../config/db.js';
import { Report } from '../models/Report.js';
import { MAX_SAVED_REPORTS, SavedReport } from '../models/SavedReport.js';
import { MAX_SAVED_SEARCHES, SavedSearch } from '../models/SavedSearch.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { paginate } from '../utils/pagination.js';

const OWNER_SUMMARY = { path: 'owner', select: 'name' };

// Same rule as the report detail page: closed reports are visible only to their owner.
function isVisibleTo(report, user) {
  return report.status !== 'closed' || report.owner.equals(user._id);
}

/**
 * Runs `work(session)` in a transaction that first writes to the user's own document. Two
 * transactions doing that conflict, so one person's capped writes happen one at a time. A plain
 * count-then-insert would let concurrent requests all pass the check and exceed the cap.
 */
function withUserLock(userId, work) {
  return withTransaction(async (session) => {
    await User.updateOne({ _id: userId }, { $inc: { savedRevision: 1 } }, { session });
    return work(session);
  });
}

function duplicateNameError(error) {
  return error.code === 11000 ? AppError.conflict('You already have a saved search with that name') : error;
}

export async function saveReport(req, res) {
  const report = await Report.findById(req.validated.params.id).select('owner status');
  if (!report || !isVisibleTo(report, req.user)) throw AppError.notFound('Report');

  const created = await withUserLock(req.user._id, async (session) => {
    if (await SavedReport.exists({ user: req.user._id, report: report._id }).session(session)) return false;
    if ((await SavedReport.countDocuments({ user: req.user._id }).session(session)) >= MAX_SAVED_REPORTS) {
      throw AppError.invalidState(`You can save up to ${MAX_SAVED_REPORTS} reports. Remove one to save another.`);
    }
    await SavedReport.create([{ user: req.user._id, report: report._id }], { session });
    return true;
  });
  res.status(created ? 201 : 200).json({ data: { saved: true } });
}

export async function unsaveReport(req, res) {
  await SavedReport.deleteOne({ user: req.user._id, report: req.validated.params.id });
  res.status(204).end();
}

/** Every saved report id. The list is capped at MAX_SAVED_REPORTS, so this is always complete. */
export async function listSavedReportIds(req, res) {
  const saved = await SavedReport.find({ user: req.user._id }).sort({ createdAt: -1 }).select('report');
  res.json({ data: saved.map((item) => item.report.toString()) });
}

export async function listSavedReports(req, res) {
  const { page, limit } = req.validated.query;
  const { items, meta } = await paginate(
    SavedReport,
    { user: req.user._id },
    { page, limit, sort: { createdAt: -1, _id: -1 } },
  );

  // Reports are loaded separately, not populated: a populated reference to a deleted report is
  // null and would lose the id the person needs in order to remove the bookmark.
  const reports = await Report.find({ _id: { $in: items.map((item) => item.report) } }).populate(OWNER_SUMMARY);
  const byId = new Map(reports.map((report) => [report.id, report]));

  // A report that was deleted, or closed by another owner, is returned as unavailable so the
  // bookmark can still be removed, without revealing anything about the report.
  const data = items.map((item) => {
    const report = byId.get(item.report.toString());
    return {
      id: item.id,
      savedAt: item.createdAt,
      reportId: item.report.toString(),
      report: report && isVisibleTo(report, req.user) ? report : null,
    };
  });
  res.json({ data, meta });
}

export async function listSavedSearches(req, res) {
  const searches = await SavedSearch.find({ user: req.user._id }).sort({ createdAt: -1, _id: -1 }).limit(MAX_SAVED_SEARCHES);
  res.json({ data: searches });
}

export async function createSavedSearch(req, res) {
  try {
    const search = await withUserLock(req.user._id, async (session) => {
      if ((await SavedSearch.countDocuments({ user: req.user._id }).session(session)) >= MAX_SAVED_SEARCHES) {
        throw AppError.invalidState(`You can keep up to ${MAX_SAVED_SEARCHES} saved searches. Delete one to add another.`);
      }
      const [created] = await SavedSearch.create([{ ...req.validated.body, user: req.user._id }], { session });
      return created;
    });
    res.status(201).json({ data: search });
  } catch (error) {
    throw duplicateNameError(error);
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
    throw duplicateNameError(error);
  }
}

export async function deleteSavedSearch(req, res) {
  const { deletedCount } = await SavedSearch.deleteOne({ _id: req.validated.params.id, user: req.user._id });
  if (deletedCount === 0) throw AppError.notFound('Saved search');
  res.status(204).end();
}
