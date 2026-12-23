import { Router } from 'express';
import { deviceService } from '../services/device.service.js';
import { RegisterDeviceSchema, AssignDeviceSchema } from '../validators/schemas.js';
import { requireRole, requireOrganizationAccess } from '../middleware/auth.js';
import { CONFIG } from '../config/constants.js';
import { successResponse } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';
import { writeAuditLog } from '../services/auditLog.service.js';

const router = Router();

// GET list of registered devices
router.get('/', requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireOrganizationAccess, async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 100));
    const result = await deviceService.getAllDevices(
      req.user.role === CONFIG.ROLES.NGO ? req.user.organizationId : null,
      { page, limit },
    );
    res.json({
      count: result.total,
      data: result.items.map((device) => deviceService.toPublicDevice(device)),
      meta: { page: result.page, limit: result.limit, total: result.total, pages: result.pages },
    });

  } catch (err) {
    next(err);
  }
});

router.get('/summary', requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireOrganizationAccess, async (req, res, next) => {
  try {
    const summary = await deviceService.getStatusSummary(req.user.role === CONFIG.ROLES.NGO ? req.user.organizationId : null);
    res.json({ data: summary });
  } catch (err) { next(err); }
});

// POST register new ESP32 device (NGO / Government)
router.post('/', requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireOrganizationAccess, async (req, res, next) => {
  try {
    const validated = RegisterDeviceSchema.parse(req.body);
    const organizationId = req.user.role === CONFIG.ROLES.NGO
      ? req.user.organizationId
      : (req.body.organizationId || null);
    if (!organizationId) {
      throw new AppError('An organization is required to register a device.', 400, 'ORGANIZATION_REQUIRED');
    }
    const created = await deviceService.registerDevice({
      ...validated,
      organizationId,
    });
    if (req.user.role === CONFIG.ROLES.ADMIN) {
      await writeAuditLog({
        req,
        actorUserId: req.user.id,
        actorRole: req.user.role,
        organizationId,
        action: 'DEVICE_REGISTERED',
        resourceType: 'Device',
        resourceId: created.id || created._id,
        metadata: { deviceId: created.deviceId || validated.deviceId },
      });
    }
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/status', requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireOrganizationAccess, async (req, res, next) => {
  try {
    return successResponse(res, await deviceService.getDeviceStatus(req.params.id));
  } catch (error) { return next(error); }
});

// GET device details by ID
router.get('/:id', requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireOrganizationAccess, async (req, res, next) => {
  try {
    const device = await deviceService.getDeviceById(req.params.id);
    if (!device) {
      return res.status(404).json({ error: 'Not Found', message: `Device "${req.params.id}" not found.` });
    }
    res.json({ data: deviceService.toPublicDevice(device) });
  } catch (err) {
    next(err);
  }
});

// POST assign ESP32 to monitoring zone (NGO / Government)
router.post('/:id/assign-zone', requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireOrganizationAccess, async (req, res, next) => {
  try {
    const validated = AssignDeviceSchema.parse(req.body);
    const updated = await deviceService.assignToZone(req.params.id, validated.monitoringZoneId, { assignedBy: req.user.id });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// POST simulate device going offline (for testing/demo)
router.post('/:id/simulate-offline', requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireOrganizationAccess, async (req, res, next) => {
  try {
    const updated = await deviceService.simulateOffline(req.params.id);
    res.json({
      success: true,
      message: `Device ${req.params.id} timestamp pushed back to simulate offline status.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
});

// POST rotate an ESP32 API key (platform administrators only)
router.post('/:id/rotate-api-key', requireRole(CONFIG.ROLES.ADMIN), async (req, res, next) => {
  try {
    const rotated = await deviceService.rotateApiKey(req.params.id);
    await writeAuditLog({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      organizationId: rotated.organizationId || null,
      action: 'DEVICE_API_KEY_ROTATED',
      resourceType: 'Device',
      resourceId: rotated.id || rotated._id,
      metadata: { deviceId: rotated.deviceId },
    });
    return successResponse(res, rotated, {
      message: 'API key rotated. The previous key is invalid immediately; update the device provisioning configuration.',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
