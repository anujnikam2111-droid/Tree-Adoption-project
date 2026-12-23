import assert from 'node:assert/strict';
import { buildLatestMonitoringResponse, buildZoneLatestResponse } from '../services/treeMonitoring.service.js';
import { isNewerOrEqualTimestamp, buildZoneLatestRow } from '../services/telemetry.service.js';

assert.equal(isNewerOrEqualTimestamp('2026-10-29T20:00:00.000Z', undefined), true, 'First reading must populate the zone pointer');
assert.equal(isNewerOrEqualTimestamp('2026-10-29T20:00:00.000Z', '2026-10-29T19:00:00.000Z'), true, 'Newer readings must replace the pointer');
assert.equal(isNewerOrEqualTimestamp('2026-10-29T19:00:00.000Z', '2026-10-29T20:00:00.000Z'), false, 'Older out-of-order readings must not replace the pointer');
assert.equal(isNewerOrEqualTimestamp('not-a-date', '2026-10-29T20:00:00.000Z'), false, 'Invalid timestamps must not replace the pointer');

const response = buildLatestMonitoringResponse({
  treeId: 'tree-1',
  monitoringZone: { _id: 'zone-1' },
  device: { deviceId: 'ESP32-001' },
  latestReading: {
    oxygen: { value: 20.9, unit: '%' },
    airQuality: { value: 42, metric: 'AQI_US', unit: 'AQI' },
    sensorTimestamp: '2026-10-07T00:00:00.000Z',
    receivedAt: '2026-10-07T00:00:01.000Z',
  },
  status: 'ONLINE',
});

assert.equal(response.measurementScope, 'MONITORING_ZONE');
assert.equal(response.monitoringZoneId, 'zone-1');
assert.equal(response.deviceId, 'ESP32-001');
assert.equal(response.status, 'ONLINE');
assert.equal(response.sensorTimestamp, '2026-10-07T00:00:00.000Z');
assert.equal(response.receivedAt, '2026-10-07T00:00:01.000Z');
assert.ok(response.latestReading.oxygen);
assert.equal(Object.hasOwn(response, 'treeOxygen'), false);
assert.equal(Object.hasOwn(response, 'treeAirQuality'), false);

const withoutOxygen = buildLatestMonitoringResponse({
  treeId: 'tree-1',
  monitoringZone: { _id: 'zone-1' },
  device: { deviceId: 'ESP32-001' },
  latestReading: {
    airQuality: { value: 1200, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
    temperature: { value: 31.8, unit: 'C' },
    humidity: { value: 52, unit: '%' },
    sensorTimestamp: '2026-10-07T00:00:00.000Z',
    receivedAt: '2026-10-07T00:00:01.000Z',
  },
  status: 'ONLINE',
});
assert.equal(withoutOxygen.latestReading.airQuality.metric, 'MQ135_RAW_ADC');
assert.equal(Object.hasOwn(withoutOxygen.latestReading, 'oxygen'), false);
assert.equal(withoutOxygen.measurementScope, 'MONITORING_ZONE');

const zoneReading = {
  airQuality: { value: 1200, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
  temperature: { value: 31.8, unit: 'C' },
  humidity: { value: 52, unit: '%' },
  sensorTimestamp: '2026-10-29T19:58:50.000Z',
  receivedAt: '2026-10-29T19:58:51.000Z',
};
const zoneLatest = buildZoneLatestResponse({
  zone: { _id: 'zone-alpha' },
  device: { deviceId: 'ESP32-001' },
  latestReading: zoneReading,
  status: 'ONLINE',
});
assert.equal(zoneLatest.monitoringZoneId, 'zone-alpha');
assert.equal(zoneLatest.deviceId, 'ESP32-001');
assert.equal(zoneLatest.measurementScope, 'MONITORING_ZONE');
assert.equal(zoneLatest.status, 'ONLINE');
assert.equal(zoneLatest.sensorTimestamp, '2026-10-29T19:58:50.000Z');
assert.equal(zoneLatest.latestReading.airQuality.value, 1200);
assert.equal(zoneLatest.latestReading.airQuality.metric, 'MQ135_RAW_ADC');
assert.equal(zoneLatest.latestReading.temperature.value, 31.8);
assert.equal(zoneLatest.latestReading.humidity.value, 52);
assert.equal(Object.hasOwn(zoneLatest.latestReading, 'oxygen'), false);

const emptyZone = buildZoneLatestResponse({
  zone: { _id: 'zone-beta' },
  device: { deviceId: 'ESP32-002' },
  latestReading: null,
  status: 'STALE',
});
assert.equal(emptyZone.monitoringZoneId, 'zone-beta');
assert.equal(emptyZone.latestReading, null);
assert.equal(emptyZone.sensorTimestamp, null);
assert.equal(emptyZone.receivedAt, null);
assert.equal(emptyZone.status, 'STALE');

const unassignedZone = buildZoneLatestResponse({
  zone: { _id: 'zone-void' },
  device: null,
  latestReading: null,
  status: 'NO_DATA',
});
assert.equal(unassignedZone.deviceId, null);
assert.equal(unassignedZone.measurementScope, 'MONITORING_ZONE');
assert.equal(unassignedZone.status, 'NO_DATA');

const rowWithoutOxygen = buildZoneLatestRow({
  deviceCode: 'ESP32-001',
  monitoringZoneId: 'zone-alpha',
  sensorTimestamp: '2026-10-29T20:04:20.000Z',
  receivedAt: '2026-10-29T20:04:27.587Z',
  airQuality: { value: 0, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
  temperature: { value: 31.4, unit: 'C', metric: 'TEMPERATURE' },
  humidity: { value: 52, unit: '%', metric: 'HUMIDITY' },
  validationStatus: 'VALID',
});
assert.equal(rowWithoutOxygen.deviceId, 'ESP32-001');
assert.equal(rowWithoutOxygen.monitoringZoneId, 'zone-alpha');
assert.equal(rowWithoutOxygen.timestamp, '2026-10-29T20:04:20.000Z');
assert.equal(Object.hasOwn(rowWithoutOxygen, 'oxygen'), false, 'Latest zone rows must not gain a synthetic oxygen value');
assert.equal(rowWithoutOxygen.airQuality.metric, 'MQ135_RAW_ADC');
assert.equal(rowWithoutOxygen.temperature.value, 31.4);
assert.equal(rowWithoutOxygen.humidity.value, 52);

const rowWithOxygen = buildZoneLatestRow({
  deviceCode: 'ESP32-001',
  monitoringZoneId: 'zone-alpha',
  sensorTimestamp: '2026-10-29T20:04:20.000Z',
  oxygen: { value: 20.9, unit: '%' },
  airQuality: { value: 42, metric: 'AQI_US', unit: 'AQI' },
  validationStatus: 'VALID',
});
assert.deepEqual(rowWithOxygen.oxygen, { value: 20.9, unit: '%' }, 'Oxygen must be returned when the reading has it');

console.log('Latest monitoring response tests passed.');
