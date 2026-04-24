import { buildApp } from './app.js';
import { createShutdownHandler } from '#utils/shutdown';

const start = async () => {
  const fastify = await buildApp();
  createShutdownHandler(fastify);
  await fastify.listen({ port: Number(fastify.config.PORT), host: fastify.config.HOSTNAME });
};

start();
