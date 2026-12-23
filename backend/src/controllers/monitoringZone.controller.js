import { monitoringZoneService } from '../services/monitoringZone.service.js';
import { successResponse } from '../utils/apiResponse.js';

export const listZones = async (req, res, next) => {
  try {
    const result = await monitoringZoneService.list(req.query, req.user);
    return successResponse(res, result.items, { meta: { page: result.page, limit: result.limit, total: result.total, pages: result.pages } });
  } catch (error) { return next(error); }
};
export const getZone = async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.get(req.params.id, req.user)); }
  catch (error) { return next(error); }
};
export const createZone = async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.create(req.body, req.user), { statusCode: 201 }); }
  catch (error) { return next(error); }
};
export const updateZone = async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.update(req.params.id, req.body, req.user)); }
  catch (error) { return next(error); }
};
export const addTrees = async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.addTrees(req.params.id, req.body.treeIds, req.user)); }
  catch (error) { return next(error); }
};
export const removeTree = async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.removeTree(req.params.id, req.params.treeId, req.user)); }
  catch (error) { return next(error); }
};
export const assignDevice = async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.assignDevice(req.params.id, req.body.deviceId, req.user)); }
  catch (error) { return next(error); }
};
export const unassignDevice = async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.unassignDevice(req.params.id, req.user)); }
  catch (error) { return next(error); }
};
export const zoneStatus = async (req, res, next) => {
  try { return successResponse(res, await monitoringZoneService.status(req.params.id, req.user)); }
  catch (error) { return next(error); }
};
