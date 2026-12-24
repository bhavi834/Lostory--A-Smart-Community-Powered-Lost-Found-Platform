import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { readSession } from '../utils/session.js';

export async function requireAuth(req, res, next) {
  const userId = readSession(req);
  // Loading the user (instead of trusting the token alone) revokes access for deleted accounts.
  const user = userId ? await User.findById(userId) : null;
  if (!user) throw AppError.unauthenticated();

  req.user = user;
  next();
}

export async function optionalAuth(req, res, next) {
  const userId = readSession(req);
  req.user = userId ? await User.findById(userId) : null;
  next();
}
