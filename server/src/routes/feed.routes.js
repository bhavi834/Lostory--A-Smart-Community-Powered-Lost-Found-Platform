import { Router } from 'express';
import { getFeed } from '../controllers/feed.controller.js';
import { getDashboard } from '../controllers/users.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { feedSchema } from '../validators/user.validators.js';

export const feedRouter = Router();
export const dashboardRouter = Router();

feedRouter.get('/', requireAuth, validate(feedSchema), getFeed);
dashboardRouter.get('/', requireAuth, getDashboard);
