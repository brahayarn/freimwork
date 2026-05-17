import { Transform } from 'stream';

const ACTIVE_STATUSES = new Set(['on', 'online', 'active']);

export function createSmartHomeTransform() {
  return new Transform({
    objectMode: true,
    transform(item, _encoding, callback) {
      const status = String(item.status ?? '').toLowerCase();
      const transformed = { ...item, isActive: ACTIVE_STATUSES.has(status) };
      callback(null, transformed);
    },
  });
}
