import { randomUUID } from 'node:crypto';
import { REDIS_KEYS, REDIS_TTL, TOKEN_TTL } from '#constants';
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
} from '#schemas/auth.schema';

const REFRESH_COOKIE = 'refreshToken';

function refreshCookieOptions(fastify) {
  return {
    httpOnly: true,
    secure: fastify.config.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/auth',
    maxAge: REDIS_TTL.refreshToken,
  };
}

async function issueTokens(fastify, reply, user) {
  const jti = randomUUID();
  const accessToken = await reply.jwtSign(
    { sub: user.id, email: user.email, jti },
    { expiresIn: TOKEN_TTL.access }
  );
  const refreshToken = await reply.jwtSign(
    { sub: user.id, type: 'refresh' },
    { expiresIn: TOKEN_TTL.refresh }
  );
  await fastify.redis.set(
    REDIS_KEYS.refreshToken(user.id),
    refreshToken,
    'EX',
    REDIS_TTL.refreshToken
  );
  return { accessToken, refreshToken };
}

export async function authRoutes(fastify) {
  fastify.post('/register', { schema: registerSchema }, async (request, reply) => {
    try {
      const user = await fastify.authService.register(request.body);
      return reply.code(201).send({ message: 'Registered', user });
    } catch (err) {
      if (err.statusCode === 409) throw reply.conflict(err.message);
      throw err;
    }
  });

  fastify.post('/login', { schema: loginSchema }, async (request, reply) => {
    const user = await fastify.authService.verifyCredentials(request.body);
    if (!user) throw reply.unauthorized('Invalid email or password');

    const { accessToken, refreshToken } = await issueTokens(fastify, reply, user);
    reply.setCookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions(fastify));
    return reply.send({ message: 'Logged in', accessToken, user });
  });

  fastify.post('/refresh', { schema: refreshSchema }, async (request, reply) => {
    const cookie = request.cookies?.[REFRESH_COOKIE];
    if (!cookie) throw reply.unauthorized('No refresh token');

    let decoded;
    try {
      decoded = await fastify.jwt.verify(cookie);
    } catch {
      throw reply.unauthorized('Invalid refresh token');
    }
    if (decoded.type !== 'refresh') throw reply.unauthorized('Wrong token type');

    const stored = await fastify.redis.get(REDIS_KEYS.refreshToken(decoded.sub));
    if (!stored || stored !== cookie) throw reply.unauthorized('Refresh token revoked');

    const user = await fastify.authService.getUserById(decoded.sub);
    if (!user) throw reply.unauthorized('User not found');

    const { accessToken, refreshToken } = await issueTokens(fastify, reply, user);
    reply.setCookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions(fastify));
    return reply.send({ accessToken });
  });

  fastify.post(
    '/logout',
    { schema: logoutSchema, onRequest: [fastify.authenticate] },
    async (request, reply) => {
      const { jti, exp, sub } = request.user;
      const now = Math.floor(Date.now() / 1000);
      if (jti && exp > now) {
        await fastify.redis.set(REDIS_KEYS.blacklist(jti), '1', 'EX', exp - now);
      }
      if (sub) await fastify.redis.del(REDIS_KEYS.refreshToken(sub));
      reply.clearCookie(REFRESH_COOKIE, { path: '/auth' });
      return reply.code(204).send();
    }
  );

  fastify.get(
    '/me',
    {
      schema: {
        tags: ['auth'],
        description: 'Return the currently authenticated user.',
        security: [{ bearerAuth: [] }],
        response: { 200: { $ref: 'AuthUser#' } },
      },
      onRequest: [fastify.authenticate],
    },
    async (request) => {
      return fastify.authService.getUserById(request.user.sub);
    }
  );
}
