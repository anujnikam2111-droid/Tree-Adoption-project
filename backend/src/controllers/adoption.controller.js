import { adoptionService } from '../services/adoption.service.js';
import { successResponse } from '../utils/apiResponse.js';

export const createAdoption = async (req, res, next) => {
  try {
    return successResponse(res, await adoptionService.create(req.params.treeId, req.user.id, req.body), { statusCode: 201 });
  } catch (error) { return next(error); }
};

export const listAdoptions = async (req, res, next) => {
  try { return successResponse(res, await adoptionService.listForAdopter(req.user.id)); }
  catch (error) { return next(error); }
};

export const getAdoption = async (req, res, next) => {
  try { return successResponse(res, await adoptionService.getForAdopter(req.params.id, req.user.id)); }
  catch (error) { return next(error); }
};

export const getCertificate = async (req, res, next) => {
  try { return successResponse(res, await adoptionService.getCertificate(req.params.certificateId)); }
  catch (error) { return next(error); }
};
