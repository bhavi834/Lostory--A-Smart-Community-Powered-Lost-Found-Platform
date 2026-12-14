import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, inject, it } from 'vitest';
import { createApp } from '../src/app.js';

const api = request(createApp());

describe('health endpoints', () => {
  it('reports the process as alive', async () => {
    const res = await api.get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.uptime).toEqual(expect.any(Number));
  });

  it('reports ready while the database is connected', async () => {
    const res = await api.get('/api/health/ready');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: 'ready', database: 'connected' });
  });

  it('returns 503 when the database is unavailable', async () => {
    const { name } = mongoose.connection;
    await mongoose.disconnect();
    try {
      const res = await api.get('/api/health/ready');
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
    } finally {
      await mongoose.connect(inject('mongoUri'), { dbName: name });
    }
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const res = await api.get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('rejects malformed JSON with a client error', async () => {
    const res = await api
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('sets security headers', async () => {
    const res = await api.get('/api/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
