// DEVELOPMENT ONLY. This script never creates production data intentionally.
import { performance } from 'node:perf_hooks';

const baseUrl = process.env.LOAD_BASE_URL || 'http://127.0.0.1:5000/api/v1';
const deviceIds = (process.env.LOAD_DEVICE_IDS || '').split(',').map((value) => value.trim()).filter(Boolean);
const deviceCount = deviceIds.length || Number(process.env.LOAD_DEVICE_COUNT || 10);
const apiKey = process.env.LOAD_DEVICE_API_KEY;
const zoneCode = process.env.LOAD_ZONE_CODE || 'LOAD-TEST-ZONE';

if (process.env.NODE_ENV === 'production') throw new Error('Telemetry load testing is disabled in production.');
if (!apiKey) throw new Error('Set LOAD_DEVICE_API_KEY for a provisioned development test device.');

const payloads = Array.from({ length: deviceCount }, (_, index) => ({
  deviceId: deviceIds[index] || `LOAD-ESP32-${String(index + 1).padStart(3, '0')}`,
  payloadId: `load-${Date.now()}-${index}`,
  timestamp: new Date().toISOString(),
  airQuality: { value: 1200 + index * 5, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
}));

const started = performance.now();
const results = await Promise.all(payloads.map(async (payload) => {
  const response = await fetch(`${baseUrl}/telemetry`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-device-api-key': apiKey },
    body: JSON.stringify(payload),
  });
  return response.status;
}));
const duration = performance.now() - started;
const success = results.filter((status) => status >= 200 && status < 300).length;
console.log(JSON.stringify({
  developmentOnly: true,
  devices: deviceCount,
  success,
  failures: deviceCount - success,
  requestsPerSecond: Number((deviceCount / (duration / 1000)).toFixed(2)),
  durationMs: Math.round(duration),
  statuses: results,
}, null, 2));
