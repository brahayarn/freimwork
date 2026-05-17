import { ALLOWED_STATUSES } from '#constants';

export const deviceResponseSchema = {
  $id: 'Device',
  type: 'object',
  properties: {
    id: { type: 'integer' },
    device: { type: 'string' },
    status: { type: 'string' },
    room: { type: 'string' },
    description: { type: 'string' },
    image: { type: ['string', 'null'] },
  },
};

export const getDevicesSchema = {
  querystring: {
    type: 'object',
    properties: {
      room: { type: 'string', minLength: 1 },
    },
    additionalProperties: false,
  },
  response: {
    200: {
      type: 'object',
      properties: {
        count: { type: 'integer' },
        items: { type: 'array', items: { $ref: 'Device#' } },
      },
    },
  },
};

export const getDeviceByIdSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' },
    },
  },
  response: {
    200: { $ref: 'Device#' },
  },
};

export const createDeviceSchema = {
  body: {
    type: 'object',
    required: ['device', 'room'],
    properties: {
      device: { type: 'string', minLength: 1 },
      room: { type: 'string', minLength: 1 },
      status: { type: 'string', enum: ALLOWED_STATUSES },
      description: { type: 'string' },
    },
    additionalProperties: false,
  },
  response: {
    201: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        device: { $ref: 'Device#' },
      },
    },
  },
};

export const updateDeviceSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' },
    },
  },
  body: {
    type: 'object',
    minProperties: 1,
    properties: {
      device: { type: 'string', minLength: 1 },
      room: { type: 'string', minLength: 1 },
      status: { type: 'string', enum: ALLOWED_STATUSES },
      description: { type: 'string' },
    },
    additionalProperties: false,
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        device: { $ref: 'Device#' },
      },
    },
  },
};

export const deleteDeviceSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
      },
    },
  },
};

export const uploadImageSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'integer' },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        device: { $ref: 'Device#' },
      },
    },
  },
};

export const exportDevicesSchema = {
  response: {
    200: { type: 'string' },
  },
};

export const importDevicesSchema = {
  response: {
    200: {
      type: 'object',
      properties: {
        imported: { type: 'integer' },
        rejectedCount: { type: 'integer' },
        rejected: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              index: { type: 'integer' },
              reason: { type: 'string' },
            },
          },
        },
      },
    },
  },
};
