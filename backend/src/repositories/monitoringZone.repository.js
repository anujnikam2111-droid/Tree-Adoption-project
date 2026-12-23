import { getFirestore } from '../database/firestore.js';

const ZONES = 'monitoringZones';
const TREES = 'trees';
const DEVICES = 'devices';
const ASSIGNMENTS = 'zoneAssignments';
const SEARCH_SCAN_LIMIT = 500;
const FILTER_FIELDS = ['organizationId', 'status'];

const normalize = (snapshot) => (
  snapshot.exists ? { ...snapshot.data(), _id: snapshot.id, id: snapshot.id } : null
);

const sortByName = (left, right) => String(left.name || '').localeCompare(String(right.name || ''));

export const paginateZoneRows = (rows, { page, limit, search } = {}) => {
  const needle = String(search || '').trim().toLowerCase();
  const filtered = needle
    ? rows.filter((zone) => (
      String(zone.zoneCode || '').toLowerCase().includes(needle)
      || String(zone.name || '').toLowerCase().includes(needle)
    ))
    : rows;
  const sorted = [...filtered].sort(sortByName);
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.max(1, Number(limit) || 10);
  return {
    items: sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    total: sorted.length,
    page: currentPage,
    limit: pageSize,
    pages: Math.ceil(sorted.length / pageSize),
  };
};

const findByIdOrField = async (collection, id, field) => {
  const reference = getFirestore().collection(collection);
  const direct = await reference.doc(id).get();
  if (direct.exists) return normalize(direct);
  const result = await reference.where(field, '==', id).limit(1).get();
  return result.empty ? null : normalize(result.docs[0]);
};

export class MonitoringZoneRepository {
  async list(filter, { page, limit, search }) {
    let baseQuery = getFirestore().collection(ZONES);
    for (const field of FILTER_FIELDS) {
      const value = filter[field];
      if (value !== undefined && value !== null) baseQuery = baseQuery.where(field, '==', value);
    }

    // Equality-only queries use automatic single-field indexes, so zone listing does not
    // depend on composite indexes being deployed. Zone counts are small; the scan is bounded.
    const snapshot = await baseQuery.limit(SEARCH_SCAN_LIMIT).get();
    return paginateZoneRows(snapshot.docs.map(normalize), { page, limit, search });
  }

  async findById(id) {
    return findByIdOrField(ZONES, id, 'zoneCode');
  }

  async create(data) {
    const collection = getFirestore().collection(ZONES);
    const duplicate = await collection.where('zoneCode', '==', data.zoneCode).limit(1).get();
    if (!duplicate.empty) {
      const error = new Error('Zone code already exists.');
      error.code = 'ALREADY_EXISTS';
      throw error;
    }
    const reference = collection.doc();
    const now = new Date().toISOString();
    await reference.set({ ...data, activeDeviceId: null, status: 'NO_DEVICE', createdAt: now, updatedAt: now });
    return normalize(await reference.get());
  }

  async update(id, updates) {
    const zone = await this.findById(id);
    if (!zone) return null;
    const reference = getFirestore().collection(ZONES).doc(zone._id);
    await reference.set({ ...updates, updatedAt: new Date().toISOString() }, { merge: true });
    return normalize(await reference.get());
  }

  async trees(zoneId) {
    const snapshot = await getFirestore().collection(TREES).where('activeMonitoringZoneId', '==', zoneId).get();
    return snapshot.docs.map(normalize).sort((left, right) => String(left.treeCode).localeCompare(String(right.treeCode)));
  }

  treeById(treeId) {
    return findByIdOrField(TREES, treeId, 'treeCode');
  }

  deviceById(deviceId) {
    return findByIdOrField(DEVICES, deviceId, 'deviceId');
  }

  async saveTree(tree, zoneId) {
    await getFirestore().collection(TREES).doc(tree._id).set({
      activeMonitoringZoneId: zoneId,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  }

  async clearDevice(device) {
    await getFirestore().collection(DEVICES).doc(device._id).set({
      assignedMonitoringZoneId: null,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  }

  async saveZone(zone, updates = null) {
    await getFirestore().collection(ZONES).doc(zone._id).set({
      ...(updates || {}),
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  }

  async createTreeAssignment(data) {
    return getFirestore().collection(ASSIGNMENTS).add({
      ...data,
      type: 'TREE',
      startedAt: data.startedAt.toISOString(),
      endedAt: null,
    });
  }

  async closeTreeAssignment(treeId, endedAt) {
    return this.closeAssignment('TREE', 'treeId', treeId, endedAt);
  }

  async closeDeviceAssignment(deviceId, endedAt) {
    return this.closeAssignment('DEVICE', 'deviceId', deviceId, endedAt);
  }

  async closeAssignment(type, field, value, endedAt) {
    const result = await getFirestore().collection(ASSIGNMENTS)
      .where('type', '==', type)
      .where(field, '==', value)
      .where('endedAt', '==', null)
      .get();
    const batch = getFirestore().batch();
    result.docs.forEach((snapshot) => batch.update(snapshot.ref, { endedAt: endedAt.toISOString() }));
    if (!result.empty) await batch.commit();
  }
}

export const monitoringZoneRepository = new MonitoringZoneRepository();
