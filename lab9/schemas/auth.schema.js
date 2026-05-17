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
  description: 'Verify credentials and create a session cookie.',
  body: credentials,
  response: {
    200: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        user: { $ref: 'AuthUser#' },
      },
    },
  },
};

export const logoutSchema = {
  tags: ['auth'],
  description: 'Destroy the current session.',
  response: { 204: { type: 'null' } },
};
