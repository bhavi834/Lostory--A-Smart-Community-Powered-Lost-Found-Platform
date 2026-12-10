import { MongoMemoryServer } from 'mongodb-memory-server';

// One throwaway MongoDB for the whole run. Each test file uses its own database on it.
export default async function setup(project) {
  const mongo = await MongoMemoryServer.create();
  project.provide('mongoUri', mongo.getUri());
  return () => mongo.stop();
}
