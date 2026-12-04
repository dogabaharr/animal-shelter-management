// Reads settings from the .env file once, so the rest of the code uses `env.X`
import 'dotenv/config';
import fs from 'node:fs';
import crypto from 'node:crypto';

// The secret that signs login tokens. If .env has no JWT_SECRET, a random one is
// created once and kept in the file .jwt-secret (never committed to Git).
function loadJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const file = new URL('../../.jwt-secret', import.meta.url);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(file, secret);
  return secret;
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',
  jwtSecret: loadJwtSecret(),
  uploadDir: new URL('../../uploads/', import.meta.url),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shelter_db',
    // Cloud databases need an encrypted connection; at home (XAMPP) it stays off
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
    connectTimeout: 30000, // a sleeping free cloud database can take a few seconds to wake up
  },
  // On the server, the built React app (client/dist) is served by Express too
  clientDist: new URL('../../../client/dist/', import.meta.url),
};
