'use strict';

const Ajv = require('ajv');

const ajv = new Ajv();

const idParamSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^[0-9]+$' },
  },
  required: ['id'],
};

const validateIdParam = ajv.compile(idParamSchema);

module.exports = { validateIdParam };
