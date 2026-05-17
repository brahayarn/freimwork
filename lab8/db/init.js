import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    multipleStatements: true,
  });

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.MYSQL_DB}\``);
  await connection.query(`USE \`${process.env.MYSQL_DB}\``);

  const sql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  await connection.query(sql);

  console.log(`Schema applied to database "${process.env.MYSQL_DB}"`);
  await connection.end();
}

main().catch((err) => {
  console.error('DB init failed:', err);
  process.exit(1);
});
