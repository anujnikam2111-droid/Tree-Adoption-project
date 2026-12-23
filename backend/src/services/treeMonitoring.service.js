import { getFirestore } from '../database/firestore.js';
import { getConnectivityStatus } from './connectivity.service.js';
import { parseHistoryOptions, telemetryService } from './telemetry.service.js';
import { AppError } from '../utils/AppError.js';

const normalize = (snapshot) => (snapshot.exists ? { ...snapshot.data(), _id: snapshot.id, id: snapshot.id } : null);

const findByIdOrField = async (collectionName, identifier, field) => {
  const collection = getFirestore().collection(collectionName);
  const direct = await collection.doc(identifier).get();
  if (direct.exists) return normalize(direct);
  const result = await collection.where(field, '==', identifier).limit(1).get();
  return result.empty ? null : normalize(result.docs[0]);
};

const findZoneWithDevice = async (identifier) => {
  const zone = await findByIdOrField('monitoringZones', identifier, 'zoneCode');
  if (!zone) return null;
  const device = zone.activeDeviceId
    ? normalize(await getFirestore().collection('devices').doc(zone.activeDeviceId).get())
    : null;
  return { ...zone, activeDeviceId: device };
};

export const buildLatestMonitoringResponse = ({ treeId, monitoringZone, device, latestReading, status }) => ({
  treeId,
  monitoringZoneId: monitoringZone._id,
  monitoringZone,
  deviceId: device?.deviceId || null,
  measurementScope: 'MONITORING_ZONE',
  hasMonitoring: Boolean(monitoringZone),
  latestReading: latestReading || null,
  sensorTimestamp: latestReading?.sensorTimestamp || null,
  receivedAt: latestReading?.receivedAt || null,
  lastSeenAt: device?.lastSeenAt || null,
  zoneStatus: status,
  status,
});

export const buildZoneLatestResponse = ({ zone, device, latestReading, status }) => ({
  monitoringZoneId: zone._id,
  deviceId: device?.deviceId || null,
  measurementScope: 'MONITORING_ZONE',
  latestReading: latestReading || null,
  sensorTimestamp: latestReading?.sensorTimestamp || null,
  receivedAt: latestReading?.receivedAt || null,
  status,
});

export class TreeMonitoringService {
  async getLatestTreeMonitoring(treeIdentifier) {
    const tree = await findByIdOrField('trees', treeIdentifier, 'treeCode');
    if (!tree) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    if (!tree.activeMonitoringZoneId) {
      return { treeId: tree._id, monitoringZoneId: null, monitoringZone: null, deviceId: null, measurementScope: 'MONITORING_ZONE', hasMonitoring: false, latestReading: null, sensorTimestamp: null, receivedAt: null, lastSeenAt: null, zoneStatus: 'NO_DATA', status: 'NO_DATA' };
    }
    const zone = await findZoneWithDevice(tree.activeMonitoringZoneId);
    if (!zone) throw new AppError('The tree monitoring zone could not be found.', 409, 'ZONE_NOT_FOUND');
    const device = zone.activeDeviceId;
    const latestReading = device ? await telemetryService.getLatestForZone(zone._id) : null;
    const connectivity = device ? getConnectivityStatus(device, zone.expectedReportingInterval) : { status: 'NO_DATA' };
    return buildLatestMonitoringResponse({ treeId: tree._id, monitoringZone: zone, device, latestReading, status: connectivity.status });
  }

  async getLatestZoneMonitoring(zoneIdentifier) {
    const zone = await findZoneWithDevice(zoneIdentifier);
    if (!zone) throw new AppError('Monitoring zone not found.', 404, 'ZONE_NOT_FOUND');
    const device = zone.activeDeviceId;
    const latestReading = device ? await telemetryService.getLatestForZone(zone._id) : null;
    const connectivity = device ? getConnectivityStatus(device, zone.expectedReportingInterval) : { status: 'NO_DATA' };
    return buildZoneLatestResponse({ zone, device, latestReading, status: connectivity.status });
  }

  async getHistoricalTreeMonitoring(treeIdentifier, options = {}) {
    const tree = await findByIdOrField('trees', treeIdentifier, 'treeCode');
    if (!tree) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    const assignments = await getFirestore().collection('zoneAssignments')
      .where('type', '==', 'TREE').where('treeId', '==', tree._id).get();
    const zoneIds = [...new Set([...assignments.docs.map((assignment) => assignment.data().monitoringZoneId), ...(tree.activeMonitoringZoneId ? [tree.activeMonitoringZoneId] : [])])];
    if (!zoneIds.length) {
      const range = parseHistoryOptions(options);
      return { treeId: tree._id, monitoringZoneId: null, measurementScope: 'MONITORING_ZONE', readings: [], range: { from: range.start.toISOString(), to: range.end.toISOString() }, pagination: { page: range.page, limit: range.limit, total: 0, pages: 0 }, interval: range.interval, status: 'NO_DATA' };
    }
    const history = await telemetryService.getHistoryForZones(zoneIds, options, tree.activeMonitoringZoneId || zoneIds[zoneIds.length - 1]);
    return { treeId: tree._id, monitoringZoneId: history.monitoringZoneId, measurementScope: 'MONITORING_ZONE', status: 'HISTORY', readings: history.readings, range: history.range, pagination: history.pagination, interval: history.interval };
  }
}

export const treeMonitoringService = new TreeMonitoringService();
