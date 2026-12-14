import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { createUser, TEST_PASSWORD } from './support/factories.js';

const newUser = { name: 'Asha Rao', email: 'Asha@Example.com', password: 'correct-horse-7' };

function sessionCookie(res) {
  return res.headers['set-cookie']?.find((cookie) => cookie.startsWith('lostory_token='));
}

describe('POST /api/auth/register', () => {
  it('creates an account, hashes the password and starts a session', async () => {
    const res = await request(createApp()).post('/api/auth/register').send(newUser);

    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com' });
    expect(res.body.data.user.id).toMatch(/^[a-f\d]{24}$/);
    expect(res.body.data.user).not.toHaveProperty('passwordHash');

    const cookie = sessionCookie(res);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    const stored = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    expect(stored.passwordHash).not.toBe(newUser.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('rejects a duplicate email regardless of case', async () => {
    const app = createApp();
    await request(app).post('/api/auth/register').send(newUser);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('returns field-level errors for invalid input', async () => {
    const res = await request(createApp())
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const fields = res.body.error.details.map((detail) => detail.path);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('requires a password with letters and numbers', async () => {
    const res = await request(createApp())
      .post('/api/auth/register')
      .send({ ...newUser, password: 'onlyletters' });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0]).toMatchObject({ path: 'password' });
  });
});

describe('POST /api/auth/login', () => {
  it('signs in with valid credentials', async () => {
    const { user } = await createUser({ email: 'rohan@example.com' });
    const res = await request(createApp())
      .post('/api/auth/login')
      .send({ email: 'ROHAN@example.com', password: TEST_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(user.id);
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
    expect(sessionCookie(res)).toBeDefined();
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    await createUser({ email: 'rohan@example.com' });
    const app = createApp();

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rohan@example.com', password: 'wrong-password-1' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong-password-1' });

    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(res.body.error).toEqual({
        code: 'INVALID_CREDENTIALS',
        message: 'Incorrect email or password',
      });
      expect(sessionCookie(res)).toBeUndefined();
    }
  });

  it('rejects operator objects instead of passing them to MongoDB', async () => {
    await createUser({ email: 'rohan@example.com' });
    const res = await request(createApp())
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rate limits repeated attempts', async () => {
    const app = createApp();
    const attempts = [];
    for (let i = 0; i < 21; i += 1) {
      attempts.push(await request(app).post('/api/auth/login').send({}));
    }

    expect(attempts[19].status).toBe(400);
    expect(attempts[20].status).toBe(429);
    expect(attempts[20].body.error.code).toBe('RATE_LIMITED');
  });
});

describe('session lifecycle', () => {
  it('restores the user from the cookie and forgets them after logout', async () => {
    const agent = request.agent(createApp());
    await agent.post('/api/auth/register').send(newUser);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('asha@example.com');

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
    expect(afterLogout.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a missing or tampered token', async () => {
    const api = request(createApp());
    const { cookie } = await createUser();

    expect((await api.get('/api/auth/me')).status).toBe(401);
    const tampered = await api.get('/api/auth/me').set('Cookie', `${cookie.slice(0, -2)}xx`);
    expect(tampered.status).toBe(401);
  });

  it('rejects a valid token once the account no longer exists', async () => {
    const { user, cookie } = await createUser();
    await user.deleteOne();

    const res = await request(createApp()).get('/api/auth/me').set('Cookie', cookie);
    expect(res.status).toBe(401);
  });
});
