import Fastify from 'fastify';
import fastifyEnv from '@fastify/env';
import fastifyHelmet from '@fastify/helmet';
import fastifyCors from '@fastify/cors';
import fastifySensible from '@fastify/sensible';

import { envSchema } from '#config';
import { errorHandler } from '#utils/error-handler';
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

  // 1. Env — першим, fastify.config потрібен усім наступним
  await fastify.register(fastifyEnv, { schema: envSchema });

  // 2. Security headers — для всіх відповідей
  await fastify.register(fastifyHelmet, { global: true });

  // 3. CORS — для всіх відповідей
  await fastify.register(fastifyCors, {
    origin: fastify.config.NODE_ENV === 'production' ? 'https://example.com' : '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });

  // 4. Sensible — методи reply.notFound() тощо мають бути доступні в маршрутах
  await fastify.register(fastifySensible);

  // 5. Error handler — до маршрутів
  fastify.setErrorHandler(errorHandler);

  // 6. Маршрути — останніми
  await fastify.register(healthRoutes);
  await fastify.register(deviceRoutes);

  fastify.addHook('onClose', async (instance) => {
    instance.log.info('Server closed');
  });

  return fastify;
}
