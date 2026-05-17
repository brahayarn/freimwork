export const ALLOWED_STATUSES = ['on', 'off'];

export const MESSAGES = {
  NOT_FOUND: 'Device not found',
  CREATED: 'Created',
  UPDATED: 'Updated',
  DELETED: 'Device removed from network',
  IMAGE_UPLOADED: 'Image uploaded successfully',
};

export const REDIS_KEYS = {
  referenceTypes: 'reference:types',
  itemsV2: (page, limit, room) => `items:v2:${room ?? 'all'}:${page}:${limit}`,
  itemsV2Pattern: 'items:v2:*',
  refreshToken: (userId) => `refresh:${userId}`,
  blacklist: (jti) => `blacklist:${jti}`,
};

export const REDIS_TTL = {
  referenceTypes: 120,
  itemsV2: 86400,
  refreshToken: 7 * 24 * 60 * 60,
};

export const TOKEN_TTL = {
  access: '15m',
  refresh: '7d',
};
