import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { clearSession, issueSession } from '../utils/session.js';

export async function register(req, res) {
  const { name, email, password } = req.validated.body;

  let user;
  try {
    user = await User.create({ name, email, passwordHash: await hashPassword(password) });
  } catch (err) {
    // The unique index is the source of truth, which also covers two simultaneous sign-ups.
    if (err.code === 11000) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }
    throw err;
  }

  issueSession(res, user.id);
  res.status(201).json({ data: { user } });
}

export async function login(req, res) {
  const { email, password } = req.validated.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  // One error for both cases, so the response does not reveal which emails are registered.
  if (!(await verifyPassword(password, user?.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  }

  issueSession(res, user.id);
  res.json({ data: { user } });
}

export function logout(req, res) {
  clearSession(res);
  res.status(204).end();
}

export function getCurrentUser(req, res) {
  res.json({ data: { user: req.user } });
}
