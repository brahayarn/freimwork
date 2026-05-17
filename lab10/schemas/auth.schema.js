export const userResponseSchema = {
  $id: 'AuthUser',
  type: 'object',
  properties: {
    id: { type: 'integer' },
    email: { type: 'string', format: 'email' },
  },
};

const credentials = {
  type: 'object',
  required: ['email', 'password'],
  properties: {
    email: { type: 'string', format: 'email', minLength: 3, maxLength: 255 },
    password: { type: 'string', minLength: 8, maxLength: 128 },
  },
  additionalProperties: false,
};

export const registerSchema = {
  tags: ['auth'],
  description: 'Register a new user. Password is hashed with argon2id.',
  body: credentials,
  response: {
    201: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        user: { $ref: 'AuthUser#' },
      },
    },
  },
};

export const loginSchema = {
  tags: ['auth'],
  description: 'Returns access token in body; refresh token in httpOnly cookie.',
  body: credentials,
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        accessToken: { type: 'string' },
        user: { $ref: 'AuthUser#' },
      },
    },
  },
};

export const refreshSchema = {
  tags: ['auth'],
  description: 'Exchange the refresh-token cookie for a new access token.',
  response: {
    200: {
      type: 'object',
      properties: { accessToken: { type: 'string' } },
    },
  },
};

export const logoutSchema = {
  tags: ['auth'],
  description:
    'Blacklist the current access token (until expiry) and revoke the refresh token.',
  security: [{ bearerAuth: [] }],
  response: { 204: { type: 'null' } },
};
