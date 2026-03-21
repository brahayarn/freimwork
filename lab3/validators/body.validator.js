import Ajv from 'ajv';
import { ALLOWED_STATUSES } from '#constants';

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

export const validateCreate = ajv.compile(createDeviceSchema);
export const validateUpdate = ajv.compile(updateDeviceSchema);
