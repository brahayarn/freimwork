import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

const envFile = path.resolve(process.cwd(), '.env.test');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const conn = await mysql.createConnection({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT ?? 3306),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  multipleStatements: true,
});

await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.MYSQL_DB}\``);
await conn.query(`USE \`${process.env.MYSQL_DB}\``);

await conn.query(`
  CREATE TABLE IF NOT EXISTS items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    device VARCHAR(255) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'off',
    room VARCHAR(255) NOT NULL,
    description TEXT NOT NULL DEFAULT (''),
    image VARCHAR(512) DEFAULT NULL
  );
  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL
  );
`);

await conn.end();
