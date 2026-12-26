import { Router } from 'express';
import {
  createSavedSearch,
  deleteSavedSearch,
  listSavedReportIds,
  listSavedReports,
  listSavedSearches,
  renameSavedSearch,
  saveReport,
  unsaveReport,
} from '../controllers/saved.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createSavedSearchSchema,
  listSavedReportsSchema,
  renameSavedSearchSchema,
  reportIdSchema,
  savedSearchIdSchema,
} from '../validators/saved.validators.js';

export const savedRouter = Router();
savedRouter.use(requireAuth);

savedRouter.get('/reports', validate(listSavedReportsSchema), listSavedReports);
// Registered before '/reports/:id' so "ids" is not read as a report id.
savedRouter.get('/reports/ids', listSavedReportIds);
savedRouter.put('/reports/:id', validate(reportIdSchema), saveReport);
savedRouter.delete('/reports/:id', validate(reportIdSchema), unsaveReport);

savedRouter.get('/searches', listSavedSearches);
savedRouter.post('/searches', validate(createSavedSearchSchema), createSavedSearch);
savedRouter.patch('/searches/:id', validate(renameSavedSearchSchema), renameSavedSearch);
savedRouter.delete('/searches/:id', validate(savedSearchIdSchema), deleteSavedSearch);
