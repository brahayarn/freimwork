import fs from 'fs/promises';
import path from 'path';
import { createWriteStream } from 'fs';
import { stringify } from 'csv-stringify/sync';
import { parse } from 'csv-parse/sync';
import Ajv from 'ajv';

import * as deviceService from '#services/device.service';
import { MESSAGES, ALLOWED_STATUSES } from '#constants';
import { buildImageUrl, withImageUrl } from '#utils/url.utils';

const ajv = new Ajv();
const validateImportItem = ajv.compile({
  type: 'object',
  required: ['device', 'room'],
  properties: {
    device: { type: 'string', minLength: 1 },
    room: { type: 'string', minLength: 1 },
    status: { type: 'string', enum: ALLOWED_STATUSES },
    description: { type: 'string' },
  },
  additionalProperties: true,
});

export async function getDevices(request, reply) {
  const { room } = request.query;
  const results = await deviceService.getDevices(room || null);
  const items = results.map((item) => withImageUrl(request, item));
  return reply.send({ count: items.length, items });
}

export async function getDeviceById(request, reply) {
  const id = parseInt(request.params.id, 10);
  const device = await deviceService.getDeviceById(id);
  if (!device) throw reply.notFound(MESSAGES.NOT_FOUND);
  return reply.send(withImageUrl(request, device));
}

export async function createDevice(request, reply) {
  const device = await deviceService.createDevice(request.body);
  return reply.status(201).send({ message: MESSAGES.CREATED, device: withImageUrl(request, device) });
}

export async function updateDevice(request, reply) {
  const id = parseInt(request.params.id, 10);
  const device = await deviceService.updateDevice(id, request.body);
  if (!device) throw reply.notFound(MESSAGES.NOT_FOUND);
  return reply.send({ message: MESSAGES.UPDATED, device: withImageUrl(request, device) });
}

export async function deleteDevice(request, reply) {
  const id = parseInt(request.params.id, 10);
  const removed = await deviceService.deleteDevice(id);
  if (!removed) throw reply.notFound(MESSAGES.NOT_FOUND);
  return reply.send({ message: MESSAGES.DELETED });
}

export async function exportDevices(request, reply) {
  const items = await deviceService.getDevices(null);
  const rows = items.map((item) => ({
    id: item.id,
    device: item.device,
    status: item.status,
    room: item.room,
    description: item.description ?? '',
    image: item.image ? buildImageUrl(request, item.image) : '',
  }));
  const csv = stringify(rows, { header: true });
  reply.header('Content-Type', 'text/csv');
  reply.header('Content-Disposition', 'attachment; filename="items.csv"');
  return reply.send(csv);
}

export async function importDevices(request, reply) {
  const data = await request.file();
  if (!data) throw reply.badRequest('No file uploaded');

  const buffer = await data.toBuffer();
  let rawItems;

  if (data.mimetype === 'application/json' || data.filename.endsWith('.json')) {
    try {
      rawItems = JSON.parse(buffer.toString());
    } catch {
      throw reply.badRequest('Invalid JSON file');
    }
  } else if (data.mimetype === 'text/csv' || data.filename.endsWith('.csv')) {
    rawItems = parse(buffer, { columns: true, skip_empty_lines: true });
  } else {
    throw reply.badRequest('Unsupported format. Use JSON or CSV.');
  }

  if (!Array.isArray(rawItems)) throw reply.badRequest('File must contain an array of items');

  let imported = 0;
  const rejected = [];

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    const valid = validateImportItem(item);
    if (!valid) {
      rejected.push({
        index: i + 1,
        reason: validateImportItem.errors.map((e) => e.message).join(', '),
      });
      continue;
    }
    await deviceService.createDevice(item);
    imported++;
  }

  return reply.send({ imported, rejectedCount: rejected.length, rejected });
}

export async function uploadImage(request, reply) {
  const id = parseInt(request.params.id, 10);
  const device = await deviceService.getDeviceById(id);
  if (!device) throw reply.notFound(MESSAGES.NOT_FOUND);

  const data = await request.file();
  if (!data) throw reply.badRequest('No file uploaded');
  if (!['image/jpeg', 'image/png'].includes(data.mimetype)) {
    data.file.resume();
    throw reply.badRequest('Only JPEG and PNG images are allowed');
  }

  const uploadsDir = path.join(process.cwd(), 'uploads', String(id));
  await fs.mkdir(uploadsDir, { recursive: true });

  const writable = createWriteStream(path.join(uploadsDir, 'image.jpg'));
  await new Promise((resolve, reject) => {
    data.file.pipe(writable);
    writable.on('finish', resolve);
    writable.on('error', reject);
    data.file.on('error', reject);
  });

  const updated = await deviceService.updateDevice(id, { image: `/${id}/image.jpg` });
  return reply.send({
    message: MESSAGES.IMAGE_UPLOADED,
    device: withImageUrl(request, updated),
  });
}
