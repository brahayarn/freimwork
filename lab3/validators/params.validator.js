import Ajv from 'ajv';

const ajv = new Ajv();

const idParamSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^[0-9]+$' },
  },
  required: ['id'],
};

export const validateIdParam = ajv.compile(idParamSchema);
