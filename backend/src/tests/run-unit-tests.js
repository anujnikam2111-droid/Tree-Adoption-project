import { spawnSync } from 'node:child_process';

const tests = [
  'auth.test.js',
  'auth.registration.test.js',
  'management.schemas.test.js',
  'tree.authorization.test.js',
  'tree.delete.test.js',
  'monitoringZone.schemas.test.js',
  'telemetry.validation.test.js',
  'connectivity.test.js',
  'monitoring.latest.test.js',
  'monitoring.zones.test.js',
  'ngo.listing.test.js',
  'ngo.access.test.js',
  'monitoring.history.test.js',
  'monitoring.history.integration.test.js',
  'adoption.schemas.test.js',
  'growthUpdate.schemas.test.js',
  'admin.schemas.test.js',
  'firebase.config.test.js',
  'device.registration.test.js',
  'device.rotation.test.js',
  'seed.guard.test.js',
];

for (const test of tests) {
  const result = spawnSync(process.execPath, [`src/tests/${test}`], {
    stdio: 'inherit',
    env: process.env,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log(`All ${tests.length} backend unit and integration checks passed.`);
