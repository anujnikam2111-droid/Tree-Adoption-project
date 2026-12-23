import { Router } from 'express';
import { monitoringZoneService } from '../services/monitoringZone.service.js';
import { telemetryService } from '../services/telemetry.service.js';
import { treeMonitoringService } from '../services/treeMonitoring.service.js';
import {
  AssignZoneDeviceSchema,
  CreateMonitoringZoneSchema,
  UpdateMonitoringZoneSchema,
  ZoneListQuerySchema,
  ZoneTreeMembershipSchema,
} from '../schemas/monitoringZone.schemas.js';
import { validate } from '../middleware/validate.js';
import { requireOrganizationAccess, requireRole } from '../middleware/auth.js';
import { CONFIG } from '../config/constants.js';
import { successResponse } from '../utils/apiResponse.js';
import { writeAuditLog } from '../services/auditLog.service.js';

const manager = [requireRole(CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT), requireOrganizationAccess];
const router = Router();

const auditAdminAction = async (req, { action, resourceId, organizationId, metadata = {} }) => {
  if (req.user.role !== CONFIG.ROLES.ADMIN) return;
  await writeAuditLog({
    req,
    actorUserId: req.user.id,
    actorRole: req.user.role,
    organizationId: organizationId || null,
    action,
    resourceType: 'MonitoringZone',
    resourceId,
    metadata,
  });
};

router.get('/', ...manager, validate(ZoneListQuerySchema, 'query'), async (req, res, next) => {
  try {
    const result = await monitoringZoneService.list(req.query, req.user);
    return successResponse(res, result.items, { meta: { page: result.page, limit: result.limit, total: result.total, pages: result.pages } });
  } catch (error) { return next(error); }
});

router.get('/monitoring/latest', ...manager, validate(ZoneListQuerySchema, 'query'), async (req, res, next) => {
  try {
    const result = await monitoringZoneService.list(req.query, req.user);
    const readings = await telemetryService.getLatestForZones(result.items.map((zone) => zone._id));
    return successResponse(res, readings.map((reading) => ({
      ...reading,
      timestamp: new Date(reading.timestamp).toISOString(),
      receivedAt: reading.receivedAt ? new Date(reading.receivedAt).toISOString() : null,
      monitoringZoneId: String(reading.monitoringZoneId),
    })), { meta: { page: result.page, limit: result.limit, total: result.total, pages: result.pages } });
  } catch (error) { return next(error); }
});

router.post('/', ...manager, validate(CreateMonitoringZoneSchema), async (req, res, next) => {
  try {
    const zone = await monitoringZoneService.create(req.body, req.user);
    await auditAdminAction(req, {
      action: 'ZONE_CREATED',
      resourceId: zone.id || zone._id,
      organizationId: zone.organizationId,
      metadata: { zoneCode: zone.zoneCode || null },
    });
    return successResponse(res, zone, { statusCode: 201 });
  } catch (error) { return next(error); }
});

router.get('/:id', ...manager, async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.get(req.params.id, req.user)); }
  catch (error) { return next(error); }
});

router.patch('/:id', ...manager, validate(UpdateMonitoringZoneSchema), async (req, res, next) => {
  try {
    const zone = await monitoringZoneService.update(req.params.id, req.body, req.user);
    await auditAdminAction(req, {
      action: 'ZONE_UPDATED',
      resourceId: zone.id || zone._id,
      organizationId: zone.organizationId,
      metadata: { zoneCode: zone.zoneCode || null, fields: Object.keys(req.body) },
    });
    return successResponse(res, zone);
  } catch (error) { return next(error); }
});

router.post('/:id/trees', ...manager, validate(ZoneTreeMembershipSchema), async (req, res, next) => {
  try {
    const result = await monitoringZoneService.addTrees(req.params.id, req.body.treeIds, req.user);
    await auditAdminAction(req, {
      action: 'ZONE_TREES_ASSOCIATED',
      resourceId: result.zone?.id || req.params.id,
      organizationId: result.zone?.organizationId,
      metadata: { treeIds: result.associatedTrees || req.body.treeIds },
    });
    return successResponse(res, result);
  } catch (error) { return next(error); }
});

router.delete('/:id/trees/:treeId', ...manager, async (req, res, next) => {
  try {
    const zone = await monitoringZoneService.removeTree(req.params.id, req.params.treeId, req.user);
    await auditAdminAction(req, {
      action: 'ZONE_TREE_REMOVED',
      resourceId: zone.id || req.params.id,
      organizationId: zone.organizationId,
      metadata: { treeId: req.params.treeId },
    });
    return successResponse(res, zone);
  } catch (error) { return next(error); }
});

router.post('/:id/device', ...manager, validate(AssignZoneDeviceSchema), async (req, res, next) => {
  try {
    const zone = await monitoringZoneService.assignDevice(req.params.id, req.body.deviceId, req.user);
    await auditAdminAction(req, {
      action: 'ZONE_DEVICE_ASSIGNED',
      resourceId: zone.id || req.params.id,
      organizationId: zone.organizationId,
      metadata: { deviceId: req.body.deviceId },
    });
    return successResponse(res, zone);
  } catch (error) { return next(error); }
});

router.delete('/:id/device', ...manager, async (req, res, next) => {
  try {
    const zone = await monitoringZoneService.unassignDevice(req.params.id, req.user);
    await auditAdminAction(req, {
      action: 'ZONE_DEVICE_UNASSIGNED',
      resourceId: zone.id || req.params.id,
      organizationId: zone.organizationId,
    });
    return successResponse(res, zone);
  } catch (error) { return next(error); }
});

router.get('/:id/status', ...manager, async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.status(req.params.id, req.user)); }
  catch (error) { return next(error); }
});

router.get('/:id/monitoring/latest', ...manager, async (req, res, next) => {
  try {
    const latest = await treeMonitoringService.getLatestZoneMonitoring(req.params.id);
    return successResponse(res, latest);
  } catch (error) { return next(error); }
});

router.get('/:id/monitoring/history', ...manager, async (req, res, next) => {
  try {
    const history = await telemetryService.getHistoryForZone(req.params.id, {
      timeframe: req.query.timeframe,
      from: req.query.from,
      to: req.query.to,
      interval: req.query.interval,
      page: req.query.page,
      limit: req.query.limit,
    });
    if (!history) return next(Object.assign(new Error('Monitoring zone not found.'), { statusCode: 404, code: 'ZONE_NOT_FOUND', isOperational: true }));
    return successResponse(res, history);
  } catch (error) { return next(error); }
});

export default router;
