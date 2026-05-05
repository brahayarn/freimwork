import fs from 'fs/promises';
import path from 'path';
import { ItemModel } from '#models/item.model';
import { writeAtomic } from '#utils/fs.utils';

const DATA_DIR = path.join(process.cwd(), 'data', 'items');

export async function findAll() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const files = await fs.readdir(DATA_DIR);
  const items = await Promise.all(
    files
      .filter((f) => f.endsWith('.json'))
      .map(async (file) => {
        const content = await fs.readFile(path.join(DATA_DIR, file), 'utf8');
        return JSON.parse(content);
      })
  );
  return items.sort((a, b) => a.id - b.id);
}

export async function* iterateAll() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const files = (await fs.readdir(DATA_DIR))
    .filter((f) => f.endsWith('.json'))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  for (const file of files) {
    const content = await fs.readFile(path.join(DATA_DIR, file), 'utf8');
    yield JSON.parse(content);
  }
}

export async function findById(id) {
  try {
    const content = await fs.readFile(path.join(DATA_DIR, `${id}.json`), 'utf8');
    return JSON.parse(content);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function create(data) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const files = await fs.readdir(DATA_DIR);
  const ids = files
    .filter((f) => f.endsWith('.json'))
    .map((f) => parseInt(f, 10))
    .filter((n) => !isNaN(n));
  const nextId = ids.length > 0 ? Math.max(...ids) + 1 : 1;

  const newItem = {
    ...ItemModel,
    ...data,
    id: nextId,
    device: data.device?.trim() ?? ItemModel.device,
    room: data.room?.trim() ?? ItemModel.room,
  };

  await writeAtomic(path.join(DATA_DIR, `${nextId}.json`), newItem);
  return newItem;
}

export async function update(id, data) {
  const existing = await findById(id);
  if (!existing) return null;
  const updated = { ...existing, ...data, id: existing.id };
  await writeAtomic(path.join(DATA_DIR, `${id}.json`), updated);
  return updated;
}

export async function remove(id) {
  try {
    await fs.unlink(path.join(DATA_DIR, `${id}.json`));
    return true;
  } catch (err) {
    if (err.code === 'ENOENT') return false;
    throw err;
  }
}
