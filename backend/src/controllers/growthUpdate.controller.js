import { growthUpdateService } from '../services/growthUpdate.service.js';
import { successResponse } from '../utils/apiResponse.js';

export const listGrowthUpdates = async (req, res, next) => {
  try {
    return successResponse(res, await growthUpdateService.listForTree(req.params.treeId));
  } catch (error) { return next(error); }
};

export const createGrowthUpdate = async (req, res, next) => {
  try {
    const update = await growthUpdateService.create(req.params.treeId, req.user, req.body);
    return successResponse(res, update, { statusCode: 201 });
  } catch (error) { return next(error); }
};

export const updateGrowthUpdate = async (req, res, next) => {
  try {
    return successResponse(res, await growthUpdateService.update(
      req.params.treeId,
      req.params.updateId,
      req.user,
      req.body,
    ));
  } catch (error) { return next(error); }
};

export const deleteGrowthUpdate = async (req, res, next) => {
  try {
    return successResponse(res, await growthUpdateService.remove(
      req.params.treeId,
      req.params.updateId,
      req.user,
    ));
  } catch (error) { return next(error); }
};
