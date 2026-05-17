import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createItemsCacheService } from '#services/items-cache.service';

function makeMockRedis(stored = {}) {
  const pipelineCalls = [];
  return {
    stored,
    get: vi.fn(async (key) => (key in stored ? stored[key] : null)),
    set: vi.fn(async (key, value, _ex, _ttl) => {
      stored[key] = value;
      return 'OK';
    }),
    scanStream: vi.fn(({ match }) => {
      const matched = Object.keys(stored).filter((k) =>
        new RegExp('^' + match.replace('*', '.*') + '$').test(k)
      );
      return (async function* () {
        if (matched.length) yield matched;
      })();
    }),
    pipeline: vi.fn(() => ({
      del: vi.fn(function (key) {
        pipelineCalls.push(key);
        return this;
      }),
      exec: vi.fn(async () => {
        for (const key of pipelineCalls) delete stored[key];
        return pipelineCalls.map(() => [null, 1]);
      }),
    })),
    pipelineCalls,
  };
}

describe('createItemsCacheService', () => {
  let redis;
  let cache;

  beforeEach(() => {
    redis = makeMockRedis();
    cache = createItemsCacheService({ redis });
  });

  it('get() returns null when key missing', async () => {
    const value = await cache.get({ page: 1, limit: 10, room: null });
    expect(value).toBeNull();
    expect(redis.get).toHaveBeenCalledWith('items:v2:all:1:10');
  });

  it('set() stores JSON payload with TTL', async () => {
    const payload = { data: [], meta: { total: 0 } };
    await cache.set({ page: 1, limit: 10, room: null }, payload);
    expect(redis.set).toHaveBeenCalledWith(
      'items:v2:all:1:10',
      JSON.stringify(payload),
      'EX',
      86400
    );
  });

  it('get() returns parsed payload after set()', async () => {
    const payload = { data: [{ id: 1 }], meta: { total: 1 } };
    await cache.set({ page: 1, limit: 5, room: 'Kitchen' }, payload);
    const fetched = await cache.get({ page: 1, limit: 5, room: 'Kitchen' });
    expect(fetched).toEqual(payload);
  });

  it('invalidate() deletes all items:v2:* keys via SCAN + pipeline', async () => {
    await cache.set({ page: 1, limit: 10, room: null }, { x: 1 });
    await cache.set({ page: 2, limit: 10, room: 'Bedroom' }, { x: 2 });
    redis.stored['other:key'] = 'keep-me';

    const removed = await cache.invalidate();
    expect(removed).toBe(2);
    expect(Object.keys(redis.stored)).toEqual(['other:key']);
  });

  it('invalidate() is a no-op when no matching keys', async () => {
    const removed = await cache.invalidate();
    expect(removed).toBe(0);
  });
});
