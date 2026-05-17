import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createReferenceService } from '#services/reference.service';

describe('createReferenceService', () => {
  const realFetch = global.fetch;
  let redis;
  let service;

  beforeEach(() => {
    redis = {
      get: vi.fn(),
      set: vi.fn().mockResolvedValue('OK'),
    };
    service = createReferenceService({ redis });
  });

  afterEach(() => {
    global.fetch = realFetch;
    vi.restoreAllMocks();
  });

  it('returns cached value when redis hit', async () => {
    const cached = [{ id: 1, type: 'Lamp', powerWatt: 60 }];
    redis.get.mockResolvedValueOnce(JSON.stringify(cached));

    global.fetch = vi.fn();
    const result = await service.getDeviceTypes('http://api.test');

    expect(result).toEqual(cached);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(redis.set).not.toHaveBeenCalled();
  });

  it('fetches and caches with 120s TTL on miss', async () => {
    redis.get.mockResolvedValueOnce(null);
    const types = [{ id: 1, type: 'Lock', powerWatt: 12 }];
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => types,
    });

    const result = await service.getDeviceTypes('http://api.test');

    expect(result).toEqual(types);
    expect(redis.set).toHaveBeenCalledWith(
      'reference:types',
      JSON.stringify(types),
      'EX',
      120
    );
  });

  it('returns null when external service fails', async () => {
    redis.get.mockResolvedValueOnce(null);
    global.fetch = vi.fn().mockRejectedValue(new Error('network'));

    const result = await service.getDeviceTypes('http://api.test', {
      warn: vi.fn(),
    });

    expect(result).toBeNull();
    expect(redis.set).not.toHaveBeenCalled();
  });

  describe('matchType', () => {
    const types = [
      { id: 1, type: 'Lamp', powerWatt: 60 },
      { id: 2, type: 'Lock', powerWatt: 12 },
    ];

    it('matches case-insensitively by substring', () => {
      expect(service.matchType({ device: 'Smart Lamp' }, types)).toMatchObject({ type: 'Lamp' });
      expect(service.matchType({ device: 'Front Door Lock' }, types)).toMatchObject({ type: 'Lock' });
    });

    it('returns null when no type matches', () => {
      expect(service.matchType({ device: 'Smart Plug' }, types)).toBeNull();
    });

    it('returns null when types is null', () => {
      expect(service.matchType({ device: 'Smart Lamp' }, null)).toBeNull();
    });
  });
});
