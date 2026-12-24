import { existsSync } from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Report } from '../src/models/Report.js';
import { uploadDir } from '../src/utils/photoStorage.js';
import { createReport, createUser, reportInput } from './support/factories.js';

const fixture = (name) => path.join(import.meta.dirname, 'fixtures', name);
const uploadedFile = (url) => path.join(uploadDir, path.basename(url));

let api;
let owner;
let stranger;

beforeEach(async () => {
  api = request(createApp());
  owner = await createUser({ name: 'Asha Rao' });
  stranger = await createUser({ name: 'Rohan Mehta' });
});

describe('POST /api/reports', () => {
  it('creates a report from JSON for the signed-in user', async () => {
    const res = await api.post('/api/reports').set('Cookie', owner.cookie).send(reportInput());

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      type: 'lost',
      title: 'Black leather wallet',
      category: 'wallet',
      color: 'black',
      status: 'open',
      location: { area: 'Central Library, 2nd floor', city: 'Pune' },
      owner: { id: owner.user.id, name: 'Asha Rao' },
      photos: [],
      recoveredAt: null,
    });
    expect(res.body.data.owner).not.toHaveProperty('email');
  });

  it('accepts multipart form data with photos', async () => {
    const res = await api
      .post('/api/reports')
      .set('Cookie', owner.cookie)
      .field('type', 'found')
      .field('title', 'Blue umbrella')
      .field('description', 'Navy blue folding umbrella left on the bus seat.')
      .field('category', 'accessories')
      .field('color', '')
      .field('location[area]', 'Bus route 42')
      .field('location[city]', 'Pune')
      .field('eventDate', '2026-12-02')
      .attach('photos', fixture('pixel.png'));

    expect(res.status).toBe(201);
    expect(res.body.data.color).toBeNull();
    expect(res.body.data.location).toEqual({ area: 'Bus route 42', city: 'Pune' });
    expect(res.body.data.photos).toHaveLength(1);
    expect(res.body.data.photos[0].url).toMatch(/^\/uploads\/[a-f\d]{32}\.png$/);
    expect(res.body.data.photos[0]).not.toHaveProperty('filename');

    const photo = await api.get(res.body.data.photos[0].url);
    expect(photo.status).toBe(200);
    expect(photo.headers['content-type']).toBe('image/png');
  });

  it('rejects a file whose bytes are not an image, whatever its name says', async () => {
    const res = await api
      .post('/api/reports')
      .set('Cookie', owner.cookie)
      .field('type', 'lost')
      .attach('photos', fixture('not-an-image.png'), { contentType: 'image/png' });

    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');
  });

  it('does not keep photos when the rest of the form is invalid', async () => {
    const res = await api
      .post('/api/reports')
      .set('Cookie', owner.cookie)
      .field('type', 'lost')
      .attach('photos', fixture('pixel.png'));

    expect(res.status).toBe(400);
    expect(await Report.countDocuments()).toBe(0);
  });

  it('validates required fields, enums and dates', async () => {
    const res = await api
      .post('/api/reports')
      .set('Cookie', owner.cookie)
      .send({
        type: 'stolen',
        title: 'ab',
        category: 'spaceship',
        location: { area: 'x' },
        eventDate: '2999-01-01',
      });

    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((detail) => detail.path);
    expect(fields).toEqual(
      expect.arrayContaining([
        'type',
        'title',
        'description',
        'category',
        'location.area',
        'location.city',
        'eventDate',
      ]),
    );
  });

  it('requires authentication', async () => {
    const res = await api.post('/api/reports').send(reportInput());
    expect(res.status).toBe(401);
  });
});

describe('GET /api/reports', () => {
  beforeEach(async () => {
    await createReport(owner.user, { title: 'Black leather wallet', eventDate: '2026-12-01' });
    await createReport(stranger.user, {
      type: 'found',
      title: 'Silver house keys',
      description: 'Three keys on a silver ring with a red tag, found near the gate.',
      category: 'keys',
      color: 'silver',
      location: { area: 'Main gate', city: 'Mumbai' },
      eventDate: '2026-12-03',
    });
    await createReport(owner.user, { title: 'Closed report', status: 'closed' });
    await createReport(owner.user, { title: 'Recovered phone', status: 'recovered' });
  });

  it('lists open reports newest first with pagination metadata', async () => {
    const res = await api.get('/api/reports');

    expect(res.status).toBe(200);
    expect(res.body.data.map((report) => report.title)).toEqual([
      'Silver house keys',
      'Black leather wallet',
    ]);
    expect(res.body.meta).toEqual({ page: 1, limit: 12, total: 2, totalPages: 1 });
  });

  it('filters by type, category, colour and city (case-insensitive)', async () => {
    const res = await api.get('/api/reports?type=found&category=keys&color=silver&city=mumbai');

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Silver house keys');
  });

  it('searches titles and descriptions', async () => {
    const res = await api.get('/api/reports?q=wallet');

    expect(res.body.data.map((report) => report.title)).toEqual(['Black leather wallet']);
  });

  it('shows recovered reports on request but never closed ones', async () => {
    const recovered = await api.get('/api/reports?status=recovered');
    expect(recovered.body.data.map((report) => report.title)).toEqual(['Recovered phone']);

    const closed = await api.get('/api/reports?status=closed');
    expect(closed.status).toBe(400);
  });

  it('paginates', async () => {
    const res = await api.get('/api/reports?limit=1&page=2');

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Black leather wallet');
    expect(res.body.meta).toMatchObject({ page: 2, total: 2, totalPages: 2 });
  });

  it('ignores empty query parameters and rejects bad ones', async () => {
    expect((await api.get('/api/reports?type=&category=')).body.data).toHaveLength(2);

    const bad = await api.get('/api/reports?limit=500&owner=not-an-id');
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.map((detail) => detail.path)).toEqual(
      expect.arrayContaining(['query.limit', 'query.owner']),
    );
  });

  it("lists every one of the user's own reports, including closed", async () => {
    const res = await api.get('/api/reports/mine').set('Cookie', owner.cookie);

    expect(res.body.data).toHaveLength(3);
    expect(res.body.data.every((report) => report.owner.id === owner.user.id)).toBe(true);
  });
});

describe('GET /api/reports/:id', () => {
  it('returns a report or 404', async () => {
    const report = await createReport(owner.user);

    expect((await api.get(`/api/reports/${report.id}`)).body.data.id).toBe(report.id);
    expect((await api.get('/api/reports/64b000000000000000000000')).status).toBe(404);
    expect((await api.get('/api/reports/not-an-id')).status).toBe(400);
  });
});

describe('editing and ownership', () => {
  let report;
  beforeEach(async () => {
    report = await createReport(owner.user);
  });

  it('lets the owner update allowed fields', async () => {
    const res = await api
      .patch(`/api/reports/${report.id}`)
      .set('Cookie', owner.cookie)
      .send({ title: 'Brown leather wallet', color: null });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ title: 'Brown leather wallet', color: null });
  });

  it('refuses to change type, owner or status through an edit', async () => {
    const res = await api
      .patch(`/api/reports/${report.id}`)
      .set('Cookie', owner.cookie)
      .send({ type: 'found', owner: stranger.user.id, status: 'recovered' });

    expect(res.status).toBe(400);
    expect((await Report.findById(report.id)).type).toBe('lost');
  });

  it("forbids editing, closing or deleting someone else's report", async () => {
    const edit = await api
      .patch(`/api/reports/${report.id}`)
      .set('Cookie', stranger.cookie)
      .send({ title: 'Hijacked' });
    const close = await api
      .patch(`/api/reports/${report.id}/status`)
      .set('Cookie', stranger.cookie)
      .send({ status: 'closed' });
    const remove = await api.delete(`/api/reports/${report.id}`).set('Cookie', stranger.cookie);

    for (const res of [edit, close, remove]) {
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    }
    expect((await Report.findById(report.id)).title).toBe('Black leather wallet');
  });

  it('only allows edits while the report is open', async () => {
    await Report.updateOne({ _id: report.id }, { status: 'closed' });
    const res = await api
      .patch(`/api/reports/${report.id}`)
      .set('Cookie', owner.cookie)
      .send({ title: 'Too late' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_STATE');
  });
});

describe('PATCH /api/reports/:id/status', () => {
  it('follows the allowed owner transitions', async () => {
    const report = await createReport(owner.user);
    const setStatus = (status) =>
      api.patch(`/api/reports/${report.id}/status`).set('Cookie', owner.cookie).send({ status });

    expect((await setStatus('closed')).body.data.status).toBe('closed');
    expect((await setStatus('recovered')).status).toBe(409);
    expect((await setStatus('open')).body.data.status).toBe('open');

    const recovered = await setStatus('recovered');
    expect(recovered.body.data.status).toBe('recovered');
    expect(recovered.body.data.recoveredAt).not.toBeNull();
    expect((await setStatus('open')).status).toBe(409);
  });
});

describe('photos and deletion', () => {
  it('adds and removes photos, deleting files from disk', async () => {
    const report = await createReport(owner.user);

    const added = await api
      .post(`/api/reports/${report.id}/photos`)
      .set('Cookie', owner.cookie)
      .attach('photos', fixture('pixel.png'));
    expect(added.status).toBe(200);
    const [photo] = added.body.data.photos;
    expect(existsSync(uploadedFile(photo.url))).toBe(true);

    const removed = await api
      .delete(`/api/reports/${report.id}/photos/${photo.id}`)
      .set('Cookie', owner.cookie);
    expect(removed.status).toBe(200);
    expect(removed.body.data.photos).toEqual([]);
    expect(existsSync(uploadedFile(photo.url))).toBe(false);
  });

  it('caps a report at four photos', async () => {
    const report = await createReport(owner.user, {});
    report.photos = ['a', 'b', 'c', 'd'].map((name) => ({ filename: `${name}.png` }));
    await report.save();

    const res = await api
      .post(`/api/reports/${report.id}/photos`)
      .set('Cookie', owner.cookie)
      .attach('photos', fixture('pixel.png'));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('deletes a report together with its photo files', async () => {
    const created = await api
      .post('/api/reports')
      .set('Cookie', owner.cookie)
      .field('type', 'lost')
      .field('title', 'Green backpack')
      .field('description', 'Green backpack with a laptop sleeve and a water bottle.')
      .field('category', 'bag')
      .field('location[area]', 'Cafeteria')
      .field('location[city]', 'Pune')
      .field('eventDate', '2026-12-04')
      .attach('photos', fixture('pixel.png'));
    const { id, photos } = created.body.data;

    const res = await api.delete(`/api/reports/${id}`).set('Cookie', owner.cookie);

    expect(res.status).toBe(204);
    expect(await Report.findById(id)).toBeNull();
    expect(existsSync(uploadedFile(photos[0].url))).toBe(false);
  });
});
