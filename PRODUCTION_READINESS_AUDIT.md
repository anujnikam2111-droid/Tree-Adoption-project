# GreenRoots Production Readiness Audit
Audit basis:
- [GreenRoots Monitoring Zone PRD](./Docs/GreenRoots_Monitoring_Zone_PRD%20(1).docx)
- [GreenRoots Monitoring Zone TRD](./Docs/GreenRoots_Monitoring_Zone_TRD%20(1).docx)
- Extracted review copies: [PRD_extracted.txt](./Docs/PRD_extracted.txt) and [TRD_extracted.txt](./Docs/TRD_extracted.txt)

Audit date: 2026-10-07
Auditor: Senior engineering release review
Decision: **NOT SIGNED OFF FOR PRODUCTION**

## Remediation update

The following gaps were addressed after the initial audit:

- Added `GET /api/health` and `GET /api/health/ready`; liveness returns 200
  and readiness returns 503 when Firebase/Firestore is unavailable instead of
  pretending the service is ready.
- Migrated authentication and persistence to Firebase Authentication and
  Cloud Firestore. Legacy JWT login and refresh flows are no longer used.
- Added active authentication audit events for login success/failure, logout,
  refresh, and refresh-token reuse/rejection. Credentials and tokens are not
  recorded.
- Added an OpenAPI 3.0 JSON document at `/api/docs/openapi.json`.
- Added the development-only `npm run load:telemetry:dev` harness. It requires
  a provisioned development device key and never runs in production.
- Added canonical `npm test` and backend `npm run test` commands.
- Changed backend startup to verify Firestore access before opening the HTTP
  port; invalid/unavailable Firebase configuration now exits clearly with
  status 1.

The following remain blocked or incomplete: live Firebase/API E2E execution,
automated browser/accessibility/responsive coverage, formal lint/typecheck
tooling, production-like telemetry load execution, and full audit coverage for
all tree/zone/device mutation endpoints.

## Status definitions

- **PASS**: Implemented and supported by direct code/test evidence.
- **PARTIAL**: Implemented for the current scope, but an explicit requirement,
  recommended control, or verification item remains incomplete.
- **BLOCKED**: Cannot be verified in this environment.
- **FAIL**: A requirement is missing or a defect remains.

## Verification summary

| Requirement | Status | Implementation | Files | Test | Issue |
|---|---|---|---|---|---|
| Authentication | PASS | Firebase ID-token authentication, backend token verification, 401 recovery | `backend/src/services/auth.service.js`, `backend/src/middleware/auth.js`, `frontend/src/services/api/apiClient.js` | `npm run test:auth` passed | Live Firebase Authentication verification is blocked |
| RBAC | PASS | Role middleware for ADOPTER, NGO, and GOVERNMENT | `backend/src/middleware/auth.js`, `frontend/src/routes/RoleRoute.jsx` | Auth role-escalation tests passed | Frontend guards are correctly non-authoritative; server controls access |
| ADOPTER role | PASS | Browse, adopt, own adoption reads, adopted-tree monitoring | `backend/src/routes/adoption.routes.js`, `backend/src/controllers/adoption.controller.js` | Auth/adoption schema tests passed | Live owner-scoped E2E is blocked |
| NGO role | PASS | Organization-scoped tree, zone, and device management | `backend/src/services/monitoringZone.service.js`, `backend/src/middleware/auth.js` | Auth, zone-schema, management-schema tests passed | Live cross-organization E2E is blocked |
| GOVERNMENT role | PASS | Government oversight routes and organization/tree/zone/device inspection | `frontend/src/routes/AppRoutes.jsx`, `frontend/src/routes/pages/GovernmentOperationsPage.jsx` | Build and auth tests passed | Administrative scope is broad for government by design; production policy should confirm this |
| Tree management | PASS | NGO/Government create/update, organization checks, tree-zone assignments | `backend/src/routes/tree.routes.js`, `backend/src/services/tree.service.js` | Management schema tests passed | Live persistence workflow is blocked |
| Tree adoption | PASS | Adopter-only creation, availability checks, duplicate prevention, transactional update | `backend/src/services/adoption.service.js`, `backend/src/routes/tree.routes.js` | Adoption schema and auth tests passed | Live transaction/E2E verification is blocked |
| Monitoring zones | PASS | Create, update, list, detail, status, tree membership, device assignment | `backend/src/services/monitoringZone.service.js`, `backend/src/routes/zone.routes.js` | Zone-schema tests passed | No live Firestore verification |
| Multiple trees per zone | PASS | Zone membership supports one or more trees and assignment history | `backend/src/repositories/monitoringZone.repository.js`, `backend/src/services/monitoringZone.service.js` | Schema tests passed | Seven-tree live acceptance test is blocked |
| ESP32 assignment | PASS | One active device per zone and one active zone per device enforced by Firestore transaction checks | `backend/src/repositories/monitoringZone.repository.js`, `backend/src/services/monitoringZone.service.js` | Connectivity and schema tests passed | Live reassignment workflow is blocked |
| Telemetry ingestion | PASS | REST ingestion with Zod validation, persistence, idempotency, and device auth | `backend/src/routes/telemetry.routes.js`, `backend/src/services/telemetry.service.js` | Telemetry validation tests passed | Live ingestion is blocked |
| Device authentication | PASS | `x-device-api-key`, SHA-256 comparison, active/assigned checks | `backend/src/middleware/auth.js`, `backend/src/services/device.service.js` | Auth tests passed | No live fake-device test due unavailable API |
| Sensor timestamps | PASS | ISO validation, skew limit, immutable UTC serialization | `backend/src/validators/schemas.js`, `backend/src/services/telemetry.service.js` | Telemetry/history tests passed | Live timestamp preservation is blocked |
| Device ID preservation | PASS | Immutable `deviceCode` stored on every telemetry record and returned in history | `backend/src/services/telemetry.service.js`, `backend/src/services/treeMonitoring.service.js` | History tests passed | Live device replacement scenario is blocked |
| Monitoring-zone ID preservation | PASS | Immutable `monitoringZoneId` and assignment snapshot | `backend/src/services/telemetry.service.js`, `backend/src/services/treeMonitoring.service.js` | History tests passed | Live zone reassignment scenario is blocked |
| Latest monitoring | PASS | Latest valid reading is scoped to the currently assigned device; no-device returns no data | `backend/src/services/treeMonitoring.service.js`, `backend/src/services/telemetry.service.js` | Latest monitoring test passed | Live same-zone seven-tree comparison is blocked |
| Historical monitoring | PASS | Tree and zone history endpoints, chronological indexed queries, pagination | `backend/src/routes/treeMonitoring.routes.js`, `backend/src/routes/zone.routes.js`, `backend/src/services/telemetry.service.js` | History and integration tests passed | Live API verification is blocked |
| 24-hour range | PASS | `interval=24h` | `backend/src/services/telemetry.service.js` | History tests passed | Live response verification is blocked |
| 7-day range | PASS | `interval=7d` | `backend/src/services/telemetry.service.js` | History integration test passed | Live response verification is blocked |
| 30-day range | PASS | `interval=30d` | `backend/src/services/telemetry.service.js` | History tests passed | Live response verification is blocked |
| Custom range | PASS | `from` and `to` ISO dates with validation | `backend/src/services/telemetry.service.js` | History tests passed | Live custom-range verification is blocked |
| Offline/stale status | PASS | Configurable reporting multipliers derive ONLINE, STALE, OFFLINE, NO_DATA | `backend/src/services/connectivity.service.js`, `backend/src/config/env.js` | Connectivity tests passed | Live timer transition test is blocked |
| Offline propagation to all trees | PASS | Trees resolve current shared zone/device status; no tree-specific sensor values | `backend/src/services/treeMonitoring.service.js`, `frontend/src/routes/pages/AdopterMonitoringPage.jsx` | Connectivity/latest tests passed | Seven-tree live offline/recovery acceptance test is blocked |
| Shared-zone UI label | PASS | Required `Shared Zone Monitoring` banner and non-individual measurement copy | `frontend/src/features/monitoring/SharedZoneBanner.jsx` | Source verification/build passed | Live browser acceptance not run against authenticated data |
| Frontend integration | PASS | Central API client, services, TanStack Query, polling, role routes, state handling | `frontend/src/services/api/`, `frontend/src/services/queries.js`, `frontend/src/routes/` | Production build passed | No automated browser test suite is configured |
| Backend | PASS | Express API, validation, auth, services, repositories, error middleware | `backend/src/app.js`, `backend/src/middleware/` | All standalone backend tests except environment-blocked E2E passed | No live deployment smoke test |
| Database | PARTIAL | Firestore collections, immutable telemetry, assignment history, bounded queries | `backend/src/database/firestore.js`, `backend/src/repositories/`, `backend/src/services/` | Backend suite passed | Firebase credentials were unavailable, so live transactions and project indexes were not verified |
| API | PASS | Required routes registered, bounded historical queries, explicit status/error codes | `backend/src/routes/` | Route integration tests passed | No OpenAPI specification exists despite TRD recommendation |
| Security | PARTIAL | RBAC, org isolation, device keys, Firebase ID tokens, Helmet, CORS, rate limits, request limits | `backend/src/middleware/`, `backend/src/config/`, `backend/src/app.js` | Auth and validation security regressions passed | Live Firebase token and audit-log verification remains incomplete |
| Validation | PASS | Zod request schemas and telemetry sensor limits | `backend/src/validators/`, `backend/src/schemas/` | Management, zone, adoption, telemetry tests passed | Live invalid-input API verification is blocked |
| Error handling | PASS | Central error middleware, normalized frontend `ApiError`, retry/error/empty states | `backend/src/middleware/errorHandler.js`, `frontend/src/components/feedback/DataState.jsx` | Build/problems checks passed | Browser-level error-state automation is not configured |
| Responsive design | PARTIAL | Responsive Tailwind layouts, mobile drawers, overflow tables, viewport checks | `frontend/src/styles/index.css`, `frontend/src/layouts/`, page files | Manual shell checks were performed at 360/390/768/1024/1440/1920 | Full authenticated-page matrix has no automated visual regression coverage |
| Accessibility | PARTIAL | Focus-visible styles, skip links, labels, dialog semantics, focus trapping, status semantics | `frontend/src/styles/index.css`, `frontend/src/components/ui/`, layouts | Problems/build checks passed | No axe/Playwright keyboard or screen-reader test suite is configured |
| Testing | PARTIAL | Unit/schema/history/auth tests and E2E harness exist | `backend/src/tests/`, `backend/package.json` | All standalone tests passed | `npm run test:e2e` requires Firebase credentials and a running API |
| Performance | PASS | Indexed telemetry queries, aggregation latest readings, bounded limits, caching, lazy government chunk | `backend/src/services/telemetry.service.js`, `frontend/src/routes/AppRoutes.jsx` | Build and targeted monitoring tests passed | No load test for many simultaneous ESP32 devices exists |
| Documentation | PASS | Developer setup, APIs, security, deployment, simulator, troubleshooting | `README.md`, `backend/docs/ESP32_TELEMETRY_SIMULATOR.md` | Documentation cross-check completed | OpenAPI/API contract artifact is still absent |

## Critical shared-zone rule

**Implementation status: PASS in code, BLOCKED in live acceptance.**

The backend resolves a tree's active monitoring zone, then resolves the
zone's active device and latest valid reading. The tree response explicitly
uses `measurementScope: "MONITORING_ZONE"` and does not expose
tree-specific sensor fields. Historical tree queries resolve all recorded
zone assignments for that tree.

The UI includes:

> **Shared Zone Monitoring**

> These measurements represent environmental conditions around this monitoring
> zone. They are shared by nearby trees and are not individual-tree
> measurements.

The required seven-tree scenario must still be executed against a running
Firestore-backed API before release approval.

## Complete test results

### Passing

The following commands passed:

```text
npm test
npm run test:auth
npm run test:management-schemas
npm run test:zone-schemas
npm run test:telemetry-validation
npm run test:connectivity
npm run test:monitoring-latest
npm run test:monitoring-history
npm run test:monitoring-history-integration
npm run test:adoption-schemas
npm run build
```

Backend syntax checks for modified monitoring services also passed.

The canonical aggregate command `npm test` now runs the same ten backend unit
and integration checks through `backend/src/tests/run-unit-tests.js`.

### Blocked/failing

```text
npm run test:e2e
```

Observed result:

```text
Complete GreenRoots workflow E2E failed: fetch failed
```

At audit time:

- API port `5000` was unavailable.
- Firebase Admin credentials were not configured.

This is an environment blocker, not evidence that the live workflow passes.
The release cannot be signed off without rerunning it against real services.

### Lint and type checking

- The repository has no frontend lint script or installed ESLint binary.
- The implementation is JavaScript/JSX, not TypeScript.
- No TypeScript compiler/type-check script is configured.

These are process/tooling gaps against the TRD's recommended TypeScript and
Vitest/Jest/Supertest/Playwright stack. They are not reported as passing
verification.

## Remaining release blockers

1. Configure Firebase Admin credentials, start the backend API, then rerun the
   complete seven-tree E2E workflow.
2. Verify live unauthorized adopter, cross-organization NGO, fake-device,
   unassigned-device, duplicate telemetry, invalid telemetry, offline, and
   recovery cases.
3. Add automated browser tests for the required authenticated responsive
   viewports and keyboard flows.
4. Add an actual lint/type-check pipeline or explicitly approve the current
   JavaScript-only architecture.
5. Implement or formally waive refresh-token rotation for long-lived sessions.
6. Implement active audit-log writes for security-sensitive actions, or
   formally waive the TRD audit-log recommendation.
7. Publish an OpenAPI contract or formally waive that TRD recommendation.
8. Run a concurrent telemetry load test against a production-like Firestore
   project.

## Final architecture

```text
React/Vite/Tailwind frontend
  -> centralized API client and TanStack Query
  -> Express REST API
  -> Firebase Authentication/RBAC/organization/device authorization
  -> Zod validation and rate limiting
  -> Firestore repositories/services
  -> Cloud Firestore

ESP32
  -> authenticated HTTPS telemetry endpoint
  -> validation and idempotency
  -> immutable telemetry record
  -> shared monitoring-zone latest/history APIs
  -> multiple associated tree views
```

## Final sign-off

### Completed features

- Role-based authentication and authorization
- Tree management and adoption
- Organization-scoped NGO operations
- Government oversight routes
- Multi-tree monitoring zones
- ESP32 registration and assignment
- Authenticated telemetry ingestion
- Immutable historical monitoring
- 24h, 7d, 30d, and custom ranges
- Shared-zone latest readings
- Offline/stale/no-data status propagation
- Responsive monitoring UI
- Accessibility foundations
- Development-only telemetry simulator
- Production documentation

### Security status

**Strong baseline, not final sign-off.** Core authorization and telemetry
security tests pass. Audit-log writes and refresh-token rotation remain
unimplemented or unverified.

### Test status

**Standalone suite passes. Live E2E is blocked by unavailable API/Firebase
credentials.**

### Build status

**Frontend production build passes.** No configured lint or TypeScript check
exists. Vite reports the existing large shared vendor chunk warning.

### Production readiness status

**NOT PRODUCTION READY / NOT SIGNED OFF.**

The application has a substantial working implementation, but the release
gate is not satisfied until the live E2E workflow, production-like Firestore
verification, browser accessibility/responsive automation, and the explicitly
listed security/tooling decisions are completed.

## 2026-10-24 remediation verification

This section records the current repository and live Firebase state. It
supersedes the environment statements above where they conflict.

### Critical defects fixed

| Defect | Root cause | Fix |
|---|---|---|
| ESP32 registration returned HTTP 500 | `name: undefined` was written to Firestore | `buildDeviceRecord` defaults the name to `deviceId`; schema accepts an optional name; regression test added (`backend/src/tests/device.registration.test.js`) |
| Seed endpoint was destructive to ordinary GOVERNMENT users | No role or production gate | Route now exists only outside production, requires ADMIN, and force re-seeding requires `?confirm=reset` (`backend/src/routes/system.routes.js`); production refusal test added |
| `/projects` crash | Undefined `mockProjects`/`mockTrees` | Mock lookups removed; real project data only |
| `/leaderboard` crash | Undefined `leaderboardData` | Data defined; unused mock auth import removed |
| Government telemetry table crashed on sensor objects | Rendered raw objects | `formatSensor` renders value and unit; static regression test added |
| Anonymous `/adopt` redirected to login | Authenticated adoption call ran before the auth gate | Trees load publicly; adoptions load only after `authService.subscribe`; anonymous visitors see "Sign in to adopt" |
| Newly created trees could not be adopted (live E2E 409) | Tree repository did not default `status`/`adoptionStatus` | `TreeRepository.create` now defaults both; `ADOPTED` status maps to `ADOPTED` |
| Telemetry ingestion returned HTTP 500 (live E2E) | Optional `temperature`/`humidity` were written as `undefined` | Optional sensor fields and firmware are omitted or nulled; `assignedAt` nulled when absent |
| Monitoring zone creation without coordinates returned HTTP 500 | `geometry: undefined` written to Firestore | Geometry is only written when coordinates exist |
| Tree detail showed "Unassigned project" / wrong monitoring label | Project fallback ignored the shared zone; Monitoring showed verification status | Labels now show "Shared monitoring zone" or "Not monitored" |
| Tree cards offered "Adopt" for adopted/reserved trees; duplicate project filter labels; species noise | Unconditional action and key/label mismatch | Adopt is shown only for available trees; shared-zone filter key unifies; empty scientific name is omitted |
| Impact page presented fabricated trend charts and platform-wide data as the user's impact | Static chart arrays and `treeService.getTrees()` | Static series removed; empty trend states; data now comes from the signed-in adopter's adoption records |

### Verified commands and results

```text
npm --prefix backend test
  All 16 backend unit and integration checks passed.

npm run test:frontend
  API failure message tests passed.
  Authentication error message tests passed.
  Frontend audit regression tests passed.

npm run build
  vite build succeeded (5.57s). Existing large vendor-chunk warning remains.

GET http://localhost:5000/health
  200 {"status":"ok"}

GET http://localhost:5000/ready
  200 {"status":"ready","database":{"connected":true,"state":"connected"}}

node backend/src/scripts/seed.js
  Database seeded successfully in Firebase.
  zonesCount 3, devicesCount 3, treesCount 15, telemetryCount 361.
```

### Live workflow E2E status

The live harness (`backend/src/tests/workflow.e2e.test.js`) creates temporary
Firebase users with custom tokens, exercises the workflow, and cleans up.
The harness was extended to cover the adopter's tree list, certificates,
growth-update create/list/update/delete, the adopter ADMIN denial, and
cross-organization NGO denial.

Verified live before the blocker:

- Government/NGO organization creation, NGO and adopter provisioning
- Tree creation (7), zone creation, multi-tree zone assignment (7)
- ESP32 registration (`name` omitted) and zone assignment
- Seven adoptions, duplicate adoption (409), NGO adoption denial (403)
- Telemetry accepted (201), invalid telemetry (422), duplicate telemetry
  (200, `isDuplicate: true`), unknown device (401)

Blocked:

- Latest reading (`GET /trees/:id/monitoring/latest`) returned HTTP 500:
  `FAILED_PRECONDITION: The query requires an index`.
- The telemetry composite index is defined in `firestore.indexes.json` but
  the Firebase project reports **zero deployed telemetry indexes**.
- Consequently the latest reading, history, offline/recovery, growth update,
  certificate, cross-organization, and admin assertions have not been
  verified live yet. They must not be reported as passing.

### Browser smoke results (anonymous)

- `/` renders; no console errors.
- `/trees` renders 15 seeded profiles, 10 available, 15 shared-zone monitored.
  Cards show real dates, `—` for unrecorded metrics, one "Shared monitoring
  zone" project filter, and Adopt only on available trees.
- `/tree/GR-SD-2024-003` renders the real seeded tree with correct
  species, planted date, available status, shared-zone project/monitoring
  labels, and `—` placeholders. No mock project requirement.
- `/adopt` shows "Sign in to adopt"; no `/adoptions` request and no 401.
- `/projects` and `/leaderboard` render without the previous ReferenceErrors.
- `/impact` shows real zero-state values, no fabricated trend charts, and
  "No restoration sites yet".
- `/about`, `/carbon-credits`, and `/` render without errors.
- Anonymous `/government/dashboard` and `/admin/users` redirect to `/login`.
- Console contains only Vite/React/React-Router development messages.

### Firestore data and security state

- Collections after seeding: users 1, organizations 2, trees 15, monitoring
  zones 3, devices 3, telemetry 361, adoptions 0, growth updates 0,
  zone assignments 0. E2E cleanup left no test records.
- `firestore.rules` is deny-all for clients; all access is mediated by the
  Admin SDK.
- `backend/.env` and `frontend/.env.local` are git-ignored; no tracked
  environment files, service-account JSON, or private keys were found.
- No secret values were printed during verification.
- Administrator provisioning is documented in `README.md` and requires a
  verified Firebase email in `ADMIN_EMAILS`; no hardcoded credentials or
  backdoor exist.

### Remaining blockers and manual actions

1. **Deploy Firestore indexes (manual).** Run
   `firebase deploy --only firestore:indexes --project greenroot-f25c8`
   after `firebase login`, or create the telemetry composite index in the
   Firebase console. Then rerun the live E2E until it prints
   `Complete GreenRoots Firebase workflow E2E passed.`
2. **Authenticated browser dashboards remain unverified.** The user approved
   seeding only, so no temporary role accounts were created. ADOPTER, NGO,
   GOVERNMENT, and ADMIN dashboard rendering, My Trees, growth-update forms,
   and certificates still need a role-session smoke test.
3. **Mock-only surfaces remain** (Step 7): admin/MRV, carbon marketplace,
   notifications, profile/password settings, and other demo pages are not
   backed by real workflows. They are not claimed as working.
4. **Tooling gaps remain:** no ESLint, TypeScript, automated browser
   accessibility/responsive suite, or production-like telemetry load test.
5. **Government historical table** was fixed in source and covered by a
   static regression check, but has not been exercised in an authenticated
   Government session.

### Production decision

**NOT SIGNED OFF.** The P0 defects found in this pass are fixed and the
standalone suites pass, but the live E2E cannot complete until the Firestore
indexes are deployed. The authenticated browser matrix is also still
unverified. Re-run the E2E and the role-dashboard smoke tests after the manual
Firebase action before changing this decision.
