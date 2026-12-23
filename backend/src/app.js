import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { ALLOWED_ORIGINS } from './config/env.js';
import { requestContext } from './middleware/requestContext.js';
import { requestLogger } from './middleware/requestLogger.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { health, readiness } from './controllers/system.controller.js';
import zoneRoutes from './routes/zone.routes.js';
import deviceRoutes from './routes/device.routes.js';
import telemetryRoutes from './routes/telemetry.routes.js';
import treeMonitoringRoutes from './routes/treeMonitoring.routes.js';
import systemRoutes from './routes/system.routes.js';
import authRoutes from './routes/auth.routes.js';
import treeRoutes from './routes/tree.routes.js';
import organizationRoutes from './routes/organization.routes.js';
import adoptionRoutes from './routes/adoption.routes.js';
import adminRoutes from './routes/admin.routes.js';
import { openapi } from './openapi.js';

export const createApp = () => {
  const app = express();

  app.disable('x-powered-by');
  // API payloads are per-user and must never be answered with 304 Not Modified.
  app.set('etag', false);
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(requestContext);
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.has(origin)) return callback(null, true);
      return callback(new Error('Origin is not allowed by CORS policy.'));
    },
    credentials: true,
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);
  app.use('/api', apiRateLimiter);

  app.get('/health', health);
  app.get('/ready', readiness);
  app.get('/api/health', health);
  app.get('/api/health/ready', readiness);
  app.get('/api/v1/system/health', health);
  app.get('/api/v1/system/ready', readiness);
  app.get('/api/docs/openapi.json', (req, res) => res.json(openapi));
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/organizations', organizationRoutes);
  app.use('/api/v1/adoptions', adoptionRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use('/api/v1/monitoring-zones', zoneRoutes);
  app.use('/api/v1/devices', deviceRoutes);
  app.use('/api/v1/telemetry', telemetryRoutes);
  app.use('/api/v1/trees', treeMonitoringRoutes);
  app.use('/api/v1/trees', treeRoutes);
  app.use('/api/v1/system', systemRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};
