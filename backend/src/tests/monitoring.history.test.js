import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildHistoryPage, parseHistoryOptions, serializeHistoricalReading } from '../services/telemetry.service.js';

const here = path.dirname(fileURLToPath(import.meta.url));

const now = new Date('2026-10-07T00:00:00.000Z');
const sevenDayRange = parseHistoryOptions({ interval: '7d', to: now.toISOString(), page: '2', limit: '25' });
assert.equal(sevenDayRange.interval, '7d');
assert.equal(sevenDayRange.page, 2);
assert.equal(sevenDayRange.limit, 25);
assert.equal(sevenDayRange.skip, 25);
assert.equal(sevenDayRange.start.toISOString(), '2026-09-30T00:00:00.000Z');
assert.equal(sevenDayRange.end.toISOString(), now.toISOString());

const customRange = parseHistoryOptions({
  from: '2026-01-01T12:00:00+05:30',
  to: '2026-01-02T12:00:00+05:30',
  interval: '30d',
});
assert.equal(customRange.interval, 'custom');
assert.equal(customRange.start.toISOString(), '2026-01-01T06:30:00.000Z');
assert.equal(customRange.end.toISOString(), '2026-01-02T06:30:00.000Z');

assert.throws(() => parseHistoryOptions({ interval: '90d' }), /interval must be one of/);
assert.throws(() => parseHistoryOptions({ from: '2026-01-02T00:00:00Z', to: '2026-01-01T00:00:00Z' }), /from must be earlier/);
assert.throws(() => parseHistoryOptions({ limit: '1001' }), /limit must be an integer/);

const reading = serializeHistoricalReading({
  sensorTimestamp: '2026-10-07T00:00:00+05:30',
  receivedAt: '2026-10-07T00:00:01+05:30',
  deviceCode: 'ESP32-OLD',
  monitoringZoneId: 'zone-1',
  oxygen: { value: 20.9, unit: '%' },
  airQuality: { value: 42, metric: 'AQI_US', unit: 'AQI' },
  validationStatus: 'VALID',
});
assert.deepEqual(reading, {
  timestamp: '2026-10-06T18:30:00.000Z',
  deviceId: 'ESP32-OLD',
  monitoringZoneId: 'zone-1',
  oxygen: { value: 20.9, unit: '%' },
  airQuality: { value: 42, metric: 'AQI_US', unit: 'AQI' },
  validationStatus: 'VALID',
  receivedAt: '2026-10-06T18:30:01.000Z',
});

const withoutOxygen = serializeHistoricalReading({
  sensorTimestamp: '2026-10-30T00:47:28+05:30',
  receivedAt: '2026-10-30T00:47:29+05:30',
  deviceCode: 'ESP32-001',
  monitoringZoneId: 'zone-1',
  airQuality: { value: 1200, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
  temperature: { value: 31.8, unit: 'C' },
  humidity: { value: 52, unit: '%' },
  validationStatus: 'VALID',
});
assert.equal(Object.hasOwn(withoutOxygen, 'oxygen'), false, 'Readings without oxygen must not gain a synthetic value.');
assert.deepEqual(withoutOxygen.airQuality, { value: 1200, metric: 'MQ135_RAW_ADC', unit: 'ADC' });
assert.equal(withoutOxygen.timestamp, '2026-10-29T19:17:28.000Z');

const scanned = [
  { id: 'late', sensorTimestamp: '2026-10-07T02:00:00.000Z' },
  { id: 'early', sensorTimestamp: '2026-10-07T00:00:00.000Z' },
  { id: 'outside', sensorTimestamp: '2026-09-01T00:00:00.000Z' },
  { id: 'invalid', sensorTimestamp: 'not-a-date' },
];
const dayRange = parseHistoryOptions({ interval: '24h', to: '2026-10-07T03:00:00.000Z' });
const firstPage = buildHistoryPage(scanned, dayRange);
assert.equal(firstPage.total, 2, 'Readings outside the timeframe must be excluded in memory');
assert.deepEqual(firstPage.records.map((record) => record.id), ['early', 'late'], 'History must be ordered chronologically');
assert.deepEqual(buildHistoryPage(scanned, { ...dayRange, skip: 1, limit: 1 }).records.map((record) => record.id), ['late']);
assert.deepEqual(buildHistoryPage([], dayRange), { total: 0, records: [] });

const telemetrySource = fs.readFileSync(path.join(here, '../services/telemetry.service.js'), 'utf8');
assert.doesNotMatch(telemetrySource, /\.orderBy\(/, 'Telemetry history must not depend on composite indexes');
assert.doesNotMatch(telemetrySource, /\.count\(/, 'Telemetry history must not issue a separate count query');

console.log('Historical monitoring query and serialization tests passed.');
