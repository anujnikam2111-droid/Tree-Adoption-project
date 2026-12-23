/**
 * DEVELOPMENT ONLY
 *
 * This script intentionally refuses to run with NODE_ENV=production.
 * It talks to the real telemetry ingestion endpoint and requires a
 * provisioned device API key.
 */
import 'dotenv/config';

if (process.env.NODE_ENV === 'production') {
  throw new Error('DEVELOPMENT ONLY: the ESP32 telemetry simulator cannot run in production.');
}

const DEFAULT_TREES = ['TREE-001', 'TREE-002', 'TREE-003', 'TREE-004', 'TREE-005', 'TREE-006'];
const DEFAULTS = {
  apiUrl: process.env.SIMULATOR_API_URL || 'http://localhost:5000/api/v1/telemetry',
  deviceId: process.env.SIMULATOR_DEVICE_ID || 'ESP32-001',
  zoneId: process.env.SIMULATOR_ZONE_ID || 'Z001',
  apiKey: process.env.SIMULATOR_DEVICE_API_KEY || process.env.DEVICE_API_KEY || '',
  intervalMs: Number(process.env.SIMULATOR_INTERVAL_MS || 10000),
  adc: Number(process.env.SIMULATOR_MQ135_ADC || 1200),
  variation: Number(process.env.SIMULATOR_VARIATION || 0.25),
  mode: process.env.SIMULATOR_MODE || 'normal',
  delaySeconds: Number(process.env.SIMULATOR_DELAY_SECONDS || 120),
};

const parseArgs = (args) => {
  const options = { ...DEFAULTS };
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') options.help = true;
    else if (argument.startsWith('--') && args[index + 1] && !args[index + 1].startsWith('--')) {
      const key = argument.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      options[key] = args[++index];
    }
  }
  options.intervalMs = Number(options.intervalMs);
  options.adc = Number(options.adc);
  options.variation = Number(options.variation);
  options.delaySeconds = Number(options.delaySeconds);
  return options;
};

const printHelp = () => {
  console.log(`
DEVELOPMENT ONLY - GreenRoots ESP32 telemetry simulator

Usage:
  npm run simulate:dev -- --api-key <provisioning-key> [options]

Options:
  --device-id <id>          Device identity (default: ESP32-001)
  --zone-id <code>          Displayed target zone (default: Z001)
  --api-url <url>           Telemetry endpoint
  --api-key <key>           Device provisioning API key (required)
  --interval-ms <number>    Reporting interval (default: 10000)
  --adc <number>            Baseline raw MQ135 ADC reading (default: 1200)
  --variation <number>      Maximum random variation applied to readings
  --timestamp <ISO date>    Fixed timestamp for the next reading
  --mode <mode>             normal|offline|invalid|duplicate|delayed|recovery
  --delay-seconds <number>  Age of delayed readings (default: 120)
  --once                    Send one reading and exit

The simulator represents 5-7 nearby trees in zone Z001:
${DEFAULT_TREES.join(', ')}
Tree identity is intentionally not sent: telemetry is zone-level data.
`);
};

const randomOffset = (maximum) => (Math.random() * 2 - 1) * maximum;
const isoTimestamp = (options) => options.timestamp
  || new Date(Date.now() - (options.mode === 'delayed' ? options.delaySeconds * 1000 : 0)).toISOString();

const buildPayload = (options, sequence) => {
  const timestamp = isoTimestamp(options);
  const payloadId = `${options.deviceId}-dev-${Date.now()}-${sequence}`;
  const payload = {
    deviceId: options.deviceId,
    payloadId,
    timestamp,
    airQuality: {
      value: Math.round(options.adc + randomOffset(options.variation * 80)),
      metric: 'MQ135_RAW_ADC',
      unit: 'ADC',
    },
    temperature: { value: 26.5, unit: '°C' },
    humidity: { value: 70, unit: '%' },
    firmwareVersion: 'dev-simulator-1.0.0',
  };

  if (options.mode === 'invalid') {
    payload.airQuality.value = 'not-a-number';
  }
  if (options.mode === 'duplicate') payload.payloadId = `${options.deviceId}-duplicate`;
  if (options.mode === 'recovery') payload.payloadId = `${options.deviceId}-recovery-${Date.now()}`;
  return payload;
};

const sendPayload = async (options, payload) => {
  const response = await fetch(options.apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-device-api-key': options.apiKey,
    },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  console.log(`[${new Date().toISOString()}] ${options.deviceId} -> ${options.zoneId} | HTTP ${response.status} | ${body.message || body.error || 'request complete'}`);
  return response.ok;
};

const run = async () => {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) return printHelp();
  if (!options.apiKey) throw new Error('A device API key is required. Pass --api-key or set SIMULATOR_DEVICE_API_KEY.');
  if (!Number.isFinite(options.intervalMs) || options.intervalMs < 1000) throw new Error('--interval-ms must be at least 1000 milliseconds.');
  if (!['normal', 'offline', 'invalid', 'duplicate', 'delayed', 'recovery'].includes(options.mode)) {
    throw new Error('--mode must be normal, offline, invalid, duplicate, delayed, or recovery.');
  }

  console.log(`DEVELOPMENT ONLY: simulating ${options.deviceId} for ${options.zoneId} (${DEFAULT_TREES.length} nearby trees)`);
  console.log(`Mode=${options.mode}; interval=${options.intervalMs}ms; endpoint=${options.apiUrl}`);
  if (options.mode === 'offline') {
    console.log('OFFLINE simulation: no telemetry will be sent. Stop with Ctrl+C, then run --mode recovery to resume.');
    await new Promise(() => {});
  }

  let sequence = 0;
  const send = async () => {
    sequence += 1;
    const payload = buildPayload(options, sequence);
    if (options.mode === 'duplicate') {
      await sendPayload(options, payload);
      await sendPayload(options, payload);
    } else {
      await sendPayload(options, payload);
    }
  };

  await send();
  if (options.once || options.mode === 'recovery') return;
  const timer = setInterval(() => send().catch((error) => console.error(`Telemetry simulator error: ${error.message}`)), options.intervalMs);
  process.once('SIGINT', () => {
    clearInterval(timer);
    console.log('Development telemetry simulator stopped.');
    process.exit(0);
  });
};

run().catch((error) => {
  console.error(`Telemetry simulator refused to start: ${error.message}`);
  process.exitCode = 1;
});
