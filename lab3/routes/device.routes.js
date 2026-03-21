import * as controller from '#controllers/device.controller';
import {
  deviceResponseSchema,
  getDevicesSchema,
  getDeviceByIdSchema,
  createDeviceSchema,
  updateDeviceSchema,
  deleteDeviceSchema,
} from '#schemas/device.schema';

export async function deviceRoutes(fastify) {
  fastify.addSchema(deviceResponseSchema);

  fastify.get('/devices', { schema: getDevicesSchema }, controller.getDevices);
  fastify.get('/devices/:id', { schema: getDeviceByIdSchema }, controller.getDeviceById);
  fastify.post('/devices', { schema: createDeviceSchema }, controller.createDevice);
  fastify.patch('/devices/:id', { schema: updateDeviceSchema }, controller.updateDevice);
  fastify.delete('/devices/:id', { schema: deleteDeviceSchema }, controller.deleteDevice);
}
