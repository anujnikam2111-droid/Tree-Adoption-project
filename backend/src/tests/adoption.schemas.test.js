import assert from 'node:assert/strict';
import { CreateAdoptionSchema } from '../schemas/adoption.schemas.js';

assert.deepEqual(CreateAdoptionSchema.parse({ dedication: 'For the community' }), {
  dedication: 'For the community',
});
assert.deepEqual(CreateAdoptionSchema.parse({}), {});
assert.throws(() => CreateAdoptionSchema.parse({ dedication: 'x'.repeat(501) }));
assert.throws(() => CreateAdoptionSchema.parse({ unexpected: true }));

console.log('Adoption request schema tests passed.');
