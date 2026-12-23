import { adminService } from '../services/admin.service.js';
import { writeAuditLog } from '../services/auditLog.service.js';
import { successResponse } from '../utils/apiResponse.js';

export const listUsers = async (req, res, next) => {
  try {
    const result = await adminService.listUsers(req.query);
    return successResponse(res, result.items, {
      meta: { page: result.page, limit: result.limit, total: result.total, pages: result.pages },
    });
  } catch (error) {
    return next(error);
  }
};

export const listOrganizations = async (req, res, next) => {
  try {
    return successResponse(res, await adminService.listOrganizations());
  } catch (error) {
    return next(error);
  }
};

export const overview = async (req, res, next) => {
  try {
    return successResponse(res, await adminService.overview());
  } catch (error) {
    return next(error);
  }
};

export const impact = async (req, res, next) => {
  try {
    return successResponse(res, await adminService.environmentalImpact());
  } catch (error) {
    return next(error);
  }
};

export const listAdoptions = async (req, res, next) => {
  try {
    const result = await adminService.listAdoptions(req.query);
    return successResponse(res, result.items, {
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        pages: result.pages,
        scanLimited: result.scanLimited,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const user = await adminService.updateUserRole(req.user, req.params.userId, req.body);
    await writeAuditLog({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'ADMIN_USER_ROLE_UPDATED',
      resourceType: 'User',
      resourceId: user.id,
      metadata: { role: user.role, organizationId: user.organizationId },
    });
    return successResponse(res, user);
  } catch (error) {
    return next(error);
  }
};
