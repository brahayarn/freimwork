import * as deviceService from '#services/device.service';
import { MESSAGES } from '#constants';

export async function getDevices(request, reply) {
  const { room } = request.query;
  const results = deviceService.getDevices(room || null);
  return reply.send({ count: results.length, items: results });
}

export async function getDeviceById(request, reply) {
  const id = parseInt(request.params.id, 10);
  const device = deviceService.getDeviceById(id);
  if (!device) throw reply.notFound(MESSAGES.NOT_FOUND);
  return reply.send(device);
}

export async function createDevice(request, reply) {
  const device = deviceService.createDevice(request.body);
  return reply.status(201).send({ message: MESSAGES.CREATED, device });
}

export async function updateDevice(request, reply) {
  const id = parseInt(request.params.id, 10);
  const device = deviceService.updateDevice(id, request.body);
  if (!device) throw reply.notFound(MESSAGES.NOT_FOUND);
  return reply.send({ message: MESSAGES.UPDATED, device });
}

export async function deleteDevice(request, reply) {
  const id = parseInt(request.params.id, 10);
  const removed = deviceService.deleteDevice(id);
  if (!removed) throw reply.notFound(MESSAGES.NOT_FOUND);
  return reply.send({ message: MESSAGES.DELETED });
}
