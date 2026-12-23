# ESP32 telemetry simulator

> **DEVELOPMENT ONLY. Never run this simulator in production.**

This tool sends realistic telemetry through the real ingestion pipeline:

```text
simulator -> POST /api/v1/telemetry -> validation -> Cloud Firestore -> monitoring APIs -> React dashboards
```

The default scenario represents `ESP32-001` assigned to monitoring zone `Z001`
with six nearby trees (`TREE-001` through `TREE-006`). Telemetry is
zone-level, so tree identifiers are not included in the payload. Every tree
sharing the zone sees the same environmental readings.

## Prerequisites

1. Start the backend in development mode.
2. Register `ESP32-001` and assign it to zone `Z001`.
3. Copy the provisioning API key returned when the device was registered.
4. Ensure the device is active and Firebase/Firestore is configured.

The script refuses to start when `NODE_ENV=production`.

## Normal telemetry

From `backend/`:

```powershell
$env:NODE_ENV = "development"
npm run simulate:dev -- --api-key "gr_esp32_your_key"
```

Send one reading:

```powershell
npm run simulate:dev -- --api-key "gr_esp32_your_key" --once
```

Configuration options include:

```text
--device-id ESP32-001
--zone-id Z001
--interval-ms 10000
--adc 1200
--variation 0.25
--timestamp 2026-10-30T00:47:28+05:30
--api-url http://localhost:5000/api/v1/telemetry
```

The API key may also be supplied with `SIMULATOR_DEVICE_API_KEY`.

## Failure and recovery scenarios

```powershell
# Stop sending telemetry; connectivity APIs will eventually report STALE/OFFLINE.
npm run simulate:dev -- --api-key "gr_esp32_your_key" --mode offline

# Send one fresh reading after the offline period.
npm run simulate:dev -- --api-key "gr_esp32_your_key" --mode recovery

# Send out-of-range sensor values; the API should return 422.
npm run simulate:dev -- --api-key "gr_esp32_your_key" --mode invalid --once

# Submit the same idempotency key twice; the second response should be HTTP 200 duplicate.
npm run simulate:dev -- --api-key "gr_esp32_your_key" --mode duplicate --once

# Send a reading with a delayed sensor timestamp.
npm run simulate:dev -- --api-key "gr_esp32_your_key" --mode delayed --delay-seconds 120 --once
```

The delayed timestamp must remain inside the backend's configured
`TELEMETRY_MAX_SKEW_SECONDS` window. Use `--timestamp` to test an exact
timestamp. The simulator never bypasses device authentication or validation.

## Safety

- The script is a separate development command: `simulate:dev`.
- It has a hard `NODE_ENV=production` startup guard.
- It requires an explicit device API key.
- It only calls the telemetry ingestion endpoint; it does not write directly to Firestore
  directly.
- Do not place a provisioning key in committed files or documentation.
