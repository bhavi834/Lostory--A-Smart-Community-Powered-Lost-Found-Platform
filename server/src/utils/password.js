import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';

// Compared against when the email is unknown, so a failed login takes about the
// same time whether or not the account exists. It is the hash of a random string.
const TIMING_DUMMY_HASH = '$2b$12$g2jiodjcGxBbFhPUYfA9HeihjICFoZhNfC/hOhBR9YRMgRwn3yk8e';

export function hashPassword(password) {
  return bcrypt.hash(password, config.BCRYPT_ROUNDS);
}

export async function verifyPassword(password, hash) {
  const matches = await bcrypt.compare(password, hash ?? TIMING_DUMMY_HASH);
  return Boolean(hash) && matches;
}
