import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { SESSION_COOKIE } from '../utils/session.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Decides whether a state-changing request may proceed. Browsers label cross-site requests
 * with Origin and/or Sec-Fetch-Site, so only the API's own origin and configured client
 * origins are accepted. With SameSite=Lax (the default) a request without either header has
 * no cross-site cookie to abuse. With SameSite=None the browser would send the session cookie
 * cross-site, so a cookie-carrying write must then name a trusted Origin explicitly.
 */
export function isTrustedRequest(req, { sameSite, clientOrigins }) {
  const origin = req.get('origin');
  if (origin) return origin === `${req.protocol}://${req.get('host')}` || clientOrigins.includes(origin);
  if (req.get('sec-fetch-site') === 'cross-site') return false;
  return !(sameSite === 'none' && req.cookies?.[SESSION_COOKIE]);
}

export function rejectCrossSiteRequests(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const trusted = isTrustedRequest(req, {
    sameSite: config.COOKIE_SAME_SITE,
    clientOrigins: config.clientOrigins,
  });
  if (!trusted) {
    throw new AppError(403, 'CROSS_SITE_REQUEST', 'This request came from a site Lostory does not trust');
  }
  next();
}
