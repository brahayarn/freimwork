import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { startApp, cleanState } from './_helpers.js';

describe('Auth flow (JWT)', () => {
  let app;

  beforeAll(async () => {
    app = await startApp();
  });

  beforeEach(async () => {
    await cleanState(app);
  });

  afterAll(async () => {
    if (app) {
      await cleanState(app);
      await app.close();
    }
  });

  describe('POST /auth/register', () => {
    it('creates a user and returns 201 without password', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'a@b.com', password: 'password123' },
      });
      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.user).toEqual({ id: 1, email: 'a@b.com' });
      expect(body.user.password).toBeUndefined();
    });

    it('rejects duplicate email with 409', async () => {
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'dup@b.com', password: 'password123' },
      });
      const res = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'dup@b.com', password: 'password123' },
      });
      expect(res.statusCode).toBe(409);
    });

    it('rejects invalid email format with 400', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'not-an-email', password: 'password123' },
      });
      expect(res.statusCode).toBe(400);
    });

    it('rejects short password with 400', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'a@b.com', password: 'short' },
      });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'a@b.com', password: 'password123' },
      });
    });

    it('returns access token + refresh cookie on success', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'a@b.com', password: 'password123' },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(typeof body.accessToken).toBe('string');
      expect(body.user.email).toBe('a@b.com');

      const cookie = res.cookies.find((c) => c.name === 'refreshToken');
      expect(cookie).toBeDefined();
      expect(cookie.httpOnly).toBe(true);
      expect(cookie.path).toBe('/auth');
    });

    it('returns 401 on wrong password', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'a@b.com', password: 'wrong-password' },
      });
      expect(res.statusCode).toBe(401);
    });

    it('returns 401 on unknown email', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'nobody@b.com', password: 'password123' },
      });
      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /auth/me', () => {
    it('returns user when access token valid', async () => {
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'a@b.com', password: 'password123' },
      });
      const login = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'a@b.com', password: 'password123' },
      });
      const { accessToken } = login.json();

      const res = await app.inject({
        method: 'GET',
        url: '/auth/me',
        headers: { authorization: `Bearer ${accessToken}` },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ id: 1, email: 'a@b.com' });
    });

    it('returns 401 without token', async () => {
      const res = await app.inject({ method: 'GET', url: '/auth/me' });
      expect(res.statusCode).toBe(401);
    });

    it('returns 401 with malformed token', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/auth/me',
        headers: { authorization: 'Bearer not-a-jwt' },
      });
      expect(res.statusCode).toBe(401);
    });
  });

  describe('POST /auth/refresh', () => {
    it('issues a new access token when refresh cookie valid', async () => {
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'a@b.com', password: 'password123' },
      });
      const login = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'a@b.com', password: 'password123' },
      });
      const refreshCookie = login.cookies.find((c) => c.name === 'refreshToken');

      const res = await app.inject({
        method: 'POST',
        url: '/auth/refresh',
        cookies: { refreshToken: refreshCookie.value },
      });
      expect(res.statusCode).toBe(200);
      expect(typeof res.json().accessToken).toBe('string');
    });

    it('returns 401 without refresh cookie', async () => {
      const res = await app.inject({ method: 'POST', url: '/auth/refresh' });
      expect(res.statusCode).toBe(401);
    });

    it('returns 401 with invalid refresh cookie', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/auth/refresh',
        cookies: { refreshToken: 'totally-not-a-jwt' },
      });
      expect(res.statusCode).toBe(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('blacklists the access token (subsequent calls rejected)', async () => {
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: { email: 'a@b.com', password: 'password123' },
      });
      const login = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: 'a@b.com', password: 'password123' },
      });
      const { accessToken } = login.json();

      const logout = await app.inject({
        method: 'POST',
        url: '/auth/logout',
        headers: { authorization: `Bearer ${accessToken}` },
      });
      expect(logout.statusCode).toBe(204);

      const blacklisted = await app.inject({
        method: 'GET',
        url: '/auth/me',
        headers: { authorization: `Bearer ${accessToken}` },
      });
      expect(blacklisted.statusCode).toBe(401);

      const keys = await app.redis.keys('blacklist:*');
      expect(keys.length).toBeGreaterThan(0);
    });
  });
});
