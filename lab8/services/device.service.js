import { eventBus, EVENTS } from '#utils/event-bus';

export function createDeviceService(deviceRepo) {
  return {
    async getDevices(roomFilter) {
      const filter = roomFilter ? { room: new RegExp(`^${roomFilter}$`, 'i') } : {};
      return deviceRepo.findAll(filter);
    },

    iterateDevices() {
      return deviceRepo.iterateAll();
    },

    async getDeviceById(id) {
      return deviceRepo.findById(id);
    },

    async createDevice(data) {
      const device = await deviceRepo.create(data);
      eventBus.emit(EVENTS.CREATED, device);
      return device;
    },

    async updateDevice(id, data) {
      const device = await deviceRepo.update(id, data);
      if (device) eventBus.emit(EVENTS.UPDATED, device);
      return device;
    },

    async deleteDevice(id) {
      const removed = await deviceRepo.remove(id);
      if (removed) eventBus.emit(EVENTS.DELETED, id);
      return removed;
    },
  };
}
