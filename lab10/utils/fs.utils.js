import fs from 'fs/promises';
import path from 'path';
import { createWriteStream } from 'fs';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { createGzip } from 'zlib';

const BACKUPS_DIR = path.join(process.cwd(), 'data', 'backups');
const MAX_BACKUPS = 5;

async function* itemsAsNdjson(iterable) {
  for await (const item of iterable) {
    yield JSON.stringify(item) + '\n';
  }
}

export const backupItems = async (iterable, log) => {
  try {
    await fs.mkdir(BACKUPS_DIR, { recursive: true });

    const items = [];
    for await (const item of iterable) items.push(item);
    if (items.length === 0) {
      log?.info('Backup skipped: no items to back up');
      return;
    }

    const timestamp = Date.now();
    const backupPath = path.join(BACKUPS_DIR, `${timestamp}.gz`);

    await pipeline(
      Readable.from(itemsAsNdjson(items)),
      createGzip(),
      createWriteStream(backupPath)
    );
    log?.info(`Backup created: data/backups/${timestamp}.gz (${items.length} items)`);

    const allBackups = (await fs.readdir(BACKUPS_DIR))
      .filter((f) => f.endsWith('.gz'))
      .sort((a, b) => Number(a.replace('.gz', '')) - Number(b.replace('.gz', '')));
    if (allBackups.length > MAX_BACKUPS) {
      const toDelete = allBackups.slice(0, allBackups.length - MAX_BACKUPS);
      for (const old of toDelete) {
        await fs.unlink(path.join(BACKUPS_DIR, old));
      }
      log?.info(`Removed ${toDelete.length} old backup(s)`);
    }
  } catch (err) {
    log?.error({ err }, 'Backup failed');
  }
};
