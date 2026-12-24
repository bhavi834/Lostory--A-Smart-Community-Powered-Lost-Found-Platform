import { readdir } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Report } from '../src/models/Report.js';
import { uploadDir } from '../src/utils/photoStorage.js';
import { createUser, reportInput } from './support/factories.js';

const fixture = (name) => path.join(import.meta.dirname, 'fixtures', name);

let api;
let owner;

beforeEach(async () => {
  api = request(createApp());
  owner = await createUser();
});

const create = (user, key, body = reportInput()) => {
  const req = api.post('/api/reports').set('Cookie', user.cookie);
  return (key ? req.set('Idempotency-Key', key) : req).send(body);
};

describe('retrying report creation', () => {
  it('returns the original report instead of creating a second one', async () => {
    const first = await create(owner, 'retry-key-0001');
    const second = await create(owner, 'retry-key-0001');

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body.data.id).toBe(first.body.data.id);
    expect(await Report.countDocuments()).toBe(1);
  });

  it('creates one report when identical requests arrive at the same time', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () => create(owner, 'parallel-key-01')),
    );

    expect(results.map((res) => res.status).sort()).toEqual([200, 200, 200, 200, 201]);
    expect(new Set(results.map((res) => res.body.data.id)).size).toBe(1);
    expect(await Report.countDocuments()).toBe(1);
  });

  it('does not store the photos of a retried upload twice', async () => {
    const upload = () =>
      api
        .post('/api/reports')
        .set('Cookie', owner.cookie)
        .set('Idempotency-Key', 'photo-retry-0001')
        .field('type', 'found')
        .field('title', 'Marker umbrella')
        .field('description', 'Navy blue folding umbrella left on the bus seat.')
        .field('category', 'accessories')
        .field('location[area]', 'Bus route 42')
        .field('location[city]', 'Pune')
        .field('eventDate', '2026-12-02')
        .attach('photos', fixture('pixel.png'));

    const first = await upload();
    const filesAfterFirst = (await readdir(uploadDir)).length;
    const second = await upload();

    expect(second.status).toBe(200);
    expect(second.body.data.photos).toEqual(first.body.data.photos);
    expect((await readdir(uploadDir)).length).toBe(filesAfterFirst);
  });

  it('keeps keys separate per user and treats requests without a key as new reports', async () => {
    const other = await createUser();

    expect((await create(owner, 'shared-key-0001')).status).toBe(201);
    expect((await create(other, 'shared-key-0001')).status).toBe(201);
    expect((await create(owner)).status).toBe(201);
    expect((await create(owner)).status).toBe(201);
    expect(await Report.countDocuments()).toBe(4);
  });

  it('rejects a malformed key and never exposes the key in responses', async () => {
    const bad = await create(owner, 'short');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');

    const good = await create(owner, 'visible-check-01');
    expect(JSON.stringify(good.body)).not.toContain('visible-check-01');
    const fetched = await api.get(`/api/reports/${good.body.data.id}`);
    expect(JSON.stringify(fetched.body)).not.toContain('visible-check-01');
  });
});
