import path from 'path';
import { fetchWithRetry, readCache, writeCache } from '#utils/fetch.utils';

const CACHE_FILE = path.join(process.cwd(), 'data', 'cache', 'reference.json');
const TTL_MS = 120 * 1000;

export async function getDeviceTypes(baseUrl, log) {
  const cached = await readCache(CACHE_FILE, TTL_MS);
  if (cached) {
    log?.info('reference.service: cache hit');
    return cached;
  }
  try {
    const response = await fetchWithRetry(`${baseUrl}/types`, { retries: 3, timeout: 5000 });
    const data = await response.json();
    await writeCache(CACHE_FILE, data);
    return data;
  } catch (err) {
    log?.warn({ err: err.message }, 'reference.service: external service unavailable');
    return null;
  }
}

export function matchType(device, types) {
  if (!types) return null;
  const name = String(device.device || '').toLowerCase();
  return types.find((t) => name.includes(String(t.type).toLowerCase())) || null;
}
