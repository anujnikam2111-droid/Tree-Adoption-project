import crypto from 'node:crypto';
import { getFirestore } from '../database/firestore.js';
import { TelemetryPayloadSchema } from '../validators/schemas.js';
import { ENV } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const RANGE_MILLISECONDS = Object.freeze({
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
});
const DEFAULT_HISTORY_LIMIT = 500;
const MAX_HISTORY_LIMIT = 1000;
const HISTORY_SCAN_LIMIT = 2000;

const normalize = (snapshot) => {
  if (!snapshot?.exists) return null;
  const data = snapshot.data();
  return {
    ...data,
    _id: snapshot.id,
    id: snapshot.id,
    sensorTimestamp: data.sensorTimestamp?.toDate?.() || data.sensorTimestamp,
    receivedAt: data.receivedAt?.toDate?.() || data.receivedAt,
  };
};

const findByIdOrField = async (collectionName, identifier, field) => {
  const collection = getFirestore().collection(collectionName);
  const direct = await collection.doc(identifier).get();
  if (direct.exists) return normalize(direct);
  const result = await collection.where(field, '==', identifier).limit(1).get();
  return result.empty ? null : normalize(result.docs[0]);
};

const rangeError = (field) => new AppError(`${field} is outside the configured sensor range.`, 422, 'SENSOR_RANGE_INVALID');

export const isNewerOrEqualTimestamp = (candidate, previous) => {
  if (!previous) return true;
  const candidateTime = new Date(candidate).getTime();
  const previousTime = new Date(previous).getTime();
  if (!Number.isFinite(candidateTime)) return false;
  return !Number.isFinite(previousTime) || candidateTime >= previousTime;
};

const validateConfiguredRange = (configuration, field, value) => {
  const limits = configuration?.[field];
  if (!limits || limits.enabled === false || value == null) return;
  if (limits.min != null && value < limits.min) throw rangeError(field);
  if (limits.max != null && value > limits.max) throw rangeError(field);
};

const payloadHashFor = (payload, identity) => crypto.createHash('sha256').update(
  identity ? `${payload.deviceId}:${identity}` : JSON.stringify(payload),
).digest('hex');

const parseDate = (value, field) => {
  if (value == null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new AppError(`${field} must be a valid ISO-8601 date.`, 400, 'HISTORY_DATE_INVALID');
  return date;
};

export const parseHistoryOptions = ({ from, to, interval, timeframe, page = 1, limit = DEFAULT_HISTORY_LIMIT } = {}) => {
  const requestedInterval = interval || timeframe || '24h';
  const parsedPage = Number(page);
  const parsedLimit = Number(limit);
  if (!Number.isInteger(parsedPage) || parsedPage < 1) throw new AppError('page must be a positive integer.', 400, 'HISTORY_PAGINATION_INVALID');
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_HISTORY_LIMIT) throw new AppError(`limit must be an integer between 1 and ${MAX_HISTORY_LIMIT}.`, 400, 'HISTORY_PAGINATION_INVALID');
  const end = parseDate(to, 'to') || new Date();
  const explicitFrom = parseDate(from, 'from');
  const start = explicitFrom || (RANGE_MILLISECONDS[requestedInterval] ? new Date(end.getTime() - RANGE_MILLISECONDS[requestedInterval]) : null);
  if (!start) throw new AppError('interval must be one of 24h, 7d, or 30d when from is not provided.', 400, 'HISTORY_INTERVAL_INVALID');
  if (start > end) throw new AppError('from must be earlier than or equal to to.', 400, 'HISTORY_DATE_RANGE_INVALID');
  return { start, end, interval: explicitFrom ? 'custom' : requestedInterval, page: parsedPage, limit: parsedLimit, skip: (parsedPage - 1) * parsedLimit };
};

export const serializeHistoricalReading = (reading) => ({
  timestamp: new Date(reading.sensorTimestamp).toISOString(),
  deviceId: reading.deviceCode,
  monitoringZoneId: String(reading.monitoringZoneId),
  // Oxygen is optional: historical rows that never had it must not gain a synthetic value.
  ...(reading.oxygen ? { oxygen: reading.oxygen } : {}),
  airQuality: reading.airQuality,
  ...(reading.temperature ? { temperature: reading.temperature } : {}),
  ...(reading.humidity ? { humidity: reading.humidity } : {}),
  validationStatus: reading.validationStatus,
  receivedAt: reading.receivedAt ? new Date(reading.receivedAt).toISOString() : null,
});

export const buildHistoryPage = (records, range) => {
  const startTime = range.start.getTime();
  const endTime = range.end.getTime();
  const inRange = (records || [])
    .filter((record) => {
      const time = new Date(record.sensorTimestamp).getTime();
      return Number.isFinite(time) && time >= startTime && time <= endTime;
    })
    .sort((left, right) => new Date(left.sensorTimestamp) - new Date(right.sensorTimestamp));
  return { total: inRange.length, records: inRange.slice(range.skip, range.skip + range.limit) };
};

export const buildZoneLatestRow = (latest) => ({
  timestamp: latest.sensorTimestamp,
  deviceId: latest.deviceCode,
  monitoringZoneId: latest.monitoringZoneId,
  ...(latest.oxygen ? { oxygen: latest.oxygen } : {}),
  airQuality: latest.airQuality,
  ...(latest.temperature ? { temperature: latest.temperature } : {}),
  ...(latest.humidity ? { humidity: latest.humidity } : {}),
  validationStatus: latest.validationStatus,
  receivedAt: latest.receivedAt,
});

export class TelemetryService {
  async processTelemetry(rawPayload, authenticatedDevice = null) {
    const parsed = TelemetryPayloadSchema.safeParse(rawPayload);
    if (!parsed.success) throw new AppError('Telemetry payload is invalid.', 422, 'TELEMETRY_VALIDATION_FAILED', parsed.error.issues);
    const data = parsed.data;
    if (authenticatedDevice && authenticatedDevice.deviceId !== data.deviceId) throw new AppError('The payload device does not match the authenticated device.', 401, 'DEVICE_ID_MISMATCH');

    const device = authenticatedDevice
      ? await findByIdOrField('devices', authenticatedDevice.id || authenticatedDevice._id, 'deviceId')
      : await findByIdOrField('devices', data.deviceId, 'deviceId');
    if (!device) throw new AppError('The device is not registered.', 401, 'UNKNOWN_DEVICE');
    if (device.status !== 'ACTIVE') throw new AppError('The device is not active.', 403, 'DEVICE_NOT_ACTIVE');
    if (!device.assignedMonitoringZoneId) throw new AppError('The device is not assigned to a monitoring zone.', 409, 'DEVICE_NOT_ASSIGNED');

    const zone = await findByIdOrField('monitoringZones', device.assignedMonitoringZoneId, 'zoneCode');
    if (!zone) throw new AppError('The device monitoring zone could not be found.', 409, 'ZONE_NOT_FOUND');
    if (zone.organizationId !== device.organizationId) throw new AppError('The device and monitoring zone organization do not match.', 409, 'DEVICE_ZONE_MISMATCH');
    const sensorTimestamp = new Date(data.timestamp);
    if (Math.abs(Date.now() - sensorTimestamp.getTime()) / 1000 > ENV.TELEMETRY_MAX_SKEW_SECONDS) throw new AppError('The sensor timestamp is outside the accepted clock-skew window.', 422, 'TIMESTAMP_SKEW_INVALID');
    validateConfiguredRange(device.sensorConfiguration, 'oxygen', data.oxygen?.value);
    validateConfiguredRange(device.sensorConfiguration, 'airQuality', data.airQuality.value);
    if (data.temperature) validateConfiguredRange(device.sensorConfiguration, 'temperature', data.temperature.value);
    if (data.humidity) validateConfiguredRange(device.sensorConfiguration, 'humidity', data.humidity.value);

    const identity = data.payloadId || data.idempotencyKey;
    const telemetry = getFirestore().collection('telemetry');
    const duplicate = await telemetry.where('deviceId', '==', device.id).where('idempotencyKey', '==', identity).limit(1).get();
    if (!duplicate.empty) return { isDuplicate: true, message: 'Telemetry was already accepted.', record: normalize(duplicate.docs[0]), zoneId: zone.id, zoneCode: zone.zoneCode };

    const receivedAt = new Date().toISOString();
    const record = {
      deviceId: device.id, deviceCode: device.deviceId, monitoringZoneId: zone.id, organizationId: device.organizationId,
      sensorTimestamp: sensorTimestamp.toISOString(), receivedAt,
      ...(data.oxygen ? { oxygen: data.oxygen } : {}),
      airQuality: data.airQuality,
      ...(data.temperature ? { temperature: data.temperature } : {}),
      ...(data.humidity ? { humidity: data.humidity } : {}),
      firmwareVersion: data.firmwareVersion || device.firmwareVersion || null,
      validationStatus: 'VALID', payloadHash: payloadHashFor(data, identity), idempotencyKey: identity,
      assignmentSnapshot: { deviceId: device.id, deviceCode: device.deviceId, monitoringZoneId: zone.id, zoneCode: zone.zoneCode, assignedAt: device.updatedAt || null },
      createdAt: receivedAt,
    };
    const reference = telemetry.doc();
    const batch = getFirestore().batch();
    batch.create(reference, record);
    batch.update(getFirestore().collection('devices').doc(device.id), { lastSeenAt: receivedAt, updatedAt: receivedAt });
    // The zone stores its newest accepted reading so latest-monitoring reads a document by ID
    // instead of running an equality+orderBy query that requires a composite index.
    const zoneUpdate = { lastTelemetryAt: receivedAt, updatedAt: receivedAt };
    if (isNewerOrEqualTimestamp(record.sensorTimestamp, zone.latestReading?.sensorTimestamp)) {
      zoneUpdate.latestReading = { ...record, _id: reference.id, id: reference.id };
    }
    batch.update(getFirestore().collection('monitoringZones').doc(zone.id), zoneUpdate);
    await batch.commit();
    return { isDuplicate: false, message: 'Telemetry accepted and persisted.', record: { ...record, _id: reference.id, id: reference.id }, zoneId: zone.id, zoneCode: zone.zoneCode };
  }

  async getLatestForZone(zoneId) {
    const zone = await findByIdOrField('monitoringZones', zoneId, 'zoneCode');
    if (!zone?.activeDeviceId || !zone.latestReading) return null;
    if (zone.latestReading.deviceId !== zone.activeDeviceId) return null;
    return zone.latestReading;
  }

  async getLatestForZones(zoneIds) {
    const rows = [];
    for (const zoneId of zoneIds || []) {
      const latest = await this.getLatestForZone(zoneId);
      if (latest) rows.push(buildZoneLatestRow(latest));
    }
    return rows;
  }

  async getHistoryForZone(zoneIdentifier, options = {}) {
    const zone = await findByIdOrField('monitoringZones', zoneIdentifier, 'zoneCode');
    if (!zone) throw new AppError('Monitoring zone not found.', 404, 'ZONE_NOT_FOUND');
    return this.getHistoryForZones([zone.id], options, zone.id);
  }

  async getHistoryForZones(zoneIds, options = {}, primaryZoneId = null) {
    const range = parseHistoryOptions(options);
    const uniqueZoneIds = [...new Set(zoneIds || [])].filter(Boolean);
    if (!uniqueZoneIds.length) {
      return {
        monitoringZoneId: primaryZoneId || null,
        zoneId: primaryZoneId || null,
        readings: [],
        range: { from: range.start.toISOString(), to: range.end.toISOString() },
        pagination: { page: range.page, limit: range.limit, total: 0, pages: 0 },
        interval: range.interval,
        stats: { count: 0, timeframe: range.interval, range: { from: range.start.toISOString(), to: range.end.toISOString() } },
      };
    }

    // Equality-only filters use Firestore's automatic single-field indexes. The timeframe
    // filter, ordering, and pagination run in memory so history never requires a composite
    // index, matching the listing endpoints.
    let scanLimited = false;
    const snapshots = await Promise.all(uniqueZoneIds.map((zoneId) => getFirestore().collection('telemetry')
      .where('monitoringZoneId', '==', zoneId)
      .where('validationStatus', '==', 'VALID')
      .limit(HISTORY_SCAN_LIMIT)
      .get()));

    const scanned = [];
    for (const snapshot of snapshots) {
      if (snapshot.size >= HISTORY_SCAN_LIMIT) scanLimited = true;
      scanned.push(...snapshot.docs.map(normalize));
    }
    const { records, total } = buildHistoryPage(scanned, range);

    return {
      monitoringZoneId: primaryZoneId || null,
      zoneId: primaryZoneId || null,
      readings: records.map(serializeHistoricalReading),
      range: { from: range.start.toISOString(), to: range.end.toISOString() },
      pagination: { page: range.page, limit: range.limit, total, pages: Math.ceil(total / range.limit), scanLimited },
      interval: range.interval,
      stats: { count: total, timeframe: range.interval, range: { from: range.start.toISOString(), to: range.end.toISOString() } },
    };
  }
}

export const telemetryService = new TelemetryService();
