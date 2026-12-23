# GreenRoots

GreenRoots is a tree-adoption and environmental-monitoring platform for
restoration organizations, adopters, and government oversight teams. It
combines a React operational interface with an Express/Firebase API for:

- Tree discovery and adoption
- Organization and monitoring-zone operations
- ESP32 device registration and telemetry ingestion
- Shared-zone latest readings
- Immutable historical monitoring
- Role-scoped government, NGO, and adopter workflows

> **Important monitoring model:** sensor readings belong to a monitoring zone,
> not to an individual tree. A single ESP32 reports environmental conditions
> for its assigned zone. Every tree assigned to that zone can see the same
> zone measurement.

## 1. Project overview

### Core relationship

```text
Monitoring Zone
      |
      +---- ESP32 device
                  |
                  +---- Telemetry readings
                                  |
                                  +---- Multiple trees
```

The platform preserves the original device identity, sensor timestamp, server
received timestamp, monitoring-zone assignment snapshot, and validation status.
Historical records are immutable. Missing intervals remain gaps; the API does
not interpolate or fabricate readings.

### Repository layout

```text
.
├── frontend/                 React 18 + Vite + Tailwind UI
├── backend/                  Express + Firebase API
│   ├── src/routes/            HTTP route definitions
│   ├── src/services/          Domain and persistence logic
│   ├── src/repositories/      Firestore data access
│   ├── src/middleware/        Auth, RBAC, rate limiting, errors
│   ├── src/scripts/           Seeders and development simulators
│   ├── src/tests/             Standalone Node test scripts
│   └── docs/                  Feature-specific documentation
├── Docs/                     Product and technical documents
└── package.json              Root frontend/development scripts
```

## 2. Architecture

### Frontend

- React 18
- React Router 6
- TanStack Query 5 for server state
- Recharts for environmental trends
- Tailwind CSS
- Lucide icons
- Vite development server and production bundling

The frontend calls `/api/v1` through a centralized API client. During local
development, Vite proxies `/api` to `http://localhost:5000`.

### Backend

- Node.js ES modules
- Express
- Firebase Authentication
- Cloud Firestore
- Zod request validation
- Helmet security headers
- CORS allowlist
- Express rate limiting

The API is mounted at `/api/v1`. Health endpoints are also available at
`/health`, `/ready`, `/api/health`, `/api/health/ready`,
`/api/v1/system/health`, and `/api/v1/system/ready`. The OpenAPI document is
available at `/api/docs/openapi.json`.

### Data model

The main persisted entities are:

- User
- Organization
- Tree
- Adoption
- MonitoringZone
- Device
- Telemetry
- AuditLog
- AuditLog

Telemetry records retain immutable historical context. Moving a tree to a
different zone does not rewrite earlier readings. Replacing an ESP32 does not
rewrite the original device ID on historical readings.

Authentication uses Firebase Authentication ID tokens. The backend verifies
those tokens with Firebase Admin and synchronizes users into the Firestore
`users` collection. Logout revokes the Firebase refresh tokens for the user.

## 3. Frontend setup

### Prerequisites

- Node.js 18 or newer
- npm
- A running backend for real API data
- A Firebase project with Authentication and Cloud Firestore enabled

Install dependencies from the repository root:

```powershell
npm install
cd backend
npm install
cd ..
```

Start the frontend development server:

```powershell
npm run dev
```

The frontend is served at `http://localhost:3001`.

The Vite proxy forwards:

```text
/api/* -> http://localhost:5000/api/*
```

Build and preview the production frontend:

```powershell
npm run build
npm run preview
```

The frontend does not require a committed `.env` file for local development.
If the API is hosted on another origin, update the Vite proxy or deployment
reverse proxy rather than hard-coding credentials in frontend source.

## 4. Backend setup

From `backend/`:

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run dev
```

The backend listens on port `5000` by default. Startup verifies Firestore
access before opening the HTTP port. Configure a Firebase Admin service-account
JSON file through `FIREBASE_SERVICE_ACCOUNT_PATH` before running `npm run dev`.

Production-style start:

```powershell
npm start
```

Seed development data:

```powershell
npm run seed
```

The seed script is for local development only. It refuses to run when
`NODE_ENV=production`. The HTTP maintenance endpoint is also mounted only
outside production, requires an ADMIN account, and requires
`?confirm=reset` together with `force` before it deletes seeded collections.
Review the script before using it against any shared database.

## 5. Firebase setup

Enable Firebase Authentication (Email/Password) and Cloud Firestore in the
Firebase console. Create a Firebase Admin service-account JSON file and set
`FIREBASE_SERVICE_ACCOUNT_PATH` to its local path. Never commit that file.

Verify the API can reach Firestore:

```powershell
Invoke-WebRequest http://localhost:5000/api/v1/system/ready
```

The readiness endpoint reports whether required dependencies are available.

Firestore queries use indexed device, zone, validation, and sensor-timestamp
fields. Latest-zone monitoring reads the `latestReading` summary stored on the
zone document during ingestion, so it works without composite indexes.
Tree, device, and monitoring-zone listings filter only on equality fields and
sort/paginate in memory, so they also avoid composite-index requirements.
Historical telemetry filters on equality fields only, then applies the
timeframe, ordering, and pagination in memory over a bounded per-zone scan
(`pagination.scanLimited` is true when the scan cap is reached), so it needs no
composite index either. Admin and organization listings still use ordered
queries; deploy the composite indexes declared in `firestore.indexes.json` if
the console reports a missing index for those:

```powershell
firebase deploy --only firestore:indexes
```

The runtime service account cannot create indexes (Firestore returns
`403 The caller does not have permission`); use an account with Owner or
Editor access, or create the indexes in the Firebase console. Missing indexes
for historical queries surface as a `500` with
`9 FAILED_PRECONDITION: The query requires an index`.

Zones that ingested telemetry before the `latestReading` summary existed need
the additive backfill (no records are deleted or rewritten):

```powershell
npm run backfill:latest
```

## 6. Environment variables

Copy `backend/.env.example` to `backend/.env`. Values below are examples or
defaults only; never use them as production secrets.

### Backend runtime variables

| Variable | Required | Description |
|---|---:|---|
| `NODE_ENV` | No | `development`, `test`, or `production`. Development-only simulation is refused in production. |
| `PORT` | No | HTTP port. Default: `5000`. |
| `FIREBASE_PROJECT_ID` | Yes in deployment | Firebase project identifier. |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Yes in backend deployment | Path to the Firebase Admin service-account JSON file. |
| `CORS_ORIGINS` | Yes in deployment | Comma-separated browser origins allowed to call the API. |
| `RATE_LIMIT_WINDOW_MS` | No | Rate-limit window in milliseconds. Default: `60000`. |
| `RATE_LIMIT_MAX` | No | Maximum requests per rate-limit window. Default: `120`. |
| `TELEMETRY_MAX_SKEW_SECONDS` | No | Maximum accepted difference between a sensor timestamp and server time. Default: `300`. |
| `DEVICE_ONLINE_INTERVAL_MULTIPLIER` | No | Online threshold multiplied by the zone reporting interval. Default: `2.5`. |
| `DEVICE_OFFLINE_INTERVAL_MULTIPLIER` | No | Offline threshold multiplied by the zone reporting interval. Default: `5`. |
| `DEVICE_API_KEY` | No | Optional legacy/simulator API-key fallback. Prefer per-device provisioning keys. |

### Development simulator variables

These are optional and must only be used in development/test environments:

| Variable | Description |
|---|---|
| `SIMULATOR_API_URL` | Telemetry URL used by `simulate-telemetry-dev.js`. |
| `SIMULATOR_DEVICE_ID` | Simulated device ID. Default: `ESP32-001`. |
| `SIMULATOR_ZONE_ID` | Simulated zone ID. Default: `Z001`. |
| `SIMULATOR_DEVICE_API_KEY` | Device provisioning API key for the simulator. Never commit it. |
| `SIMULATOR_INTERVAL_MS` | Reporting interval in milliseconds. |
| `SIMULATOR_MQ135_ADC` | Base raw MQ135 ADC value. |
| `SIMULATOR_VARIATION` | Random variation applied to readings. |
| `SIMULATOR_MODE` | `normal`, `offline`, `invalid`, `duplicate`, `delayed`, or `recovery`. |
| `SIMULATOR_DELAY_SECONDS` | Delay used by delayed mode. |

### End-to-end test variables

| Variable | Description |
|---|---|
| `E2E_BASE_URL` | API base URL for the workflow test. Default: `http://127.0.0.1:5000/api/v1`. |
| `E2E_PASSWORD` | Temporary password used by the E2E harness. Set it explicitly in CI or local test runs. |

## 7. Authentication

Authentication uses Firebase Authentication bearer ID tokens.

Login:

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "adopter@example.com",
  "password": "use-a-local-test-password"
}
```

Authenticated requests send:

```http
Authorization: Bearer <jwt>
```

Available auth endpoints:

```text
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
GET  /api/v1/auth/me
```

Firebase handles password storage and authentication. The frontend clears
local auth state and emits an authentication-recovery event after a 401
response.

### Administrator provisioning

There are no hardcoded administrator credentials. The first ADMIN is created
through the Firebase allowlist:

1. In the Firebase console, create (or confirm) the administrator's account
   under **Authentication > Users** using their real email address.
2. Mark that email as verified in Firebase Authentication (either through the
   verification email flow or the Firebase console).
3. Add the exact email to `ADMIN_EMAILS` in the backend environment, using a
   comma-separated list for multiple administrators. Keep this value in the
   deployment secret store; never commit it.
4. Sign in as that user. On the first authenticated `/api/v1/auth/me` call the
   backend creates the Firestore user profile with role `ADMIN` and
   `roleAssignedBy: BOOTSTRAP`.
5. Verify with `GET /api/v1/auth/me` that `role` is `ADMIN` before using
   administrative screens.

Removing an email from `ADMIN_EMAILS` does not demote an existing account,
because an ADMIN role assigned by an administrator is intentionally durable.
Use an authenticated ADMIN request to `PATCH /api/v1/admin/users/:userId/role`
to change or revoke the role, or update the user document in the Firebase
console. Never grant ADMIN by editing client-side state or sharing
service-account credentials.

## 8. User roles

### ADOPTER

- Browse available trees
- Create an adoption
- View their own adoption records
- View monitoring for adopted trees
- View shared monitoring-zone readings

Adopters cannot create trees, register devices, manage organizations, or
access another adopter's private adoption data.

### NGO

- Manage organization-owned trees
- Create and manage monitoring zones
- Add trees to zones
- Register and assign ESP32 devices
- Inspect organization-owned telemetry and operations

NGO access is organization-scoped. An NGO cannot read or modify another
organization's trees, devices, zones, or operational records.

### GOVERNMENT

- Inspect organizations
- Inspect trees and monitoring zones
- Inspect devices and latest telemetry
- Inspect historical telemetry
- Create organizations where permitted by the API
- Use development-only system tooling outside production

Government screens are read-oriented operational oversight surfaces except for
explicitly authorized administrative actions.

## 9. Monitoring-zone architecture

A monitoring zone groups nearby trees that share environmental conditions.

Typical workflow:

```text
Create tree
  -> Create/select monitoring zone
  -> Add nearby trees to zone
  -> Register ESP32
  -> Assign ESP32 to zone
  -> Receive telemetry
  -> View shared monitoring
```

The important relationship is:

```text
one monitoring zone
  -> one assigned active ESP32 station
  -> many immutable telemetry readings
  -> many nearby trees
```

The reading is an environmental measurement for the zone. It is not an
individual-tree measurement and must not be described as one in UI copy,
reports, or downstream integrations.

Connectivity status is derived from the device's expected reporting interval:

- `ONLINE`: recent enough for the configured online threshold
- `STALE`: telemetry is late but within the offline threshold
- `OFFLINE`: beyond the offline threshold
- `NO_DATA`: no valid reading has been received

## 10. ESP32 architecture

Each physical ESP32 device has:

- A stable `deviceId`
- A provisioning/API key
- An organization assignment
- An optional monitoring-zone assignment
- Firmware version
- Expected reporting interval
- `lastSeenAt` state

The device sends authenticated telemetry to the API. It does not write
directly to Firestore.

Device management endpoints include:

```text
GET  /api/v1/devices
GET  /api/v1/devices/summary
GET  /api/v1/devices/:id
GET  /api/v1/devices/:id/status
POST /api/v1/devices
POST /api/v1/devices/:id/assign-zone
```

The API validates that the device is known, active, authenticated, assigned,
and reporting for the expected organization/zone before accepting telemetry.

## 11. Telemetry API

### Ingest telemetry

```http
POST /api/v1/telemetry
x-device-api-key: <device-provisioning-key>
Content-Type: application/json
```

Example payload:

```json
{
  "deviceId": "ESP32-001",
  "payloadId": "esp32-001-20261030T004728",
  "timestamp": "2026-10-30T00:47:28+05:30",
  "temperature": {
    "metric": "TEMPERATURE",
    "unit": "C",
    "value": 31.8
  },
  "humidity": {
    "metric": "HUMIDITY",
    "unit": "%",
    "value": 52
  },
  "airQuality": {
    "metric": "MQ135_RAW_ADC",
    "unit": "ADC",
    "value": 1200
  },
  "firmwareVersion": "1.2.4"
}
```

`payloadId` may be used instead of `idempotencyKey`; one of them is required.
The API returns `201` for a new reading and `200` for a duplicate
idempotent submission.

`oxygen` is optional and is only stored when the station actually reports it;
existing historical oxygen readings remain readable. Raw MQ135 ADC values are
stored and labelled as `MQ135_RAW_ADC`/`ADC`. They are not converted or
labelled as AQI or oxygen percentage without real calibration data. The
frontend converts raw MQ135 readings to an approximate CO2 value using the
standard 12-bit ESP32 transfer curve and displays them as `MQ135_CO2`/`ppm`;
calibrate `R0` for production-grade measurements.

Sensor timestamps must be ISO-8601 strings with a timezone designator (`Z` or
an offset such as `+05:30`) and must be within `TELEMETRY_MAX_SKEW_SECONDS`.
Timestamps without a timezone are rejected rather than guessed.

Configured validation ranges (`15`-`25 %` oxygen, `0`-`500` air quality,
`-10`-`60 °C`, `0`-`100 %` humidity) are enforced only when the device document
defines them under `sensorConfiguration`. Devices without a configured range
accept readings that pass the schema checks.

## 12. Historical monitoring API

All API timestamps are UTC ISO-8601 strings.

### Tree history

```text
GET /api/v1/trees/:treeId/monitoring/history
```

### Zone history

```text
GET /api/v1/monitoring-zones/:zoneId/monitoring/history
```

Supported query parameters:

| Parameter | Description |
|---|---|
| `from` | UTC ISO-8601 start timestamp |
| `to` | UTC ISO-8601 end timestamp |
| `interval` | `24h`, `7d`, or `30d` |
| `page` | One-based page number |
| `limit` | Bounded page size, capped by the backend |

Responses include, where available:

- Sensor timestamp
- Server received timestamp
- Original `deviceId`
- `monitoringZoneId`
- Oxygen value/unit (only for readings that recorded oxygen)
- Air-quality value/metric/unit
- Validation status
- Pagination metadata

The API returns chronological readings. It does not rewrite history after tree
zone changes or device replacement. Missing data remains missing.

If a tree moved between zones, its tree-history query resolves historical
records using the assignment history rather than only the current zone.

## 13. Development ESP32 simulator

The simulator is **development-only** and refuses to run when
`NODE_ENV=production`.

Full instructions are in
[backend/docs/ESP32_TELEMETRY_SIMULATOR.md](./backend/docs/ESP32_TELEMETRY_SIMULATOR.md).

Prerequisites:

1. Configure Firebase Admin credentials.
2. Start the backend.
3. Register a device and assign it to a zone.
4. Copy the returned provisioning key without committing it.

Run continuously:

```powershell
cd backend
$env:NODE_ENV = "development"
npm run simulate:dev -- --api-key "gr_esp32_local_key"
```

Run one reading:

```powershell
npm run simulate:dev -- --api-key "gr_esp32_local_key" --once
```

Failure modes:

```powershell
npm run simulate:dev -- --api-key "gr_esp32_local_key" --mode offline
npm run simulate:dev -- --api-key "gr_esp32_local_key" --mode recovery --once
npm run simulate:dev -- --api-key "gr_esp32_local_key" --mode invalid --once
npm run simulate:dev -- --api-key "gr_esp32_local_key" --mode duplicate --once
npm run simulate:dev -- --api-key "gr_esp32_local_key" --mode delayed --once
```

The simulator uses the real telemetry endpoint and therefore exercises
authentication, validation, idempotency, Firestore persistence, connectivity
status, monitoring APIs, and the React interface.

## 14. Testing

Run backend tests from `backend/`:

```powershell
npm run test:auth
npm run test:management-schemas
npm run test:zone-schemas
npm run test:telemetry-validation
npm run test:connectivity
npm run test:monitoring-latest
npm run test:monitoring-history
npm run test:monitoring-history-integration
npm run test:adoption-schemas
```

Run the complete workflow harness:

```powershell
npm run test:e2e
```

The E2E harness requires Firebase credentials and a running backend API. Set
`E2E_BASE_URL` and `E2E_PASSWORD` when the defaults are not appropriate.

The workflow covers:

- Organization and user setup
- Seven-tree zone assignment
- Device registration and assignment
- Telemetry validation and persistence
- Shared latest readings
- Historical readings
- Offline and recovery transitions
- Duplicate adoption prevention
- Unauthorized access
- Unknown device and invalid telemetry cases

Run the frontend production build from the repository root:

```powershell
npm run build
```

## 15. Production build

Build the frontend:

```powershell
npm run build
```

The output is generated in the Vite output directory configured by the
frontend build. Serve it from a static host or through the same reverse proxy
as the API.

Build/deploy the backend by installing production dependencies in `backend/`
and running:

```powershell
npm start
```

Set `NODE_ENV=production`, configure all required secrets, and verify:

```text
GET /health
GET /ready
```

Keep Firebase Admin credentials server-side and route browser traffic through
a TLS-terminating reverse proxy where possible.

## 16. Deployment

A typical deployment has:

```text
Browser
  -> HTTPS reverse proxy/CDN
      -> static React assets
      -> Express API
          -> Cloud Firestore
          -> authenticated ESP32 devices
```

Deployment checklist:

- Use Node.js 18+.
- Set `NODE_ENV=production`.
- Configure `FIREBASE_PROJECT_ID`.
- Configure `FIREBASE_SERVICE_ACCOUNT_PATH` or an equivalent secret mount.
- Set exact production `CORS_ORIGINS`.
- Configure HTTPS.
- Configure API and telemetry rate limits.
- Keep provisioning keys in a secret manager.
- Disable development/system simulation in production.
- Leave `ADMIN_EMAILS` empty unless the listed accounts genuinely require ADMIN.
- Never run the seed script or `/api/v1/system/seed` against production data.
- Monitor `/health` and `/ready`.
- Configure log collection without logging credentials or tokens.
- Set backups and retention policies for telemetry data.

## 17. Security

GreenRoots includes:

- Firebase ID-token verification
- Role-based access control
- Organization isolation for NGO resources
- Adopter-owned adoption access
- Device API-key authentication
- Device-to-zone and organization binding checks
- Zod input validation
- Idempotent telemetry ingestion
- Firestore indexes and bounded queries
- Helmet security headers
- CORS allowlisting
- API rate limiting
- JSON request-size limits
- Production-disabled development simulation
- Generic user-facing API failure messages

Security rules:

- Never commit `.env`, Firebase service-account credentials, or provisioning keys.
- Never log bearer tokens or device API keys.
- Do not bypass `requireDeviceAuth` for physical telemetry.
- Do not expose raw Firestore errors to users.
- Do not use the development simulator against production.
- Treat historical telemetry as immutable evidence.
- Preserve organization and adopter privacy in every new endpoint.

## 18. Troubleshooting

### Frontend cannot reach the API

Confirm:

```powershell
Invoke-WebRequest http://localhost:5000/api/v1/system/health
```

Then confirm the Vite development server is running on port `3000` and that
the Vite proxy target is correct.

### Backend exits during startup

Check:

- `backend/.env` exists
- `FIREBASE_SERVICE_ACCOUNT_PATH` points to a valid service-account JSON file
- `PORT` is available

### Readiness fails

The API may be running while Firebase is unavailable. Verify the service
account path and Firebase project configuration, then retry `/ready`. Review
backend logs without exposing credentials.

### Login returns 401

Check the email/password, token storage, and API base path. The frontend
clears its token after a 401 and requires authentication again.

### Login or endpoint returns 403

The authenticated role may not be allowed to perform the action, or an NGO
resource may belong to another organization. Check the user's role and
organization assignment rather than changing the client request.

### Telemetry returns 401 or 403

Confirm:

- `x-device-api-key` is present
- The key belongs to the registered device
- `deviceId` matches the authenticated device
- The device is active
- The device is assigned to the expected monitoring zone

### Telemetry returns 422

Validate:

- ISO-8601 `timestamp` with `Z` or a timezone offset (timezone-less values are rejected)
- Required `airQuality` object; `oxygen` is optional
- Correct units and metrics (`MQ135_RAW_ADC`/`ADC` for raw MQ135 readings)
- Sensor values are inside configured limits, when the device defines them
- `payloadId` or `idempotencyKey` is present
- Timestamp skew is within `TELEMETRY_MAX_SKEW_SECONDS`

### A zone is stale or offline

Check the device's `lastSeenAt`, expected reporting interval, API key, and
backend logs. `STALE` and `OFFLINE` are derived from elapsed time; the UI
retains last-known readings only when clearly marked stale/offline.

### Latest monitoring returns 500

Latest-zone monitoring no longer queries telemetry by `sensorTimestamp`; it
reads the `latestReading` summary written during ingestion. If a zone still
fails, check the backend log for Firestore errors and confirm the zone has an
active device. Zones with telemetry stored before this summary existed need
`npm run backfill:latest`.

### Historical monitoring returns 500

If the backend log contains `9 FAILED_PRECONDITION: The query requires an
index`, the composite telemetry index for history is not deployed. Run
`firebase deploy --only firestore:indexes` with an Owner/Editor account and
wait for the index to finish building. The history query filters on
`monitoringZoneId` and `validationStatus` with a `sensorTimestamp` range;
oxygen is not part of the query.

### Historical monitoring is empty

An empty response means no accepted readings exist in that requested period.
The system intentionally preserves gaps and does not interpolate values.
Try a broader range only if that matches the investigation.

### Simulator refuses to start

That is expected when `NODE_ENV=production`. Run it only against a local or
test backend with a development device key.

### Large historical queries are slow

Use `interval`, `page`, and `limit`. Do not request unbounded telemetry. The
backend uses indexed date-range queries and caps historical page sizes.

### API returns 429

The configured rate limiter has been exceeded. Respect the response's
`Retry-After` value and avoid tight client retry loops.
