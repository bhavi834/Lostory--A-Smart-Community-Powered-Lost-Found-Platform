import { z } from 'zod';
import { CATEGORIES, COLORS, REPORT_TYPES } from '../models/Report.js';
import { idParams, objectId, paginationQuery } from './common.js';

// A date entered as "today" in a timezone ahead of UTC can look like tomorrow to
// the server, so allow one day of slack.
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const eventDate = z.coerce
  .date({ error: 'Enter a valid date' })
  .refine((date) => date.getTime() <= Date.now() + ONE_DAY_MS, 'Date cannot be in the future');

// Multipart forms can only send strings, so an empty colour means "not specified".
const color = z.union([z.enum(COLORS), z.literal('').transform(() => null), z.null()]);

const reportFields = {
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  category: z.enum(CATEGORIES),
  color: color.optional(),
  location: z.object({
    area: z.string().trim().min(2).max(160),
    city: z.string().trim().min(2).max(80),
  }),
  eventDate,
};

export const createReportSchema = {
  body: z.object({ type: z.enum(REPORT_TYPES), ...reportFields }),
};

export const updateReportSchema = {
  params: idParams,
  // Strict, so attempts to change type, owner or status get a clear error instead of being ignored.
  body: z
    .strictObject(reportFields)
    .partial()
    .refine((fields) => Object.keys(fields).length > 0, 'Provide at least one field to update'),
};

export const updateStatusSchema = {
  params: idParams,
  body: z.object({ status: z.enum(['open', 'closed', 'recovered']) }),
};

export const listReportsSchema = {
  query: z.object({
    q: z.string().trim().min(1).max(100).optional(),
    type: z.enum(REPORT_TYPES).optional(),
    category: z.enum(CATEGORIES).optional(),
    color: z.enum(COLORS).optional(),
    city: z.string().trim().min(1).max(80).optional(),
    status: z.enum(['open', 'claim_approved', 'recovered']).default('open'),
    owner: objectId.optional(),
    sort: z.enum(['newest', 'oldest', 'eventDate']).default('newest'),
    ...paginationQuery(),
  }),
};

export const listMyReportsSchema = {
  query: z.object({
    type: z.enum(REPORT_TYPES).optional(),
    status: z.enum(['open', 'claim_approved', 'recovered', 'closed']).optional(),
    ...paginationQuery(),
  }),
};

export const reportIdSchema = { params: idParams };

export const matchesSchema = {
  params: idParams,
  query: z.object({
    limit: z.coerce.number().int().min(1).max(25).default(10),
    minScore: z.coerce.number().int().min(0).max(100).default(35),
  }),
};

export const photoParamsSchema = {
  params: z.object({ id: objectId, photoId: objectId }),
};
