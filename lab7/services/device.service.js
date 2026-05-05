import * as deviceRepo from '#repositories/device.repository';
import { eventBus, EVENTS } from '#utils/event-bus';

export async function getDevices(roomFilter) {
  let results = await deviceRepo.findAll();
  if (roomFilter) {
    results = results.filter((d) => d.room.toLowerCase() === roomFilter.toLowerCase());
  }
  return results;
}

export function iterateDevices() {
  return deviceRepo.iterateAll();
}

export async function getDeviceById(id) {
  return deviceRepo.findById(id);
}

export async function createDevice(data) {
  const device = await deviceRepo.create(data);
  eventBus.emit(EVENTS.CREATED, device);
  return device;
}

export async function updateDevice(id, data) {
  const device = await deviceRepo.update(id, data);
  if (device) eventBus.emit(EVENTS.UPDATED, device);
  return device;
}

export async function deleteDevice(id) {
  const removed = await deviceRepo.remove(id);
  if (removed) eventBus.emit(EVENTS.DELETED, id);
  return removed;
}
