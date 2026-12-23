import React, { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Layers,
  Cpu,
  Plus,
  Radio,
  Trees,
  CheckCircle2,
  AlertTriangle,
  Play,
  WifiOff,
  RefreshCw,
  ExternalLink,
  MapPin,
  Clock,
  KeyRound,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { authService, monitoringZoneService, organizationService } from '@/services';
import { ZoneStatusBadge } from './ZoneStatusBadge';
import { DataErrorState } from '@/components/feedback/DataState';

export const ZoneManagementView = () => {
  const { showToast } = useToast();
  const [zones, setZones] = useState([]);
  const [devices, setDevices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('zones'); // 'zones' | 'devices'

  // Modals state
  const [isCreateZoneOpen, setIsCreateZoneOpen] = useState(false);
  const [isRegisterDeviceOpen, setIsRegisterDeviceOpen] = useState(false);
  const [isAssignDeviceOpen, setIsAssignDeviceOpen] = useState(false);
  const [isAddTreesOpen, setIsAddTreesOpen] = useState(false);
  const [selectedZone, setSelectedZone] = useState(null);

  const currentUserQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getCurrentUser,
    retry: false,
    staleTime: 60000,
  });
  const needsOrganization = Boolean(currentUserQuery.data?.role) && currentUserQuery.data.role !== 'ngo';
  const organizationsQuery = useQuery({
    queryKey: ['organizations', 'options'],
    queryFn: () => organizationService.listOrganizations({ limit: 100 }),
    enabled: needsOrganization,
    staleTime: 60000,
  });
  const organizations = organizationsQuery.data?.organizations || [];

  // Forms state
  const [zoneForm, setZoneForm] = useState({
    zoneCode: '',
    name: '',
    description: '',
    organizationId: '',
    centerLocation: '',
    radiusMeters: 250,
  });

  const [deviceForm, setDeviceForm] = useState({
    deviceId: '',
    organizationId: '',
    firmwareVersion: '1.2.4',
    expectedIntervalSeconds: 60,
  });

  const [assignForm, setAssignForm] = useState({
    deviceId: '',
    monitoringZoneId: '',
  });

  const [treesForm, setTreesForm] = useState({
    treeIdsText: '',
  });

  const [newlyCreatedKey, setNewlyCreatedKey] = useState(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [zList, dList] = await Promise.all([
        monitoringZoneService.getZones(),
        monitoringZoneService.getDevices(),
      ]);
      setZones(zList);
      setDevices(dList);
    } catch (err) {
      setLoadError(err);
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Create Zone
  const handleCreateZone = async (e) => {
    e.preventDefault();
    if (needsOrganization && !zoneForm.organizationId) {
      showToast({ type: 'error', title: 'Organization required', message: 'Select the organization that owns this monitoring zone.' });
      return;
    }
    try {
      await monitoringZoneService.createZone({
        zoneCode: zoneForm.zoneCode,
        name: zoneForm.name,
        description: zoneForm.description,
        centerLocation: zoneForm.centerLocation,
        radiusMeters: Number(zoneForm.radiusMeters),
        ...(needsOrganization ? { organizationId: zoneForm.organizationId } : {}),
      });
      showToast({ type: 'success', title: 'Zone Created', message: `Zone ${zoneForm.name} is ready for tree assignment.` });
      setIsCreateZoneOpen(false);
      setZoneForm({ zoneCode: '', name: '', description: '', organizationId: '', centerLocation: '', radiusMeters: 250 });
      loadData();
    } catch (err) {
      showToast({ type: 'error', title: 'Creation failed', message: err.message });
    }
  };

  // Register Device
  const handleRegisterDevice = async (e) => {
    e.preventDefault();
    if (needsOrganization && !deviceForm.organizationId) {
      showToast({ type: 'error', title: 'Organization required', message: 'Select the organization that owns this ESP32 station.' });
      return;
    }
    try {
      const res = await monitoringZoneService.registerDevice({
        deviceId: deviceForm.deviceId,
        firmwareVersion: deviceForm.firmwareVersion,
        expectedIntervalSeconds: Number(deviceForm.expectedIntervalSeconds),
        ...(needsOrganization ? { organizationId: deviceForm.organizationId } : {}),
      });
      setNewlyCreatedKey(res.provisioningApiKey);
      showToast({ type: 'success', title: 'Device Registered', message: `Station ${deviceForm.deviceId} generated secure provisioning credentials.` });
      setDeviceForm({ deviceId: '', organizationId: '', firmwareVersion: '1.2.4', expectedIntervalSeconds: 60 });
      loadData();
    } catch (err) {
      showToast({ type: 'error', title: 'Registration failed', message: err.message });
    }
  };

  // Assign Device
  const handleAssignDevice = async (e) => {
    e.preventDefault();
    try {
      await monitoringZoneService.assignDeviceToZone(assignForm.deviceId, assignForm.monitoringZoneId);
      showToast({ type: 'success', title: 'Device Assigned', message: `Device ${assignForm.deviceId} assigned to zone.` });
      setIsAssignDeviceOpen(false);
      loadData();
    } catch (err) {
      showToast({ type: 'error', title: 'Assignment failed', message: err.message });
    }
  };

  // Add Trees to Zone
  const handleAddTrees = async (e) => {
    e.preventDefault();
    if (!selectedZone) return;
    const treeIds = treesForm.treeIdsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (treeIds.length === 0) {
      showToast({ type: 'error', title: 'Invalid input', message: 'Enter at least one tree ID.' });
      return;
    }

    try {
      await monitoringZoneService.addTreesToZone(selectedZone._id, treeIds);
      showToast({ type: 'success', title: 'Trees Added', message: `Associated ${treeIds.length} trees to ${selectedZone.name}.` });
      setIsAddTreesOpen(false);
      setTreesForm({ treeIdsText: '' });
      loadData();
    } catch (err) {
      showToast({ type: 'error', title: 'Failed to add trees', message: err.message });
    }
  };

  // Trigger telemetry
  const handleTriggerTelemetry = async (deviceId) => {
    try {
      await monitoringZoneService.simulateTelemetry({ deviceId });
      showToast({ type: 'success', title: 'Telemetry Ingested', message: `Transmitted telemetry packet for station ${deviceId}.` });
      loadData();
    } catch (err) {
      showToast({ type: 'error', title: 'Error', message: err.message });
    }
  };

  // Trigger offline
  const handleTriggerOffline = async (deviceId) => {
    try {
      await monitoringZoneService.simulateDeviceOffline(deviceId);
      showToast({ type: 'info', title: 'Station Offline', message: `Station ${deviceId} pushed to Offline state.` });
      loadData();
    } catch (err) {
      showToast({ type: 'error', title: 'Error', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-forest-700">
            Field IoT Architecture
          </span>
          <h2 className="mt-1 text-2xl md:text-3xl font-extrabold text-charcoal-900 font-display">
            Monitoring Zones & ESP32 Fleet
          </h2>
          <p className="mt-1 text-sm text-charcoal-600 max-w-2xl">
            Configure shared environmental zones, assign physical ESP32 sensor stations, and manage grouped trees per PRD v2.0 standards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsRegisterDeviceOpen(true)}
            leftIcon={<Cpu className="w-3.5 h-3.5 text-forest-700" />}
          >
            Register ESP32
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateZoneOpen(true)}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Create Zone
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-warm-200 pb-2">
        <button
          onClick={() => setActiveTab('zones')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'zones'
              ? 'bg-forest-800 text-white shadow-2xs'
              : 'text-charcoal-600 hover:bg-warm-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          Monitoring Zones ({zones.length})
        </button>
        <button
          onClick={() => setActiveTab('devices')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'devices'
              ? 'bg-forest-800 text-white shadow-2xs'
              : 'text-charcoal-600 hover:bg-warm-100'
          }`}
        >
          <Cpu className="w-4 h-4" />
          ESP32 Stations ({devices.length})
        </button>
      </div>

      {isLoading && <div role="status" className="py-8"><span className="sr-only">Loading monitoring zones and devices.</span><RefreshCw className="mx-auto h-6 w-6 animate-spin text-forest-700" /></div>}
      {loadError && <DataErrorState error={loadError} resource="monitoring zones and devices" onRetry={loadData} />}
      {!isLoading && !loadError && activeTab === 'zones' && zones.length === 0 && (
        <Card className="p-8 text-center">
          <Layers className="mx-auto h-8 w-8 text-charcoal-400" />
          <h3 className="mt-3 font-bold text-charcoal-900">No monitoring zones yet.</h3>
          <p className="mt-1 text-sm text-charcoal-600">Create a zone to group nearby trees and connect an ESP32 station.</p>
        </Card>
      )}
      {!isLoading && !loadError && activeTab === 'devices' && devices.length === 0 && (
        <Card className="p-8 text-center">
          <Cpu className="mx-auto h-8 w-8 text-charcoal-400" />
          <h3 className="mt-3 font-bold text-charcoal-900">No devices registered yet.</h3>
          <p className="mt-1 text-sm text-charcoal-600">Register an ESP32 station to begin receiving telemetry.</p>
        </Card>
      )}

      {/* ─── TAB: ZONES ────────────────────────────────────────── */}
      {activeTab === 'zones' && !loadError && zones.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {zones.map((zone) => (
            <Card key={zone._id} variant="elevated" className="p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-warm-100 text-charcoal-800 border border-warm-300">
                    {zone.zoneCode}
                  </span>
                  <ZoneStatusBadge status={zone.status} size="sm" />
                </div>

                <h3 className="mt-3 font-extrabold text-lg text-charcoal-900 font-display">
                  {zone.name}
                </h3>
                <a href={`/ngo/monitoring-zones/${zone._id}`} className="mt-1 inline-block text-xs font-bold text-forest-700 hover:text-forest-900">
                  Open zone operations →
                </a>
                <p className="mt-1 text-xs text-charcoal-600 line-clamp-2">
                  {zone.description || 'Dedicated environmental zone station.'}
                </p>

                <div className="mt-4 pt-3 border-t border-warm-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-charcoal-700">
                    <span className="flex items-center gap-1.5 text-charcoal-500">
                      <MapPin className="w-3.5 h-3.5" /> Location:
                    </span>
                    <strong className="text-right truncate max-w-[160px]">{zone.centerLocation}</strong>
                  </div>

                  <div className="flex items-center justify-between text-charcoal-700">
                    <span className="flex items-center gap-1.5 text-charcoal-500">
                      <Cpu className="w-3.5 h-3.5" /> Assigned Station:
                    </span>
                    <strong className="font-mono text-forest-800">{zone.deviceId || 'Unassigned'}</strong>
                  </div>

                  <div className="flex items-center justify-between text-charcoal-700">
                    <span className="flex items-center gap-1.5 text-charcoal-500">
                      <Trees className="w-3.5 h-3.5" /> Trees in Zone:
                    </span>
                    <strong className="font-bold text-charcoal-900">{zone.treeCount} trees</strong>
                  </div>
                </div>

                {/* Tree badges preview */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {(zone.trees || []).slice(0, 5).map((t) => (
                    <span key={t.id} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {t.treeCode}
                    </span>
                  ))}
                  {zone.treeCount > 5 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-warm-100 text-charcoal-600">
                      +{zone.treeCount - 5} more
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-warm-200 flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedZone(zone);
                    setIsAddTreesOpen(true);
                  }}
                  className="text-xs"
                >
                  <Plus className="w-3 h-3 mr-1" /> Add Trees
                </Button>

                <div className="flex items-center gap-1">
                  {zone.deviceId && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTriggerTelemetry(zone.deviceId)}
                      title="Trigger fresh reading"
                      className="text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                    >
                      <Play className="w-3 h-3" />
                    </Button>
                  )}
                  {zone.deviceId && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTriggerOffline(zone.deviceId)}
                      title="Simulate offline"
                      className="text-xs text-rose-700 border-rose-300 hover:bg-rose-50"
                    >
                      <WifiOff className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ─── TAB: DEVICES ──────────────────────────────────────── */}
      {activeTab === 'devices' && !loadError && devices.length > 0 && (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-warm-100 border-b border-warm-200 text-charcoal-500 uppercase tracking-wider font-mono">
                <tr>
                  <th className="px-5 py-3">Device ID</th>
                  <th className="px-5 py-3">Assigned Zone</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Reporting Interval</th>
                  <th className="px-5 py-3">Last Seen</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-200">
                {devices.map((dev) => (
                  <tr key={dev._id} className="hover:bg-warm-50/70">
                    <td className="px-5 py-3 font-mono font-bold text-charcoal-900">
                      {dev.deviceId}
                    </td>
                    <td className="px-5 py-3 font-mono text-charcoal-700">
                      {dev.monitoringZoneId ? (
                        <span className="font-semibold text-forest-800">
                          {zones.find((z) => z._id === dev.monitoringZoneId)?.name || dev.monitoringZoneId}
                        </span>
                      ) : (
                        <span className="text-charcoal-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <ZoneStatusBadge status={dev.computedStatus} size="sm" />
                    </td>
                    <td className="px-5 py-3 font-mono text-charcoal-600">
                      {dev.expectedIntervalSeconds || 60}s
                    </td>
                    <td className="px-5 py-3 text-charcoal-600">
                      {dev.lastSeenAt ? new Date(dev.lastSeenAt).toLocaleTimeString() : 'Never'}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setAssignForm({ deviceId: dev.deviceId, monitoringZoneId: dev.monitoringZoneId || '' });
                            setIsAssignDeviceOpen(true);
                          }}
                          className="text-[11px] py-1"
                        >
                          Reassign
                        </Button>
                        <button
                          onClick={() => handleTriggerTelemetry(dev.deviceId)}
                          title="Trigger reading"
                          className="p-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleTriggerOffline(dev.deviceId)}
                          title="Simulate offline"
                          className="p-1.5 rounded-lg border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 cursor-pointer"
                        >
                          <WifiOff className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ─── MODAL: CREATE ZONE ──────────────────────────────────── */}
      <Modal
        isOpen={isCreateZoneOpen}
        onClose={() => setIsCreateZoneOpen(false)}
        title="Create Monitoring Zone"
        description="Establish a shared geographic zone grouping nearby trees."
      >
        <form onSubmit={handleCreateZone} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Zone Code</label>
            <input
              type="text"
              required
              placeholder="e.g. ZONE-D04"
              value={zoneForm.zoneCode}
              onChange={(e) => setZoneForm({ ...zoneForm, zoneCode: e.target.value })}
              className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Zone Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Coastal Mangrove Sector Delta"
              value={zoneForm.name}
              onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
              className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>
          {needsOrganization && (
            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Owning Organization</label>
              <select
                required
                value={zoneForm.organizationId}
                onChange={(e) => setZoneForm({ ...zoneForm, organizationId: e.target.value })}
                className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
              >
                <option value="">-- Choose Organization --</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name} ({organization.type})
                  </option>
                ))}
              </select>
              {organizationsQuery.isLoading && <p className="mt-1 text-xs text-charcoal-500">Loading organizations...</p>}
              {organizationsQuery.isError && <p className="mt-1 text-xs text-red-600">Organizations could not be loaded.</p>}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Center Location</label>
            <input
              type="text"
              required
              placeholder="e.g. Sundarbans Shoreline, Sector 4"
              value={zoneForm.centerLocation}
              onChange={(e) => setZoneForm({ ...zoneForm, centerLocation: e.target.value })}
              className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Radius (Meters)</label>
            <input
              type="number"
              value={zoneForm.radiusMeters}
              onChange={(e) => setZoneForm({ ...zoneForm, radiusMeters: e.target.value })}
              className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsCreateZoneOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Create Zone
            </Button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL: REGISTER ESP32 ─────────────────────────────────── */}
      <Modal
        isOpen={isRegisterDeviceOpen}
        onClose={() => {
          setIsRegisterDeviceOpen(false);
          setNewlyCreatedKey(null);
        }}
        title="Register Physical ESP32 Station"
        description="Provision credentials for hardware telemetry ingestion."
      >
        {newlyCreatedKey ? (
          <div className="space-y-4">
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl">
              <h4 className="font-bold text-emerald-950 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                Station Provisioned Successfully
              </h4>
              <p className="mt-1 text-xs text-emerald-800">
                Flash this device API token onto your ESP32 station firmware. It will not be displayed again:
              </p>
              <div className="mt-3 p-2.5 bg-white border border-emerald-300 rounded-lg font-mono text-xs text-charcoal-900 break-all select-all">
                {newlyCreatedKey}
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                variant="primary"
                onClick={() => {
                  setIsRegisterDeviceOpen(false);
                  setNewlyCreatedKey(null);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRegisterDevice} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Station ID</label>
              <input
                type="text"
                required
                placeholder="e.g. ESP32-004"
                value={deviceForm.deviceId}
                onChange={(e) => setDeviceForm({ ...deviceForm, deviceId: e.target.value })}
                className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
              />
            </div>
            {needsOrganization && (
              <div>
                <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Owning Organization</label>
                <select
                  required
                  value={deviceForm.organizationId}
                  onChange={(e) => setDeviceForm({ ...deviceForm, organizationId: e.target.value })}
                  className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
                >
                  <option value="">-- Choose Organization --</option>
                  {organizations.map((organization) => (
                    <option key={organization.id} value={organization.id}>
                      {organization.name} ({organization.type})
                    </option>
                  ))}
                </select>
                {organizationsQuery.isLoading && <p className="mt-1 text-xs text-charcoal-500">Loading organizations...</p>}
                {organizationsQuery.isError && <p className="mt-1 text-xs text-red-600">Organizations could not be loaded.</p>}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Expected Transmission Interval (Seconds)</label>
              <input
                type="number"
                value={deviceForm.expectedIntervalSeconds}
                onChange={(e) => setDeviceForm({ ...deviceForm, expectedIntervalSeconds: e.target.value })}
                className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" type="button" onClick={() => setIsRegisterDeviceOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Provision Credentials
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ─── MODAL: ASSIGN DEVICE ─────────────────────────────────── */}
      <Modal
        isOpen={isAssignDeviceOpen}
        onClose={() => setIsAssignDeviceOpen(false)}
        title="Assign ESP32 Station to Zone"
        description="Bind station hardware to a single shared monitoring zone."
      >
        <form onSubmit={handleAssignDevice} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">Select Zone</label>
            <select
              value={assignForm.monitoringZoneId}
              onChange={(e) => setAssignForm({ ...assignForm, monitoringZoneId: e.target.value })}
              className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600"
            >
              <option value="">-- Choose Zone --</option>
              {zones.map((z) => (
                <option key={z._id} value={z._id}>
                  {z.zoneCode} — {z.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsAssignDeviceOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={!assignForm.monitoringZoneId}>
              Confirm Assignment
            </Button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL: ADD TREES TO ZONE ─────────────────────────────── */}
      <Modal
        isOpen={isAddTreesOpen}
        onClose={() => setIsAddTreesOpen(false)}
        title={`Add Nearby Trees to ${selectedZone?.name}`}
        description="Group multiple nearby trees under this shared monitoring zone."
      >
        <form onSubmit={handleAddTrees} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-charcoal-700 uppercase font-mono">
              Tree IDs (Comma separated)
            </label>
            <textarea
              required
              rows={3}
              placeholder="e.g. GR-SD-2024-001, GR-SD-2024-002, GR-SD-2024-003"
              value={treesForm.treeIdsText}
              onChange={(e) => setTreesForm({ treeIdsText: e.target.value })}
              className="mt-1 w-full px-3 py-2 bg-white border border-warm-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-forest-600 font-mono"
            />
            <p className="mt-1 text-xs text-charcoal-500">
              Trees added will automatically inherit this zone's telemetry and offline status.
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsAddTreesOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Trees to Zone
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
