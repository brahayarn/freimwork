import * as controller from '#controllers/device.controller';
import * as deviceService from '#services/device.service';
import * as referenceService from '#services/reference.service';
import { withImageUrl } from '#utils/url.utils';
import { MESSAGES } from '#constants';
import {
  deviceResponseSchema,
  getDevicesSchema,
  getDeviceByIdSchema,
  createDeviceSchema,
  updateDeviceSchema,
  deleteDeviceSchema,
  uploadImageSchema,
  exportDevicesSchema,
  importDevicesSchema,
} from '#schemas/device.schema';

const getDeviceDetailsSchema = {
  description: 'Device with external reference data (type powerWatt). Graceful degradation on external failure.',
  tags: ['devices'],
  params: {
    type: 'object',
    required: ['id'],
    properties: { id: { type: 'integer' } },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        id: { type: 'integer' },
        device: { type: 'string' },
        status: { type: 'string' },
        room: { type: 'string' },
        description: { type: 'string' },
        image: { type: ['string', 'null'] },
        typeInfo: {
          type: ['object', 'null'],
          properties: {
            id: { type: 'integer' },
            type: { type: 'string' },
            powerWatt: { type: 'number' },
          },
        },
      },
    },
  },
};

export async function deviceRoutes(fastify) {
  fastify.get('/items/export', { schema: exportDevicesSchema }, controller.exportDevices);
  fastify.get('/items/stream', controller.streamDevices);
  fastify.get('/backups/:timestamp', controller.getBackup);
  fastify.post('/items/import', { schema: importDevicesSchema }, controller.importDevices);

  fastify.get('/items', { schema: getDevicesSchema }, controller.getDevices);
  fastify.get('/items/:id', { schema: getDeviceByIdSchema }, controller.getDeviceById);
  fastify.post('/items', { schema: createDeviceSchema }, controller.createDevice);
  fastify.patch('/items/:id', { schema: updateDeviceSchema }, controller.updateDevice);
  fastify.delete('/items/:id', { schema: deleteDeviceSchema }, controller.deleteDevice);

  fastify.post('/items/:id/image', { schema: uploadImageSchema }, controller.uploadImage);

  fastify.get('/items/:id/details', { schema: getDeviceDetailsSchema }, async (request, reply) => {
    const id = parseInt(request.params.id, 10);
    const device = await deviceService.getDeviceById(id);
    if (!device) throw reply.notFound(MESSAGES.NOT_FOUND);

    const baseUrl = fastify.config.EXTERNAL_API_URL;
    const types = await referenceService.getDeviceTypes(baseUrl, request.log);
    const typeInfo = referenceService.matchType(device, types);

    return reply.send({ ...withImageUrl(request, device), typeInfo: typeInfo ?? null });
  });
}
