import { Router } from 'express';
import { telemetryService } from '../services/telemetry.service.js';
import { requireDeviceAuth } from '../middleware/auth.js';

const router = Router();

// POST /api/v1/telemetry - ESP32 Telemetry Ingestion API
router.post('/', requireDeviceAuth, async (req, res, next) => {
  try {
    const result = await telemetryService.processTelemetry(req.body, req.device);
    const statusCode = result.isDuplicate ? 200 : 201;
    res.status(statusCode).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
