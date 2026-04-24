import { sharedReposV1, sharedReposV2 } from '#services/github.service';

const schema = {
  description: 'Top 5 repositories sharing most contributors with the given repo',
  tags: ['github'],
  querystring: {
    type: 'object',
    required: ['repo'],
    properties: {
      repo: { type: 'string', pattern: '^[^/]+/[^/]+$' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        repo: { type: 'string' },
        results: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              repo: { type: 'string' },
              sharedContributors: { type: 'integer' },
            },
          },
        },
      },
    },
  },
};

export async function githubV1Routes(fastify) {
  fastify.get('/github/shared-repos', { schema }, async (request, reply) => {
    const token = fastify.config.GITHUB_TOKEN || undefined;
    const results = await sharedReposV1(request.query.repo, token);
    return reply.send({ repo: request.query.repo, results });
  });
}

export async function githubV2Routes(fastify) {
  fastify.get('/github/shared-repos', { schema }, async (request, reply) => {
    const token = fastify.config.GITHUB_TOKEN || undefined;
    const results = await sharedReposV2(request.query.repo, token);
    return reply.send({ repo: request.query.repo, results });
  });
}
