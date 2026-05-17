import mongoose from 'mongoose';
import { Item } from '#models/item.model';

const force = process.argv.includes('--force');

const initialDevices = [
  {
    device: 'Smart Lamp',
    status: 'on',
    room: 'Kitchen',
    description: 'LED lamp with dimmer control',
    image: null,
  },
  {
    device: 'Smart Thermostat',
    status: 'off',
    room: 'Living Room',
    description: 'Temperature and humidity controller',
    image: null,
  },
  {
    device: 'Smart Lock',
    status: 'on',
    room: 'Entrance',
    description: 'Electronic door lock with PIN code',
    image: null,
  },
];

async function main() {
  await mongoose.connect(process.env.MONGO_URL, { dbName: process.env.MONGO_DB_NAME });
  console.log(`MongoDB connected: ${process.env.MONGO_DB_NAME}`);

  const existing = await Item.countDocuments();

  if (existing > 0 && !force) {
    console.log(`Seed skipped: collection already has ${existing} item(s). Use "seed:force" to reseed.`);
    return;
  }

  if (force && existing > 0) {
    await Item.deleteMany({});
    console.log(`Cleared ${existing} item(s).`);
  }

  const inserted = await Item.insertMany(initialDevices);
  for (const doc of inserted) {
    console.log(`Seeded: [${doc._id}] ${doc.device} (${doc.room})`);
  }
  console.log(`\nSeed completed! ${inserted.length} devices created.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
