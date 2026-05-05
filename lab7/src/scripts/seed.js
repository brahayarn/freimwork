import path from 'path';
import { ItemModel } from '#models/item.model';
import { writeAtomic } from '#utils/fs.utils';

const DATA_DIR = path.join(process.cwd(), 'data', 'items');

const initialDevices = [
  {
    id: 1,
    device: 'Smart Lamp',
    status: 'on',
    room: 'Kitchen',
    description: 'LED lamp with dimmer control',
    image: null,
  },
  {
    id: 2,
    device: 'Smart Thermostat',
    status: 'off',
    room: 'Living Room',
    description: 'Temperature and humidity controller',
    image: null,
  },
  {
    id: 3,
    device: 'Smart Lock',
    status: 'on',
    room: 'Entrance',
    description: 'Electronic door lock with PIN code',
    image: null,
  },
];

for (const device of initialDevices) {
  const item = { ...ItemModel, ...device };
  await writeAtomic(path.join(DATA_DIR, `${item.id}.json`), item);
  console.log(`Seeded: [${item.id}] ${item.device} (${item.room})`);
}

console.log(`\nSeed completed! ${initialDevices.length} devices created in data/items/`);
