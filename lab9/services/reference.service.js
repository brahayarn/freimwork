import { fetchWithRetry } from '#utils/fetch.utils';
import { REDIS_KEYS, REDIS_TTL } from '#constants';

export function createReferenceService({ redis }) {
  return {
    async getDeviceTypes(baseUrl, log) {
      const cached = await redis.get(REDIS_KEYS.referenceTypes);
      if (cached) {
        log?.info('reference.service: redis cache hit');
        return JSON.parse(cached);
      }
      try {
        const response = await fetchWithRetry(`${baseUrl}/types`, { retries: 3, timeout: 5000 });
        const data = await response.json();
        await redis.set(REDIS_KEYS.referenceTypes, JSON.stringify(data), 'EX', REDIS_TTL.referenceTypes);
        return data;
      } catch (err) {
        log?.warn({ err: err.message }, 'reference.service: external service unavailable');
        return null;
      }
    },

    matchType(device, types) {
      if (!types) return null;
      const name = String(device.device || '').toLowerCase();
      return types.find((t) => name.includes(String(t.type).toLowerCase())) || null;
    },
  };
}
