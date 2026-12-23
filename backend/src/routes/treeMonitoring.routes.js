import { Router } from 'express';
import { treeMonitoringService } from '../services/treeMonitoring.service.js';
import { requireMonitoringAccess } from '../middleware/auth.js';
import { successResponse } from '../utils/apiResponse.js';

const router = Router();

// GET /api/v1/trees/:treeId/monitoring/latest
router.get('/:treeId/monitoring/latest', requireMonitoringAccess, async (req, res, next) => {
  try {
    const data = await treeMonitoringService.getLatestTreeMonitoring(req.params.treeId);
    return successResponse(res, data);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    next(err);
  }
});

// GET /api/v1/trees/:treeId/monitoring/history
router.get('/:treeId/monitoring/history', requireMonitoringAccess, async (req, res, next) => {
  try {
    const data = await treeMonitoringService.getHistoricalTreeMonitoring(req.params.treeId, {
      timeframe: req.query.timeframe,
      from: req.query.from,
      to: req.query.to,
      interval: req.query.interval,
      page: req.query.page,
      limit: req.query.limit,
    });
    res.json({ data });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
