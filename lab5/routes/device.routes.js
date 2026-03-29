import * as controller from '#controllers/device.controller';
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

export async function deviceRoutes(fastify) {
  fastify.addSchema(deviceResponseSchema);

  fastify.get('/items/export', { schema: exportDevicesSchema }, controller.exportDevices);
  fastify.post('/items/import', { schema: importDevicesSchema }, controller.importDevices);

  fastify.get('/items', { schema: getDevicesSchema }, controller.getDevices);
  fastify.get('/items/:id', { schema: getDeviceByIdSchema }, controller.getDeviceById);
  fastify.post('/items', { schema: createDeviceSchema }, controller.createDevice);
  fastify.patch('/items/:id', { schema: updateDeviceSchema }, controller.updateDevice);
  fastify.delete('/items/:id', { schema: deleteDeviceSchema }, controller.deleteDevice);

  fastify.post('/items/:id/image', { schema: uploadImageSchema }, controller.uploadImage);
}
