import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { claimsRouter } from './claims.routes.js';
import { dashboardRouter, feedRouter } from './feed.routes.js';
import { healthRouter } from './health.routes.js';
import { notificationsRouter } from './notifications.routes.js';
import { reportsRouter } from './reports.routes.js';
import { savedRouter } from './saved.routes.js';
import { usersRouter } from './users.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/reports', reportsRouter);
apiRouter.use('/claims', claimsRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/saved', savedRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/feed', feedRouter);
apiRouter.use('/dashboard', dashboardRouter);
