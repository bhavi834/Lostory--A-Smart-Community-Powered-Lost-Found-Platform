import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config/env.js';
import { errorHandler, routeNotFound } from './middleware/errorHandler.js';
import { rejectCrossSiteRequests } from './middleware/crossSite.js';
import { createApiLimiter, createAuthLimiter } from './middleware/rateLimit.js';
import { apiRouter } from './routes/index.js';
import { uploadDir } from './utils/photoStorage.js';

const clientDist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
const clientIndex = path.join(clientDist, 'index.html');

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
  app.use('/api', rejectCrossSiteRequests, createApiLimiter(), apiRouter);

  if (config.isProduction) {
    if (!existsSync(clientIndex)) throw new Error('Production client build is missing. Run npm run build in client/.');
    // Vite puts a content hash in every file name under assets/, so those can be cached for good.
    app.use('/assets', express.static(path.join(clientDist, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/uploads') && req.get('accept')?.includes('text/html')) {
        res.sendFile(clientIndex);
      } else {
        next();
      }
    });
  }

  app.use(routeNotFound);
  app.use(errorHandler);
  return app;
}
