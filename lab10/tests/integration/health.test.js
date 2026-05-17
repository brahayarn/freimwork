import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startApp, cleanState } from './_helpers.js';

describe('GET /health', () => {
  let app;

  beforeAll(async () => {
    app = await startApp();
  });

  afterAll(async () => {
    if (app) {
      await cleanState(app);
      await app.close();
    }
  });

  it('returns ok status', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ok' });
  });

  it('serves OpenAPI docs', async () => {
    const response = await app.inject({ method: 'GET', url: '/docs/json' });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.info.title).toBe('Smart Home API');
    expect(body.paths['/auth/login']).toBeDefined();
    expect(body.paths['/api/v1/items']).toBeDefined();
  });
});
