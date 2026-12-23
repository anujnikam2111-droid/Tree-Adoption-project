import { apiRequest } from './apiClient';

class OrganizationService {
  async listOrganizations(params = {}) {
    const query = new URLSearchParams(params);
    const response = await apiRequest(`/organizations?${query.toString()}`);
    return { organizations: response.data, meta: response.meta };
  }

  async getOrganization(id) {
    const response = await apiRequest(`/organizations/${encodeURIComponent(id)}`);
    return response.data;
  }

  async createOrganization(organization) {
    const response = await apiRequest('/organizations', {
      method: 'POST',
      body: JSON.stringify(organization),
    });
    return response.data;
  }

  async updateOrganization(id, updates) {
    const response = await apiRequest(`/organizations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return response.data;
  }
}

export const organizationService = new OrganizationService();
