import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Cpu,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Trees,
} from 'lucide-react';
import { adminService, deviceService, monitoringZoneService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { useToast } from '@/components/ui/Toast';
import { MonitoringSummary } from '@/features/monitoring/MonitoringSummary';
import { SharedZoneBanner } from '@/features/monitoring/SharedZoneBanner';
import { AdminPageHeader, AdminNotice, AdminScopeBadge } from '@/features/admin/AdminPageHeader';
import { formatDateTime, titleCase } from '@/utils/format';

const emptyCreateForm = {
  zoneCode: '',
  name: '',
  description: '',
  organizationId: '',
  centerLocation: '',
  radiusMeters: '250',
  expectedReportingInterval: '60',
};

const zoneStatusLabel = (status) => (status === 'NO_DEVICE' ? 'No device' : titleCase(status));

export const AdminMonitoringZonesPage = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [editingZone, setEditingZone] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', centerLocation: '', radiusMeters: '250' });
  const [managingZone, setManagingZone] = useState(null);
  const [assigningZone, setAssigningZone] = useState(null);
  const [assignDeviceId, setAssignDeviceId] = useState('');
  const [readingZone, setReadingZone] = useState(null);
  const [treeCodeDraft, setTreeCodeDraft] = useState('');
  const [unassigningZone, setUnassigningZone] = useState(null);

  const zonesQuery = useQuery({
    queryKey: ['admin', 'zones'],
    queryFn: async () => (await monitoringZoneService.getZones({ limit: 100 })).zones,
    staleTime: 15000,
  });
  const devicesQuery = useQuery({
    queryKey: ['admin', 'devices'],
    queryFn: () => deviceService.listDevices(),
    staleTime: 15000,
  });
  const organizationsQuery = useQuery({
    queryKey: ['admin', 'organizations'],
    queryFn: adminService.getOrganizations,
    staleTime: 60000,
  });

  const zoneDetailsQuery = useQuery({
    queryKey: ['admin', 'zone-details', managingZone?.id],
    queryFn: () => monitoringZoneService.getZoneById(managingZone.id),
    enabled: Boolean(managingZone?.id),
    staleTime: 5000,
  });

  const readingQuery = useQuery({
    queryKey: ['admin', 'zone-latest', readingZone?.id],
    queryFn: () => monitoringZoneService.getZoneLatestMonitoring(readingZone.id),
    enabled: Boolean(readingZone?.id),
    retry: false,
    staleTime: 5000,
  });

  const zones = zonesQuery.data || [];
  const devices = devicesQuery.data || [];
  const organizations = organizationsQuery.data || [];
  const organizationNames = useMemo(
    () => new Map(organizations.map((organization) => [organization.id, organization.name])),
    [organizations],
  );
  const devicesById = useMemo(() => new Map(devices.map((device) => [device._id, device])), [devices]);
  const zoneNameById = useMemo(() => new Map(zones.map((zone) => [zone._id, zone.name])), [zones]);

  const invalidateZoneData = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'zones'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'zone-details'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'zone-latest'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'devices'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload) => monitoringZoneService.createZone(payload),
    onSuccess: (zone) => {
      invalidateZoneData();
      setIsCreateOpen(false);
      setCreateForm(emptyCreateForm);
      showToast({ type: 'success', title: 'Zone created', message: `${zone.zoneCode} is ready for station and tree assignment.` });
    },
    onError: (error) => showToast({ type: 'error', title: 'Zone creation failed', message: error.message }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => monitoringZoneService.updateZone(id, payload),
    onSuccess: (zone) => {
      invalidateZoneData();
      setEditingZone(null);
      showToast({ type: 'success', title: 'Zone updated', message: `${zone.zoneCode} was saved.` });
    },
    onError: (error) => showToast({ type: 'error', title: 'Update failed', message: error.message }),
  });

  const assignMutation = useMutation({
    mutationFn: ({ deviceId, zoneId }) => monitoringZoneService.assignDeviceToZone(deviceId, zoneId),
    onSuccess: () => {
      invalidateZoneData();
      setAssigningZone(null);
      setAssignDeviceId('');
      showToast({ type: 'success', title: 'Station assigned', message: 'The ESP32 station is now bound to this monitoring zone.' });
    },
    onError: (error) => showToast({ type: 'error', title: 'Assignment failed', message: error.message }),
  });

  const unassignMutation = useMutation({
    mutationFn: (zoneId) => monitoringZoneService.unassignDeviceFromZone(zoneId),
    onSuccess: () => {
      invalidateZoneData();
      setUnassigningZone(null);
      showToast({ type: 'success', title: 'Station unassigned', message: 'The zone no longer has an active ESP32 station.' });
    },
    onError: (error) => showToast({ type: 'error', title: 'Unassign failed', message: error.message }),
  });

  const addTreesMutation = useMutation({
    mutationFn: ({ zoneId, treeCodes }) => monitoringZoneService.addTreesToZone(zoneId, treeCodes),
    onSuccess: () => {
      invalidateZoneData();
      setTreeCodeDraft('');
      showToast({ type: 'success', title: 'Trees associated', message: 'Trees are now monitored through this shared zone.' });
    },
    onError: (error) => showToast({ type: 'error', title: 'Tree association failed', message: error.message }),
  });

  const removeTreeMutation = useMutation({
    mutationFn: ({ zoneId, treeId }) => monitoringZoneService.removeTreeFromZone(zoneId, treeId),
    onSuccess: () => {
      invalidateZoneData();
      showToast({ type: 'success', title: 'Tree removed', message: 'The tree is no longer assigned to this zone.' });
    },
    onError: (error) => showToast({ type: 'error', title: 'Removal failed', message: error.message }),
  });

  const zoneStatus = (zone) => {
    if (!zone.activeDeviceId) return 'NO_DEVICE';
    return devicesById.get(zone.activeDeviceId)?.computedStatus || 'NO_DATA';
  };

  const submitCreate = (event) => {
    event.preventDefault();
    createMutation.mutate({
      zoneCode: createForm.zoneCode.trim(),
      name: createForm.name.trim(),
      organizationId: createForm.organizationId,
      ...(createForm.description.trim() ? { description: createForm.description.trim() } : {}),
      ...(createForm.centerLocation.trim() ? { centerLocation: createForm.centerLocation.trim() } : {}),
      radiusMeters: Number(createForm.radiusMeters),
      expectedReportingInterval: Number(createForm.expectedReportingInterval),
    });
  };

  const openEdit = (zone) => {
    setEditingZone(zone);
    setEditForm({
      name: zone.name || '',
      description: zone.description || '',
      centerLocation: zone.centerLocation || '',
      radiusMeters: String(zone.radiusMeters || 250),
    });
  };

  const submitEdit = (event) => {
    event.preventDefault();
    if (!editingZone) return;
    updateMutation.mutate({
      id: editingZone.id,
      payload: {
        name: editForm.name.trim(),
        description: editForm.description.trim(),
        centerLocation: editForm.centerLocation.trim(),
        radiusMeters: Number(editForm.radiusMeters),
      },
    });
  };

  const zoneTrees = zoneDetailsQuery.data?.trees || [];
  const assignableDevices = useMemo(() => {
    if (!assigningZone) return [];
    return devices.filter((device) => device.organizationId === assigningZone.organizationId);
  }, [assigningZone, devices]);

  const submitAssign = (event) => {
    event.preventDefault();
    if (!assigningZone || !assignDeviceId) return;
    assignMutation.mutate({ deviceId: assignDeviceId, zoneId: assigningZone.id });
  };

  const submitTrees = (event) => {
    event.preventDefault();
    if (!managingZone) return;
    const treeCodes = treeCodeDraft.split(',').map((code) => code.trim()).filter(Boolean);
    if (!treeCodes.length) {
      showToast({ type: 'error', title: 'Tree code required', message: 'Enter one or more tree codes.' });
      return;
    }
    addTreesMutation.mutate({ zoneId: managingZone.id, treeCodes });
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Monitoring"
        title="Monitoring zones"
        description="Create shared environmental zones, bind ESP32 stations, and associate nearby trees. Sensor readings belong to the zone, not to individual trees."
        badge={<AdminScopeBadge><ShieldCheck className="h-4 w-4" />Admin control</AdminScopeBadge>}
        actions={(
          <>
            <Button variant="outline" size="sm" onClick={() => { zonesQuery.refetch(); devicesQuery.refetch(); }} disabled={zonesQuery.isFetching} leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${zonesQuery.isFetching ? 'animate-spin' : ''}`} />}>Refresh</Button>
            <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>Create zone</Button>
          </>
        )}
      />

      <AdminNotice tone="info">
        Readings are shared zone measurements. A tree associated with a zone inherits that zone&apos;s environmental context. The console never generates simulated readings.
      </AdminNotice>

      {zonesQuery.isLoading ? (
        <Loading variant="pulse-tree" size="lg" text="Loading monitoring zones..." className="py-20" />
      ) : zonesQuery.isError ? (
        <DataErrorState error={zonesQuery.error} resource="monitoring zones" onRetry={() => zonesQuery.refetch()} />
      ) : zones.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="No monitoring zones yet"
          description="Create a zone, assign an ESP32 station, then associate the trees it monitors."
          actionLabel="Create zone"
          onAction={() => setIsCreateOpen(true)}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {zones.map((zone) => {
            const device = zone.activeDeviceId ? devicesById.get(zone.activeDeviceId) : null;
            const status = zoneStatus(zone);
            return (
              <Card key={zone.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold text-charcoal-500">{zone.zoneCode}</p>
                      <h2 className="mt-1 truncate text-lg font-extrabold text-charcoal-900">{zone.name}</h2>
                    </div>
                    <StatusBadge status={status.toLowerCase()} label={zoneStatusLabel(status)} size="sm" />
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-charcoal-600">{zone.description || 'No description recorded.'}</p>
                  <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-charcoal-500">Organization</dt>
                      <dd className="truncate font-semibold text-charcoal-800">{organizationNames.get(zone.organizationId) || zone.organizationId || '—'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-charcoal-500">Station</dt>
                      <dd className="font-mono font-semibold text-charcoal-800">{device?.deviceId || 'Unassigned'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="flex items-center gap-1 text-charcoal-500"><MapPin className="h-3.5 w-3.5" /> Location</dt>
                      <dd className="max-w-[170px] truncate font-medium text-charcoal-800">{zone.centerLocation || 'Not recorded'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-charcoal-500">Reporting interval</dt>
                      <dd className="font-mono text-charcoal-700">{zone.expectedReportingInterval || 60}s</dd>
                    </div>
                    {device?.lastSeenAt && (
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-charcoal-500">Last station contact</dt>
                        <dd className="text-charcoal-700">{formatDateTime(device.lastSeenAt)}</dd>
                      </div>
                    )}
                  </dl>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                  <Button size="xs" variant="outline" onClick={() => setManagingZone(zone)} leftIcon={<Trees className="h-3.5 w-3.5" />}>Trees</Button>
                  <Button size="xs" variant="outline" onClick={() => { setAssigningZone(zone); setAssignDeviceId(device?._id || ''); }} leftIcon={<Cpu className="h-3.5 w-3.5" />}>Station</Button>
                  <Button size="xs" variant="outline" onClick={() => setReadingZone(zone)} leftIcon={<Eye className="h-3.5 w-3.5" />}>Readings</Button>
                  <Button size="xs" variant="ghost" onClick={() => openEdit(zone)} leftIcon={<Pencil className="h-3.5 w-3.5" />}>Edit</Button>
                  {zone.activeDeviceId && (
                    <Button size="xs" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => setUnassigningZone(zone)} leftIcon={<Trash2 className="h-3.5 w-3.5" />}>Unassign</Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={isCreateOpen} onClose={() => !createMutation.isPending && setIsCreateOpen(false)} title="Create monitoring zone" description="Zones group nearby trees under one shared environmental sensor station." maxWidth="2xl">
        <form onSubmit={submitCreate} className="space-y-4">
          {organizations.length === 0 && (
            <AdminNotice tone="warning">No organizations are available. A zone must belong to an NGO or government organization.</AdminNotice>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Zone code" value={createForm.zoneCode} onChange={(event) => setCreateForm({ ...createForm, zoneCode: event.target.value })} placeholder="ZONE-D04" required minLength={2} maxLength={80} />
            <Input label="Zone name" value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} placeholder="Coastal Mangrove Sector Delta" required minLength={2} maxLength={160} />
            <Select label="Owning organization" value={createForm.organizationId} onChange={(event) => setCreateForm({ ...createForm, organizationId: event.target.value })} options={[{ value: '', label: 'Select an organization' }, ...organizations.map((organization) => ({ value: organization.id, label: `${organization.name} · ${organization.type}` }))]} required />
            <Input label="Center location" value={createForm.centerLocation} onChange={(event) => setCreateForm({ ...createForm, centerLocation: event.target.value })} placeholder="Sundarbans shoreline, sector 4" maxLength={300} />
            <Input label="Radius (meters)" type="number" min="1" max="100000" value={createForm.radiusMeters} onChange={(event) => setCreateForm({ ...createForm, radiusMeters: event.target.value })} required />
            <Input label="Expected reporting interval (seconds)" type="number" min="1" max="86400" value={createForm.expectedReportingInterval} onChange={(event) => setCreateForm({ ...createForm, expectedReportingInterval: event.target.value })} required helperText="Used to classify the station as online, stale, or offline." />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="zone-description" className="block text-xs font-semibold text-charcoal-700 tracking-wide">Description</label>
            <textarea id="zone-description" rows={3} maxLength={2000} value={createForm.description} onChange={(event) => setCreateForm({ ...createForm, description: event.target.value })} className="w-full rounded-xl border border-warm-300 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20" />
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} disabled={createMutation.isPending}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={createMutation.isPending} disabled={organizations.length === 0}>Create zone</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(editingZone)} onClose={() => !updateMutation.isPending && setEditingZone(null)} title="Edit monitoring zone" description={editingZone?.zoneCode} maxWidth="2xl">
        {editingZone && (
          <form onSubmit={submitEdit} className="space-y-4">
            <Input label="Zone name" value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} required minLength={2} maxLength={160} />
            <Input label="Center location" value={editForm.centerLocation} onChange={(event) => setEditForm({ ...editForm, centerLocation: event.target.value })} maxLength={300} />
            <Input label="Radius (meters)" type="number" min="1" max="100000" value={editForm.radiusMeters} onChange={(event) => setEditForm({ ...editForm, radiusMeters: event.target.value })} required />
            <div className="space-y-1.5">
              <label htmlFor="zone-edit-description" className="block text-xs font-semibold text-charcoal-700 tracking-wide">Description</label>
              <textarea id="zone-edit-description" rows={3} maxLength={2000} value={editForm.description} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })} className="w-full rounded-xl border border-warm-300 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20" />
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-charcoal-600">
              Zone code and owning organization are immutable. Station assignment and tree membership are managed separately.
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setEditingZone(null)} disabled={updateMutation.isPending}>Cancel</Button>
              <Button type="submit" variant="primary" isLoading={updateMutation.isPending}>Save zone</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={Boolean(assigningZone)} onClose={() => !assignMutation.isPending && setAssigningZone(null)} title="Assign ESP32 station" description={assigningZone ? `${assigningZone.zoneCode} · ${assigningZone.name}` : undefined}>
        {assigningZone && (
          <form onSubmit={submitAssign} className="space-y-4">
            <Select
              label="Station"
              value={assignDeviceId}
              onChange={(event) => setAssignDeviceId(event.target.value)}
              options={[
                { value: '', label: 'Select a station' },
                ...assignableDevices.map((device) => ({
                  value: device._id,
                  label: `${device.deviceId} · ${zoneNameById.get(device.assignedMonitoringZoneId) || 'Unassigned'} · ${titleCase(device.computedStatus)}`,
                })),
              ]}
              helperText="Only stations owned by the zone's organization are listed. Reassigning a station ends its previous zone assignment."
              error={assignableDevices.length === 0 ? 'No stations belong to this organization. Register one on the Sensors page.' : undefined}
            />
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setAssigningZone(null)} disabled={assignMutation.isPending}>Cancel</Button>
              <Button type="submit" variant="primary" isLoading={assignMutation.isPending} disabled={!assignDeviceId}>Assign station</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={Boolean(managingZone)} onClose={() => setManagingZone(null)} title="Zone tree membership" description={managingZone ? `${managingZone.zoneCode} · ${managingZone.name}` : undefined} maxWidth="2xl">
        {managingZone && (
          <div className="space-y-5">
            <SharedZoneBanner
              zoneCode={managingZone.zoneCode}
              zoneName={managingZone.name}
              deviceId={devicesById.get(managingZone.activeDeviceId)?.deviceId}
              treeCount={zoneTrees.length}
            />
            {zoneDetailsQuery.isLoading ? (
              <Loading variant="pulse-tree" size="sm" text="Loading zone trees..." className="py-8" />
            ) : zoneDetailsQuery.isError ? (
              <DataErrorState error={zoneDetailsQuery.error} resource="zone trees" onRetry={() => zoneDetailsQuery.refetch()} />
            ) : (
              <div className="rounded-xl border border-slate-200">
                <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-charcoal-500">
                  {zoneTrees.length} associated trees
                </div>
                {zoneTrees.length === 0 ? (
                  <p className="px-4 py-6 text-sm text-charcoal-500">No trees are associated with this zone yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {zoneTrees.map((tree) => (
                      <li key={tree.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-bold text-charcoal-900">{tree.treeCode}</p>
                          <p className="text-xs text-charcoal-500">{tree.speciesName || 'Unknown species'}</p>
                        </div>
                        <Button
                          size="xs"
                          variant="ghost"
                          className="text-red-700 hover:bg-red-50"
                          isLoading={removeTreeMutation.isPending && removeTreeMutation.variables?.treeId === tree._id}
                          onClick={() => removeTreeMutation.mutate({ zoneId: managingZone.id, treeId: tree._id })}
                        >
                          Remove
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <form onSubmit={submitTrees} className="space-y-2 border-t border-slate-200 pt-4">
              <Input
                label="Associate trees by code"
                value={treeCodeDraft}
                onChange={(event) => setTreeCodeDraft(event.target.value)}
                placeholder="GR-SD-2026-001, GR-SD-2026-002"
                helperText="Comma-separated tree codes. Trees must belong to the zone's organization."
              />
              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="sm" isLoading={addTreesMutation.isPending} disabled={!treeCodeDraft.trim()}>Associate trees</Button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(readingZone)} onClose={() => setReadingZone(null)} title="Zone sensor readings" description={readingZone ? `${readingZone.zoneCode} · ${readingZone.name}` : undefined} maxWidth="3xl">
        {readingZone && (
          <div className="space-y-4">
            <SharedZoneBanner
              zoneCode={readingZone.zoneCode}
              zoneName={readingZone.name}
              deviceId={devicesById.get(readingZone.activeDeviceId)?.deviceId}
            />
            {readingQuery.isLoading ? (
              <Loading variant="pulse-tree" size="sm" text="Loading latest zone reading..." className="py-10" />
            ) : readingQuery.isError ? (
              <DataErrorState error={readingQuery.error} resource="latest zone reading" onRetry={() => readingQuery.refetch()} />
            ) : (
              <MonitoringSummary
                latestReading={readingQuery.data?.latestReading}
                zoneStatus={String(readingQuery.data?.status || 'NO_DATA').toLowerCase()}
                deviceId={readingQuery.data?.deviceId || devicesById.get(readingZone.activeDeviceId)?.deviceId || 'Unassigned station'}
                zoneName={readingZone.name}
                lastSeenAt={readingQuery.data?.lastSeenAt}
                onRefresh={() => readingQuery.refetch()}
                isRefreshing={readingQuery.isFetching}
              />
            )}
            <p className="text-xs leading-relaxed text-charcoal-500">
              These values are environmental measurements for the shared monitoring zone and are not attributed to an individual tree. No readings are generated or interpolated by the console.
            </p>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(unassigningZone)} onClose={() => !unassignMutation.isPending && setUnassigningZone(null)} title="Unassign ESP32 station" description={unassigningZone ? `${unassigningZone.zoneCode} · ${unassigningZone.name}` : undefined}>
        {unassigningZone && (
          <div className="space-y-4">
            <AdminNotice tone="warning">
              The station will stop reporting to this zone. Existing telemetry history is preserved.
            </AdminNotice>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setUnassigningZone(null)} disabled={unassignMutation.isPending}>Cancel</Button>
              <Button variant="danger" isLoading={unassignMutation.isPending} onClick={() => unassignMutation.mutate(unassigningZone.id)}>Unassign station</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminMonitoringZonesPage;
