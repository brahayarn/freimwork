import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { startApp, cleanState, registerAndLogin } from './_helpers.js';

describe('Devices API v1 (JWT-protected mutations)', () => {
  let app;
  let accessToken;

  beforeAll(async () => {
    app = await startApp();
  });

  beforeEach(async () => {
    await cleanState(app);
    ({ accessToken } = await registerAndLogin(app));
  });

  afterAll(async () => {
    if (app) {
      await cleanState(app);
      await app.close();
    }
  });

  describe('GET /api/v1/items', () => {
    it('returns empty list initially (public)', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/items' });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ count: 0, items: [] });
    });

    it('filters by room', async () => {
      await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { device: 'Lamp', room: 'Kitchen' },
      });
      await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { device: 'Plug', room: 'Bedroom' },
      });

      const res = await app.inject({
        method: 'GET',
        url: '/api/v1/items?room=Kitchen',
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.count).toBe(1);
      expect(body.items[0].room).toBe('Kitchen');
    });
  });

  describe('POST /api/v1/items', () => {
    it('returns 401 without token', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        payload: { device: 'Lamp', room: 'Kitchen' },
      });
      expect(res.statusCode).toBe(401);
    });

    it('creates a device with a valid token', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { device: 'Lamp', room: 'Kitchen', status: 'on' },
      });
      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.device).toMatchObject({ id: 1, device: 'Lamp', room: 'Kitchen', status: 'on' });
    });

    it('returns 400 on missing required fields', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { device: 'Lamp' },
      });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/v1/items/:id', () => {
    it('returns 200 with device payload', async () => {
      const created = await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { device: 'Lock', room: 'Entrance' },
      });
      const { id } = created.json().device;

      const res = await app.inject({ method: 'GET', url: `/api/v1/items/${id}` });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ id, device: 'Lock', room: 'Entrance' });
    });

    it('returns 404 for unknown id', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/items/9999' });
      expect(res.statusCode).toBe(404);
    });
  });

  describe('PATCH /api/v1/items/:id', () => {
    it('updates fields on existing device with token', async () => {
      const created = await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { device: 'Lamp', room: 'Kitchen', status: 'on' },
      });
      const { id } = created.json().device;

      const res = await app.inject({
        method: 'PATCH',
        url: `/api/v1/items/${id}`,
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { status: 'off' },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().device.status).toBe('off');
    });

    it('returns 401 without token', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/items/1',
        payload: { status: 'off' },
      });
      expect(res.statusCode).toBe(401);
    });

    it('returns 404 when updating unknown id (authenticated)', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/api/v1/items/9999',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { status: 'off' },
      });
      expect(res.statusCode).toBe(404);
    });
  });

  describe('DELETE /api/v1/items/:id', () => {
    it('deletes existing device with token', async () => {
      const created = await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { device: 'Lamp', room: 'Kitchen' },
      });
      const { id } = created.json().device;

      const res = await app.inject({
        method: 'DELETE',
        url: `/api/v1/items/${id}`,
        headers: { authorization: `Bearer ${accessToken}` },
      });
      expect(res.statusCode).toBe(200);

      const gone = await app.inject({ method: 'GET', url: `/api/v1/items/${id}` });
      expect(gone.statusCode).toBe(404);
    });

    it('returns 401 without token', async () => {
      const res = await app.inject({ method: 'DELETE', url: '/api/v1/items/1' });
      expect(res.statusCode).toBe(401);
    });
  });

  describe('NDJSON stream + CSV export (public reads)', () => {
    beforeEach(async () => {
      await app.inject({
        method: 'POST',
        url: '/api/v1/items',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { device: 'Lamp', room: 'Kitchen', status: 'on' },
      });
    });

    it('GET /api/v1/items/stream returns NDJSON', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/items/stream' });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toMatch(/application\/x-ndjson/);
      const lines = res.payload.trim().split('\n');
      expect(JSON.parse(lines[0])).toMatchObject({ device: 'Lamp' });
    });

    it('GET /api/v1/items/export returns CSV', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/items/export' });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toMatch(/text\/csv/);
      expect(res.payload).toContain('id,device,status,room');
      expect(res.payload).toContain('Lamp');
    });
  });
});
