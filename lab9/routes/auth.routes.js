import { registerSchema, loginSchema, logoutSchema } from '#schemas/auth.schema';

export async function authRoutes(fastify) {
  fastify.post('/register', { schema: registerSchema }, async (request, reply) => {
    try {
      const user = await fastify.authService.register(request.body);
      return reply.code(201).send({ message: 'Registered', user });
    } catch (err) {
      if (err.statusCode === 409) throw reply.conflict(err.message);
      throw err;
    }
  });

  fastify.post('/login', { schema: loginSchema }, async (request, reply) => {
    const user = await fastify.authService.verifyCredentials(request.body);
    if (!user) throw reply.unauthorized('Invalid email or password');

    request.session.userId = user.id;
    request.session.email = user.email;

    return reply.send({ message: 'Logged in', user });
  });

  fastify.post(
    '/logout',
    { schema: logoutSchema, onRequest: [fastify.authenticate] },
    async (request, reply) => {
      await request.session.destroy();
      return reply.code(204).send();
    }
  );

  fastify.get(
    '/me',
    {
      schema: {
        tags: ['auth'],
        description: 'Return the currently authenticated user.',
        response: { 200: { $ref: 'AuthUser#' } },
      },
      onRequest: [fastify.authenticate],
    },
    async (request) => {
      return fastify.authService.getUserById(request.session.userId);
    }
  );
}
