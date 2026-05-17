import { REDIS_KEYS, REDIS_TTL } from '#constants';

export function createItemsCacheService({ redis }) {
  return {
    async get({ page, limit, room }) {
      const key = REDIS_KEYS.itemsV2(page, limit, room);
      const cached = await redis.get(key);
      return cached ? JSON.parse(cached) : null;
    },

    async set({ page, limit, room }, payload) {
      const key = REDIS_KEYS.itemsV2(page, limit, room);
      await redis.set(key, JSON.stringify(payload), 'EX', REDIS_TTL.itemsV2);
    },

    async invalidate() {
      const stream = redis.scanStream({ match: REDIS_KEYS.itemsV2Pattern, count: 100 });
      const pipeline = redis.pipeline();
      let count = 0;
      for await (const keys of stream) {
        for (const key of keys) {
          pipeline.del(key);
          count++;
        }
      }
      if (count > 0) await pipeline.exec();
      return count;
    },
  };
}
