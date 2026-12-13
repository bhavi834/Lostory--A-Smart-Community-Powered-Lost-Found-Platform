import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence that does not rely on SameSite cookies alone: a browser always labels
 * cross-site requests (Origin and/or Sec-Fetch-Site), so state-changing requests are only
 * accepted from the API's own origin or a configured client origin. Requests without these
 * headers come from non-browser clients (curl, tests), which cannot ride a user's cookie.
 */
export function rejectCrossSiteRequests(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  const trusted = origin
    ? origin === `${req.protocol}://${req.get('host')}` || config.clientOrigins.includes(origin)
    : req.get('sec-fetch-site') !== 'cross-site';

  if (!trusted) {
    throw new AppError(403, 'CROSS_SITE_REQUEST', 'This request came from a site Lostory does not trust');
  }
  next();
}
