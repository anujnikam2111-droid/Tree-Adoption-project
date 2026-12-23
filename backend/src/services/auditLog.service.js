import { getFirestore } from '../database/firestore.js';

export const writeAuditLog = async ({
  req,
  actorUserId,
  actorRole,
  organizationId,
  action,
  resourceType,
  resourceId,
  result = 'SUCCESS',
  metadata = {},
}) => {
  try {
    await getFirestore().collection('auditLogs').add({
      actorUserId: actorUserId || null,
      actorRole: actorRole || null,
      organizationId: organizationId || null,
      action,
      resourceType: resourceType || null,
      resourceId: resourceId || null,
      result,
      requestId: req?.requestId || null,
      metadata: { ...metadata, ipAddress: req?.ip || null },
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[AuditLog] Failed to write audit record:', error.message);
  }
};
