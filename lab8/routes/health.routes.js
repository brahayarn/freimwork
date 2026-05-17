import { healthSchema, healthDetailsSchema } from '#schemas/health.schema';

const START_TIME = Date.now();

export async function healthRoutes(fastify) {
  fastify.get('/health', { schema: healthSchema }, async (_request, reply) => {
    return reply.send({ status: 'ok' });
  });

  fastify.get(
    '/health/details',
    {
      schema: healthDetailsSchema,
      onRequest: async (request, reply) => {
        const apiKey = request.headers['x-api-key'];
        if (apiKey !== fastify.config.ADMIN_API_KEY) {
          throw reply.unauthorized('Invalid or missing x-api-key header');
        }
      },
    },
    async (_request, reply) => {
      return reply.send({
        pid: process.pid,
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        startTime: START_TIME,
      });
    }
  );
}
