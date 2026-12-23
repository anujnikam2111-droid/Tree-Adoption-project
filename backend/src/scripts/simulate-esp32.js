import { CONFIG } from '../config/constants.js';

const API_URL = process.env.API_URL || `http://localhost:${CONFIG.PORT}/api/v1/telemetry`;
const DEVICE_ID = process.env.DEVICE_ID || 'ESP32-001';
const DEVICE_API_KEY = process.env.DEVICE_API_KEY || '';
const INTERVAL_MS = parseInt(process.env.INTERVAL_MS || '10000', 10);

console.log(`[ESP32 Simulator] Starting physical station simulator for ${DEVICE_ID}...`);
console.log(`[ESP32 Simulator] Target Telemetry Endpoint: ${API_URL}`);
console.log(`[ESP32 Simulator] Interval: ${INTERVAL_MS / 1000}s`);

async function sendReading() {
  const now = new Date();
  const hour = now.getUTCHours();
  const diurnal = Math.sin((hour - 6) * (Math.PI / 12));
  const adcValue = Math.round(1200 - diurnal * 120 + (Math.random() - 0.5) * 80);
  const tempValue = Number((26.5 + diurnal * 3.5 + (Math.random() - 0.5) * 0.3).toFixed(1));
  const humValue = Number((70.0 - diurnal * 10.0 + (Math.random() - 0.5) * 1.5).toFixed(1));

  const payload = {
    deviceId: DEVICE_ID,
    payloadId: `${DEVICE_ID}-${now.getTime()}`,
    timestamp: now.toISOString(),
    airQuality: { value: adcValue, metric: 'MQ135_RAW_ADC', unit: 'ADC' },
    temperature: { value: tempValue, unit: '°C' },
    humidity: { value: humValue, unit: '%' },
    firmwareVersion: '1.2.4',
  };

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-api-key': DEVICE_API_KEY,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      console.log(`[ESP32 ${DEVICE_ID}] [HTTP ${res.status}] Sent: T=${tempValue}°C RH=${humValue}% MQ135=${adcValue} ADC | Accepted by zone: ${data.zoneCode || data.record?.monitoringZoneId}`);
    } else {
      console.warn(`[ESP32 ${DEVICE_ID}] [HTTP ${res.status}] Error:`, data.message || data.error);
    }
  } catch (err) {
    console.error(`[ESP32 ${DEVICE_ID}] Network error:`, err.message);
  }
}

// Send immediate first reading, then repeat
sendReading();
setInterval(sendReading, INTERVAL_MS);
