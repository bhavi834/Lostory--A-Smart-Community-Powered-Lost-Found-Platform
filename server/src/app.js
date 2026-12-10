import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env.js';
import { errorHandler, routeNotFound } from './middleware/errorHandler.js';
import { createApiLimiter, createAuthLimiter } from './middleware/rateLimit.js';
import { apiRouter } from './routes/index.js';
import { uploadDir } from './utils/photoStorage.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigins, credentials: true }));
  if (config.NODE_ENV !== 'test') {
    app.use(morgan(config.isProduction ? 'combined' : 'dev'));
  }
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use(
    '/uploads',
    // Lets the client show photos when it is served from a different origin than the API.
    (req, res, next) => {
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');
      next();
    },
    express.static(uploadDir, { index: false, dotfiles: 'deny', maxAge: '7d' }),
  );

  const authLimiter = createAuthLimiter();
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api', createApiLimiter(), apiRouter);

  app.use(routeNotFound);
  app.use(errorHandler);
  return app;
}
