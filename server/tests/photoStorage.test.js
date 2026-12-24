import { readdir } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { savePhotos, uploadDir } from '../src/utils/photoStorage.js';

// A unique extension keeps these assertions independent of files other test files write in parallel.
const ownFiles = async (extension) =>
  (await readdir(uploadDir).catch(() => [])).filter((name) => name.endsWith(`.${extension}`));

describe('savePhotos', () => {
  it('writes every file and returns their names', async () => {
    const names = await savePhotos([
      { extension: 'okpair', buffer: Buffer.from('a') },
      { extension: 'okpair', buffer: Buffer.from('b') },
    ]);

    expect(names).toHaveLength(2);
    expect(names[0]).toMatch(/^[0-9a-f]{32}\.okpair$/);
    expect(await ownFiles('okpair')).toHaveLength(2);
  });

  it('removes the files already written when one write fails', async () => {
    await expect(
      savePhotos([
        { extension: 'failpair', buffer: Buffer.from('a') },
        { extension: 'failpair', buffer: undefined },
      ]),
    ).rejects.toThrow();

    expect(await ownFiles('failpair')).toEqual([]);
  });
});
