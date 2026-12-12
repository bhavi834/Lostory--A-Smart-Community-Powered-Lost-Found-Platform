import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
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
