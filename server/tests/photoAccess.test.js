import path from 'node:path';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createUser } from './support/factories.js';

const fixture = (name) => path.join(import.meta.dirname, 'fixtures', name);

let api;
let owner;
let stranger;
let report;
let photoUrl;

beforeEach(async () => {
  api = request(createApp());
  owner = await createUser();
  stranger = await createUser();
  const created = await api
    .post('/api/reports')
    .set('Cookie', owner.cookie)
    .field('type', 'found')
    .field('title', 'Navy umbrella')
    .field('description', 'Navy blue folding umbrella left on the bus seat.')
    .field('category', 'accessories')
    .field('location[area]', 'Bus route 42')
    .field('location[city]', 'Pune')
    .field('eventDate', '2026-12-02')
    .attach('photos', fixture('pixel.png'));
  report = created.body.data;
  photoUrl = report.photos[0].url;
});

const close = () =>
  api.patch(`/api/reports/${report.id}/status`).set('Cookie', owner.cookie).send({ status: 'closed' });

describe('photo access', () => {
  it('serves the photo of an open report to anyone', async () => {
    const res = await api.get(photoUrl);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/image\/png/);
    expect(res.headers['cache-control']).toMatch(/private/);
  });

  it('hides the photo of a closed report from everyone but its owner', async () => {
    expect((await close()).status).toBe(200);

    expect((await api.get(photoUrl)).status).toBe(404);
    expect((await api.get(photoUrl).set('Cookie', stranger.cookie)).status).toBe(404);
    expect((await api.get(photoUrl).set('Cookie', owner.cookie)).status).toBe(200);
  });

  it('serves the photo again once the owner reopens the report', async () => {
    await close();
    await api.patch(`/api/reports/${report.id}/status`).set('Cookie', owner.cookie).send({ status: 'open' });

    expect((await api.get(photoUrl)).status).toBe(200);
  });

  it('does not serve files that no report refers to, or unsafe names', async () => {
    const unknown = await api.get('/uploads/0123456789abcdef0123456789abcdef.png');
    expect(unknown.status).toBe(404);
    expect(unknown.headers['content-type']).toMatch(/json/);
    expect((await api.get('/uploads/.env')).status).toBe(404);
    expect((await api.get('/uploads/..%2Fpackage.json')).status).toBe(404);
  });

  it('stops serving the file after the report is deleted', async () => {
    await api.delete(`/api/reports/${report.id}`).set('Cookie', owner.cookie);

    expect((await api.get(photoUrl)).status).toBe(404);
  });
});
