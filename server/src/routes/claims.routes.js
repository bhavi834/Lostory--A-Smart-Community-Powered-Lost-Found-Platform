import { Router } from 'express';
import {
  approve,
  cancel,
  confirm,
  getClaim,
  listMyClaims,
  reject,
  withdraw,
} from '../controllers/claims.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  claimDecisionSchema,
  claimIdSchema,
  listClaimsSchema,
} from '../validators/claim.validators.js';

export const claimsRouter = Router();

claimsRouter.use(requireAuth);

claimsRouter.get('/', validate(listClaimsSchema), listMyClaims);
claimsRouter.get('/:id', validate(claimIdSchema), getClaim);
claimsRouter.post('/:id/approve', validate(claimDecisionSchema), approve);
claimsRouter.post('/:id/reject', validate(claimDecisionSchema), reject);
claimsRouter.post('/:id/withdraw', validate(claimIdSchema), withdraw);
claimsRouter.post('/:id/cancel', validate(claimDecisionSchema), cancel);
claimsRouter.post('/:id/confirm-recovery', validate(claimIdSchema), confirm);
