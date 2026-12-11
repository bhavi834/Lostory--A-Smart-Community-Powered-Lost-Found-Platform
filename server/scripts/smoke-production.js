import assert from 'node:assert/strict';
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
for (const path of ['/api/unknown', '/uploads/unknown']) {
  const response = await request(app).get(path).set('Accept', 'text/html');
  assert.equal(response.status, 404, path);
  assert.match(response.headers['content-type'], /application\/json/);
}
console.log('Production SPA, API and upload routing: 4 checks passed.');
