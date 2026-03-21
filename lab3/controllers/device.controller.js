'use strict';

const deviceService = require('#services/device.service');
const { validateCreate, validateUpdate } = require('#validators/body.validator');
const { validateIdParam } = require('#validators/params.validator');
const { validateDevicesQuery } = require('#validators/query.validator');

function getDevices(req, res) {
  const query = Object.fromEntries(req.url.searchParams);

  if (!validateDevicesQuery(query)) {
    return res.send(400, { error: 'Invalid query parameters' });
  }

  const results = deviceService.getDevices(query.room || null);
  return res.send(200, { count: results.length, items: results });
}

function getDeviceById(req, res) {
  if (!validateIdParam({ id: req.params.id })) {
    return res.send(400, { error: 'Invalid id parameter' });
  }

  const id = parseInt(req.params.id, 10);
  const device = deviceService.getDeviceById(id);
  if (!device) return res.send(404, { error: 'Device not found' });
  return res.send(200, device);
}

function createDevice(req, res) {
  const data = req.body;

  if (!validateCreate(data)) {
    const messages = validateCreate.errors.map((e) => `${e.instancePath} ${e.message}`.trim());
    return res.send(400, { error: messages.join('; ') });
  }

  const device = deviceService.createDevice(data);
  return res.send(201, { message: 'Created', device });
}

function updateDevice(req, res) {
  if (!validateIdParam({ id: req.params.id })) {
    return res.send(400, { error: 'Invalid id parameter' });
  }

  const id = parseInt(req.params.id, 10);
  const data = req.body;

  if (data.id !== undefined) {
    return res.send(400, { error: "Updating 'id' is not allowed" });
  }

  if (!validateUpdate(data)) {
    const messages = validateUpdate.errors.map((e) => `${e.instancePath} ${e.message}`.trim());
    return res.send(400, { error: messages.join('; ') });
  }

  const device = deviceService.updateDevice(id, data);
  if (!device) return res.send(404, { error: 'Device not found' });
  return res.send(200, { message: 'Updated', device });
}

function deleteDevice(req, res) {
  if (!validateIdParam({ id: req.params.id })) {
    return res.send(400, { error: 'Invalid id parameter' });
  }

  const id = parseInt(req.params.id, 10);
  const removed = deviceService.deleteDevice(id);
  if (!removed) return res.send(404, { error: 'Device not found' });
  return res.send(200, { message: 'Device removed from network' });
}

module.exports = { getDevices, getDeviceById, createDevice, updateDevice, deleteDevice };
