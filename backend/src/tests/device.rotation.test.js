import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createApp } from '../app.js';
import { deviceService } from '../services/device.service.js';

const device = {
  id: 'firestore-doc-1',
  _id: 'firestore-doc-1',
  deviceId: 'ESP32-001',
  name: 'Ridge Sensor',
  apiKeyHash: 'a'.repeat(64),
  organizationId: 'org-ngo-01',
  assignedMonitoringZoneId: 'zone-1',
  expectedReportingInterval: 60,
  firmwareVersion: '1.0.0',
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const makeCollection = (records = [device]) => {
  const writes = [];
  const snapshot = (record) => ({ id: record.id, exists: true, data: () => ({ ...record }) });
  return {
    writes,
    doc(id) {
      return {
        get: async () => {
          const record = records.find((item) => item.id === id);
          return record ? snapshot(record) : { exists: false, id, data: () => undefined };
        },
        set: async (data, options) => {
          writes.push({ id, data, options });
        },
      };
    },
    where(field, operator, value) {
      return {
        limit() {
          return {
            get: async () => {
              const matches = records.filter((item) => item[field] === value);
              return { empty: matches.length === 0, docs: matches.map(snapshot) };
            },
          };
        },
      };
    },
  };
};

const collection = makeCollection();
const rotated = await deviceService.rotateApiKey('ESP32-001', { collection });

assert.match(rotated.provisioningApiKey, /^gr_esp32_[0-9a-f]{32}$/, 'Rotated keys must match the ESP32 key format.');
assert.equal(rotated.apiKeyHash, undefined, 'The rotation response must not expose the stored hash.');
assert.equal(rotated.deviceId, 'ESP32-001', 'Devices must be resolved by the deviceId field.');
assert.equal(rotated.name, 'Ridge Sensor', 'Other device fields must be preserved in the response.');
assert.equal(rotated.organizationId, 'org-ngo-01');
assert.equal(rotated.assignedMonitoringZoneId, 'zone-1');

assert.equal(collection.writes.length, 1, 'Rotation must perform exactly one write.');
const [{ id, data, options }] = collection.writes;
assert.equal(id, 'firestore-doc-1', 'The write must target the resolved Firestore document.');
assert.deepEqual(Object.keys(data).sort(), ['apiKeyHash', 'updatedAt'], 'Rotation must only update apiKeyHash and updatedAt.');
assert.equal(options.merge, true);
assert.equal(
  data.apiKeyHash,
  crypto.createHash('sha256').update(rotated.provisioningApiKey).digest('hex'),
  'The stored hash must match the returned raw key.',
);
assert.equal(JSON.stringify(data).includes(rotated.provisioningApiKey), false, 'The raw key must never be stored.');

const missing = makeCollection([]);
await assert.rejects(
  deviceService.rotateApiKey('ESP32-404', { collection: missing }),
  (error) => error.statusCode === 404 && error.code === 'DEVICE_NOT_FOUND',
);
assert.equal(missing.writes.length, 0, 'Unknown devices must not cause any write.');

const publicDevice = deviceService.toPublicDevice(device);
assert.equal('apiKeyHash' in publicDevice, false, 'Public device payloads must not include the key hash.');

const server = createApp().listen(0);
const { port } = server.address();
try {
  const unauthenticated = await fetch(`http://127.0.0.1:${port}/api/v1/devices/ESP32-001/rotate-api-key`, { method: 'POST' });
  assert.equal(unauthenticated.status, 401);
  assert.equal((await unauthenticated.json()).error.code, 'AUTHENTICATION_REQUIRED');

  const forged = await fetch(`http://127.0.0.1:${port}/api/v1/devices/ESP32-001/rotate-api-key`, {
    method: 'POST',
    headers: { authorization: 'Bearer forged-token' },
  });
  assert.equal(forged.status, 401);
  assert.equal((await forged.json()).error.code, 'INVALID_TOKEN');
} finally {
  await new Promise((resolve) => server.close(resolve));
}

console.log('Device API key rotation tests passed.');
