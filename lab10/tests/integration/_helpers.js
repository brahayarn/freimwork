import { buildApp } from '../../app.js';

export async function startApp() {
  const app = await buildApp();
  await app.ready();
  return app;
}

export async function cleanState(app) {
  await app.mysql.execute('DELETE FROM items');
  await app.mysql.execute('ALTER TABLE items AUTO_INCREMENT = 1');
  await app.mysql.execute('DELETE FROM users');
  await app.mysql.execute('ALTER TABLE users AUTO_INCREMENT = 1');
  await app.redis.flushdb();
}

export async function registerAndLogin(app, email = 'test@example.com', password = 'password123') {
  await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email, password },
  });
  const loginRes = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password },
  });
  const body = loginRes.json();
  const refreshCookie = loginRes.cookies.find((c) => c.name === 'refreshToken');
  return { accessToken: body.accessToken, refreshToken: refreshCookie?.value, user: body.user };
}
