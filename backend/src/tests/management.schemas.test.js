import assert from 'node:assert/strict';
import { CreateTreeSchema, TreeListQuerySchema, UpdateTreeSchema } from '../schemas/tree.schemas.js';
import { CreateOrganizationSchema } from '../schemas/organization.schemas.js';
import { isValidFirestoreId } from '../utils/firestoreId.js';

const validTree = CreateTreeSchema.parse({
  treeCode: 'TREE-001',
  speciesId: 'species-001',
  speciesName: 'Mangrove',
  plantationDate: '2026-01-01',
  location: { coordinates: [72.8, 19.0] },
  organizationId: 'org-ngo-01',
  activeMonitoringZoneId: 'zone-alpha',
});
assert.equal(validTree.location.coordinates.length, 2);
assert.equal(validTree.organizationId, 'org-ngo-01');
assert.equal(validTree.activeMonitoringZoneId, 'zone-alpha');
assert.equal(TreeListQuerySchema.parse({ page: '2', limit: '25' }).page, 2);
assert.equal(TreeListQuerySchema.parse({
  organizationId: 'org-ngo-01',
  monitoringZoneId: 'zone-alpha',
}).organizationId, 'org-ngo-01');
assert.equal(CreateOrganizationSchema.parse({
  name: 'GreenRoots NGO',
  slug: 'greenroots-ngo',
  type: 'NGO',
}).type, 'NGO');

assert.throws(() => CreateTreeSchema.parse({
  treeCode: 'TREE-002',
  speciesId: 'species-001',
  speciesName: 'Mangrove',
  location: { coordinates: [200, 95] },
}));
assert.throws(() => CreateTreeSchema.parse({
  treeCode: 'TREE-003',
  speciesId: 'species-001',
  speciesName: 'Mangrove',
  organizationId: 'org/ngo-01',
}));
assert.throws(() => TreeListQuerySchema.parse({ organizationId: '__reserved__' }));
assert.throws(() => UpdateTreeSchema.parse({ organizationId: 'org-ngo-02' }));

assert.equal(isValidFirestoreId('GR-SD-2024-001'), true);
assert.equal(isValidFirestoreId('tree with spaces'), true);
assert.equal(isValidFirestoreId('trees/GR-SD-2024-001'), false);
assert.equal(isValidFirestoreId('..'), false);
assert.equal(isValidFirestoreId('__reserved__'), false);
assert.equal(isValidFirestoreId(''), false);
assert.throws(() => CreateOrganizationSchema.parse({
  name: 'Invalid',
  slug: 'Not Valid',
  type: 'NGO',
}));

console.log('Tree and organization schema tests passed.');
