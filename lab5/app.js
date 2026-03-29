import fs from 'fs/promises';
import path from 'path';
import Fastify from 'fastify';
import fastifyEnv from '@fastify/env';
import fastifyHelmet from '@fastify/helmet';
import fastifyCors from '@fastify/cors';
import fastifySensible from '@fastify/sensible';
import fastifyMultipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';

import { envSchema } from '#config';
import { errorHandler } from '#utils/error-handler';
import { backupItems } from '#utils/fs.utils';
import { checkMigrationNeeded } from '#migrations/migrate';
import { healthRoutes } from '#routes/health.routes';
import { deviceRoutes } from '#routes/device.routes';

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
  await fastify.register(fastifyHelmet, { global: true });
  await fastify.register(fastifyCors, {
    origin: fastify.config.NODE_ENV === 'production' ? 'https://example.com' : '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });
  await fastify.register(fastifySensible);
  await fastify.register(fastifyMultipart, {
    limits: { fileSize: 5 * 1024 * 1024 },
  });

  const uploadsDir = path.join(process.cwd(), 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });
  await fastify.register(fastifyStatic, {
    root: uploadsDir,
    prefix: '/uploads/',
  });

  fastify.setErrorHandler(errorHandler);

  const needsMigration = await checkMigrationNeeded();
  if (needsMigration) {
    fastify.log.warn('Data schema changed. Run "npm run migrate" to update existing files.');
  }

  await backupItems(fastify.log);

  await fastify.register(healthRoutes);
  await fastify.register(deviceRoutes);

  fastify.addHook('onClose', async (instance) => {
    instance.log.info('Server closed');
  });

  return fastify;
}
