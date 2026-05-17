import { eventBus, EVENTS } from '#utils/event-bus';

export function createDeviceService(deviceRepo, { itemsCache } = {}) {
  const invalidate = async () => {
    if (itemsCache) await itemsCache.invalidate();
  };

  return {
    async getDevices(roomFilter) {
      return deviceRepo.findAll(roomFilter ? { room: roomFilter } : {});
    },

    iterateDevices() {
      return deviceRepo.iterateAll();
    },

    async getDeviceById(id) {
      return deviceRepo.findById(id);
    },

    async createDevice(data) {
      const device = await deviceRepo.create(data);
      await invalidate();
      eventBus.emit(EVENTS.CREATED, device);
      return device;
    },

    async updateDevice(id, data) {
      const device = await deviceRepo.update(id, data);
      if (device) {
        await invalidate();
        eventBus.emit(EVENTS.UPDATED, device);
      }
      return device;
    },

    async deleteDevice(id) {
      const removed = await deviceRepo.remove(id);
      if (removed) {
        await invalidate();
        eventBus.emit(EVENTS.DELETED, id);
      }
      return removed;
    },
  };
}
