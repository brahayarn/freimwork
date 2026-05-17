import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import * as schema from '#db/schema';
import { createDeviceRepository } from '#repositories/device.repository';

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
  const pool = mysql.createPool({
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DB,
    waitForConnections: true,
    connectionLimit: 5,
  });

  const db = drizzle(pool, { schema, mode: 'default' });
  console.log(`MySQL connected: ${process.env.MYSQL_DB}`);

  const repo = createDeviceRepository(db);
  const existing = await repo.count();

  if (existing > 0 && !force) {
    console.log(`Seed skipped: table already has ${existing} item(s). Use "seed:force" to reseed.`);
    await pool.end();
    return;
  }

  if (force && existing > 0) {
    await repo.clear();
    console.log(`Cleared ${existing} item(s).`);
  }

  for (const item of initialDevices) {
    const created = await repo.create(item);
    console.log(`Seeded: [${created.id}] ${created.device} (${created.room})`);
  }
  console.log(`\nSeed completed! ${initialDevices.length} devices created.`);
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
