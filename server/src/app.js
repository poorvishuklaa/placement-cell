import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';

import { env } from './config/env.js';
import { authenticate, authorize } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import studentRoutes from './routes/students.js';
import driveRoutes from './routes/drives.js';
import placementRoutes from './routes/placements.js';
import forumRoutes from './routes/forum.js';
import billRoutes from './routes/bills.js';
import alumniRoutes from './routes/alumni.js';
import execomRoutes from './routes/execom.js';
import statsRoutes from './routes/stats.js';
import mailRoutes from './routes/mail.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1); // behind Render / Railway / Nginx
  app.use(helmet());
  if (env.clientUrl) app.use(cors({ origin: env.clientUrl.split(','), credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  if (!env.isTest) app.use(morgan(env.isProd ? 'combined' : 'dev'));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', uptime: process.uptime() });
  });

  app.use('/api/auth', authRoutes);

  // Everything below requires a logged-in user
  app.use('/api', authenticate);
  app.use('/api/students', studentRoutes);
  app.use('/api/drives', driveRoutes);
  app.use('/api/placements', placementRoutes);
  app.use('/api/forum', forumRoutes);
  app.use('/api/alumni', alumniRoutes);
  app.use('/api/bills', authorize('admin', 'execom'), billRoutes);
  app.use('/api/stats', authorize('admin', 'execom'), statsRoutes);
  app.use('/api/mail', authorize('admin', 'execom'), mailRoutes);
  app.use('/api/execom', authorize('admin'), execomRoutes);
  app.use('/api', notFoundHandler);

  // In production Express also serves the built React app (single deployable unit)
  const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist, { maxAge: '1y', index: false }));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
