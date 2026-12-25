import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import request from 'supertest';

// Exercise production routing without opening a port or touching MongoDB.
process.env.NODE_ENV = 'production';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/lostory_smoke';
process.env.JWT_SECRET = '0123456789abcdef0123456789abcdef';
process.env.CLIENT_ORIGIN = 'https://lostory.example';

const { createApp } = await import('../src/app.js');
const app = createApp();

for (const path of ['/', '/reports/example']) {
  const response = await request(app).get(path).set('Accept', 'text/html');
  assert.equal(response.status, 200, path);
  assert.match(response.headers['content-type'], /text\/html/);
}
for (const path of ['/api/unknown', '/uploads/.unknown']) {
  const response = await request(app).get(path).set('Accept', 'text/html');
  assert.equal(response.status, 404, path);
  assert.match(response.headers['content-type'], /application\/json/);
}
// Vite fingerprints everything in dist/assets, so those files can be cached for a year.
const asset = readdirSync(new URL('../../client/dist/assets/', import.meta.url)).find((name) => name.endsWith('.js'));
const assetResponse = await request(app).get(`/assets/${asset}`);
assert.equal(assetResponse.status, 200, asset);
assert.match(assetResponse.headers['cache-control'], /max-age=31536000.*immutable/);
const shell = await request(app).get('/').set('Accept', 'text/html');
assert.doesNotMatch(shell.headers['cache-control'] ?? '', /immutable/);
console.log('Production SPA, API, upload routing and asset caching: 6 checks passed.');
