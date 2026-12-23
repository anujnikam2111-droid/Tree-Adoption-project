# GreenRoots backend foundation

The backend is an Express ES module application. It uses Firebase Authentication and Cloud Firestore, and keeps HTTP concerns separate from configuration, middleware, controllers, services, repositories, and schemas.

## Configuration

Copy `.env.example` to `.env` and set `FIREBASE_PROJECT_ID` and `FIREBASE_SERVICE_ACCOUNT_PATH`. `backend/.env` is loaded whether the server is started from the repository root or the backend directory, and variables are validated at startup.

## Run

```powershell
npm.cmd start
```

Startup fails fast with a clear message if the service account is missing, unreadable, or belongs to another project. Verify the connection before starting the API:

```powershell
npm.cmd run check:firebase
```

## Seed

`npm run seed` loads the demo organizations, zones, devices, trees, and telemetry. Add `--force` to clear and reseed:

```powershell
npm run seed -- --force
```

## Firebase security rules and indexes

Repository-root `firebase.json`, `firestore.rules`, and `firestore.indexes.json` define the Firestore deployment. Client SDKs are denied all direct collection access; every read and write goes through this backend. Deploy them before exercising list or telemetry endpoints:

```powershell
firebase deploy --only firestore:rules,firestore:indexes
```

## End-to-end test

`npm run test:e2e` creates temporary Firebase Authentication users, provisions their roles, and exercises the complete tree, adoption, telemetry, monitoring, and admin workflow. It requires the server to be running, `FIREBASE_SERVICE_ACCOUNT_PATH` to be configured, and `E2E_FIREBASE_API_KEY` set to the project's public web API key. Temporary users and documents are deleted afterwards.

## Operational endpoints

- `GET /health` - liveness check; does not require Firebase.
- `GET /ready` - readiness check; returns `200` only when Firestore is connected.
- `GET /api/v1/system/health` - versioned liveness check.
- `GET /api/v1/system/ready` - versioned readiness check.

Telemetry business behavior is intentionally not part of this foundation change.
