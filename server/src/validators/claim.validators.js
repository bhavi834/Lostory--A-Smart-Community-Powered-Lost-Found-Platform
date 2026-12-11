import { z } from 'zod';
import { CLAIM_STATUSES } from '../models/Claim.js';
import { idParams, objectId, paginationQuery } from './common.js';

export const submitClaimSchema = {
  params: idParams,
  body: z.object({
    evidence: z
      .string()
      .trim()
      .min(20, 'Describe your proof of ownership in at least 20 characters')
      .max(2000),
    message: z.string().trim().max(500).optional(),
    lostReportId: objectId.optional(),
  }),
};

export const listClaimsSchema = {
  query: z.object({
    role: z.enum(['claimant', 'finder']).default('claimant'),
    status: z.enum(CLAIM_STATUSES).optional(),
    ...paginationQuery({ defaultLimit: 20 }),
  }),
};

export const claimIdSchema = { params: idParams };

export const claimDecisionSchema = {
  params: idParams,
  body: z.object({ note: z.string().trim().max(500).optional() }),
};
