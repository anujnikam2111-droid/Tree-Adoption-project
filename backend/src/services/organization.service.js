import { organizationRepository } from '../repositories/organization.repository.js';
import { AppError } from '../utils/AppError.js';

export class OrganizationService {
  list(query, user) {
    const filter = {};
    if (query.type) filter.type = query.type;
    if (query.status) filter.status = query.status;
    if (query.verificationStatus) filter.verificationStatus = query.verificationStatus;
    if (user.role === 'NGO') {
      if (!user.organizationId) {
        return { items: [], total: 0, page: query.page, limit: query.limit, pages: 0 };
      }
      filter._id = user.organizationId;
    }
    return organizationRepository.list(filter, query);
  }

  async get(id, user) {
    if (user.role === 'NGO' && id !== user.organizationId) {
      throw new AppError('You cannot access another organization.', 403, 'ORGANIZATION_ACCESS_DENIED');
    }
    const organization = await organizationRepository.findById(id);
    if (!organization) throw new AppError('Organization not found.', 404, 'ORGANIZATION_NOT_FOUND');
    return organization;
  }

  async create(input) {
    try {
      return await organizationRepository.create(input);
    } catch (error) {
      if (error?.code === 'ALREADY_EXISTS') throw new AppError('An organization with that slug already exists.', 409, 'ORGANIZATION_SLUG_EXISTS');
      throw error;
    }
  }

  async update(id, input, user) {
    if (user.role === 'NGO' && id !== user.organizationId) {
      throw new AppError('You cannot modify another organization.', 403, 'ORGANIZATION_ACCESS_DENIED');
    }
    const updates = { ...input };
    if (user.role === 'NGO') {
      delete updates.status;
      delete updates.verificationStatus;
    }
    const organization = await organizationRepository.update(id, updates);
    if (!organization) throw new AppError('Organization not found.', 404, 'ORGANIZATION_NOT_FOUND');
    return organization;
  }
}

export const organizationService = new OrganizationService();
