import { eq } from 'drizzle-orm';
import { users } from '#db/schema';

export function createUserRepository(db) {
  return {
    async findByEmail(email) {
      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      return rows[0] ?? null;
    },

    async findById(id) {
      const rows = await db.select().from(users).where(eq(users.id, Number(id))).limit(1);
      return rows[0] ?? null;
    },

    async create({ email, password }) {
      const [result] = await db.insert(users).values({ email, password });
      return { id: result.insertId, email };
    },
  };
}
