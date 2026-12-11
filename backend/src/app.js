import http from 'http';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { initSocket } from './config/socket.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import tokenRoutes from './routes/tokenRoutes.js';
import queueRoutes from './routes/queueRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

export function resolveCorsOrigin(rawClientUrls = 'http://localhost:5173') {
  const allowedOrigins = rawClientUrls
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins;
}

/**
 * Build and configure the Express app, HTTP server, and Socket.IO instance
 * without connecting to MongoDB or binding a port.
 */
export function createAppServer({ clientOrigin } = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  const corsOrigin =
    clientOrigin !== undefined
      ? clientOrigin
      : resolveCorsOrigin(process.env.CLIENT_URL);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // Lightweight in-memory rate limiting on auth endpoints in non-test environments
  if (process.env.NODE_ENV !== 'test') {
    const authHits = new Map();
    const WINDOW_MS = 15 * 60 * 1000;
    const MAX_AUTH_ATTEMPTS = 60;

    app.use('/api/auth', (req, res, next) => {
      if (req.method !== 'POST') return next();
      const ip = req.ip || 'unknown';
      const now = Date.now();
      const entry = authHits.get(ip);
      if (!entry || now > entry.resetAt) {
        authHits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
        return next();
      }
      entry.count += 1;
      if (entry.count > MAX_AUTH_ATTEMPTS) {
        return res.status(429).json({
          success: false,
          message: 'Too many authentication attempts. Please try again later.',
        });
      }
      return next();
    });
  }

  app.use(
    '/uploads',
    express.static(fileURLToPath(new URL('../uploads', import.meta.url)))
  );

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/doctors', doctorRoutes);
  app.use('/api/tokens', tokenRoutes);
  app.use('/api/queue', queueRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  const httpServer = http.createServer(app);
  const io = initSocket(httpServer, corsOrigin);

  return { app, httpServer, io };
}
