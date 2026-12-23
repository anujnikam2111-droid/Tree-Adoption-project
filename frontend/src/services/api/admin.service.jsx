import { apiRequest } from './apiClient';

const buildQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  });
  return query.toString();
};

class AdminService {
  async getOverview() {
    const response = await apiRequest('/admin/overview');
    return response.data;
  }

  async getImpact() {
    const response = await apiRequest('/admin/impact');
    return response.data;
  }

  async getUsers(params = {}) {
    const response = await apiRequest(`/admin/users?${buildQuery(params)}`);
    return { users: response.data || [], meta: response.meta };
  }

  async getOrganizations() {
    const response = await apiRequest('/admin/organizations');
    return response.data || [];
  }

  async updateUserRole(userId, { role, organizationId = null }) {
    const response = await apiRequest(`/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role, organizationId }),
    });
    return response.data;
  }

  async getAdoptions(params = {}) {
    const response = await apiRequest(`/admin/adoptions?${buildQuery(params)}`);
    return { adoptions: response.data || [], meta: response.meta };
  }
}

export const adminService = new AdminService();
