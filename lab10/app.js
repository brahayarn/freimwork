import fs from 'fs/promises';
import path from 'path';
import Fastify from 'fastify';
import fastifyEnv from '@fastify/env';
import fastifyHelmet from '@fastify/helmet';
import fastifyCors from '@fastify/cors';
import fastifySensible from '@fastify/sensible';
import fastifyMultipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import fastifyWebsocket from '@fastify/websocket';
import fastifyCookie from '@fastify/cookie';
import fastifyJwt from '@fastify/jwt';

import { envSchema } from '#config';
import { errorHandler } from '#utils/error-handler';
import { backupItems } from '#utils/fs.utils';
import mysqlPlugin from '#db/mysql';
import drizzlePlugin from '#db/drizzle';
import redisPlugin from '#db/redis';
import { createDeviceRepository } from '#repositories/device.repository';
import { createUserRepository } from '#repositories/user.repository';
import { createDeviceService } from '#services/device.service';
import { createReferenceService } from '#services/reference.service';
import { createItemsCacheService } from '#services/items-cache.service';
import { createAuthService } from '#services/auth.service';
import { REDIS_KEYS } from '#constants';
import { healthRoutes } from '#routes/health.routes';
import { deviceRoutes } from '#routes/device.routes';
import { authRoutes } from '#routes/auth.routes';
import { deviceResponseSchema } from '#schemas/device.schema';
import { userResponseSchema } from '#schemas/auth.schema';
import { deviceV2Routes } from '#routes/device.v2.routes';
import { githubV1Routes, githubV2Routes } from '#routes/github.routes';
import { wsRoutes } from '#routes/ws.routes';

export async function buildApp() {
  // eslint-disable-next-line no-restricted-syntax
  const isDev = process.env.NODE_ENV !== 'production';

  const fastify = Fastify({
    logger: {
      level: isDev ? 'info' : 'error',
      transport: isDev ? { target: 'pino-pretty' } : undefined,
    },
  });

  await fastify.register(fastifyEnv, { schema: envSchema });
  await fastify.register(fastifyHelmet, { global: true, contentSecurityPolicy: false });
  await fastify.register(fastifyCors, {
    origin: fastify.config.NODE_ENV === 'production' ? 'https://example.com' : '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
  });
  await fastify.register(fastifySensible);
  await fastify.register(fastifyMultipart, {
    limits: { fileSize: 5 * 1024 * 1024 },
  });

  await fastify.register(redisPlugin);

  await fastify.register(fastifyCookie);

  await fastify.register(fastifyJwt, {
    secret: fastify.config.JWT_SECRET,
    trusted: async (_request, decodedToken) => {
      if (!decodedToken.jti) return true;
      const blacklisted = await fastify.redis.get(REDIS_KEYS.blacklist(decodedToken.jti));
      return !blacklisted;
    },
  });

  await fastify.register(fastifyRateLimit, {
    global: true,
    max: 100,
    timeWindow: '1 minute',
    redis: fastify.redis,
  });

  await fastify.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'Smart Home API',
        description: 'Lab 9 — JWT auth (access + refresh, Redis blacklist)',
        version: '4.0.0',
      },
      servers: [{ url: `http://${fastify.config.HOSTNAME}:${fastify.config.PORT}` }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Send as: Authorization: Bearer <access-token>',
          },
        },
      },
      tags: [
        { name: 'auth', description: 'Authentication (JWT)' },
        { name: 'devices', description: 'Devices v1' },
        { name: 'devices-v2', description: 'Devices v2 (paginated, cached)' },
        { name: 'github', description: 'GitHub analytics' },
        { name: 'health', description: 'Health checks' },
      ],
    },
  });
  await fastify.register(fastifySwaggerUi, { routePrefix: '/docs' });
  await fastify.register(fastifyWebsocket);

  const uploadsDir = path.join(process.cwd(), 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });
  await fastify.register(fastifyStatic, {
    root: uploadsDir,
    prefix: '/uploads/',
  });

  fastify.setErrorHandler(errorHandler);

  await fastify.register(mysqlPlugin);
  await fastify.register(drizzlePlugin);

  const deviceRepo = createDeviceRepository(fastify.drizzle);
  const userRepo = createUserRepository(fastify.drizzle);
  const itemsCache = createItemsCacheService({ redis: fastify.redis });
  const deviceService = createDeviceService(deviceRepo, { itemsCache });
  const referenceService = createReferenceService({ redis: fastify.redis });
  const authService = createAuthService(userRepo);

  fastify.decorate('deviceRepo', deviceRepo);
  fastify.decorate('userRepo', userRepo);
  fastify.decorate('itemsCache', itemsCache);
  fastify.decorate('deviceService', deviceService);
  fastify.decorate('referenceService', referenceService);
  fastify.decorate('authService', authService);

  fastify.decorate('authenticate', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.unauthorized(err.message || 'Invalid or expired token');
    }
  });

  if (fastify.config.NODE_ENV !== 'test') {
    await backupItems(deviceRepo.iterateAll(), fastify.log);
  }

  fastify.addSchema(deviceResponseSchema);
  fastify.addSchema(userResponseSchema);

  await fastify.register(healthRoutes);
  await fastify.register(authRoutes, { prefix: '/auth' });
  await fastify.register(deviceRoutes, { prefix: '/api/v1' });
  await fastify.register(wsRoutes);
  await fastify.register(githubV1Routes, { prefix: '/api/v1' });
  await fastify.register(deviceV2Routes, { prefix: '/api/v2' });
  await fastify.register(githubV2Routes, { prefix: '/api/v2' });

  fastify.addHook('onClose', async (instance) => {
    instance.log.info('Server closed');
  });

  return fastify;
}
