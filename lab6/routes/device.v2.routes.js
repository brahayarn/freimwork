import * as deviceService from '#services/device.service';
import { withImageUrl } from '#utils/url.utils';

const getDevicesPaginatedSchema = {
  description: 'List devices with pagination (v2)',
  tags: ['devices-v2'],
  querystring: {
    type: 'object',
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
      room: { type: 'string', minLength: 1 },
    },
    additionalProperties: false,
  },
  response: {
    200: {
      type: 'object',
      properties: {
        data: { type: 'array', items: { $ref: 'Device#' } },
        meta: {
          type: 'object',
          properties: {
            total: { type: 'integer' },
            page: { type: 'integer' },
            limit: { type: 'integer' },
            totalPages: { type: 'integer' },
          },
        },
      },
    },
  },
};

export async function deviceV2Routes(fastify) {
  fastify.get('/items', { schema: getDevicesPaginatedSchema }, async (request, reply) => {
    const page = request.query.page ?? 1;
    const limit = request.query.limit ?? 10;
    const all = await deviceService.getDevices(request.query.room || null);
    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const pageItems = all.slice(start, start + limit).map((item) => withImageUrl(request, item));
    return reply.send({
      data: pageItems,
      meta: { total, page, limit, totalPages },
    });
  });
}
