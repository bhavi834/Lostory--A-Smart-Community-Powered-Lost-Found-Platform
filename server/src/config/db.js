import mongoose from 'mongoose';

mongoose.set('strictQuery', true);

export async function connectDatabase(uri, options = {}) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, ...options });
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}

export async function pingDatabase() {
  if (mongoose.connection.readyState !== 1) return false;
  try {
    await mongoose.connection.db.admin().ping();
    return true;
  } catch {
    return false;
  }
}
