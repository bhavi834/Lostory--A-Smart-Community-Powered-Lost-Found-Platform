import { randomBytes } from 'node:crypto';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// A single-node replica set, because claim actions use transactions.
const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.MONGODB_URI = mongo.getUri('lostory_demo');
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.NODE_ENV = 'development';
process.env.BCRYPT_ROUNDS ??= '10';
process.env.UPLOAD_DIR = '../demo/runtime-uploads';

const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedDemo } = await import('./seed-demo.js');

await connectDatabase(process.env.MONGODB_URI);
await seedDemo(process.env.DEMO_PASSWORD ?? 'LostoryDemoOnly2026!');
const server = createApp().listen(Number(process.env.PORT ?? 5000), '127.0.0.1', () => {
  console.log(`Demo API ready on http://127.0.0.1:${process.env.PORT ?? 5000}`);
});

async function stop() {
  server.close(async () => {
    await disconnectDatabase();
    await mongo.stop();
  });
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
