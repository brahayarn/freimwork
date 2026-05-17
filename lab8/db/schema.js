import { mysqlTable, int, varchar, text } from 'drizzle-orm/mysql-core';

export const items = mysqlTable('items', {
  id: int('id').autoincrement().primaryKey(),
  device: varchar('device', { length: 255 }).notNull(),
  status: varchar('status', { length: 16 }).notNull().default('off'),
  room: varchar('room', { length: 255 }).notNull(),
  description: text('description').notNull().default(''),
  image: varchar('image', { length: 512 }),
});
