import assert from 'node:assert/strict';
import { CreateGrowthUpdateSchema, UpdateGrowthUpdateSchema } from '../schemas/growthUpdate.schemas.js';

const valid = {
  date: '2026-10-24',
  height: '2.75',
  dbh: '8.4',
  healthStatus: 'healthy',
  notes: 'Canopy looks dense after the latest monsoon cycle.',
  photo: 'data:image/jpeg;base64,ZmFrZS1pbWFnZQ==',
};

const parsed = CreateGrowthUpdateSchema.parse(valid);
assert.equal(parsed.height, 2.75);
assert.equal(parsed.dbh, 8.4);
assert.equal(parsed.healthStatus, 'healthy');

assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, date: '2026-02-30' }));
assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, date: '24-10-2026' }));
assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, height: 0 }));
assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, dbh: 501 }));
assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, healthStatus: 'unknown' }));
assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, notes: 'short' }));
assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, photo: 'https://example.com/tree.jpg' }));
assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, photo: `data:image/png;base64,${'a'.repeat(400001)}` }));
assert.throws(() => CreateGrowthUpdateSchema.parse({ ...valid, unexpected: true }));

assert.deepEqual(UpdateGrowthUpdateSchema.parse({ photo: '' }), { photo: '' });
assert.equal(UpdateGrowthUpdateSchema.parse({ height: '3.1' }).height, 3.1);
assert.throws(() => UpdateGrowthUpdateSchema.parse({}));

console.log('Growth update request schema tests passed.');
