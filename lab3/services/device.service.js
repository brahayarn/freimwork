'use strict';

const deviceRepo = require('#repositories/device.repository');

function getDevices(roomFilter) {
  let results = deviceRepo.findAll();
  if (roomFilter) {
    results = results.filter((d) => d.room.toLowerCase() === roomFilter.toLowerCase());
  }
  return results;
}

function getDeviceById(id) {
  return deviceRepo.findById(id);
}

function createDevice(data) {
  return deviceRepo.create(data);
}

function updateDevice(id, data) {
  return deviceRepo.update(id, data);
}

function deleteDevice(id) {
  return deviceRepo.remove(id);
}

module.exports = { getDevices, getDeviceById, createDevice, updateDevice, deleteDevice };
