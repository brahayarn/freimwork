import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchWithRetry } from '#utils/fetch.utils';

describe('fetchWithRetry', () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
    vi.restoreAllMocks();
  });

  it('returns the response on first success', async () => {
    const ok = { ok: true, status: 200 };
    global.fetch = vi.fn().mockResolvedValue(ok);

    const result = await fetchWithRetry('http://example.test/x', { retries: 1, timeout: 1000 });
    expect(result).toBe(ok);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('throws when retries exhausted on non-ok HTTP status', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });

    await expect(
      fetchWithRetry('http://example.test/x', { retries: 1, timeout: 1000 })
    ).rejects.toThrow(/HTTP 500/);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('throws on network error when retries=1', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('network down'));

    await expect(
      fetchWithRetry('http://example.test/x', { retries: 1, timeout: 1000 })
    ).rejects.toThrow(/network down/);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
