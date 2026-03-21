let devices = [
  { id: 1, device: 'Smart Lamp', status: 'on', room: 'Kitchen' },
  { id: 2, device: 'Smart Thermostat', status: 'off', room: 'Living Room' },
  { id: 3, device: 'Smart Lock', status: 'on', room: 'Entrance' },
];

export function findAll() {
  return [...devices];
}

export function findById(id) {
  return devices.find((d) => d.id === id) || null;
}

export function create(data) {
  const nextId = devices.length > 0 ? devices[devices.length - 1].id + 1 : 1;
  const newDevice = {
    id: nextId,
    device: data.device.trim(),
    status: data.status || 'off',
    room: data.room.trim(),
  };
  devices.push(newDevice);
  return newDevice;
}

export function update(id, data) {
  const index = devices.findIndex((d) => d.id === id);
  if (index === -1) return null;
  devices[index] = { ...devices[index], ...data, id: devices[index].id };
  return devices[index];
}

export function remove(id) {
  const before = devices.length;
  devices = devices.filter((d) => d.id !== id);
  return devices.length < before;
}

