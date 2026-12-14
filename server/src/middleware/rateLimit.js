import { rateLimit } from 'express-rate-limit';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function limiter(limit) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Please try again later.')),
  });
}

// Factories rather than singletons, so every app instance (and every test) has its own counters.
export const createApiLimiter = () => limiter(config.RATE_LIMIT_MAX);
export const createAuthLimiter = () => limiter(config.AUTH_RATE_LIMIT_MAX);
