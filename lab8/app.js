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

import { envSchema } from '#config';
import { errorHandler } from '#utils/error-handler';
import { backupItems } from '#utils/fs.utils';
import mysqlPlugin from '#db/mysql';
import { checkSchemaMigration } from '#db/migrate';
import { createDeviceRepository } from '#repositories/device.repository';
import { createDeviceService } from '#services/device.service';
import { healthRoutes } from '#routes/health.routes';
import { deviceRoutes } from '#routes/device.routes';
import { deviceResponseSchema } from '#schemas/device.schema';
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
  });
  await fastify.register(fastifySensible);
  await fastify.register(fastifyMultipart, {
    limits: { fileSize: 5 * 1024 * 1024 },
  });
  await fastify.register(fastifyRateLimit, {
    global: true,
    max: 100,
    timeWindow: '1 minute',
  });

  await fastify.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'Smart Home API',
        description: 'Lab 8 — MySQL (mysql2)',
        version: '3.0.0',
      },
      servers: [{ url: `http://${fastify.config.HOSTNAME}:${fastify.config.PORT}` }],
      tags: [
        { name: 'devices', description: 'Devices v1' },
        { name: 'devices-v2', description: 'Devices v2 (paginated)' },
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

  await checkSchemaMigration(fastify.mysql, fastify.log);

  const deviceRepo = createDeviceRepository(fastify.mysql);
  const deviceService = createDeviceService(deviceRepo);
  fastify.decorate('deviceRepo', deviceRepo);
  fastify.decorate('deviceService', deviceService);

  await backupItems(deviceRepo.iterateAll(), fastify.log);

  fastify.addSchema(deviceResponseSchema);

  await fastify.register(healthRoutes);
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
