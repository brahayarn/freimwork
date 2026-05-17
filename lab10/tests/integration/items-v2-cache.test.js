import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { startApp, cleanState, registerAndLogin } from './_helpers.js';

describe('GET /api/v2/items (Redis cache)', () => {
  let app;
  let accessToken;

  beforeAll(async () => {
    app = await startApp();
  });

  beforeEach(async () => {
    await cleanState(app);
    ({ accessToken } = await registerAndLogin(app));

    for (const payload of [
      { device: 'Lamp', room: 'Kitchen', status: 'on' },
      { device: 'Thermostat', room: 'Living Room', status: 'off' },
      { device: 'Lock', room: 'Entrance', status: 'on' },
    ]) {
      await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload,
      });
    }
    // Mutations invalidate the cache; force a clean slate.
    await app.redis.flushdb();
  });

  afterAll(async () => {
    if (app) {
      await cleanState(app);
      await app.close();
    }
  });

  it('first request is a cache miss (cached:false)', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v2/items?page=1&limit=2' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.meta).toMatchObject({ total: 3, page: 1, limit: 2, cached: false });
    expect(body.data).toHaveLength(2);

    const keys = await app.redis.keys('items:v2:*');
    expect(keys).toContain('items:v2:all:1:2');
  });

  it('second request is a cache hit (cached:true)', async () => {
    await app.inject({ method: 'GET', url: '/api/v2/items?page=1&limit=2' });
    const res = await app.inject({ method: 'GET', url: '/api/v2/items?page=1&limit=2' });
    expect(res.statusCode).toBe(200);
    expect(res.json().meta.cached).toBe(true);
  });

  it('POST /api/v1/items invalidates the cache', async () => {
    await app.inject({ method: 'GET', url: '/api/v2/items?page=1&limit=2' });
    expect(await app.redis.keys('items:v2:*')).not.toHaveLength(0);

    await app.inject({
      method: 'POST',
      url: '/api/v1/items',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { device: 'Plug', room: 'Bedroom' },
    });

    expect(await app.redis.keys('items:v2:*')).toHaveLength(0);

    const res = await app.inject({ method: 'GET', url: '/api/v2/items?page=1&limit=2' });
    expect(res.json().meta.cached).toBe(false);
    expect(res.json().meta.total).toBe(4);
  });

  it('different pagination params yield different cache keys', async () => {
    await app.inject({ method: 'GET', url: '/api/v2/items?page=1&limit=2' });
    await app.inject({ method: 'GET', url: '/api/v2/items?page=2&limit=2' });
    const keys = (await app.redis.keys('items:v2:*')).sort();
    expect(keys).toEqual(['items:v2:all:1:2', 'items:v2:all:2:2']);
  });
});
