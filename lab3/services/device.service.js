import * as deviceRepo from '#repositories/device.repository';

export function getDevices(roomFilter) {
  let results = deviceRepo.findAll();
  if (roomFilter) {
    results = results.filter((d) => d.room.toLowerCase() === roomFilter.toLowerCase());
  }
  return results;
}

export function getDeviceById(id) {
  return deviceRepo.findById(id);
}

export function createDevice(data) {
  return deviceRepo.create(data);
}

export function updateDevice(id, data) {
  return deviceRepo.update(id, data);
}

export function deleteDevice(id) {
  return deviceRepo.remove(id);
}
