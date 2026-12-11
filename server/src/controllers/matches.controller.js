import { Report } from '../models/Report.js';
import { findMatches, MATCH_NOTE } from '../services/matching.service.js';
import { AppError } from '../utils/AppError.js';

export async function getReportMatches(req, res) {
  const report = await Report.findById(req.validated.params.id);
  if (!report) throw AppError.notFound('Report');
  if (report.status !== 'open') {
    throw AppError.invalidState('Matches are only suggested for open reports');
  }

  const matches = await findMatches(report, req.validated.query);
  res.json({ data: matches, meta: { count: matches.length, note: MATCH_NOTE } });
}
