import { getFirestore } from '../database/firestore.js';
import { AppError } from '../utils/AppError.js';
import { CONFIG } from '../config/constants.js';
import { isValidFirestoreId } from '../utils/firestoreId.js';
import { deviceService } from './device.service.js';
import { telemetryService } from './telemetry.service.js';

const USERS = 'users';
const ORGANIZATIONS = 'organizations';
const TREES = 'trees';
const ADOPTIONS = 'adoptions';
const ZONES = 'monitoringZones';
const AUDIT_LOGS = 'auditLogs';
const SEARCH_SCAN_LIMIT = 1000;
const ORGANIZATION_LIST_LIMIT = 1000;
const ADOPTION_SCAN_LIMIT = 500;
const IMPACT_SCAN_LIMIT = 5000;
const RELATED_FETCH_CHUNK = 300;

const normalize = (snapshot) => (
  snapshot.exists ? { ...snapshot.data(), _id: snapshot.id, id: snapshot.id } : null
);

const publicUser = (user) => ({
  id: user.id || user._id,
  email: user.email,
  displayName: user.displayName,
  role: user.role,
  organizationId: user.organizationId || null,
  status: user.status || 'ACTIVE',
  roleAssignedBy: user.roleAssignedBy || null,
  createdAt: user.createdAt || null,
});

const organizationSummary = (organization) => ({
  id: organization.id || organization._id,
  name: organization.name,
  type: organization.type,
  status: organization.status || 'ACTIVE',
});

const organizationTypeForRole = {
  [CONFIG.ROLES.NGO]: 'NGO',
  [CONFIG.ROLES.GOVERNMENT]: 'GOVERNMENT',
};

const fetchByIds = async (collectionName, ids) => {
  const uniqueIds = [...new Set(ids.filter((id) => typeof id === 'string' && id))];
  if (!uniqueIds.length) return [];
  const database = getFirestore();
  const chunks = [];
  for (let index = 0; index < uniqueIds.length; index += RELATED_FETCH_CHUNK) {
    chunks.push(uniqueIds.slice(index, index + RELATED_FETCH_CHUNK));
  }
  const snapshots = await Promise.all(chunks.map((chunk) => (
    database.getAll(...chunk.map((id) => database.collection(collectionName).doc(id)))
  )));
  return snapshots.flat().filter((snapshot) => snapshot.exists).map(normalize);
};

const adoptionRow = (adoption, tree, adopter) => ({
  id: adoption.id || adoption._id,
  status: adoption.status || 'UNKNOWN',
  adoptedAt: adoption.adoptedAt || adoption.createdAt || null,
  createdAt: adoption.createdAt || null,
  updatedAt: adoption.updatedAt || null,
  certificateId: adoption.certificateId || null,
  dedication: adoption.dedication || null,
  tree: tree ? {
    id: tree.id || tree._id,
    treeCode: tree.treeCode || null,
    speciesId: tree.speciesId || null,
    speciesName: tree.speciesName || null,
    organizationId: tree.organizationId || null,
    adoptionStatus: tree.adoptionStatus || null,
    status: tree.status || null,
    plantationDate: tree.plantationDate || null,
    activeMonitoringZoneId: tree.activeMonitoringZoneId || null,
  } : null,
  adopter: adopter ? {
    id: adopter.id || adopter._id,
    displayName: adopter.displayName || null,
    email: adopter.email || null,
    role: adopter.role || null,
    organizationId: adopter.organizationId || null,
    status: adopter.status || null,
  } : null,
});

export class AdminService {
  async listUsers({ page, limit, search, role }) {
    let baseQuery = getFirestore().collection(USERS);
    if (role) baseQuery = baseQuery.where('role', '==', role);

    if (search) {
      const needle = search.toLowerCase();
      const snapshot = await baseQuery.limit(SEARCH_SCAN_LIMIT).get();
      const users = snapshot.docs.map(normalize).filter((user) => (
        String(user.displayName || '').toLowerCase().includes(needle)
        || String(user.email || '').toLowerCase().includes(needle)
        || String(user.id || '').toLowerCase().includes(needle)
      ));
      users.sort((left, right) => (
        String(left.displayName || left.email || '').localeCompare(String(right.displayName || right.email || ''))
      ));
      const total = users.length;
      return {
        items: users.slice((page - 1) * limit, page * limit).map(publicUser),
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
        scanLimited: snapshot.size >= SEARCH_SCAN_LIMIT,
      };
    }

    const [countSnapshot, snapshot] = await Promise.all([
      baseQuery.count().get(),
      baseQuery.orderBy('displayName', 'asc').offset((page - 1) * limit).limit(limit).get(),
    ]);
    const total = countSnapshot.data().count;
    return {
      items: snapshot.docs.map(normalize).map(publicUser),
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    };
  }

  async listOrganizations() {
    const snapshot = await getFirestore().collection(ORGANIZATIONS)
      .orderBy('name', 'asc')
      .limit(ORGANIZATION_LIST_LIMIT)
      .get();
    return snapshot.docs.map(normalize).map(organizationSummary);
  }

  async overview() {
    const database = getFirestore();
    const countOf = (collection) => collection.count().get();

    const [
      userCount,
      treeCount,
      availableTreeCount,
      adoptedTreeCount,
      adoptionCount,
      activeAdoptionCount,
      organizationCount,
      ngoCount,
      governmentCount,
      zoneCount,
      deviceSummary,
    ] = await Promise.all([
      countOf(database.collection(USERS)),
      countOf(database.collection(TREES)),
      countOf(database.collection(TREES).where('adoptionStatus', '==', 'AVAILABLE')),
      countOf(database.collection(TREES).where('adoptionStatus', '==', 'ADOPTED')),
      countOf(database.collection(ADOPTIONS)),
      countOf(database.collection(ADOPTIONS).where('status', '==', 'ACTIVE')),
      countOf(database.collection(ORGANIZATIONS)),
      countOf(database.collection(ORGANIZATIONS).where('type', '==', 'NGO')),
      countOf(database.collection(ORGANIZATIONS).where('type', '==', 'GOVERNMENT')),
      countOf(database.collection(ZONES)),
      deviceService.getStatusSummary(),
    ]);

    let recentActivity = [];
    let activityUnavailable = false;
    try {
      const snapshot = await database.collection(AUDIT_LOGS).orderBy('createdAt', 'desc').limit(10).get();
      recentActivity = snapshot.docs.map(normalize).map((entry) => ({
        id: entry.id,
        action: entry.action || 'UNKNOWN_ACTION',
        actorRole: entry.actorRole || null,
        actorUserId: entry.actorUserId || null,
        resourceType: entry.resourceType || null,
        resourceId: entry.resourceId || null,
        result: entry.result || 'SUCCESS',
        role: entry.metadata?.role || null,
        createdAt: entry.createdAt || null,
      }));
    } catch (error) {
      activityUnavailable = true;
      console.error('[AdminOverview] Unable to load recent activity:', error.message);
    }

    const devices = {
      total: deviceSummary.online + deviceSummary.stale + deviceSummary.offline + deviceSummary.no_data,
      online: deviceSummary.online,
      stale: deviceSummary.stale,
      offline: deviceSummary.offline,
      noData: deviceSummary.no_data,
    };

    return {
      generatedAt: new Date().toISOString(),
      counts: {
        users: userCount.data().count,
        trees: {
          total: treeCount.data().count,
          available: availableTreeCount.data().count,
          adopted: adoptedTreeCount.data().count,
        },
        adoptions: {
          total: adoptionCount.data().count,
          active: activeAdoptionCount.data().count,
        },
        organizations: {
          total: organizationCount.data().count,
          ngo: ngoCount.data().count,
          government: governmentCount.data().count,
        },
        zones: zoneCount.data().count,
        devices,
      },
      recentActivity,
      activityUnavailable,
    };
  }

  async environmentalImpact() {
    const database = getFirestore();
    const [
      treeSnapshot,
      totalTreeCount,
      availableCount,
      reservedCount,
      adoptedCount,
      zoneSnapshot,
    ] = await Promise.all([
      database.collection(TREES).limit(IMPACT_SCAN_LIMIT).get(),
      database.collection(TREES).count().get(),
      database.collection(TREES).where('adoptionStatus', '==', 'AVAILABLE').count().get(),
      database.collection(TREES).where('adoptionStatus', '==', 'RESERVED').count().get(),
      database.collection(TREES).where('adoptionStatus', '==', 'ADOPTED').count().get(),
      database.collection(ZONES).limit(ORGANIZATION_LIST_LIMIT).get(),
    ]);

    const trees = treeSnapshot.docs.map(normalize);
    const carbonFor = (tree) => {
      const value = Number(tree.currentMetrics?.carbonSequesteredKg);
      return Number.isFinite(value) && value >= 0 ? value : null;
    };
    const speciesTotals = new Map();
    const organizationTotals = new Map();
    let estimatedCarbonKg = 0;
    let withRecordedEstimate = 0;

    trees.forEach((tree) => {
      const carbonKg = carbonFor(tree);
      const speciesKey = tree.speciesName || tree.speciesId || 'Unspecified species';
      const speciesStats = speciesTotals.get(speciesKey) || { name: speciesKey, trees: 0, estimatedCarbonKg: 0 };
      const organizationKey = tree.organizationId || 'UNASSIGNED';
      const organizationStats = organizationTotals.get(organizationKey) || { trees: 0, estimatedCarbonKg: 0 };
      speciesStats.trees += 1;
      organizationStats.trees += 1;
      if (carbonKg !== null) {
        estimatedCarbonKg += carbonKg;
        withRecordedEstimate += 1;
        speciesStats.estimatedCarbonKg += carbonKg;
        organizationStats.estimatedCarbonKg += carbonKg;
      }
      speciesTotals.set(speciesKey, speciesStats);
      organizationTotals.set(organizationKey, organizationStats);
    });

    const organizationIds = [...organizationTotals.keys()].filter((id) => isValidFirestoreId(id));
    const organizations = await fetchByIds(ORGANIZATIONS, organizationIds);
    const organizationNames = new Map(organizations.map((organization) => [organization.id, organization.name]));

    const zones = zoneSnapshot.docs.map(normalize);
    let measured = { available: false, scope: 'MONITORING_ZONE', readings: [], unavailableReason: zones.length ? 'TELEMETRY_UNAVAILABLE' : 'NO_ZONES' };
    if (zones.length) {
      try {
        const latest = await telemetryService.getLatestForZones(zones.map((zone) => zone._id));
        const zonesById = new Map(zones.map((zone) => [zone._id, zone]));
        measured = {
          available: true,
          scope: 'MONITORING_ZONE',
          readings: latest.map((reading) => {
            const zoneId = String(reading.monitoringZoneId);
            const zone = zonesById.get(zoneId);
            return {
              ...reading,
              monitoringZoneId: zoneId,
              zoneCode: zone?.zoneCode || null,
              zoneName: zone?.name || null,
            };
          }),
          unavailableReason: null,
        };
      } catch (error) {
        console.error('[AdminImpact] Unable to load zone measurements:', error.message);
      }
    }

    const round = (value) => Math.round(value * 10) / 10;
    return {
      generatedAt: new Date().toISOString(),
      trees: {
        total: totalTreeCount.data().count,
        scanned: trees.length,
        scanLimited: treeSnapshot.size >= IMPACT_SCAN_LIMIT,
        withRecordedEstimate,
        estimatedCarbonTonnes: round(estimatedCarbonKg / 1000),
        unestimated: trees.length - withRecordedEstimate,
      },
      adoption: {
        available: availableCount.data().count,
        reserved: reservedCount.data().count,
        adopted: adoptedCount.data().count,
      },
      species: [...speciesTotals.values()]
        .sort((left, right) => right.estimatedCarbonKg - left.estimatedCarbonKg || right.trees - left.trees)
        .slice(0, 10)
        .map((entry) => ({ ...entry, estimatedCarbonTonnes: round(entry.estimatedCarbonKg / 1000) })),
      organizations: [...organizationTotals.entries()]
        .map(([organizationId, stats]) => ({
          organizationId,
          organizationName: organizationNames.get(organizationId) || null,
          trees: stats.trees,
          estimatedCarbonTonnes: round(stats.estimatedCarbonKg / 1000),
        }))
        .sort((left, right) => right.estimatedCarbonTonnes - left.estimatedCarbonTonnes)
        .slice(0, 10),
      measured,
    };
  }

  async listAdoptions({ page, limit, search, status }) {
    let query = getFirestore().collection(ADOPTIONS);
    if (status) query = query.where('status', '==', status);

    const snapshot = await query.limit(ADOPTION_SCAN_LIMIT).get();
    const adoptionRecords = snapshot.docs.map(normalize);
    const [trees, adopters] = await Promise.all([
      fetchByIds(TREES, adoptionRecords.map((adoption) => adoption.treeId)),
      fetchByIds(USERS, adoptionRecords.map((adoption) => adoption.adopterId)),
    ]);
    const treesById = new Map(trees.map((tree) => [tree.id, tree]));
    const adoptersById = new Map(adopters.map((adopter) => [adopter.id, adopter]));

    let rows = adoptionRecords
      .map((adoption) => adoptionRow(adoption, treesById.get(adoption.treeId), adoptersById.get(adoption.adopterId)))
      .sort((left, right) => String(right.adoptedAt || right.createdAt || '')
        .localeCompare(String(left.adoptedAt || left.createdAt || '')));

    if (search) {
      const needle = search.toLowerCase();
      rows = rows.filter((row) => [
        row.id,
        row.certificateId,
        row.status,
        row.tree?.treeCode,
        row.tree?.speciesName,
        row.adopter?.displayName,
        row.adopter?.email,
      ].some((value) => String(value || '').toLowerCase().includes(needle)));
    }

    const total = rows.length;
    return {
      items: rows.slice((page - 1) * limit, page * limit),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit) || 1,
      scanLimited: snapshot.size >= ADOPTION_SCAN_LIMIT,
    };
  }

  async updateUserRole(actor, userId, { role, organizationId = null }) {
    if (!isValidFirestoreId(userId)) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }
    if (userId === actor.id) {
      throw new AppError('You cannot change your own role.', 409, 'SELF_ROLE_CHANGE');
    }

    const reference = getFirestore().collection(USERS).doc(userId);
    const snapshot = await reference.get();
    if (!snapshot.exists) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }

    let scopedOrganizationId = null;
    const expectedOrganizationType = organizationTypeForRole[role];
    if (role === CONFIG.ROLES.NGO || (role === CONFIG.ROLES.GOVERNMENT && organizationId)) {
      if (!organizationId) {
        throw new AppError('An organization is required for this role.', 400, 'ORGANIZATION_REQUIRED');
      }
      const organizationSnapshot = await getFirestore().collection(ORGANIZATIONS).doc(organizationId).get();
      if (!organizationSnapshot.exists) {
        throw new AppError('Organization not found.', 400, 'ORGANIZATION_NOT_FOUND');
      }
      if (organizationSnapshot.data().type !== expectedOrganizationType) {
        throw new AppError(
          `The selected organization is not a ${expectedOrganizationType} organization.`,
          400,
          'ORGANIZATION_TYPE_MISMATCH',
        );
      }
      scopedOrganizationId = organizationId;
    }

    const updatedAt = new Date().toISOString();
    await reference.set({
      role,
      organizationId: scopedOrganizationId,
      roleAssignedBy: 'ADMIN',
      roleUpdatedAt: updatedAt,
      updatedAt,
    }, { merge: true });

    return publicUser({
      ...snapshot.data(),
      id: userId,
      role,
      organizationId: scopedOrganizationId,
      roleAssignedBy: 'ADMIN',
      updatedAt,
    });
  }
}

export const adminService = new AdminService();
