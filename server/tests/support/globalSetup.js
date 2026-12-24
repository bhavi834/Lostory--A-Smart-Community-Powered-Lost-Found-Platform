import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// One throwaway single-node replica set for the whole run (transactions need a replica set),
// plus a temporary folder for uploaded photos. Each test file uses its own database.
// The default 10 s start-up limit is too short on a cold or busy Windows machine.
export default async function setup(project) {
  const mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    instanceOpts: [{ launchTimeout: 60_000 }],
  });
  const uploadDir = await mkdtemp(path.join(tmpdir(), 'lostory-uploads-'));
  project.provide('mongoUri', mongo.getUri());
  project.provide('uploadDir', uploadDir);

  return async () => {
    await mongo.stop();
    await rm(uploadDir, { recursive: true, force: true });
  };
}
