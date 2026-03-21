'use strict';

const Ajv = require('ajv');

const ajv = new Ajv();

const envSchema = {
  type: 'object',
  properties: {
    PORT: {
      type: 'string',
      pattern: '^[0-9]+$',
    },
    HOSTNAME: {
      type: 'string',
      minLength: 1,
    },
    NODE_ENV: {
      type: 'string',
      enum: ['development', 'production'],
    },
  },
  required: ['PORT', 'HOSTNAME', 'NODE_ENV'],
  additionalProperties: true,
};

const validate = ajv.compile(envSchema);

if (!validate(process.env)) {
  validate.errors.forEach((err) => {
    process.stderr.write(`[CONFIG ERROR] ${err.instancePath} ${err.message}\n`);
  });
  process.exit(1);
}

const PORT = parseInt(process.env.PORT, 10);

if (PORT < 1 || PORT > 65535) {
  process.stderr.write('[CONFIG ERROR] PORT must be between 1 and 65535\n');
  process.exit(1);
}

module.exports = {
  PORT,
  HOSTNAME: process.env.HOSTNAME.trim(),
  NODE_ENV: process.env.NODE_ENV,
  IS_DEVELOPMENT: process.env.NODE_ENV === 'development',
};
