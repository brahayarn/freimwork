export function createShutdownHandler(fastify) {
  async function gracefulShutdown(signal) {
    fastify.log.info(`Received signal: ${signal}. Starting graceful shutdown...`);
    setTimeout(() => {
      fastify.log.error('Timeout: forced exit after 10s');
      process.exit(1);
    }, 10_000).unref();
    await fastify.close();
    process.exit(0);
  }

  process.on('uncaughtException', (err) => {
    fastify.log.error({ err }, 'uncaughtException');
    gracefulShutdown('uncaughtException');
  });

  process.on('unhandledRejection', (reason) => {
    const msg = reason instanceof Error ? reason.message : String(reason);
    fastify.log.error({ msg }, 'unhandledRejection');
    gracefulShutdown('unhandledRejection');
  });

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}
