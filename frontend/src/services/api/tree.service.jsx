import { mockSpecies } from '@/mock';
import { apiRequest } from './apiClient';
import { authService } from './auth.service';

class TreeService {
  async getSpecies() {
    return [...mockSpecies];
  }

  async getSpeciesById(id) {
    return mockSpecies.find((s) => s.id === id) || null;
  }

  async getTrees() {
    const response = await apiRequest('/trees?limit=100');
    return response.data.map((tree) => this.toFrontendTree(tree));
  }

  async getTreeById(id) {
    const response = await apiRequest(`/trees/${encodeURIComponent(id)}`);
    return this.toFrontendTree(response.data);
  }

  async listTrees(params = {}) {
    const query = new URLSearchParams(params);
    const response = await apiRequest(`/trees?${query.toString()}`);
    return {
      trees: response.data.map((tree) => this.toFrontendTree(tree)),
      meta: response.meta,
    };
  }

  async listOrganizationTrees(params = {}) {
    const user = await authService.getCurrentUser();
    if (!user?.organizationId) throw new Error('An authenticated organization account is required.');
    return this.listTrees({ ...params, organizationId: user.organizationId });
  }

  async createTree(tree) {
    const response = await apiRequest('/trees', {
      method: 'POST',
      body: JSON.stringify(tree),
    });
    return this.toFrontendTree(response.data);
  }

  async updateTree(id, updates) {
    const response = await apiRequest(`/trees/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return this.toFrontendTree(response.data);
  }

  async deleteTree(id) {
    const response = await apiRequest(`/trees/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return response.data;
  }

  toFrontendTree(tree) {
    const coordinates = Array.isArray(tree.location?.coordinates) ? tree.location.coordinates : null;
    const location = typeof tree.location === 'string'
      ? tree.location
      : (tree.location?.address || tree.location?.name || (coordinates ? `${coordinates[1]}, ${coordinates[0]}` : ''));
    const health = String(tree.health || tree.healthStatus || '').toLowerCase();

    return {
      ...tree,
      id: tree._id || tree.id || tree.treeCode,
      treeCode: tree.treeCode || tree._id || tree.id,
      speciesName: tree.speciesName || tree.speciesId || 'Unknown species',
      plantedDate: tree.plantationDate || tree.plantedDate || null,
      location,
      coordinates,
      monitoringZoneId: tree.activeMonitoringZoneId || null,
      projectId: tree.projectId || null,
      projectName: tree.projectName || null,
      adoptionStatus: (tree.adoptionStatus || 'AVAILABLE').toLowerCase(),
      health: ['healthy', 'moderate_stress', 'monitoring', 'diseased'].includes(health) ? health : 'unknown',
      status: (tree.status || 'AVAILABLE').toLowerCase(),
      adopterName: tree.adopterName || null,
      currentMetrics: tree.currentMetrics && typeof tree.currentMetrics === 'object' ? tree.currentMetrics : {},
      telemetryLogs: Array.isArray(tree.telemetryLogs) ? tree.telemetryLogs : [],
    };
  }

}

export const treeService = new TreeService();
