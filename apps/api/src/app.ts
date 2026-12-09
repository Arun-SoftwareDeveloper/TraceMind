import crypto from 'node:crypto';
import cors from 'cors';
import express from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/error.middleware.js';
import { authRouter } from './routes/auth.routes.js';
import { billingRouter } from './routes/billing.routes.js';
import { dashboardRouter } from './routes/dashboard.routes.js';
import { healthRouter } from './routes/health.routes.js';
import { incidentRouter } from './routes/incident.routes.js';
import { integrationRouter } from './routes/integration.routes.js';
import { investigationRouter } from './routes/investigation.routes.js';
import { logRouter } from './routes/log.routes.js';
import { metricsRouter } from './routes/metrics.routes.js';
import { notificationRouter } from './modules/notifications/email/email.routes.js';
import { reportRouter } from './routes/report.routes.js';
import { serviceRouter } from './routes/service.routes.js';
import { workspaceRouter } from './routes/workspace.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(mongoSanitize());
  app.use((req, res, next) => {
    const reqId = (req.headers['x-request-id'] as string) || crypto.randomUUID();
    res.setHeader('X-Request-Id', reqId);
    next();
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 1000 : 100,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api/health', healthRouter);
  app.use('/metrics', metricsRouter);
  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/workspaces', workspaceRouter);
  app.use('/api/logs', logRouter);
  app.use('/api/incidents', incidentRouter);
  app.use('/api/investigations', investigationRouter);
  app.use('/api/reports', reportRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/services', serviceRouter);
  app.use('/api/integrations', integrationRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/billing', billingRouter);

  app.use(errorHandler);

  return app;
}
