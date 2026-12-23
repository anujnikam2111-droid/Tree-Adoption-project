import { apiRequest } from './apiClient';

class MonitoringService {
  async getTreeTelemetry(treeId, options = {}) {
    const params = new URLSearchParams({ interval: options.interval || '24h' });
    if (options.from) params.set('from', options.from);
    if (options.to) params.set('to', options.to);
    const response = await apiRequest(`/trees/${encodeURIComponent(treeId)}/monitoring/history?${params}`);
    return response.data?.readings || [];
  }

  async getTreeLatest(treeId) {
    const response = await apiRequest(`/trees/${encodeURIComponent(treeId)}/monitoring/latest`);
    return response.data;
  }

  async getTreeHistoricalMonitoring(treeId, options = {}) {
    const params = new URLSearchParams({ interval: options.interval || options.timeframe || '24h' });
    ['from', 'to', 'page', 'limit'].forEach((key) => {
      if (options[key] != null) params.set(key, options[key]);
    });
    const response = await apiRequest(`/trees/${encodeURIComponent(treeId)}/monitoring/history?${params}`);
    return response.data;
  }

  async getHealthSummary() {
    return {
      total: 0,
      healthy: 0,
      stress: 0,
      monitoring: 0,
      diseased: 0,
      survivalRate: 0,
    };
  }

  async getTreeGrowthUpdates(treeId) {
    const response = await apiRequest(`/trees/${encodeURIComponent(treeId)}/growth-updates`);
    return response.data || [];
  }

  async getUpcomingActions() {
    return [];
  }

  async getGrowthSeries() {
    return [];
  }

  async getImpactSeries() {
    return [];
  }

  async createTreeGrowthUpdate(treeId, payload) {
    const response = await apiRequest(`/trees/${encodeURIComponent(treeId)}/growth-updates`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return response.data;
  }

  async updateTreeGrowthUpdate(treeId, updateId, payload) {
    const response = await apiRequest(
      `/trees/${encodeURIComponent(treeId)}/growth-updates/${encodeURIComponent(updateId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
    return response.data;
  }

  async deleteTreeGrowthUpdate(treeId, updateId) {
    const response = await apiRequest(
      `/trees/${encodeURIComponent(treeId)}/growth-updates/${encodeURIComponent(updateId)}`,
      { method: 'DELETE' },
    );
    return response.data;
  }
}

export const monitoringService = new MonitoringService();
