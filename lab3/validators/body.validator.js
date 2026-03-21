'use strict';

const Ajv = require('ajv');
const { ALLOWED_STATUSES } = require('#constants');

const ajv = new Ajv({ allErrors: true });

const createDeviceSchema = {
  type: 'object',
  properties: {
    device: { type: 'string', minLength: 1 },
    room: { type: 'string', minLength: 1 },
    status: { type: 'string', enum: ALLOWED_STATUSES },
  },
  required: ['device', 'room'],
  additionalProperties: false,
};

const updateDeviceSchema = {
  type: 'object',
  properties: {
    device: { type: 'string', minLength: 1 },
    room: { type: 'string', minLength: 1 },
    status: { type: 'string', enum: ALLOWED_STATUSES },
  },
  minProperties: 1,
  additionalProperties: false,
};

const validateCreate = ajv.compile(createDeviceSchema);
const validateUpdate = ajv.compile(updateDeviceSchema);

module.exports = { validateCreate, validateUpdate };
