import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function computeSchemaHash() {
  const sql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  return crypto.createHash('md5').update(sql).digest('hex');
}

export async function checkSchemaMigration(pool, log) {
  try {
    const current = await computeSchemaHash();
    const [rows] = await pool.execute(
      'SELECT hash FROM migrations ORDER BY id DESC LIMIT 1'
    );

    if (rows.length === 0) {
      await pool.execute('INSERT INTO migrations (hash) VALUES (?)', [current]);
      log?.info(`Migration recorded (initial): ${current}`);
      return false;
    }

    if (rows[0].hash !== current) {
      log?.warn(
        `Schema changed (stored=${rows[0].hash}, current=${current}). Apply migrations and update the migrations table.`
      );
      return true;
    }
    return false;
  } catch (err) {
    log?.error({ err }, 'Migration check failed');
    return false;
  }
}
