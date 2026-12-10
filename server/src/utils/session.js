import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export const SESSION_COOKIE = 'lostory_token';

const ttlMs = config.SESSION_TTL_HOURS * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  // Browsers only accept SameSite=None on secure cookies.
  secure: config.isProduction || config.COOKIE_SAME_SITE === 'none',
  sameSite: config.COOKIE_SAME_SITE,
  path: '/',
};

export function signSessionToken(userId) {
  return jwt.sign({}, config.JWT_SECRET, {
    subject: String(userId),
    expiresIn: `${config.SESSION_TTL_HOURS}h`,
    algorithm: 'HS256',
  });
}

export function issueSession(res, userId) {
  res.cookie(SESSION_COOKIE, signSessionToken(userId), { ...cookieOptions, maxAge: ttlMs });
}

export function clearSession(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

/** Returns the user id from a valid session cookie, or null. */
export function readSession(req) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return null;
  try {
    return jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }).sub;
  } catch {
    return null;
  }
}
