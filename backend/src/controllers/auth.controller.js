import { authService } from '../services/auth.service.js';
import { successResponse } from '../utils/apiResponse.js';
import { writeAuditLog } from '../services/auditLog.service.js';

export const register = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    return successResponse(res, result, { statusCode: 201 });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body, req);
    await writeAuditLog({ req, actorUserId: result.user.id, actorRole: result.user.role, organizationId: result.user.organizationId, action: 'AUTH_LOGIN', resourceType: 'User', resourceId: result.user.id });
    return successResponse(res, result);
  } catch (error) {
    await writeAuditLog({ req, action: 'AUTH_LOGIN', resourceType: 'User', result: 'FAILURE', metadata: { code: error.code } });
    return next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const result = await authService.refresh(req.body.refreshToken);
    await writeAuditLog({ req, actorUserId: result.user.id, actorRole: result.user.role, organizationId: result.user.organizationId, action: 'AUTH_REFRESH', resourceType: 'User', resourceId: result.user.id });
    return successResponse(res, result);
  } catch (error) {
    await writeAuditLog({ req, action: error.code === 'REFRESH_TOKEN_REUSE' ? 'AUTH_REFRESH_REUSE' : 'AUTH_REFRESH_REJECTED', result: 'FAILURE', metadata: { code: error.code } });
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    await authService.logout(req.user.document);
    await writeAuditLog({ req, actorUserId: req.user.id, actorRole: req.user.role, organizationId: req.user.organizationId, action: 'AUTH_LOGOUT', resourceType: 'User', resourceId: req.user.id });
    return successResponse(res, null, { message: 'Signed out successfully.' });
  } catch (error) {
    return next(error);
  }
};

export const currentUser = (req, res) => successResponse(res, {
  user: authService.toPublicUser(req.user.document),
});
