import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, inject } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';

// Read by src/config/env.js, which test files import only after this setup file has run.
process.env.UPLOAD_DIR = inject('uploadDir');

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
});
