import { Report } from '../../src/models/Report.js';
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

export function reportInput(overrides = {}) {
  return {
    type: 'lost',
    title: 'Black leather wallet',
    description: 'Slim black leather wallet with a college ID card and a metro card inside.',
    category: 'wallet',
    color: 'black',
    location: { area: 'Central Library, 2nd floor', city: 'Pune' },
    eventDate: '2026-12-01',
    ...overrides,
  };
}

export function createReport(owner, overrides = {}) {
  return Report.create({ ...reportInput(overrides), owner: owner._id });
}
