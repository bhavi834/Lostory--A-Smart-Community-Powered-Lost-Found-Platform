import { z } from 'zod';
import { CATEGORIES, COLORS, REPORT_TYPES } from '../models/Report.js';
import { idParams, paginationQuery } from './common.js';

const searchFilters = z.strictObject({
  q: z.string().trim().min(1).max(100).optional(),
  type: z.enum(REPORT_TYPES).optional(),
  category: z.enum(CATEGORIES).optional(),
  color: z.enum(COLORS).optional(),
  city: z.string().trim().min(1).max(80).optional(),
});

const name = z.string().trim().min(1, 'Give the search a name').max(60);

export const reportIdSchema = { params: idParams };
export const listSavedReportsSchema = { query: z.object(paginationQuery({ defaultLimit: 12, maxLimit: 50 })) };

export const createSavedSearchSchema = {
  body: z.strictObject({
    name,
    filters: searchFilters.refine((f) => Object.keys(f).length > 0, 'Choose at least one filter to save'),
  }),
};

export const renameSavedSearchSchema = {
  params: idParams,
  body: z.strictObject({ name }),
};

export const savedSearchIdSchema = { params: idParams };
