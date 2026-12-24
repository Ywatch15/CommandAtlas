import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import { prisma } from './lib/prisma.js';
import authRoutes from './routes/auth.js';
import syncRoutes from './routes/sync.js';
import contributionsRoutes from './routes/contributions.js';
import analyticsRoutes from './routes/analytics.js';
import academyRoutes from './routes/academy.js';
import { csrfProtection } from './middleware/csrf.js';
import { hasDangerousKeys, normalizeHostHeader } from '@commandatlas/shared/security.js';
import { resolveAuthMode } from '@commandatlas/shared/auth.js';

// Validate AUTH_MODE at startup — fail loudly on invalid values
const AUTH_MODE = resolveAuthMode(process.env.AUTH_MODE);

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_ORIGIN = process.env.FRONTEND_URL || 'http://localhost:3000';

app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);

app.use((req, res, next) => {
  if (req.headers['x-original-url'] || req.headers['x-rewrite-url']) {
    return res.status(400).json({ error: 'Invalid proxy override header' });
  }
  const host = normalizeHostHeader(req.headers.host);
  if (!host) {
    return res.status(400).json({ error: 'Invalid Host header' });
  }
  const xfh = req.headers['x-forwarded-host'];
  if (process.env.TRUST_PROXY !== 'true' && xfh) {
    const parsedXfh = normalizeHostHeader(Array.isArray(xfh) ? xfh[0] : xfh);
    if (!parsedXfh || parsedXfh !== host) {
      return res.status(400).json({ error: 'Untrusted forwarded host header' });
    }
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Vary', 'Authorization');
  next();
});

const allowedOrigins = new Set(
  FRONTEND_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean)
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  })
);
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object' && hasDangerousKeys(req.body)) {
    return res.status(400).json({ error: 'Invalid request payload' });
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/v1/auth', authRoutes);

app.use('/api/sync', csrfProtection, syncRoutes);
app.use('/api/v1/sync', csrfProtection, syncRoutes);

app.use('/api/contributions', contributionsRoutes);
app.use('/api/v1/contributions', contributionsRoutes);

app.use('/api/analytics', analyticsRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

app.use('/api/academy', academyRoutes);
app.use('/api/v1/academy', academyRoutes);

app.get('/api/health', async (_req, res) => {
  try {
    // Verify Prisma can reach the database
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      service: 'commandatlas-server',
      db: 'connected',
      authMode: AUTH_MODE,
    });
  } catch {
    res.status(503).json({ status: 'degraded', service: 'commandatlas-server', db: 'unreachable' });
  }
});

if (process.env.NODE_ENV !== 'test') {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('FATAL: DATABASE_URL environment variable is missing.');
    process.exit(1);
  }

  // Verify Prisma Client can connect, then start the server
  prisma
    .$connect()
    .then(() => {
      console.log(`[SERVER] Database connected successfully via Prisma.`);
      app.listen(PORT, () => {
        console.log(`[SERVER] CommandAtlas backend running on port ${PORT}`);
      });

      // Session TTL cleanup — runs every hour.
      // Postgres has no native TTL index like MongoDB, so we delete expired
      // Session rows on a schedule. Hourly is sufficient because session reads
      // already check expiresAt (treating expired rows as invalid), so this
      // cron is only for storage hygiene, not correctness.
      cron.schedule('0 * * * *', async () => {
        try {
          const result = await prisma.session.deleteMany({
            where: { expiresAt: { lt: new Date() } },
          });
          if (result.count > 0) {
            console.log(`Session cleanup: removed ${result.count} expired session(s)`);
          }
        } catch (err) {
          console.error('Session cleanup error:', err.message);
        }
      });
    })
    .catch((err) => {
      console.error('FATAL: Failed to connect to database:', err.message);
      process.exit(1);
    });
}

export default app;
