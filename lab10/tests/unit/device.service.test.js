import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createDeviceService } from '#services/device.service';

function makeRepo(overrides = {}) {
  return {
    findAll: vi.fn().mockResolvedValue([{ id: 1, device: 'Lamp', room: 'Kitchen' }]),
    iterateAll: vi.fn(),
    findById: vi.fn().mockResolvedValue({ id: 1, device: 'Lamp', room: 'Kitchen' }),
    create: vi.fn().mockResolvedValue({ id: 7, device: 'Plug', room: 'Bedroom' }),
    update: vi.fn().mockResolvedValue({ id: 1, device: 'Lamp', room: 'Kitchen', status: 'off' }),
    remove: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

function makeCache() {
  return { invalidate: vi.fn().mockResolvedValue(0) };
}

describe('createDeviceService', () => {
  let repo;
  let itemsCache;
  let service;

  beforeEach(() => {
    repo = makeRepo();
    itemsCache = makeCache();
    service = createDeviceService(repo, { itemsCache });
  });

  it('getDevices() passes no filter when room is empty', async () => {
    await service.getDevices(null);
    expect(repo.findAll).toHaveBeenCalledWith({});
  });

  it('getDevices() forwards room filter to repo', async () => {
    await service.getDevices('Kitchen');
    expect(repo.findAll).toHaveBeenCalledWith({ room: 'Kitchen' });
  });

  it('createDevice() invalidates cache and returns created entity', async () => {
    const result = await service.createDevice({ device: 'Plug', room: 'Bedroom' });
    expect(result).toMatchObject({ id: 7, device: 'Plug' });
    expect(repo.create).toHaveBeenCalled();
    expect(itemsCache.invalidate).toHaveBeenCalledTimes(1);
  });

  it('updateDevice() invalidates cache only when entity exists', async () => {
    const result = await service.updateDevice(1, { status: 'off' });
    expect(result).not.toBeNull();
    expect(itemsCache.invalidate).toHaveBeenCalledTimes(1);
  });

  it('updateDevice() does NOT invalidate when entity not found', async () => {
    repo.update.mockResolvedValueOnce(null);
    const result = await service.updateDevice(999, { status: 'off' });
    expect(result).toBeNull();
    expect(itemsCache.invalidate).not.toHaveBeenCalled();
  });

  it('deleteDevice() invalidates cache when removal succeeded', async () => {
    const result = await service.deleteDevice(1);
    expect(result).toBe(true);
    expect(itemsCache.invalidate).toHaveBeenCalledTimes(1);
  });

  it('deleteDevice() does NOT invalidate when entity missing', async () => {
    repo.remove.mockResolvedValueOnce(false);
    const result = await service.deleteDevice(999);
    expect(result).toBe(false);
    expect(itemsCache.invalidate).not.toHaveBeenCalled();
  });

  it('works without itemsCache (optional dep)', async () => {
    const svc = createDeviceService(repo);
    await expect(svc.createDevice({ device: 'X', room: 'Y' })).resolves.toBeDefined();
  });
});
