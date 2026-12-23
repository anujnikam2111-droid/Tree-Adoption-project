import { apiRequest } from './apiClient';

class DeviceService {
  async listDevices(params = {}) {
    const query = new URLSearchParams(params);
    const response = await apiRequest(`/devices?${query.toString()}`);
    if (Object.keys(params).length === 0) return response.data || [];
    return { devices: response.data || [], meta: response.meta };
  }

  async getStatusSummary() {
    const response = await apiRequest('/devices/summary');
    return response.data || {};
  }

  async getDevice(id) {
    const response = await apiRequest(`/devices/${encodeURIComponent(id)}`);
    return response.data;
  }

  async getDeviceStatus(id) {
    const response = await apiRequest(`/devices/${encodeURIComponent(id)}/status`);
    return response.data;
  }

  async registerDevice(device) {
    const response = await apiRequest('/devices', {
      method: 'POST',
      body: JSON.stringify(device),
    });
    return response.data;
  }

  async assignDeviceToZone(id, monitoringZoneId) {
    const response = await apiRequest(`/devices/${encodeURIComponent(id)}/assign-zone`, {
      method: 'POST',
      body: JSON.stringify({ monitoringZoneId }),
    });
    return response.data;
  }

  async simulateOffline(id) {
    const response = await apiRequest(`/devices/${encodeURIComponent(id)}/simulate-offline`, { method: 'POST' });
    return response.data;
  }
}

export const deviceService = new DeviceService();
