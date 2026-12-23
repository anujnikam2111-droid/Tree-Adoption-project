import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { assertSeedingAllowed } from '../scripts/seed.js';

assert.throws(() => assertSeedingAllowed('production'), /disabled in production/);
assert.doesNotThrow(() => assertSeedingAllowed('development'));
assert.doesNotThrow(() => assertSeedingAllowed('test'));

const seedModuleUrl = new URL('../scripts/seed.js', import.meta.url).href;
const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
import { seedDatabase } from ${JSON.stringify(seedModuleUrl)};
try {
  await seedDatabase(true);
  console.log('SEED_ALLOWED');
} catch (error) {
  console.log(error.message);
}
`], {
  env: { ...process.env, NODE_ENV: 'production' },
  encoding: 'utf8',
});

assert.equal(result.status, 0, result.stderr);
assert.match(result.stdout, /disabled in production/, 'seedDatabase must refuse to run in production.');
assert.doesNotMatch(result.stdout, /SEED_ALLOWED/);

console.log('Seed production guard tests passed.');
