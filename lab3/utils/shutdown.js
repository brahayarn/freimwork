'use strict';

function createShutdownHandler(server) {
  function gracefulShutdown(signal) {
    process.stdout.write(`\nОтримано сигнал ${signal}. Починаємо graceful shutdown...\n`);

    const timeout = setTimeout(() => {
      process.stderr.write('Timeout: сервер не закрився за 10 секунд. Примусове завершення.\n');
      process.exit(1);
    }, 10_000);

    server.close((err) => {
      clearTimeout(timeout);
      if (err) {
        process.stderr.write(`Помилка при закритті сервера: ${err.message}\n`);
        process.exit(1);
      }
      process.stdout.write('Сервер успішно закрито.\n');
      process.exit(0);
    });
  }

  process.on('uncaughtException', (err) => {
    process.stderr.write(
      `${new Date().toISOString()} | ERROR | uncaughtException | ${err.message}\n`
    );
    gracefulShutdown('uncaughtException');
  });

  process.on('unhandledRejection', (reason) => {
    const msg = reason instanceof Error ? reason.message : String(reason);
    process.stderr.write(`${new Date().toISOString()} | ERROR | unhandledRejection | ${msg}\n`);
    gracefulShutdown('unhandledRejection');
  });

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

module.exports = { createShutdownHandler };
