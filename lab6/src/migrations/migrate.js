import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { ItemModel } from '#models/item.model';
import { writeAtomic } from '#utils/fs.utils';

const DATA_DIR = path.join(process.cwd(), 'data', 'items');
const VERSION_FILE = path.join(process.cwd(), 'data', 'version.json');

function computeModelHash() {
  return crypto.createHash('md5').update(JSON.stringify(ItemModel)).digest('hex');
}

async function getSavedHash() {
  try {
    const content = await fs.readFile(VERSION_FILE, 'utf8');
    return JSON.parse(content).hash;
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function checkMigrationNeeded() {
  const current = computeModelHash();
  const saved = await getSavedHash();
  return current !== saved;
}

export async function migrate() {
  const current = computeModelHash();
  const saved = await getSavedHash();

  if (current === saved) {
    console.log('No migration needed — model hash matches.');
    return;
  }

  console.log('Model changed. Running migration...');
  await fs.mkdir(DATA_DIR, { recursive: true });
  const files = await fs.readdir(DATA_DIR);
  const jsonFiles = files.filter((f) => f.endsWith('.json'));

  for (const file of jsonFiles) {
    const filePath = path.join(DATA_DIR, file);
    const content = await fs.readFile(filePath, 'utf8');
    const item = JSON.parse(content);
    const migrated = { ...ItemModel, ...item };
    await writeAtomic(filePath, migrated);
  }

  await writeAtomic(VERSION_FILE, { hash: current });
  console.log(`Migration completed. Updated ${jsonFiles.length} file(s).`);
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  migrate()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
