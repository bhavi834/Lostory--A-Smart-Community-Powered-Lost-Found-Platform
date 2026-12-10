import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, inject } from 'vitest';

// Must be set before any app module reads the config.
const uploadDir = await mkdtemp(path.join(tmpdir(), 'lostory-uploads-'));
process.env.UPLOAD_DIR = uploadDir;

const { connectDatabase, disconnectDatabase } = await import('../../src/config/db.js');

beforeAll(async () => {
  await connectDatabase(inject('mongoUri'), { dbName: `lostory-test-${randomUUID()}` });
  // Build indexes up front so unique and partial-unique constraints are enforced from the first test.
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).syncIndexes()));
});

afterEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await disconnectDatabase();
  await rm(uploadDir, { recursive: true, force: true });
});
