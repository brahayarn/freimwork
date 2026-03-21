'use strict';

const Ajv = require('ajv');

const ajv = new Ajv();

const devicesQuerySchema = {
  type: 'object',
  properties: {
    room: { type: 'string', minLength: 1 },
  },
  additionalProperties: true,
};

const validateDevicesQuery = ajv.compile(devicesQuerySchema);

module.exports = { validateDevicesQuery };
