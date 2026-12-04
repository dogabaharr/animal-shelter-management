// One shared connection pool for the whole app.
// A pool keeps a few connections open and reuses them, which is faster than
// opening a new connection for every request.
import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  ...env.db,
  charset: 'utf8mb4',     // Turkish characters and emoji
  dateStrings: true,      // return DATE columns as '2026-12-03' text, not JS Date objects
  waitForConnections: true,
  connectionLimit: 10,
});
