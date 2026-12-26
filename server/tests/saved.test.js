import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import mongoose from 'mongoose';
import { SavedReport } from '../src/models/SavedReport.js';
import { SavedSearch } from '../src/models/SavedSearch.js';
import { createReport, createUser } from './support/factories.js';

const app = createApp();

describe('saved reports', () => {
  it('requires a session', async () => {
    expect((await request(app).get('/api/saved/reports')).status).toBe(401);
    expect((await request(app).put('/api/saved/reports/aaaaaaaaaaaaaaaaaaaaaaaa')).status).toBe(401);
  });

  it('saves a report once, even under concurrent requests, and removes it', async () => {
    const owner = await createUser();
    const viewer = await createUser();
    const report = await createReport(owner.user);

    const responses = await Promise.all(
      Array.from({ length: 6 }, () => request(app).put(`/api/saved/reports/${report.id}`).set('Cookie', viewer.cookie)),
    );
    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    expect(responses.filter((r) => r.status === 200)).toHaveLength(5);
    expect(await SavedReport.countDocuments()).toBe(1);

    const list = await request(app).get('/api/saved/reports').set('Cookie', viewer.cookie);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].report.title).toBe(report.title);
    expect(list.body.data[0].report.owner).toEqual({ id: owner.user.id, name: owner.user.name });

    const ids = await request(app).get('/api/saved/reports/ids').set('Cookie', viewer.cookie);
    expect(ids.body.data).toEqual([report.id]);

    expect((await request(app).delete(`/api/saved/reports/${report.id}`).set('Cookie', viewer.cookie)).status).toBe(204);
    expect((await request(app).delete(`/api/saved/reports/${report.id}`).set('Cookie', viewer.cookie)).status).toBe(204);
    expect(await SavedReport.countDocuments()).toBe(0);
  });

  it('keeps each person\'s bookmarks separate', async () => {
    const owner = await createUser();
    const a = await createUser();
    const b = await createUser();
    const report = await createReport(owner.user);
    await request(app).put(`/api/saved/reports/${report.id}`).set('Cookie', a.cookie);
    const other = await request(app).get('/api/saved/reports').set('Cookie', b.cookie);
    expect(other.body.data).toEqual([]);
    // Removing someone else's bookmark does nothing.
    await request(app).delete(`/api/saved/reports/${report.id}`).set('Cookie', b.cookie);
    expect(await SavedReport.countDocuments()).toBe(1);
  });

  it('refuses to save a missing report or someone else\'s closed report', async () => {
    const owner = await createUser();
    const viewer = await createUser();
    const closed = await createReport(owner.user, { status: 'closed' });
    expect((await request(app).put(`/api/saved/reports/${closed.id}`).set('Cookie', viewer.cookie)).status).toBe(404);
    expect((await request(app).put(`/api/saved/reports/${closed.id}`).set('Cookie', owner.cookie)).status).toBe(201);
    expect((await request(app).put('/api/saved/reports/aaaaaaaaaaaaaaaaaaaaaaaa').set('Cookie', viewer.cookie)).status).toBe(404);
    expect((await request(app).put('/api/saved/reports/nope').set('Cookie', viewer.cookie)).status).toBe(400);
  });

  it('hides a saved report that was closed later and drops bookmarks of deleted reports', async () => {
    const owner = await createUser();
    const viewer = await createUser();
    const report = await createReport(owner.user);
    await request(app).put(`/api/saved/reports/${report.id}`).set('Cookie', viewer.cookie);

    await request(app).patch(`/api/reports/${report.id}/status`).set('Cookie', owner.cookie).send({ status: 'closed' });
    const hidden = await request(app).get('/api/saved/reports').set('Cookie', viewer.cookie);
    expect(hidden.body.data[0]).toMatchObject({ reportId: report.id, report: null });
    expect(JSON.stringify(hidden.body)).not.toContain(report.title);

    await request(app).delete(`/api/reports/${report.id}`).set('Cookie', owner.cookie);
    expect(await SavedReport.countDocuments()).toBe(0);
  });
});

describe('saved reports: orphans and the cap', () => {
  it('lets a person remove a bookmark whose report no longer exists', async () => {
    const viewer = await createUser();
    const missingId = new mongoose.Types.ObjectId();
    // Simulates a bookmark left behind by an older version or a failed cleanup.
    await SavedReport.collection.insertOne({ user: viewer.user._id, report: missingId, createdAt: new Date() });

    const list = await request(app).get('/api/saved/reports').set('Cookie', viewer.cookie);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({ reportId: missingId.toString(), report: null });

    const removed = await request(app).delete(`/api/saved/reports/${list.body.data[0].reportId}`).set('Cookie', viewer.cookie);
    expect(removed.status).toBe(204);
    expect(await SavedReport.countDocuments()).toBe(0);
  });

  it('never exceeds 500 bookmarks under concurrent saves, and re-saving at the cap still succeeds', async () => {
    const owner = await createUser();
    const viewer = await createUser();
    const reports = await Promise.all(Array.from({ length: 4 }, () => createReport(owner.user)));
    await SavedReport.insertMany(
      Array.from({ length: 498 }, () => ({ user: viewer.user._id, report: new mongoose.Types.ObjectId() })),
    );
    const responses = await Promise.all(
      reports.map((report) => request(app).put(`/api/saved/reports/${report.id}`).set('Cookie', viewer.cookie)),
    );
    expect(responses.filter((r) => r.status === 201)).toHaveLength(2);
    expect(responses.filter((r) => r.status === 409)).toHaveLength(2);
    expect(await SavedReport.countDocuments({ user: viewer.user._id })).toBe(500);

    const saved = reports.find((_, i) => responses[i].status === 201);
    expect((await request(app).put(`/api/saved/reports/${saved.id}`).set('Cookie', viewer.cookie)).status).toBe(200);
  });
});

describe('saved searches', () => {
  const filters = { q: 'wallet', city: 'Pune', type: 'found' };

  it('creates, lists, renames and deletes a search owned by the caller', async () => {
    const a = await createUser();
    const b = await createUser();
    const created = await request(app).post('/api/saved/searches').set('Cookie', a.cookie).send({ name: 'Wallets in Pune', filters });
    expect(created.status).toBe(201);
    expect(created.body.data.filters).toMatchObject(filters);

    expect((await request(app).get('/api/saved/searches').set('Cookie', a.cookie)).body.data).toHaveLength(1);
    expect((await request(app).get('/api/saved/searches').set('Cookie', b.cookie)).body.data).toHaveLength(0);

    const id = created.body.data.id;
    expect((await request(app).patch(`/api/saved/searches/${id}`).set('Cookie', b.cookie).send({ name: 'Mine now' })).status).toBe(404);
    expect((await request(app).delete(`/api/saved/searches/${id}`).set('Cookie', b.cookie)).status).toBe(404);

    const renamed = await request(app).patch(`/api/saved/searches/${id}`).set('Cookie', a.cookie).send({ name: 'Pune wallets' });
    expect(renamed.body.data.name).toBe('Pune wallets');
    expect((await request(app).delete(`/api/saved/searches/${id}`).set('Cookie', a.cookie)).status).toBe(204);
    expect(await SavedSearch.countDocuments()).toBe(0);
  });

  it('rejects empty filters, unknown fields, invalid values and duplicate names', async () => {
    const a = await createUser();
    const post = (body) => request(app).post('/api/saved/searches').set('Cookie', a.cookie).send(body);
    expect((await post({ name: 'x', filters: {} })).status).toBe(400);
    expect((await post({ name: 'x', filters: { category: 'spaceship' } })).status).toBe(400);
    expect((await post({ name: 'x', filters: { q: 'a' }, user: 'someone' })).status).toBe(400);
    expect((await post({ name: ' ', filters: { q: 'a' } })).status).toBe(400);
    expect((await post({ name: 'Keys', filters })).status).toBe(201);
    const duplicate = await post({ name: 'keys', filters });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('CONFLICT');
  });

  it('keeps the cap of 20 when requests arrive at the same time', async () => {
    const a = await createUser();
    await SavedSearch.insertMany(Array.from({ length: 17 }, (_, i) => ({ user: a.user._id, name: `s${i}`, filters: { q: 'x' } })));
    const responses = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        request(app).post('/api/saved/searches').set('Cookie', a.cookie).send({ name: `extra ${i}`, filters }),
      ),
    );
    expect(responses.filter((r) => r.status === 201)).toHaveLength(3);
    expect(responses.filter((r) => r.status === 409)).toHaveLength(5);
    expect(await SavedSearch.countDocuments({ user: a.user._id })).toBe(20);
  });

  it('allows only one of several simultaneous saves with the same name', async () => {
    const a = await createUser();
    const responses = await Promise.all(
      ['Keys', 'keys', 'KEYS', 'Keys'].map((name) => request(app).post('/api/saved/searches').set('Cookie', a.cookie).send({ name, filters })),
    );
    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    expect(responses.filter((r) => r.status === 409)).toHaveLength(3);
  });

  it('caps the number of saved searches per person', async () => {
    const a = await createUser();
    await SavedSearch.insertMany(Array.from({ length: 20 }, (_, i) => ({ user: a.user._id, name: `s${i}`, filters: { q: 'x' } })));
    const over = await request(app).post('/api/saved/searches').set('Cookie', a.cookie).send({ name: 'one more', filters });
    expect(over.status).toBe(409);
    expect(over.body.error.code).toBe('INVALID_STATE');
  });
});
