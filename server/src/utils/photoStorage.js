import { randomBytes } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config/env.js';

const serverRoot = fileURLToPath(new URL('../../', import.meta.url));
export const uploadDir = path.resolve(serverRoot, config.UPLOAD_DIR);

/**
 * Writes validated in-memory uploads to disk under random names and returns the names.
 * If any write fails, the files already written are removed so a failed upload leaves nothing behind.
 */
export async function savePhotos(files = []) {
  if (files.length === 0) return [];
  await mkdir(uploadDir, { recursive: true });

  const filenames = files.map((file) => `${randomBytes(16).toString('hex')}.${file.extension}`);
  const results = await Promise.allSettled(
    files.map((file, index) =>
      writeFile(path.join(uploadDir, filenames[index]), file.buffer, { flag: 'wx' }),
    ),
  );

  const failure = results.find((result) => result.status === 'rejected');
  if (failure) {
    await deletePhotos(filenames);
    throw failure.reason;
  }
  return filenames;
}

export async function deletePhotos(filenames) {
  // path.basename guards against a stored name ever pointing outside the upload folder.
  await Promise.all(
    filenames.map((name) => rm(path.join(uploadDir, path.basename(name)), { force: true })),
  );
}
