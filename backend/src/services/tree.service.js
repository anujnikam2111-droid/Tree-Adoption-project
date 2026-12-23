import { treeRepository } from '../repositories/tree.repository.js';
import { monitoringZoneRepository } from '../repositories/monitoringZone.repository.js';
import { AppError } from '../utils/AppError.js';
import { isValidFirestoreId } from '../utils/firestoreId.js';

export class TreeManagementService {
  async list(query, user) {
    const filter = {};
    if (query.organizationId) filter.organizationId = query.organizationId;
    if (user.role === 'NGO') {
      // Never fall back to an unscoped registry when the account has no organization link.
      if (!user.organizationId) throw new AppError('Organization access is required.', 403, 'ORGANIZATION_ACCESS_DENIED');
      filter.organizationId = user.organizationId;
    }
    if (query.speciesId) filter.speciesId = query.speciesId;
    if (query.status) filter.status = query.status;
    if (query.adoptionStatus) filter.adoptionStatus = query.adoptionStatus;
    if (query.verificationStatus) filter.verificationStatus = query.verificationStatus;
    if (query.monitoringZoneId) filter.activeMonitoringZoneId = query.monitoringZoneId;
    return treeRepository.list(filter, query);
  }

  get(id) {
    if (!isValidFirestoreId(id)) {
      throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    }
    return treeRepository.findById(id);
  }

  async create(input, user) {
    const organizationId = user.role === 'NGO' ? user.organizationId : input.organizationId;
    if (!organizationId) throw new AppError('An organization is required to create a tree.', 400, 'ORGANIZATION_REQUIRED');
    try {
      return await treeRepository.create({ ...input, organizationId });
    } catch (error) {
      if (error?.code === 'ALREADY_EXISTS') throw new AppError('A tree with that code already exists.', 409, 'TREE_CODE_EXISTS');
      throw error;
    }
  }

  async update(id, input, user) {
    if (!isValidFirestoreId(id)) {
      throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    }
    const current = await treeRepository.findById(id);
    if (!current) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    if (user.role === 'NGO') {
      if (!user.organizationId) throw new AppError('Organization access is required.', 403, 'ORGANIZATION_ACCESS_DENIED');
      if (current.organizationId !== user.organizationId) {
        throw new AppError('You cannot modify another organization’s tree.', 403, 'TREE_ACCESS_DENIED');
      }
    }
    const updated = await treeRepository.update(id, input);
    if (!updated) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    return updated;
  }

  async remove(id, user) {
    if (!isValidFirestoreId(id)) {
      throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    }
    const current = await treeRepository.findById(id);
    if (!current) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    if (user.role === 'NGO') {
      if (!user.organizationId) throw new AppError('Organization access is required.', 403, 'ORGANIZATION_ACCESS_DENIED');
      if (current.organizationId !== user.organizationId) {
        throw new AppError('You cannot modify another organization’s tree.', 403, 'TREE_ACCESS_DENIED');
      }
    }
    if (await treeRepository.hasAdoptionRecords(current._id)) {
      throw new AppError(
        'This tree has adoption records and cannot be deleted. Preserve the adoption history or retire the tree instead.',
        409,
        'TREE_HAS_ADOPTIONS',
      );
    }
    await monitoringZoneRepository.closeTreeAssignment(current._id, new Date());
    const removed = await treeRepository.remove(current._id);
    if (!removed) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
    return removed;
  }
}

export const treeService = new TreeManagementService();
