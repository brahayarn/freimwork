export function errorHandler(error, request, reply) {
  request.log.error({ err: error }, `${request.method} ${request.url} failed`);
  const statusCode = error.statusCode ?? 500;
  reply.status(statusCode).send({
    statusCode,
    error: error.name,
    message: error.message,
  });
}
