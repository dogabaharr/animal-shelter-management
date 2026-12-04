// Builds the Express app (kept separate from server.js so tests can import it)
import express from 'express';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import publicRoutes from './routes/public.routes.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';

export const app = express();

// Behind the hosting company's proxy: needed for secure cookies and per-visitor rate limits
if (env.isProduction) app.set('trust proxy', 1);
app.use(helmet({                                                  // safe HTTP headers
  contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'blob:'] } },
}));
app.use(cors({ origin: env.clientOrigin, credentials: true }));   // only our frontend may call the API
app.use(express.json({ limit: '1mb' }));                          // read JSON bodies
app.use(cookieParser());                                          // read the login cookie

app.use('/api/v1/public', publicRoutes); // open website data (before the login check)
app.use('/api/v1', apiRoutes);
// Animal photos. They are shown on the public site too, so no login is needed to see them.
app.use('/uploads', express.static(fileURLToPath(env.uploadDir), { maxAge: '7d', fallthrough: false }));

// Production: one address for everything. Any page that isn't the API gets the React app.
const distDir = fileURLToPath(env.clientDist);
if (env.isProduction && fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1h', index: false }));
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => res.sendFile('index.html', { root: distDir }));
}

app.use(notFound);
app.use(errorHandler);
