import { User } from '../../src/models/User.js';
import { hashPassword } from '../../src/utils/password.js';
import { SESSION_COOKIE, signSessionToken } from '../../src/utils/session.js';

export const TEST_PASSWORD = 'lost-and-found-42';

let sequence = 0;

/** Creates a user directly in the database and returns it with a ready-to-use session cookie. */
export async function createUser(overrides = {}) {
  sequence += 1;
  const user = await User.create({
    name: `Test User ${sequence}`,
    email: `user${sequence}@example.com`,
    passwordHash: await hashPassword(TEST_PASSWORD),
    ...overrides,
  });
  return { user, cookie: `${SESSION_COOKIE}=${signSessionToken(user.id)}` };
}
