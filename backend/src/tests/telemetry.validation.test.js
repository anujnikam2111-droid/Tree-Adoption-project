import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { TelemetryPayloadSchema } from '../validators/schemas.js';

const base = {
  deviceId: 'ESP32-001',
  payloadId: 'message-1',
  timestamp: new Date().toISOString(),
  airQuality: { value: 1200, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
  temperature: { metric: 'TEMPERATURE', value: 31.8, unit: 'C' },
  humidity: { metric: 'HUMIDITY', value: 52, unit: '%' },
  firmwareVersion: '1.0.0',
};

// 1. Temperature + humidity + raw MQ135 ADC without oxygen is accepted.
const withoutOxygen = TelemetryPayloadSchema.parse(base);
assert.equal(withoutOxygen.deviceId, 'ESP32-001');
assert.equal(withoutOxygen.oxygen, undefined);
assert.equal(withoutOxygen.airQuality.metric, 'MQ135_RAW_ADC');

// 2. Oxygen is still accepted when an older station sends it, but never required.
const withOxygen = TelemetryPayloadSchema.parse({ ...base, oxygen: { value: 20.9, unit: '%' } });
assert.equal(withOxygen.oxygen.value, 20.9);

// 3. Missing timestamp is rejected.
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, timestamp: undefined }));

// 4. Invalid / timezone-less timestamps are rejected.
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, timestamp: 'not-a-timestamp' }));
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, timestamp: '2026-10-30T00:47:28' }));

// 5. Valid ISO-8601 with a +05:30 offset is accepted and normalized correctly.
const offsetTimestamp = TelemetryPayloadSchema.parse({ ...base, timestamp: '2026-10-30T00:47:28+05:30' });
assert.equal(new Date(offsetTimestamp.timestamp).toISOString(), '2026-10-29T19:17:28.000Z');

// 7. Invalid sensor values are rejected.
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, airQuality: { value: 'not-a-number', metric: 'MQ135_RAW_ADC', unit: 'ADC' } }));
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, airQuality: { value: -1, metric: 'MQ135_RAW_ADC', unit: 'ADC' } }));
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, temperature: { value: Number.NaN, unit: 'C' } }));
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, humidity: { value: Number.POSITIVE_INFINITY, unit: '%' } }));
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, oxygen: { value: Number.NaN, unit: '%' } }));

// Hygiene: identity fields and strict payload shape are still enforced.
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, deviceId: '' }));
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, payloadId: undefined }));
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, zoneId: 'client-supplied-zone' }));
assert.throws(() => TelemetryPayloadSchema.parse({ ...base, airQuality: undefined }));

// 6. The HTTP route still requires device authentication before touching the payload.
const server = createApp().listen(0);
const { port } = server.address();
try {
  const missing = await fetch(`http://127.0.0.1:${port}/api/v1/telemetry`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(base),
  });
  assert.equal(missing.status, 401);
  assert.equal((await missing.json()).error.code, 'DEVICE_AUTHENTICATION_REQUIRED');

  const blank = await fetch(`http://127.0.0.1:${port}/api/v1/telemetry`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-device-api-key': '' },
    body: JSON.stringify({ ...base, deviceId: '' }),
  });
  assert.equal(blank.status, 401);
  assert.equal((await blank.json()).error.code, 'DEVICE_AUTHENTICATION_REQUIRED');
} finally {
  await new Promise((resolve) => server.close(resolve));
}

console.log('Telemetry payload validation tests passed.');
