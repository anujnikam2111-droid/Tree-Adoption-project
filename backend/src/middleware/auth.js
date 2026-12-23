import crypto from 'node:crypto';
import { getFirestore } from '../database/firestore.js';
import { CONFIG } from '../config/constants.js';
import { authService } from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';
import { firebaseAdminAuth } from '../config/firebase.js';

const bearerToken = (req) => {
  const header = req.header('authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
};

const documentData = (snapshot) => (
  snapshot?.exists ? { ...snapshot.data(), _id: snapshot.id, id: snapshot.id } : null
);

const findByIdOrField = async (collection, id, field) => {
  const reference = getFirestore().collection(collection);
  const direct = await reference.doc(id).get();
  if (direct.exists) return documentData(direct);
  const result = await reference.where(field, '==', id).limit(1).get();
  return result.empty ? null : documentData(result.docs[0]);
};

const authenticateToken = async (token) => {
  try {
    const firebaseToken = await firebaseAdminAuth().verifyIdToken(token, true);
    return authService.authenticateFirebaseToken(firebaseToken);
  } catch (firebaseError) {
    if (firebaseError instanceof AppError) throw firebaseError;
    throw new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN');
  }
};

const setRequestUser = (req, user) => {
  req.user = {
    id: user.id || user._id,
    role: user.role,
    name: user.displayName,
    organizationId: user.organizationId || null,
    document: user,
  };
};

export const authenticateUser = async (req, res, next) => {
  try {
    const token = bearerToken(req);
    if (!token) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED');
    const { user } = await authenticateToken(token);
    setRequestUser(req, user);
    return next();
  } catch (error) {
    return next(error);
  }
};

export const optionalAuthenticateUser = async (req, res, next) => {
  const token = bearerToken(req);
  if (!token) return next();
  try {
    const { user } = await authenticateToken(token);
    setRequestUser(req, user);
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireRole = (...allowedRoles) => async (req, res, next) => {
  await authenticateUser(req, res, (error) => {
    if (error) return next(error);
    // Platform admins are superusers and satisfy every role gate.
    if (req.user.role !== CONFIG.ROLES.ADMIN && !allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'));
    }
    return next();
  });
};

export const requireOrganizationAccess = async (req, res, next) => {
  try {
    if ([CONFIG.ROLES.GOVERNMENT, CONFIG.ROLES.ADMIN].includes(req.user.role)) return next();
    if (!req.user.organizationId) throw new AppError('Organization access is required.', 403, 'ORGANIZATION_ACCESS_DENIED');

    const requestedOrganizationId = req.body?.organizationId
      || req.query?.organizationId
      || req.params?.organizationId;
    if (requestedOrganizationId && requestedOrganizationId !== req.user.organizationId) {
      throw new AppError('You cannot access another organization.', 403, 'ORGANIZATION_ACCESS_DENIED');
    }

    const resourceId = req.params.id || req.params.deviceId || req.params.zoneId;
    if (resourceId) {
      const resources = await Promise.all([
        findByIdOrField('monitoringZones', resourceId, 'zoneCode'),
        findByIdOrField('devices', resourceId, 'deviceId'),
      ]);
      const resource = resources.find(Boolean);
      if (resource && resource.organizationId !== req.user.organizationId) {
        throw new AppError('You cannot access another organization.', 403, 'ORGANIZATION_ACCESS_DENIED');
      }
      if (!resource) throw new AppError('The requested resource was not found.', 404, 'RESOURCE_NOT_FOUND');
    }
    req.organizationScope = req.user.organizationId;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireTreeAccess = async (req, res, next) => {
  try {
    const treeId = req.params.treeId || req.params.id;
    if (req.user.role !== CONFIG.ROLES.ADOPTER) return next();
    const tree = await findByIdOrField('trees', treeId, 'treeCode');
    const adoptionQuery = getFirestore().collection('adoptions')
      .where('adopterId', '==', req.user.id)
      .where('treeId', '==', tree?.id || '')
      .where('status', '==', 'ACTIVE')
      .limit(1);
    const adoption = tree ? await adoptionQuery.get() : null;
    if (!adoption || adoption.empty) {
      throw new AppError('You can only access trees you have adopted.', 403, 'TREE_ACCESS_DENIED');
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireAdoptionAccess = async (req, res, next) => {
  try {
    if (req.user.role !== CONFIG.ROLES.ADOPTER) return next();
    const adoptionId = req.params.adoptionId || req.params.id;
    const adoption = documentData(await getFirestore().collection('adoptions').doc(adoptionId).get());
    if (!adoption || adoption.adopterId !== req.user.id) {
      throw new AppError('You can only access your own adoption records.', 403, 'ADOPTION_ACCESS_DENIED');
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireMonitoringAccess = async (req, res, next) => {
  try {
    await authenticateUser(req, res, async (error) => {
      if (error) return next(error);
      if (req.user.role === CONFIG.ROLES.GOVERNMENT) return next();
      if (req.user.role === CONFIG.ROLES.NGO) {
        const tree = await findByIdOrField('trees', req.params.treeId, 'treeCode');
        if (!tree || tree.organizationId !== req.user.organizationId) {
          return next(new AppError("You cannot access another organization's tree.", 403, 'TREE_ACCESS_DENIED'));
        }
        return next();
      }
      return requireTreeAccess(req, res, next);
    });
  } catch (error) {
    return next(error);
  }
};

export const requireDeviceOrganizationAccess = async (req, res, next) => {
  try {
    if (![CONFIG.ROLES.NGO, CONFIG.ROLES.GOVERNMENT, CONFIG.ROLES.ADMIN].includes(req.user.role)) {
      throw new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN');
    }
    const requestedDeviceId = req.params.deviceId || req.params.id || req.body?.deviceId;
    if (typeof requestedDeviceId !== 'string' || !requestedDeviceId.trim()) {
      throw new AppError('A device is required.', 400, 'DEVICE_ID_REQUIRED');
    }
    const device = await findByIdOrField('devices', requestedDeviceId.trim(), 'deviceId');
    if (!device) throw new AppError('Device not found.', 404, 'DEVICE_NOT_FOUND');
    if (req.user.role === CONFIG.ROLES.NGO && device.organizationId !== req.user.organizationId) {
      throw new AppError('You cannot access another organization.', 403, 'ORGANIZATION_ACCESS_DENIED');
    }
    req.device = device;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireDeviceAuth = async (req, res, next) => {
  try {
    const deviceId = req.body?.deviceId;
    const apiKey = req.headers['x-device-api-key'];
    if (!deviceId || typeof apiKey !== 'string' || !apiKey) {
      return next(new AppError('Device credentials are required.', 401, 'DEVICE_AUTHENTICATION_REQUIRED'));
    }

    const device = await findByIdOrField('devices', deviceId, 'deviceId');
    if (!device || !device.apiKeyHash || device.status !== 'ACTIVE') {
      return next(new AppError('Device credentials are invalid.', 401, 'INVALID_DEVICE_CREDENTIALS'));
    }

    const receivedHash = crypto.createHash('sha256').update(apiKey).digest('hex');
    const expected = Buffer.from(device.apiKeyHash, 'hex');
    const received = Buffer.from(receivedHash, 'hex');
    if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
      return next(new AppError('Device credentials are invalid.', 401, 'INVALID_DEVICE_CREDENTIALS'));
    }
    if (!device.assignedMonitoringZoneId) {
      return next(new AppError('The device is not assigned to a monitoring zone.', 409, 'DEVICE_NOT_ASSIGNED'));
    }
    const monitoringZone = await findByIdOrField('monitoringZones', device.assignedMonitoringZoneId, 'zoneCode');
    if (!monitoringZone) {
      return next(new AppError('The device monitoring zone could not be found.', 409, 'ZONE_NOT_FOUND'));
    }
    req.device = device;
    req.monitoringZone = monitoringZone;
    return next();
  } catch (error) {
    return next(error);
  }
};
