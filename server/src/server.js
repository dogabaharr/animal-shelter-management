// Starts the server. Run with: npm run dev
import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { scheduleRetention } from './services/privacy.service.js';

try {
  await pool.query('SELECT 1'); // fail early with a clear message if the database is off
  scheduleRetention(); // KVKK: removes personal data whose keeping period has ended
  app.listen(env.port, () => console.log(`API hazır: http://localhost:${env.port}/api/v1/health`));
} catch (err) {
  console.error('Veritabanına bağlanılamadı. XAMPP\'te MySQL çalışıyor mu?', err.message);
  process.exit(1);
}
