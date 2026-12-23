import assert from 'node:assert/strict';
import { treeService } from '../services/tree.service.js';
import { treeRepository } from '../repositories/tree.repository.js';

const treeId = 'GR.SD.2024.001';
const originalFindById = treeRepository.findById;
const originalUpdate = treeRepository.update;
const originalList = treeRepository.list;

try {
  let lastFilter = null;
  treeRepository.list = async (filter) => {
    lastFilter = filter;
    return { items: [], total: 0, page: 1, limit: 20, pages: 0 };
  };

  await treeService.list({}, { role: 'NGO', organizationId: 'org-ngo-01' });
  assert.equal(lastFilter.organizationId, 'org-ngo-01', 'NGO listings must stay scoped to their organization');

  await treeService.list({}, { role: 'GOVERNMENT' });
  assert.equal(lastFilter.organizationId, undefined, 'Government listings must not be forced to an organization');

  lastFilter = null;
  await assert.rejects(
    treeService.list({}, { role: 'NGO' }),
    (error) => error.code === 'ORGANIZATION_ACCESS_DENIED',
  );
  assert.equal(lastFilter, null, 'An NGO without an organization must not query the registry');

  treeRepository.findById = async () => ({ id: treeId, organizationId: 'org-ngo-01' });
  treeRepository.update = async (id, updates) => ({ id, organizationId: 'org-ngo-01', ...updates });

  const updated = await treeService.update(treeId, { speciesName: 'Updated Mangrove' }, {
    role: 'NGO',
    organizationId: 'org-ngo-01',
  });
  assert.equal(updated.speciesName, 'Updated Mangrove');

  await assert.rejects(
    treeService.update(treeId, { speciesName: 'Blocked' }, {
      role: 'NGO',
      organizationId: 'org-ngo-02',
    }),
    (error) => error.code === 'TREE_ACCESS_DENIED',
  );

  await assert.rejects(
    treeService.update(treeId, { speciesName: 'Blocked' }, { role: 'NGO' }),
    (error) => error.code === 'ORGANIZATION_ACCESS_DENIED',
  );

  const governmentUpdate = await treeService.update(treeId, { speciesName: 'Government Update' }, {
    role: 'GOVERNMENT',
  });
  assert.equal(governmentUpdate.speciesName, 'Government Update');

  await assert.rejects(
    treeService.update('bad/id', { speciesName: 'Blocked' }, {
      role: 'GOVERNMENT',
    }),
    (error) => error.code === 'TREE_NOT_FOUND',
  );
} finally {
  treeRepository.findById = originalFindById;
  treeRepository.update = originalUpdate;
  treeRepository.list = originalList;
}

console.log('Tree update authorization tests passed.');
