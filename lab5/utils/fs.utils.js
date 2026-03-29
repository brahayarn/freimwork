import fs from 'fs/promises';
import path from 'path';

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
    const backupDir = path.join(BACKUPS_DIR, String(timestamp));
    await fs.mkdir(backupDir, { recursive: true });

    for (const file of files) {
      await fs.copyFile(path.join(ITEMS_DIR, file), path.join(backupDir, file));
    }
    log?.info(`Backup created: data/backups/${timestamp}/ (${files.length} files)`);

    const allBackups = (await fs.readdir(BACKUPS_DIR)).sort((a, b) => Number(a) - Number(b));
    if (allBackups.length > MAX_BACKUPS) {
      const toDelete = allBackups.slice(0, allBackups.length - MAX_BACKUPS);
      for (const old of toDelete) {
        await fs.rm(path.join(BACKUPS_DIR, old), { recursive: true });
      }
      log?.info(`Removed ${toDelete.length} old backup(s)`);
    }
  } catch (err) {
    log?.error({ err }, 'Backup failed');
  }
};
