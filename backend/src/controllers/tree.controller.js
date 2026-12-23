import { treeService } from '../services/tree.service.js';
import { writeAuditLog } from '../services/auditLog.service.js';
import { successResponse } from '../utils/apiResponse.js';

export const listTrees = async (req, res, next) => {
  try {
    const result = await treeService.list(req.query, req.user || { role: 'PUBLIC' });
    return successResponse(res, result.items, { meta: { page: result.page, limit: result.limit, total: result.total, pages: result.pages } });
  } catch (error) { return next(error); }
};

export const getTree = async (req, res, next) => {
  try {
    const tree = await treeService.get(req.params.id);
    if (!tree) return next(Object.assign(new Error('Tree not found.'), { statusCode: 404, code: 'TREE_NOT_FOUND', isOperational: true }));
    if (req.user?.role === 'NGO' && (!req.user.organizationId || tree.organizationId !== req.user.organizationId)) {
      return next(Object.assign(new Error('You cannot access another organization’s tree.'), {
        statusCode: 403, code: 'TREE_ACCESS_DENIED', isOperational: true,
      }));
    }
    return successResponse(res, tree);
  } catch (error) { return next(error); }
};

export const createTree = async (req, res, next) => {
  try {
    const tree = await treeService.create(req.body, req.user);
    if (req.user.role === 'ADMIN') {
      await writeAuditLog({
        req,
        actorUserId: req.user.id,
        actorRole: req.user.role,
        organizationId: tree.organizationId || null,
        action: 'TREE_CREATED',
        resourceType: 'Tree',
        resourceId: tree.id || tree._id,
        metadata: { treeCode: tree.treeCode || null },
      });
    }
    return successResponse(res, tree, { statusCode: 201 });
  } catch (error) { return next(error); }
};

export const updateTree = async (req, res, next) => {
  try {
    const tree = await treeService.update(req.params.id, req.body, req.user);
    if (req.user.role === 'ADMIN') {
      await writeAuditLog({
        req,
        actorUserId: req.user.id,
        actorRole: req.user.role,
        organizationId: tree.organizationId || null,
        action: 'TREE_UPDATED',
        resourceType: 'Tree',
        resourceId: tree.id || tree._id,
        metadata: { treeCode: tree.treeCode || null, fields: Object.keys(req.body) },
      });
    }
    return successResponse(res, tree);
  } catch (error) { return next(error); }
};

export const deleteTree = async (req, res, next) => {
  try {
    const tree = await treeService.remove(req.params.id, req.user);
    await writeAuditLog({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      organizationId: tree.organizationId || null,
      action: 'TREE_DELETED',
      resourceType: 'Tree',
      resourceId: tree.id || tree._id,
      metadata: { treeCode: tree.treeCode || null },
    });
    return successResponse(res, {
      id: tree.id || tree._id,
      treeCode: tree.treeCode || null,
      deleted: true,
    });
  } catch (error) { return next(error); }
};
