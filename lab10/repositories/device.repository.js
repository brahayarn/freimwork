import { eq, sql } from 'drizzle-orm';
import { items } from '#db/schema';

function rowToDevice(row) {
  if (!row) return null;
  return {
    id: row.id,
    device: row.device,
    status: row.status,
    room: row.room,
    description: row.description ?? '',
    image: row.image ?? null,
  };
}

export function createDeviceRepository(db) {
  return {
    async findAll(filter = {}) {
      const query = db.select().from(items);
      const rows = filter.room
        ? await query.where(sql`LOWER(${items.room}) = LOWER(${filter.room})`).orderBy(items.id)
        : await query.orderBy(items.id);
      return rows.map(rowToDevice);
    },

    async *iterateAll(filter = {}) {
      const all = await this.findAll(filter);
      for (const item of all) yield item;
    },

    async findById(id) {
      const rows = await db.select().from(items).where(eq(items.id, Number(id))).limit(1);
      return rows.length ? rowToDevice(rows[0]) : null;
    },

    async create(data) {
      const payload = {
        device: data.device?.trim(),
        status: data.status ?? 'off',
        room: data.room?.trim(),
        description: data.description ?? '',
        image: data.image ?? null,
      };
      const [result] = await db.insert(items).values(payload);
      return { id: result.insertId, ...payload };
    },

    async update(id, data) {
      const existing = await this.findById(id);
      if (!existing) return null;
      const merged = { ...existing, ...data };
      await db
        .update(items)
        .set({
          device: merged.device,
          status: merged.status,
          room: merged.room,
          description: merged.description ?? '',
          image: merged.image ?? null,
        })
        .where(eq(items.id, Number(id)));
      return { ...merged, id: Number(id) };
    },

    async remove(id) {
      const [result] = await db.delete(items).where(eq(items.id, Number(id)));
      return result.affectedRows > 0;
    },

    async count() {
      const [{ total }] = await db.select({ total: sql`COUNT(*)`.mapWith(Number) }).from(items);
      return total;
    },

    async clear() {
      await db.delete(items);
      await db.execute(sql`ALTER TABLE items AUTO_INCREMENT = 1`);
    },

    async bulkInsert(list) {
      const created = [];
      for (const item of list) created.push(await this.create(item));
      return created;
    },
  };
}
