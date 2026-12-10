import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { claimsRouter } from './claims.routes.js';
import { healthRouter } from './health.routes.js';
import { notificationsRouter } from './notifications.routes.js';
import { reportsRouter } from './reports.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/reports', reportsRouter);
apiRouter.use('/claims', claimsRouter);
apiRouter.use('/notifications', notificationsRouter);
