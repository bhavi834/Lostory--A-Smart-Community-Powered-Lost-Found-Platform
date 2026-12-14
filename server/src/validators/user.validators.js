import { z } from 'zod';
import { idParams, paginationQuery } from './common.js';

export const userIdSchema = { params: idParams };

export const connectionsSchema = {
  params: idParams,
  query: z.object(paginationQuery()),
};

export const updateProfileSchema = {
  body: z
    .strictObject({
      name: z.string().trim().min(2).max(60).optional(),
      bio: z.string().trim().max(280).optional(),
      location: z.string().trim().max(100).optional(),
    })
    .refine((fields) => Object.keys(fields).length > 0, 'Provide at least one field to update'),
};

export const feedSchema = { query: z.object(paginationQuery()) };
