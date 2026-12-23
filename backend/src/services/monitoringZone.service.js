import { monitoringZoneRepository } from '../repositories/monitoringZone.repository.js';
import { AppError } from '../utils/AppError.js';
import { getConnectivityStatus } from './connectivity.service.js';
import { deviceService } from './device.service.js';

const notFound = (message, code) => new AppError(message, 404, code);
const now = () => new Date();

export class MonitoringZoneService {
  async list(query, user) {
    const filter = {};
    if (query.organizationId) filter.organizationId = query.organizationId;
    if (user.role === 'NGO') filter.organizationId = user.organizationId;
    if (query.status) filter.status = query.status;
    return monitoringZoneRepository.list(filter, query);
  }

  async get(id, user) {
    const zone = await monitoringZoneRepository.findById(id);
    if (!zone) throw notFound('Monitoring zone not found.', 'ZONE_NOT_FOUND');
    this.assertOrganization(zone, user);
    const trees = await monitoringZoneRepository.trees(zone._id);
    return this.withStatus({ ...zone, trees, treeCount: trees.length }, zone.activeDeviceId);
  }

  async create(input, user) {
    const organizationId = user.role === 'NGO' ? user.organizationId : (input.organizationId || user.organizationId);
    if (!organizationId) throw new AppError('An organization is required to create a monitoring zone.', 400, 'ORGANIZATION_REQUIRED');
    try {
      const zone = await monitoringZoneRepository.create({
        ...input,
        organizationId,
        ...(input.coordinates ? { geometry: { type: 'Point', coordinates: input.coordinates } } : {}),
      });
      return this.get(zone._id, user);
    } catch (error) {
      if (error?.code === 'ALREADY_EXISTS') throw new AppError('A zone with that code already exists.', 409, 'ZONE_CODE_EXISTS');
      throw error;
    }
  }

  async update(id, input, user) {
    const zone = await monitoringZoneRepository.findById(id);
    if (!zone) throw notFound('Monitoring zone not found.', 'ZONE_NOT_FOUND');
    this.assertOrganization(zone, user);
    const updates = { ...input };
    if (input.coordinates) updates.geometry = { type: 'Point', coordinates: input.coordinates };
    delete updates.organizationId;
    const updated = await monitoringZoneRepository.update(id, updates);
    return this.get(updated._id, user);
  }

  async addTrees(id, treeIds, user) {
    const zone = await monitoringZoneRepository.findById(id);
    if (!zone) throw notFound('Monitoring zone not found.', 'ZONE_NOT_FOUND');
    this.assertOrganization(zone, user);
    const changed = [];
    for (const treeId of treeIds) {
      const tree = await monitoringZoneRepository.treeById(treeId);
      if (!tree) throw notFound(`Tree "${treeId}" not found.`, 'TREE_NOT_FOUND');
      if (tree.organizationId !== zone.organizationId) {
        throw new AppError('Trees and monitoring zones must belong to the same organization.', 403, 'ZONE_TREE_ORGANIZATION_MISMATCH');
      }
      if (tree.activeMonitoringZoneId === zone._id) {
        changed.push(tree._id);
        continue;
      }
      const timestamp = now();
      if (tree.activeMonitoringZoneId) {
        await monitoringZoneRepository.closeTreeAssignment(tree._id, timestamp);
      }
      await monitoringZoneRepository.saveTree(tree, zone._id);
      await monitoringZoneRepository.createTreeAssignment({
        treeId: tree._id,
        monitoringZoneId: zone._id,
        organizationId: zone.organizationId,
        startedAt: timestamp,
        assignedBy: user.id,
      });
      changed.push(tree._id);
    }
    return this.get(zone._id, user).then((result) => ({
      zone: result,
      associatedTrees: changed,
    }));
  }

  async removeTree(id, treeId, user) {
    const zone = await monitoringZoneRepository.findById(id);
    if (!zone) throw notFound('Monitoring zone not found.', 'ZONE_NOT_FOUND');
    this.assertOrganization(zone, user);
    const tree = await monitoringZoneRepository.treeById(treeId);
    if (!tree) throw notFound('Tree not found.', 'TREE_NOT_FOUND');
    if (tree.activeMonitoringZoneId !== zone._id) {
      throw new AppError('The tree is not assigned to this zone.', 409, 'TREE_NOT_IN_ZONE');
    }
    const timestamp = now();
    await monitoringZoneRepository.closeTreeAssignment(tree._id, timestamp);
    tree.activeMonitoringZoneId = null;
    await monitoringZoneRepository.saveTree(tree, null);
    return this.get(zone._id, user);
  }

  async assignDevice(id, deviceId, user) {
    const zone = await monitoringZoneRepository.findById(id);
    if (!zone) throw notFound('Monitoring zone not found.', 'ZONE_NOT_FOUND');
    this.assertOrganization(zone, user);
    await deviceService.assignToZone(deviceId, zone._id, { assignedBy: user.id });
    return this.get(zone._id, user);
  }

  async unassignDevice(id, user) {
    const zone = await monitoringZoneRepository.findById(id);
    if (!zone) throw notFound('Monitoring zone not found.', 'ZONE_NOT_FOUND');
    this.assertOrganization(zone, user);
    if (!zone.activeDeviceId) return this.get(zone._id, user);
    const timestamp = now();
    const device = await monitoringZoneRepository.deviceById(zone.activeDeviceId);
    if (device) {
      await monitoringZoneRepository.closeDeviceAssignment(device._id, timestamp);
      await monitoringZoneRepository.clearDevice(device);
    }
    zone.activeDeviceId = null;
    zone.status = 'NO_DEVICE';
    await monitoringZoneRepository.saveZone(zone);
    return this.get(zone._id, user);
  }

  async status(id, user) {
    const zone = await this.get(id, user);
    const activeDeviceId = zone.activeDeviceId?._id || zone.activeDeviceId;
    const device = activeDeviceId
      ? await monitoringZoneRepository.deviceById(activeDeviceId)
      : null;
    const connectivity = device
      ? getConnectivityStatus(device, zone.expectedReportingInterval)
      : { status: 'NO_DEVICE', lastSeenAt: null, elapsedSeconds: null, expectedReportingInterval: zone.expectedReportingInterval };
    return {
      zoneId: zone._id,
      zoneCode: zone.zoneCode,
      deviceId: device?.deviceId || null,
      status: connectivity.status,
      lastSeenAt: connectivity.lastSeenAt,
      elapsedSeconds: connectivity.elapsedSeconds,
      expectedReportingInterval: connectivity.expectedReportingInterval,
      thresholds: connectivity.thresholds || null,
      treeCount: zone.treeCount ?? zone.trees?.length ?? 0,
      sharedMonitoring: true,
    };
  }

  assertOrganization(resource, user) {
    if (user.role === 'NGO' && resource.organizationId !== user.organizationId) {
      throw new AppError('You cannot access another organization.', 403, 'ORGANIZATION_ACCESS_DENIED');
    }
  }

  deviceStatus(device, zone) {
    return getConnectivityStatus(device, zone.expectedReportingInterval).status;
  }

  withStatus(zone, device) {
    const status = device ? this.deviceStatus(device, zone) : 'NO_DEVICE';
    return {
      ...zone,
      status,
      deviceId: device?.deviceId || null,
      expectedReportingInterval: zone.expectedReportingInterval,
      treeCount: zone.treeCount ?? zone.trees?.length ?? 0,
    };
  }
}

export const monitoringZoneService = new MonitoringZoneService();
