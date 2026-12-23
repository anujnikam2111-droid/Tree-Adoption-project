import crypto from 'node:crypto';
import { getFirestore } from '../database/firestore.js';
import { CONFIG } from '../config/constants.js';
import { getConnectivityStatus } from './connectivity.service.js';
import { AppError } from '../utils/AppError.js';

const COLLECTION = 'devices';
const SCAN_LIMIT = 500;
const STATUS_SUMMARY_PAGE_SIZE = 500;
const normalize = (snapshot) => (snapshot.exists ? { ...snapshot.data(), _id: snapshot.id, id: snapshot.id } : null);

const findDevice = async (id, collection = getFirestore().collection(COLLECTION)) => {
  const direct = await collection.doc(id).get();
  if (direct.exists) return normalize(direct);
  const result = await collection.where('deviceId', '==', id).limit(1).get();
  return result.empty ? null : normalize(result.docs[0]);
};

export const paginateDeviceRows = (rows, { page = 1, limit = 100 } = {}) => {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.max(1, Number(limit) || 100);
  const sorted = [...rows].sort((left, right) => String(left.deviceId || '').localeCompare(String(right.deviceId || '')));
  return {
    items: sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    total: sorted.length,
    page: currentPage,
    limit: pageSize,
    pages: Math.ceil(sorted.length / pageSize),
    scanLimited: rows.length >= SCAN_LIMIT,
  };
};

export class DeviceService {
  computeDeviceStatus(device, now = new Date()) {
    if (!device?.assignedMonitoringZoneId) return 'NO_DATA';
    return getConnectivityStatus(device, device.expectedReportingInterval || CONFIG.DEFAULT_EXPECTED_INTERVAL_SEC, now).status;
  }

  async getAllDevices(organizationId = null, { page = 1, limit = 100 } = {}) {
    // Equality-only filters use Firestore's automatic single-field indexes; sorting and
    // pagination happen in memory so listing never depends on a composite index.
    let baseQuery = getFirestore().collection(COLLECTION);
    if (organizationId) baseQuery = baseQuery.where('organizationId', '==', organizationId);
    const snapshot = await baseQuery.limit(SCAN_LIMIT).get();
    const devices = snapshot.docs.map(normalize)
      .map((device) => ({ ...device, computedStatus: this.computeDeviceStatus(device) }));
    return paginateDeviceRows(devices, { page, limit });
  }

  async getStatusSummary(organizationId = null) {
    const summary = { online: 0, stale: 0, offline: 0, no_data: 0 };
    let page = 1;
    let pages = 1;
    do {
      const result = await this.getAllDevices(organizationId, { page, limit: STATUS_SUMMARY_PAGE_SIZE });
      for (const device of result.items) {
        const key = this.computeDeviceStatus(device).toLowerCase();
        summary[key] = (summary[key] || 0) + 1;
      }
      pages = result.pages;
      page += 1;
    } while (page <= pages);
    return summary;
  }

  async getDeviceById(id) {
    const device = await findDevice(id);
    return device ? { ...device, computedStatus: this.computeDeviceStatus(device) } : null;
  }

  async getDeviceStatus(id) {
    const device = await this.getDeviceById(id);
    if (!device) throw new AppError('Device not found.', 404, 'DEVICE_NOT_FOUND');
    const zone = device.assignedMonitoringZoneId
      ? normalize(await getFirestore().collection('monitoringZones').doc(device.assignedMonitoringZoneId).get())
      : null;
    const connectivity = zone ? getConnectivityStatus(device, zone.expectedReportingInterval) : { status: 'NO_DATA', lastSeenAt: null, elapsedSeconds: null, expectedReportingInterval: null, thresholds: null };
    return { deviceId: device.deviceId, monitoringZoneId: zone?.id || null, ...connectivity };
  }

  buildDeviceRecord(data, rawApiKey, now = new Date().toISOString()) {
    return {
      deviceId: data.deviceId,
      name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : data.deviceId,
      apiKeyHash: crypto.createHash('sha256').update(rawApiKey).digest('hex'),
      organizationId: data.organizationId,
      assignedMonitoringZoneId: data.monitoringZoneId || null,
      expectedReportingInterval: data.expectedReportingInterval || data.expectedIntervalSeconds || CONFIG.DEFAULT_EXPECTED_INTERVAL_SEC,
      firmwareVersion: data.firmwareVersion || '1.0.0',
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };
  }

  async registerDevice(data) {
    const collection = getFirestore().collection(COLLECTION);
    const existing = await collection.where('deviceId', '==', data.deviceId).limit(1).get();
    if (!existing.empty) throw new AppError(`Device ID "${data.deviceId}" is already registered.`, 409, 'DEVICE_ID_EXISTS');
    const rawApiKey = `gr_esp32_${crypto.randomBytes(16).toString('hex')}`;
    const reference = collection.doc();
    const device = this.buildDeviceRecord(data, rawApiKey);
    await reference.set(device);
    return { ...this.toPublicDevice({ ...device, _id: reference.id, id: reference.id }), provisioningApiKey: rawApiKey, computedStatus: this.computeDeviceStatus(device) };
  }

  async rotateApiKey(deviceId, { collection = getFirestore().collection(COLLECTION) } = {}) {
    const device = await findDevice(deviceId, collection);
    if (!device) throw new AppError(`Device "${deviceId}" not found.`, 404, 'DEVICE_NOT_FOUND');

    const rawApiKey = `gr_esp32_${crypto.randomBytes(16).toString('hex')}`;
    const updatedAt = new Date().toISOString();
    await collection.doc(device.id).set({
      apiKeyHash: crypto.createHash('sha256').update(rawApiKey).digest('hex'),
      updatedAt,
    }, { merge: true });

    return { ...this.toPublicDevice({ ...device, updatedAt }), provisioningApiKey: rawApiKey };
  }

  toPublicDevice(device) {
    const { apiKey, apiKeyHash, ...safeDevice } = device;
    return safeDevice;
  }

  async assignToZone(deviceId, monitoringZoneId, { assignedBy = null } = {}) {
    const device = await findDevice(deviceId);
    if (!device) throw new AppError(`Device "${deviceId}" not found.`, 404, 'DEVICE_NOT_FOUND');

    const zones = getFirestore().collection('monitoringZones');
    const direct = await zones.doc(monitoringZoneId).get();
    let resolvedZone = normalize(direct);
    if (!resolvedZone) {
      const byCode = await zones.where('zoneCode', '==', monitoringZoneId).limit(1).get();
      resolvedZone = byCode.empty ? null : normalize(byCode.docs[0]);
    }
    if (!resolvedZone) throw new AppError(`Monitoring zone "${monitoringZoneId}" not found.`, 404, 'ZONE_NOT_FOUND');
    if (device.organizationId !== resolvedZone.organizationId) {
      throw new AppError('Device and monitoring zone must belong to the same organization.', 403, 'ZONE_DEVICE_ORGANIZATION_MISMATCH');
    }

    const database = getFirestore();
    const devices = database.collection(COLLECTION);
    const assignments = database.collection('zoneAssignments');
    const deviceRef = devices.doc(device.id);
    const zoneRef = zones.doc(resolvedZone.id);

    await database.runTransaction(async (transaction) => {
      const deviceSnapshot = await transaction.get(deviceRef);
      const zoneSnapshot = await transaction.get(zoneRef);
      if (!deviceSnapshot.exists) throw new AppError(`Device "${deviceId}" not found.`, 404, 'DEVICE_NOT_FOUND');
      if (!zoneSnapshot.exists) throw new AppError(`Monitoring zone "${monitoringZoneId}" not found.`, 404, 'ZONE_NOT_FOUND');

      const currentDevice = normalize(deviceSnapshot);
      const targetZone = normalize(zoneSnapshot);
      if (currentDevice.organizationId !== targetZone.organizationId) {
        throw new AppError('Device and monitoring zone must belong to the same organization.', 403, 'ZONE_DEVICE_ORGANIZATION_MISMATCH');
      }

      const assignedSnapshot = await transaction.get(
        devices.where('assignedMonitoringZoneId', '==', targetZone.id),
      );
      const displacedDevices = assignedSnapshot.docs.filter((snapshot) => snapshot.id !== currentDevice.id);
      const previousZoneId = currentDevice.assignedMonitoringZoneId;
      const previousZoneRef = previousZoneId && previousZoneId !== targetZone.id
        ? zones.doc(previousZoneId)
        : null;
      const previousZoneSnapshot = previousZoneRef ? await transaction.get(previousZoneRef) : null;

      const alreadyAssigned = previousZoneId === targetZone.id
        && targetZone.activeDeviceId === currentDevice.id
        && displacedDevices.length === 0;
      if (alreadyAssigned) return;

      const openAssignments = [];
      for (const assignedDeviceId of [currentDevice.id, ...displacedDevices.map((snapshot) => snapshot.id)]) {
        const snapshot = await transaction.get(
          assignments.where('type', '==', 'DEVICE')
            .where('deviceId', '==', assignedDeviceId)
            .where('endedAt', '==', null),
        );
        openAssignments.push(...snapshot.docs);
      }

      const timestamp = new Date().toISOString();
      openAssignments.forEach((snapshot) => {
        transaction.update(snapshot.ref, { endedAt: timestamp });
      });

      if (previousZoneRef && previousZoneSnapshot?.exists) {
        const previousZone = normalize(previousZoneSnapshot);
        if (!previousZone.activeDeviceId || previousZone.activeDeviceId === currentDevice.id) {
          transaction.update(previousZoneRef, {
            activeDeviceId: null,
            status: 'NO_DEVICE',
            updatedAt: timestamp,
          });
        }
      }

      displacedDevices.forEach((snapshot) => {
        transaction.update(snapshot.ref, {
          assignedMonitoringZoneId: null,
          updatedAt: timestamp,
        });
      });

      const status = currentDevice.lastSeenAt
        ? getConnectivityStatus(
          currentDevice,
          targetZone.expectedReportingInterval || CONFIG.DEFAULT_EXPECTED_INTERVAL_SEC,
        ).status
        : 'NO_DEVICE';

      transaction.update(deviceRef, {
        assignedMonitoringZoneId: targetZone.id,
        updatedAt: timestamp,
      });
      transaction.update(zoneRef, {
        activeDeviceId: currentDevice.id,
        status,
        updatedAt: timestamp,
      });
      transaction.set(assignments.doc(), {
        type: 'DEVICE',
        deviceId: currentDevice.id,
        monitoringZoneId: targetZone.id,
        organizationId: targetZone.organizationId,
        startedAt: timestamp,
        endedAt: null,
        assignedBy,
      });
    });

    return this.getDeviceById(device.id);
  }

  async setLastSeen(deviceId, timestamp) {
    const device = await findDevice(deviceId);
    if (!device) return null;
    await getFirestore().collection(COLLECTION).doc(device.id).set({ lastSeenAt: timestamp, updatedAt: new Date().toISOString() }, { merge: true });
    return this.getDeviceById(device.id);
  }

  async simulateOffline(deviceId) {
    const device = await findDevice(deviceId);
    if (!device) throw new AppError(`Device "${deviceId}" not found.`, 404, 'DEVICE_NOT_FOUND');
    const timestamp = new Date(Date.now() - 20 * 60 * 1000).toISOString();
    await getFirestore().collection(COLLECTION).doc(device.id).set({ lastSeenAt: timestamp, updatedAt: new Date().toISOString() }, { merge: true });
    return this.getDeviceById(device.id);
  }
}

export const deviceService = new DeviceService();
