export const envSchema = {
  type: 'object',
  properties: {
    PORT: { type: 'string', pattern: '^[0-9]+$' },
    HOSTNAME: { type: 'string', minLength: 1 },
    NODE_ENV: { type: 'string', enum: ['development', 'production'] },
    ADMIN_API_KEY: { type: 'string', minLength: 1 },
    EXTERNAL_API_URL: { type: 'string', default: 'http://127.0.0.1:3101' },
    GITHUB_TOKEN: { type: 'string', default: '' },
    MONGO_URL: { type: 'string', minLength: 1 },
    MONGO_DB_NAME: { type: 'string', minLength: 1 },
  },
  required: ['PORT', 'HOSTNAME', 'NODE_ENV', 'ADMIN_API_KEY', 'MONGO_URL', 'MONGO_DB_NAME'],
};
