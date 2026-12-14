import { Router } from 'express';
import { createClaim, listReportClaims } from '../controllers/claims.controller.js';
import { getReportMatches } from '../controllers/matches.controller.js';
import {
  addReportPhotos,
  createReport,
  deleteReport,
  getReport,
  listMyReports,
  listReports,
  removeReportPhoto,
  updateReport,
  updateReportStatus,
} from '../controllers/reports.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { receivePhotos } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createReportSchema,
  listMyReportsSchema,
  listReportsSchema,
  matchesSchema,
  photoParamsSchema,
  reportIdSchema,
  updateReportSchema,
  updateStatusSchema,
} from '../validators/report.validators.js';
import { submitClaimSchema } from '../validators/claim.validators.js';

export const reportsRouter = Router();

reportsRouter.get('/', validate(listReportsSchema), listReports);
// Registered before '/:id' so "mine" is not treated as a report id.
reportsRouter.get('/mine', requireAuth, validate(listMyReportsSchema), listMyReports);
reportsRouter.get('/:id', optionalAuth, validate(reportIdSchema), getReport);

reportsRouter.post('/', requireAuth, receivePhotos, validate(createReportSchema), createReport);
reportsRouter.patch('/:id', requireAuth, validate(updateReportSchema), updateReport);
reportsRouter.patch('/:id/status', requireAuth, validate(updateStatusSchema), updateReportStatus);
reportsRouter.delete('/:id', requireAuth, validate(reportIdSchema), deleteReport);

reportsRouter.post('/:id/photos', requireAuth, validate(reportIdSchema), receivePhotos, addReportPhotos);
reportsRouter.delete('/:id/photos/:photoId', requireAuth, validate(photoParamsSchema), removeReportPhoto);

reportsRouter.get('/:id/matches', requireAuth, validate(matchesSchema), getReportMatches);

reportsRouter.post('/:id/claims', requireAuth, validate(submitClaimSchema), createClaim);
reportsRouter.get('/:id/claims', requireAuth, validate(reportIdSchema), listReportClaims);
