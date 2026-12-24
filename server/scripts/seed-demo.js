import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Connection } from '../src/models/Connection.js';
import { Report } from '../src/models/Report.js';
import { User } from '../src/models/User.js';
import { notifyPotentialMatches } from '../src/services/matching.service.js';
import { hashPassword } from '../src/utils/password.js';
import { uploadDir } from '../src/utils/photoStorage.js';

const photosDir = fileURLToPath(new URL('../../demo/photos/', import.meta.url));
const demoUsers = [
  { name: 'Demo Finder', email: 'demo-finder@example.com' },
  { name: 'Demo Owner', email: 'demo-owner@example.com' },
  { name: 'Demo Neighbor', email: 'demo-neighbor@example.com' },
];

const reports = [
  ['found', 'Brown leather wallet near the library', 'A brown leather bifold wallet was found beside the library entrance.', 'wallet', 'brown', 'Central Library', 'wallet', 0],
  ['lost', 'Brown leather wallet near the library', 'I lost a brown leather bifold wallet near the library entrance.', 'wallet', 'brown', 'Central Library', 'wallet', 1],
  ['found', 'Navy commuter backpack by the station', 'A navy canvas backpack was left by the station ticket counter.', 'bag', 'blue', 'Central Station', 'backpack', 0],
  ['lost', 'Silver keys on a blue loop', 'Three silver house keys on a blue fabric loop went missing.', 'keys', 'silver', 'Market Square', 'keys', 1],
  ['found', 'Yellow umbrella at the bus stop', 'A folded yellow umbrella with a curved handle was found at the bus stop.', 'accessories', 'yellow', 'Riverside Bus Stop', 'umbrella', 2],
  ['lost', 'Green metal water bottle', 'A plain green reusable metal water bottle was lost after lunch.', 'other', 'green', 'Community Park', 'bottle', 2],
  ['found', 'Black wireless headphones', 'Plain black over-ear wireless headphones were found on a bench.', 'electronics', 'black', 'Central Library', 'headphones', 0],
  ['lost', 'Black over-ear headphones', 'I lost my black over-ear wireless headphones near a library bench.', 'electronics', 'black', 'Central Library', 'headphones', 1],
];

export async function seedDemo(password) {
  if (mongoose.connection.name !== 'lostory_demo') {
    throw new Error('Demo seeding is restricted to a database named lostory_demo.');
  }
  if (!password || password.length < 12) {
    throw new Error('Set DEMO_PASSWORD to at least 12 characters.');
  }

  const passwordHash = await hashPassword(password);
  const users = [];
  for (const entry of demoUsers) {
    users.push(await User.findOneAndUpdate(
      { email: entry.email },
      { $set: { ...entry, passwordHash, bio: 'Synthetic demonstration account', location: 'Pune' } },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ));
  }

  await mkdir(uploadDir, { recursive: true });
  const filenames = new Map();
  for (const photo of new Set(reports.map((report) => report[6]))) {
    const filename = `lostory-demo-${photo}.jpg`;
    await copyFile(path.join(photosDir, `${photo}.jpg`), path.join(uploadDir, filename));
    filenames.set(photo, filename);
  }

  const eventDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
  for (const [type, title, description, category, color, area, photo, ownerIndex] of reports) {
    const report = await Report.findOneAndUpdate(
      { owner: users[ownerIndex]._id, type, title },
      { $set: {
        description, category, color, location: { area, city: 'Pune' }, eventDate,
        photos: [{ filename: filenames.get(photo) }], status: 'open', recoveredAt: null,
      } },
      { upsert: true, runValidators: true, returnDocument: 'after' },
    );
    // Same alerting as reports created through the API; re-seeding never duplicates them.
    await notifyPotentialMatches(report);
  }

  await Connection.updateOne(
    { follower: users[1]._id, following: users[0]._id },
    { $setOnInsert: { follower: users[1]._id, following: users[0]._id } },
    { upsert: true },
  );
  console.log(`Demo seed ready: ${users.length} synthetic users, ${reports.length} reports, 6 item photos.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  connectDatabase(process.env.MONGODB_URI)
    .then(() => seedDemo(process.env.DEMO_PASSWORD))
    .then(() => disconnectDatabase())
    .catch(async (error) => {
      console.error(error.message);
      await disconnectDatabase();
      process.exitCode = 1;
    });
}
