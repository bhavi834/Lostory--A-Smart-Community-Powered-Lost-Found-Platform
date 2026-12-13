import path from 'node:path';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { isTrustedRequest } from '../src/middleware/crossSite.js';
import { Report } from '../src/models/Report.js';
import { createUser, reportInput } from './support/factories.js';

describe('bcrypt 72-byte password limit', () => {
  it('rejects a password over 72 bytes even when it is under 72 characters', async () => {
    // 30 euro signs: 30 characters but 90 bytes in UTF-8. bcrypt would ignore the last 18 bytes.
    const password = `${'€'.repeat(30)}a1`;
    const res = await request(createApp())
      .post('/api/auth/register')
      .send({ name: 'Byte Tester', email: 'bytes@example.com', password });

    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([
      { path: 'password', message: 'Password must be at most 72 bytes (fewer if it uses accents or emoji)' },
    ]);
  });

  it('still accepts multi-byte passwords within the limit', async () => {
    const res = await request(createApp())
      .post('/api/auth/register')
      .send({ name: 'Byte Tester', email: 'bytes@example.com', password: 'café-crème-2026' });

    expect(res.status).toBe(201);
  });
});

describe('cross-site request protection', () => {
  let api;
  let owner;
  beforeEach(async () => {
    api = request(createApp());
    owner = await createUser();
  });

  it('rejects state-changing requests from an untrusted origin, even with a valid session', async () => {
    const res = await api
      .post('/api/reports')
      .set('Cookie', owner.cookie)
      .set('Origin', 'https://attacker.example')
      .send(reportInput());

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CROSS_SITE_REQUEST');
    expect(await Report.countDocuments()).toBe(0);
  });

  it('rejects browser requests marked cross-site that carry no Origin header', async () => {
    const res = await api
      .post('/api/auth/logout')
      .set('Cookie', owner.cookie)
      .set('Sec-Fetch-Site', 'cross-site');

    expect(res.status).toBe(403);
  });

  it('allows the configured client origin and same-origin requests', async () => {
    const fromClient = await api
      .post('/api/reports')
      .set('Cookie', owner.cookie)
      .set('Origin', 'http://localhost:5173')
      .send(reportInput());
    expect(fromClient.status).toBe(201);

    const sameOrigin = await api
      .post('/api/reports')
      .set('Cookie', owner.cookie)
      .set('Host', 'lostory.test')
      .set('Origin', 'http://lostory.test')
      .set('Sec-Fetch-Site', 'same-origin')
      .send(reportInput({ title: 'Second report' }));
    expect(sameOrigin.status).toBe(201);
  });

  it('does not restrict safe methods or non-browser clients', async () => {
    const read = await api.get('/api/reports').set('Origin', 'https://attacker.example');
    expect(read.status).toBe(200);

    const script = await api.post('/api/reports').set('Cookie', owner.cookie).send(reportInput());
    expect(script.status).toBe(201);
  });
});

describe('closed reports stay private to their owner', () => {
  it('hides a closed report from everyone except its owner', async () => {
    const api = request(createApp());
    const owner = await createUser();
    const other = await createUser();
    const report = await Report.create({ ...reportInput(), owner: owner.user._id, status: 'closed' });

    expect((await api.get(`/api/reports/${report.id}`)).status).toBe(404);
    expect((await api.get(`/api/reports/${report.id}`).set('Cookie', other.cookie)).status).toBe(404);
    expect((await api.get(`/api/reports/${report.id}`).set('Cookie', owner.cookie)).status).toBe(200);
  });

  it('leaves closed reports out of public profile counts', async () => {
    const api = request(createApp());
    const owner = await createUser();
    await Report.create({ ...reportInput(), owner: owner.user._id, status: 'closed' });
    await Report.create({ ...reportInput(), owner: owner.user._id, status: 'open' });

    const publicView = await api.get(`/api/users/${owner.user.id}`);
    expect(publicView.body.data.stats.reports).toBe(1);

    const ownView = await api.get(`/api/users/${owner.user.id}`).set('Cookie', owner.cookie);
    expect(ownView.body.data.stats.reports).toBe(2);
  });
});

describe('production configuration', () => {
  // Loads the config module in a separate process, because it reads the environment once.
  async function loadConfigWith(env) {
    const { spawnSync } = await import('node:child_process');
    return spawnSync(process.execPath, ['-e', "import('./src/config/env.js')"], {
      cwd: path.join(import.meta.dirname, '..'),
      env: { PATH: process.env.PATH, MONGODB_URI: 'mongodb://127.0.0.1/x', JWT_SECRET: 'k'.repeat(40), ...env },
      encoding: 'utf8',
    });
  }

  it('refuses to start in production without an explicit CLIENT_ORIGIN', async () => {
    const result = await loadConfigWith({ NODE_ENV: 'production' });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('CLIENT_ORIGIN: must be set explicitly in production');
  });

  it('accepts production with an explicit CLIENT_ORIGIN', async () => {
    const result = await loadConfigWith({ NODE_ENV: 'production', CLIENT_ORIGIN: 'https://lostory.example' });
    expect(result.status).toBe(0);
  });
});

describe('cross-site rules when cookies are sent cross-site (SameSite=None)', () => {
  const fakeRequest = (headers, cookies = {}) => ({
    protocol: 'https',
    cookies,
    get: (name) => ({ host: 'api.lostory.example', ...headers })[name.toLowerCase()],
  });
  const none = { sameSite: 'none', clientOrigins: ['https://lostory.example'] };
  const lax = { sameSite: 'lax', clientOrigins: ['https://lostory.example'] };
  const session = { lostory_token: 'signed-token' };

  it('rejects a cookie-carrying write that has no Origin header', () => {
    expect(isTrustedRequest(fakeRequest({}, session), none)).toBe(false);
  });

  it('still accepts the configured client origin and cookie-less clients', () => {
    expect(isTrustedRequest(fakeRequest({ origin: 'https://lostory.example' }, session), none)).toBe(true);
    expect(isTrustedRequest(fakeRequest({}), none)).toBe(true);
  });

  it('keeps the SameSite=Lax default lenient for header-less requests', () => {
    expect(isTrustedRequest(fakeRequest({}, session), lax)).toBe(true);
  });
});
