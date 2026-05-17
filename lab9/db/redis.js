import fp from 'fastify-plugin';
import fastifyRedis from '@fastify/redis';

async function redisPlugin(fastify) {
  await fastify.register(fastifyRedis, {
    host: fastify.config.REDIS_HOST,
    port: Number(fastify.config.REDIS_PORT),
    closeClient: true,
  });

  try {
    await fastify.redis.ping();
    fastify.log.info(
      `Redis connected: ${fastify.config.REDIS_HOST}:${fastify.config.REDIS_PORT}`
    );
  } catch (err) {
    fastify.log.error({ err }, 'Redis connection error');
    process.exit(1);
  }
}

export default fp(redisPlugin, { name: 'redis-plugin' });
