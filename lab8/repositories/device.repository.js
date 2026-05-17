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

export function createDeviceRepository(pool) {
  return {
    async findAll(filter = {}) {
      let sql = 'SELECT * FROM items';
      const params = [];
      if (filter.room) {
        sql += ' WHERE LOWER(room) = LOWER(?)';
        params.push(filter.room);
      }
      sql += ' ORDER BY id ASC';
      const [rows] = await pool.execute(sql, params);
      return rows.map(rowToDevice);
    },

    async *iterateAll(filter = {}) {
      const items = await this.findAll(filter);
      for (const item of items) yield item;
    },

    async findById(id) {
      const [rows] = await pool.execute('SELECT * FROM items WHERE id = ?', [Number(id)]);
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
      const [result] = await pool.execute(
        'INSERT INTO items (device, status, room, description, image) VALUES (?, ?, ?, ?, ?)',
        [payload.device, payload.status, payload.room, payload.description, payload.image]
      );
      return { id: result.insertId, ...payload };
    },

    async update(id, data) {
      const existing = await this.findById(id);
      if (!existing) return null;
      const merged = { ...existing, ...data };
      await pool.execute(
        'UPDATE items SET device = ?, status = ?, room = ?, description = ?, image = ? WHERE id = ?',
        [merged.device, merged.status, merged.room, merged.description ?? '', merged.image ?? null, Number(id)]
      );
      return { ...merged, id: Number(id) };
    },

    async remove(id) {
      const [result] = await pool.execute('DELETE FROM items WHERE id = ?', [Number(id)]);
      return result.affectedRows > 0;
    },

    async count() {
      const [rows] = await pool.execute('SELECT COUNT(*) AS total FROM items');
      return rows[0].total;
    },

    async clear() {
      await pool.execute('DELETE FROM items');
      await pool.execute('ALTER TABLE items AUTO_INCREMENT = 1');
    },

    async bulkInsert(items) {
      const created = [];
      for (const item of items) created.push(await this.create(item));
      return created;
    },
  };
}
