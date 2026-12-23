import { apiRequest } from './apiClient';

class MonitoringZoneService {
  // ─── Monitoring Zones ──────────────────────────────────────────
  async getZones(params = {}) {
    const query = new URLSearchParams(params);
    const res = await apiRequest(`/monitoring-zones?${query.toString()}`);
    if (Object.keys(params).length === 0) return res.data || [];
    return { zones: res.data || [], meta: res.meta };
  }

  async getZoneById(id) {
    const res = await apiRequest(`/monitoring-zones/${encodeURIComponent(id)}`);
    return res.data;
  }

  async getZoneLatestMonitoring(id) {
    const res = await apiRequest(`/monitoring-zones/${encodeURIComponent(id)}/monitoring/latest`);
    return res.data;
  }

  async getLatestZoneReadings(params = {}) {
    const query = new URLSearchParams(params);
    const res = await apiRequest(`/monitoring-zones/monitoring/latest?${query.toString()}`);
    return { readings: res.data || [], meta: res.meta };
  }

  async createZone(zoneData) {
    const res = await apiRequest('/monitoring-zones', {
      method: 'POST',
      body: JSON.stringify(zoneData),
    });
    return res.data;
  }

  async updateZone(id, updates) {
    const res = await apiRequest(`/monitoring-zones/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.data;
  }

  async addTreesToZone(zoneId, treeIds) {
    return apiRequest(`/monitoring-zones/${encodeURIComponent(zoneId)}/trees`, {
      method: 'POST',
      body: JSON.stringify({ treeIds }),
    });
  }

  async removeTreeFromZone(zoneId, treeId) {
    return apiRequest(`/monitoring-zones/${encodeURIComponent(zoneId)}/trees/${encodeURIComponent(treeId)}`, {
      method: 'DELETE',
    });
  }

  // ─── Devices ───────────────────────────────────────────────────
  async getDevices() {
    const res = await apiRequest('/devices');
    return res.data || [];
  }

  async registerDevice(deviceData) {
    const res = await apiRequest('/devices', {
      method: 'POST',
      body: JSON.stringify(deviceData),
    });
    return res.data;
  }

  async assignDeviceToZone(deviceId, monitoringZoneId) {
    const res = await apiRequest(`/devices/${encodeURIComponent(deviceId)}/assign-zone`, {
      method: 'POST',
      body: JSON.stringify({ monitoringZoneId }),
    });
    return res.data;
  }

  async unassignDeviceFromZone(zoneId) {
    const res = await apiRequest(`/monitoring-zones/${encodeURIComponent(zoneId)}/device`, {
      method: 'DELETE',
    });
    return res.data;
  }

  async simulateDeviceOffline(deviceId) {
    const res = await apiRequest(`/devices/${encodeURIComponent(deviceId)}/simulate-offline`, {
      method: 'POST',
    });
    return res.data;
  }

  async simulateTelemetry(payload = {}) {
    return apiRequest('/system/simulate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // ─── Tree Monitoring (Shared Zone) ─────────────────────────────
  async getTreeLatestMonitoring(treeId) {
    const res = await apiRequest(`/trees/${encodeURIComponent(treeId)}/monitoring/latest`);
    return res.data;
  }

  async getTreeHistoricalMonitoring(treeId, { timeframe = '24h', from, to, page, limit } = {}) {
    const params = new URLSearchParams();
    if (timeframe) params.set('timeframe', timeframe);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (page) params.set('page', page);
    if (limit) params.set('limit', limit);

    const res = await apiRequest(`/trees/${encodeURIComponent(treeId)}/monitoring/history?${params.toString()}`);
    return res.data;
  }

  async getZoneHistoricalMonitoring(zoneId, options = {}) {
    const params = new URLSearchParams(options);
    const response = await apiRequest(`/monitoring-zones/${encodeURIComponent(zoneId)}/monitoring/history?${params}`);
    return response.data;
  }
}

export const monitoringZoneService = new MonitoringZoneService();
