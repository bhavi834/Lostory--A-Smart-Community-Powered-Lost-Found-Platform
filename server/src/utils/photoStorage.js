import { randomBytes } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config/env.js';

const serverRoot = fileURLToPath(new URL('../../', import.meta.url));
export const uploadDir = path.resolve(serverRoot, config.UPLOAD_DIR);

/** Writes validated in-memory uploads to disk under random names and returns the names. */
export async function savePhotos(files = []) {
  if (files.length === 0) return [];
  await mkdir(uploadDir, { recursive: true });

  return Promise.all(
    files.map(async (file) => {
      const filename = `${randomBytes(16).toString('hex')}.${file.extension}`;
      await writeFile(path.join(uploadDir, filename), file.buffer, { flag: 'wx' });
      return filename;
    }),
  );
}

export async function deletePhotos(filenames) {
  // path.basename guards against a stored name ever pointing outside the upload folder.
  await Promise.all(
    filenames.map((name) => rm(path.join(uploadDir, path.basename(name)), { force: true })),
  );
}
