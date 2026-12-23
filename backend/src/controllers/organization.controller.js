import { organizationService } from '../services/organization.service.js';
import { writeAuditLog } from '../services/auditLog.service.js';
import { successResponse } from '../utils/apiResponse.js';

export const listOrganizations = async (req, res, next) => {
  try {
    const result = await organizationService.list(req.query, req.user);
    return successResponse(res, result.items, { meta: { page: result.page, limit: result.limit, total: result.total, pages: result.pages } });
  } catch (error) { return next(error); }
};

export const getOrganization = async (req, res, next) => {
  try { return successResponse(res, await organizationService.get(req.params.id, req.user)); }
  catch (error) { return next(error); }
};

export const createOrganization = async (req, res, next) => {
  try { return successResponse(res, await organizationService.create(req.body), { statusCode: 201 }); }
  catch (error) { return next(error); }
};

export const updateOrganization = async (req, res, next) => {
  try {
    const organization = await organizationService.update(req.params.id, req.body, req.user);
    if (req.user.role === 'ADMIN') {
      await writeAuditLog({
        req,
        actorUserId: req.user.id,
        actorRole: req.user.role,
        organizationId: organization.id || organization._id,
        action: 'ORGANIZATION_UPDATED',
        resourceType: 'Organization',
        resourceId: organization.id || organization._id,
        metadata: {
          type: organization.type || null,
          status: organization.status || null,
          verificationStatus: organization.verificationStatus || null,
          fields: Object.keys(req.body),
        },
      });
    }
    return successResponse(res, organization);
  } catch (error) { return next(error); }
};
