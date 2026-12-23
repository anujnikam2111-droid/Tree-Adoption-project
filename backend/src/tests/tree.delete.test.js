import assert from 'node:assert/strict';
import { treeService } from '../services/tree.service.js';
import { treeRepository } from '../repositories/tree.repository.js';
import { monitoringZoneRepository } from '../repositories/monitoringZone.repository.js';

const originalFindById = treeRepository.findById;
const originalHasAdoptionRecords = treeRepository.hasAdoptionRecords;
const originalRemove = treeRepository.remove;
const originalCloseTreeAssignment = monitoringZoneRepository.closeTreeAssignment;

const tree = {
  id: 'tree-1',
  _id: 'tree-1',
  treeCode: 'TREE-001',
  organizationId: 'org-ngo-01',
};

try {
  treeRepository.findById = async () => tree;
  treeRepository.hasAdoptionRecords = async () => false;
  treeRepository.remove = async () => tree;

  let closedAssignment = null;
  monitoringZoneRepository.closeTreeAssignment = async (treeId, endedAt) => {
    closedAssignment = { treeId, endedAt };
    return undefined;
  };

  const removed = await treeService.remove('tree-1', { role: 'ADMIN' });
  assert.equal(removed.id, 'tree-1');
  assert.equal(closedAssignment.treeId, 'tree-1');
  assert.ok(closedAssignment.endedAt instanceof Date);

  let removeCalled = false;
  treeRepository.remove = async () => { removeCalled = true; return tree; };
  treeRepository.hasAdoptionRecords = async () => true;
  await assert.rejects(
    treeService.remove('tree-1', { role: 'ADMIN' }),
    (error) => error.code === 'TREE_HAS_ADOPTIONS' && error.statusCode === 409,
  );
  assert.equal(removeCalled, false, 'Trees with adoption history must not be deleted.');

  treeRepository.hasAdoptionRecords = async () => false;
  await assert.rejects(
    treeService.remove('tree-1', { role: 'NGO', organizationId: 'org-ngo-02' }),
    (error) => error.code === 'TREE_ACCESS_DENIED',
  );
  await assert.rejects(
    treeService.remove('tree-1', { role: 'NGO' }),
    (error) => error.code === 'ORGANIZATION_ACCESS_DENIED',
  );

  treeRepository.findById = async () => null;
  await assert.rejects(
    treeService.remove('tree-1', { role: 'GOVERNMENT' }),
    (error) => error.code === 'TREE_NOT_FOUND',
  );
} finally {
  treeRepository.findById = originalFindById;
  treeRepository.hasAdoptionRecords = originalHasAdoptionRecords;
  treeRepository.remove = originalRemove;
  monitoringZoneRepository.closeTreeAssignment = originalCloseTreeAssignment;
}

console.log('Tree deletion authorization tests passed.');
