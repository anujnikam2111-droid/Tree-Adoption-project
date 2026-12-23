import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { deviceService } from '../services/device.service.js';
import { RegisterDeviceSchema } from '../validators/schemas.js';

const rawApiKey = 'gr_esp32_test_key';
const now = '2026-01-01T00:00:00.000Z';

const record = deviceService.buildDeviceRecord({
  deviceId: 'ESP32-900',
  organizationId: 'org-ngo-01',
}, rawApiKey, now);

assert.equal(record.name, 'ESP32-900', 'A missing name must default to the device ID.');
assert.equal(record.assignedMonitoringZoneId, null);
assert.equal(record.expectedReportingInterval, 60);
assert.equal(record.apiKeyHash, crypto.createHash('sha256').update(rawApiKey).digest('hex'));
assert.equal(
  Object.values(record).filter((value) => value === undefined).length,
  0,
  'The Firestore device document must never contain undefined field values.',
);

const named = deviceService.buildDeviceRecord({
  deviceId: 'ESP32-901',
  name: '  Ridge Sensor  ',
  organizationId: 'org-ngo-01',
}, rawApiKey, now);
assert.equal(named.name, 'Ridge Sensor');

const viaSchema = deviceService.buildDeviceRecord(RegisterDeviceSchema.parse({ deviceId: 'ESP32-902' }), rawApiKey, now);
assert.equal(viaSchema.name, 'ESP32-902');
assert.equal(viaSchema.organizationId, 'org-ngo-01');

const optionalName = RegisterDeviceSchema.safeParse({ deviceId: 'ESP32-903', name: '' });
assert.equal(optionalName.success, false, 'An empty device name must be rejected when provided.');

console.log('Device registration regression tests passed.');
