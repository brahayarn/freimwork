import * as deviceRepo from '#repositories/device.repository';

export async function getDevices(roomFilter) {
  let results = await deviceRepo.findAll();
  if (roomFilter) {
    results = results.filter((d) => d.room.toLowerCase() === roomFilter.toLowerCase());
  }
  return results;
}

export async function getDeviceById(id) {
  return deviceRepo.findById(id);
}

export async function createDevice(data) {
  return deviceRepo.create(data);
}

export async function updateDevice(id, data) {
  return deviceRepo.update(id, data);
}

export async function deleteDevice(id) {
  return deviceRepo.remove(id);
}
