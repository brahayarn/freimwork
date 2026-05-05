import fs from 'fs/promises';
import path from 'path';
import { createWriteStream } from 'fs';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { createGzip } from 'zlib';

const ITEMS_DIR = path.join(process.cwd(), 'data', 'items');
const BACKUPS_DIR = path.join(process.cwd(), 'data', 'backups');
const MAX_BACKUPS = 5;

export const writeAtomic = async (filePath, data) => {
  const tmp = `${filePath}.tmp`;
  const dir = path.dirname(filePath);
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmp, filePath);
  } catch (error) {
    try {
      await fs.unlink(tmp);
    } catch (unlinkError) {
      if (unlinkError.code !== 'ENOENT') {
        console.error('Failed to cleanup tmp file:', unlinkError);
      }
    }
    throw error;
  }
};

async function* itemsAsNdjson(files) {
  for (const file of files) {
    const content = await fs.readFile(path.join(ITEMS_DIR, file), 'utf8');
    const obj = JSON.parse(content);
    yield JSON.stringify(obj) + '\n';
  }
}

export const backupItems = async (log) => {
  try {
    await fs.mkdir(ITEMS_DIR, { recursive: true });
    await fs.mkdir(BACKUPS_DIR, { recursive: true });

    const files = (await fs.readdir(ITEMS_DIR)).filter((f) => f.endsWith('.json'));
    if (files.length === 0) {
      log?.info('Backup skipped: no items to back up');
      return;
    }

    const timestamp = Date.now();
    const backupPath = path.join(BACKUPS_DIR, `${timestamp}.gz`);

    await pipeline(
      Readable.from(itemsAsNdjson(files)),
      createGzip(),
      createWriteStream(backupPath)
    );
    log?.info(`Backup created: data/backups/${timestamp}.gz (${files.length} items)`);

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
