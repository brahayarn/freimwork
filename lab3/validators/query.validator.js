import Ajv from 'ajv';

const ajv = new Ajv();

const devicesQuerySchema = {
  type: 'object',
  properties: {
    room: { type: 'string', minLength: 1 },
  },
  additionalProperties: true,
};

export const validateDevicesQuery = ajv.compile(devicesQuerySchema);
