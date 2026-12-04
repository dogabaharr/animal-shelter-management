// Runs the SQL files in database/migrations in order, each one only once.
//
//   npm run db:migrate
//
// Applied files are remembered in the table schema_migrations.
// The database name comes from DB_NAME in .env, so the "USE shelter_db" lines in the files are skipped.
import fs from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

const DIR = new URL('../database/migrations/', import.meta.url);

// Drop the lines that pick or create the database: the connection already chose it
const prepare = (sql) => sql
  .replace(/^\s*CREATE DATABASE[\s\S]*?;/gim, '')
  .replace(/^\s*USE\s+\w+\s*;/gim, '');

async function main() {
  const { database, ...server } = env.db;
  // At home the script creates the database. Cloud hosts create it for you and often don't
  // allow CREATE DATABASE, so a failure here is fine as long as the database exists.
  const admin = await mysql.createConnection({ ...server, charset: 'utf8mb4' });
  try {
    await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } catch (err) {
    console.log(`Veritabanı oluşturulamadı (${err.code}), var olan "${database}" kullanılacak.`);
  } finally {
    await admin.end();
  }

  const conn = await mysql.createConnection({ ...env.db, charset: 'utf8mb4', multipleStatements: true });
  try {
    const [[{ tracked }]] = await conn.query(
      "SELECT COUNT(*) AS tracked FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'schema_migrations'");
    const [[{ hasTables }]] = await conn.query(
      "SELECT COUNT(*) AS hasTables FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'animals'");
    await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      file_name  VARCHAR(100) NOT NULL PRIMARY KEY,
      applied_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP)`);

    const files = (await fs.readdir(DIR)).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort();

    // A database set up by hand before this script existed: remember its files as already applied
    if (!tracked && hasTables) {
      const baseline = process.argv.find((a) => a.startsWith('--baseline='))?.split('=')[1];
      if (!baseline) {
        console.log('Bu veritabanı elle kurulmuş. Hangi dosyaya kadar çalıştırıldığını yazın, örnek:');
        console.log('  npm run db:migrate -- --baseline=013');
        await conn.query('DROP TABLE schema_migrations');
        return;
      }
      for (const f of files.filter((name) => name.slice(0, 3) <= baseline)) {
        await conn.query('INSERT IGNORE INTO schema_migrations (file_name) VALUES (?)', [f]);
      }
    }

    const [rows] = await conn.query('SELECT file_name FROM schema_migrations');
    const done = new Set(rows.map((r) => r.file_name));
    let count = 0;
    for (const file of files) {
      if (done.has(file)) continue;
      const sql = prepare(await fs.readFile(new URL(file, DIR), 'utf8'));
      process.stdout.write(`${file} ... `);
      await conn.query(sql);
      await conn.query('INSERT INTO schema_migrations (file_name) VALUES (?)', [file]);
      console.log('tamam');
      count += 1;
    }
    console.log(count ? `${count} dosya çalıştırıldı.` : 'Veritabanı zaten güncel.');
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Migration hatası:', err.message);
  process.exitCode = 1;
});
