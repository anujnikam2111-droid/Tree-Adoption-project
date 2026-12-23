import { Router } from 'express';
import { seedDatabase } from '../scripts/seed.js';
import { telemetryService } from '../services/telemetry.service.js';
import { requireDeviceOrganizationAccess, requireRole } from '../middleware/auth.js';
import { CONFIG } from '../config/constants.js';
import { ENV } from '../config/env.js';
import { health, readiness } from '../controllers/system.controller.js';

const router = Router();

router.get('/health', health);
router.get('/ready', readiness);

// Destructive maintenance endpoint. Available only outside production and only to ADMIN.
if (ENV.NODE_ENV !== 'production') {
  router.post('/seed', requireRole(CONFIG.ROLES.ADMIN), async (req, res, next) => {
    try {
      const force = req.query.force === 'true' || req.body?.force === true;
      if (force && req.query.confirm !== 'reset') {
        return res.status(400).json({
          error: 'CONFIRMATION_REQUIRED',
          message: 'Re-seeding with force deletes seeded collections. Re-send with ?confirm=reset.',
        });
      }
      const result = await seedDatabase(force);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  });
}

// Development-only compatibility endpoint. Production uses the authenticated ESP32 endpoint.
if (ENV.NODE_ENV !== 'production') {
  router.post('/simulate', requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireDeviceOrganizationAccess, async (req, res, next) => {
    try {
      const deviceId = req.device.deviceId;
      const timestamp = req.body.timestamp || new Date().toISOString();
      const adcValue = req.body.adcValue ?? Math.round(1200 + (Math.random() - 0.5) * 200);
      const payload = {
        deviceId,
        payloadId: `system-simulation-${deviceId}-${Date.now()}`,
        timestamp,
        airQuality: { value: adcValue, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
        temperature: { value: Number((27.2 + (Math.random() - 0.5) * 2).toFixed(1)), unit: '°C' },
        humidity: { value: Number((68.5 + (Math.random() - 0.5) * 5).toFixed(1)), unit: '%' },
        firmwareVersion: '1.2.4',
      };
      const result = await telemetryService.processTelemetry(payload);
      res.status(201).json({ success: true, message: `Simulated telemetry from ${deviceId} processed successfully.`, result });
    } catch (err) {
      next(err);
    }
  });
}

export default router;
