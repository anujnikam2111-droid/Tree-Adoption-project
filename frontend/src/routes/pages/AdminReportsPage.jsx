import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Heart, Radio, RefreshCw, Search, ShieldCheck, Trees } from 'lucide-react';
import { adminService, deviceService, monitoringZoneService, treeService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { useToast } from '@/components/ui/Toast';
import { AdminPageHeader, AdminNotice, AdminScopeBadge } from '@/features/admin/AdminPageHeader';
import { AdminPagination } from '@/features/admin/AdminPagination';
import { downloadCsv, formatDateTime, titleCase } from '@/utils/format';
import { displayAirQuality } from '@/utils/airQuality';

const PAGE_SIZE = 25;
const TREE_EXPORT_LIMIT = 100;
const ADOPTION_EXPORT_LIMIT = 200;

const TABS = [
  { id: 'trees', label: 'Tree registry', icon: Trees },
  { id: 'adoptions', label: 'Adoptions', icon: Heart },
  { id: 'monitoring', label: 'Monitoring', icon: Radio },
];

const TREE_STATUS_OPTIONS = [
  { value: '', label: 'Any registry status' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'REMOVED', label: 'Removed' },
];

const ADOPTION_STATUS_OPTIONS = [
  { value: '', label: 'Any status' },
  { value: 'ACTIVE', label: 'Active' },
];

export const AdminReportsPage = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState('trees');
  const [isExporting, setIsExporting] = useState(false);

  const [treeSearchDraft, setTreeSearchDraft] = useState('');
  const [treeFilters, setTreeFilters] = useState({ search: '', status: '', adoptionStatus: '', organizationId: '' });
  const [treePage, setTreePage] = useState(1);

  const [adoptionSearchDraft, setAdoptionSearchDraft] = useState('');
  const [adoptionFilters, setAdoptionFilters] = useState({ search: '', status: '' });
  const [adoptionPage, setAdoptionPage] = useState(1);

  const organizationsQuery = useQuery({
    queryKey: ['admin', 'organizations'],
    queryFn: adminService.getOrganizations,
    staleTime: 60000,
  });
  const organizationNames = useMemo(
    () => new Map((organizationsQuery.data || []).map((organization) => [organization.id, organization.name])),
    [organizationsQuery.data],
  );

  const treeParams = useMemo(() => ({
    page: treePage,
    limit: PAGE_SIZE,
    ...(treeFilters.search ? { search: treeFilters.search } : {}),
    ...(treeFilters.status ? { status: treeFilters.status } : {}),
    ...(treeFilters.adoptionStatus ? { adoptionStatus: treeFilters.adoptionStatus } : {}),
    ...(treeFilters.organizationId ? { organizationId: treeFilters.organizationId } : {}),
  }), [treeFilters, treePage]);

  const treesQuery = useQuery({
    queryKey: ['admin', 'reports', 'trees', treeParams],
    queryFn: () => treeService.listTrees(treeParams),
    enabled: tab === 'trees',
    placeholderData: (previous) => previous,
  });

  const adoptionParams = useMemo(() => ({
    page: adoptionPage,
    limit: PAGE_SIZE,
    ...(adoptionFilters.search ? { search: adoptionFilters.search } : {}),
    ...(adoptionFilters.status ? { status: adoptionFilters.status } : {}),
  }), [adoptionFilters, adoptionPage]);

  const adoptionsQuery = useQuery({
    queryKey: ['admin', 'reports', 'adoptions', adoptionParams],
    queryFn: () => adminService.getAdoptions(adoptionParams),
    enabled: tab === 'adoptions',
    placeholderData: (previous) => previous,
  });

  const zonesQuery = useQuery({
    queryKey: ['admin', 'reports', 'zones'],
    queryFn: async () => (await monitoringZoneService.getZones({ limit: 100 })).zones,
    enabled: tab === 'monitoring',
    staleTime: 30000,
  });
  const devicesQuery = useQuery({
    queryKey: ['admin', 'reports', 'devices'],
    queryFn: () => deviceService.listDevices(),
    enabled: tab === 'monitoring',
    staleTime: 30000,
  });
  const readingsQuery = useQuery({
    queryKey: ['admin', 'reports', 'latest-readings'],
    queryFn: () => monitoringZoneService.getLatestZoneReadings({ limit: 100 }),
    enabled: tab === 'monitoring',
    retry: false,
    staleTime: 30000,
  });

  const trees = treesQuery.data?.trees || [];
  const treeMeta = treesQuery.data?.meta || {};
  const adoptions = adoptionsQuery.data?.adoptions || [];
  const adoptionMeta = adoptionsQuery.data?.meta || {};
  const zones = zonesQuery.data || [];
  const devices = devicesQuery.data || [];
  const readings = readingsQuery.data?.readings || [];
  const readingsByZone = useMemo(
    () => new Map(readings.map((reading) => [String(reading.monitoringZoneId), reading])),
    [readings],
  );
  const devicesByZone = useMemo(
    () => new Map(devices.filter((device) => device.assignedMonitoringZoneId).map((device) => [device.assignedMonitoringZoneId, device])),
    [devices],
  );

  const orgOptions = (organizationsQuery.data || []).map((organization) => ({
    value: organization.id,
    label: `${organization.name} · ${organization.type}`,
  }));

  const exportTrees = async () => {
    setIsExporting(true);
    try {
      const result = await treeService.listTrees({ ...treeParams, page: 1, limit: TREE_EXPORT_LIMIT });
      downloadCsv(
        `greenroots-trees-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Tree code', 'Species', 'Species ID', 'Organization', 'Plantation date', 'Adoption status', 'Registry status', 'Monitoring zone', 'Longitude', 'Latitude'],
        result.trees.map((tree) => [
          tree.treeCode,
          tree.speciesName,
          tree.speciesId,
          organizationNames.get(tree.organizationId) || tree.organizationId,
          tree.plantationDate,
          tree.adoptionStatus,
          tree.status,
          tree.monitoringZoneId,
          tree.coordinates?.[0],
          tree.coordinates?.[1],
        ]),
      );
      showToast({ type: 'success', title: 'Export ready', message: `${result.trees.length} tree records exported.` });
    } catch (error) {
      showToast({ type: 'error', title: 'Export failed', message: error.message });
    } finally {
      setIsExporting(false);
    }
  };

  const exportAdoptions = async () => {
    setIsExporting(true);
    try {
      const result = await adminService.getAdoptions({ ...adoptionParams, page: 1, limit: ADOPTION_EXPORT_LIMIT });
      downloadCsv(
        `greenroots-adoptions-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Certificate ID', 'Adoption ID', 'Status', 'Adopted at', 'Tree code', 'Species', 'Organization', 'Adopter', 'Adopter email', 'Dedication'],
        result.adoptions.map((adoption) => [
          adoption.certificateId,
          adoption.id,
          adoption.status,
          adoption.adoptedAt,
          adoption.tree?.treeCode,
          adoption.tree?.speciesName,
          organizationNames.get(adoption.tree?.organizationId) || adoption.tree?.organizationId,
          adoption.adopter?.displayName,
          adoption.adopter?.email,
          adoption.dedication,
        ]),
      );
      showToast({ type: 'success', title: 'Export ready', message: `${result.adoptions.length} adoption records exported.` });
    } catch (error) {
      showToast({ type: 'error', title: 'Export failed', message: error.message });
    } finally {
      setIsExporting(false);
    }
  };

  const exportMonitoring = () => {
    try {
      downloadCsv(
        `greenroots-monitoring-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Zone code', 'Zone name', 'Organization', 'Station', 'Station status', 'Last station contact', 'Oxygen', 'Air quality', 'Reading timestamp'],
        zones.map((zone) => {
          const device = devicesByZone.get(zone.id);
          const reading = readingsByZone.get(zone.id);
          return [
            zone.zoneCode,
            zone.name,
            organizationNames.get(zone.organizationId) || zone.organizationId,
            device?.deviceId || '',
            device?.computedStatus || 'NO_DATA',
            device?.lastSeenAt || '',
            reading?.oxygen?.value ?? '',
            displayAirQuality(reading?.airQuality)?.value ?? '',
            reading?.timestamp || '',
          ];
        }),
      );
      showToast({
        type: 'success',
        title: 'Export ready',
        message: `${zones.length} monitoring zones exported${readingsQuery.isError ? ' (latest readings unavailable)' : ''}.`,
      });
    } catch (error) {
      showToast({ type: 'error', title: 'Export failed', message: error.message });
    }
  };

  const refreshActiveTab = () => {
    if (tab === 'trees') treesQuery.refetch();
    if (tab === 'adoptions') adoptionsQuery.refetch();
    if (tab === 'monitoring') {
      zonesQuery.refetch();
      devicesQuery.refetch();
      readingsQuery.refetch();
    }
  };

  const activeExport = tab === 'trees' ? exportTrees : tab === 'adoptions' ? exportAdoptions : exportMonitoring;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Impact"
        title="Reports & exports"
        description="Build CSV exports from the live backend for tree registry, adoption history, and monitoring zone state. Mock or modeled datasets are excluded."
        badge={<AdminScopeBadge><ShieldCheck className="h-4 w-4" />Admin control</AdminScopeBadge>}
        actions={(
          <>
            <Button variant="outline" size="sm" onClick={refreshActiveTab} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button>
            <Button variant="primary" size="sm" onClick={activeExport} isLoading={isExporting} leftIcon={<Download className="h-4 w-4" />}>Export CSV</Button>
          </>
        )}
      />

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              tab === id ? 'bg-charcoal-900 text-white' : 'text-charcoal-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'trees' && (
        <>
          <Card className="p-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              <form onSubmit={(event) => { event.preventDefault(); setTreePage(1); setTreeFilters((current) => ({ ...current, search: treeSearchDraft.trim() })); }} className="md:col-span-2">
                <Input value={treeSearchDraft} onChange={(event) => setTreeSearchDraft(event.target.value)} placeholder="Search tree code or species" leftIcon={<Search className="h-4 w-4" />} aria-label="Search trees for report" />
              </form>
              <Select value={treeFilters.status} onChange={(event) => { setTreePage(1); setTreeFilters((current) => ({ ...current, status: event.target.value })); }} options={TREE_STATUS_OPTIONS} aria-label="Registry status filter" />
              <Select value={treeFilters.adoptionStatus} onChange={(event) => { setTreePage(1); setTreeFilters((current) => ({ ...current, adoptionStatus: event.target.value })); }} options={[{ value: '', label: 'Any adoption status' }, { value: 'AVAILABLE', label: 'Available' }, { value: 'RESERVED', label: 'Reserved' }, { value: 'ADOPTED', label: 'Adopted' }]} aria-label="Adoption status filter" />
              <Select value={treeFilters.organizationId} onChange={(event) => { setTreePage(1); setTreeFilters((current) => ({ ...current, organizationId: event.target.value })); }} options={[{ value: '', label: 'All organizations' }, ...orgOptions]} aria-label="Organization filter" />
            </div>
          </Card>

          {treesQuery.isLoading ? (
            <Loading variant="pulse-tree" size="lg" text="Loading tree report..." className="py-20" />
          ) : treesQuery.isError ? (
            <DataErrorState error={treesQuery.error} resource="tree report" onRetry={() => treesQuery.refetch()} />
          ) : trees.length === 0 ? (
            <EmptyState icon={Trees} title="No trees match" description="Adjust the filters to preview other registry records." />
          ) : (
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-charcoal-500">
                    <tr>{['Tree code', 'Species', 'Organization', 'Planted', 'Adoption', 'Status'].map((heading) => <th key={heading} className="px-4 py-3 font-bold">{heading}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {trees.map((tree) => (
                      <tr key={tree.id}>
                        <td className="px-4 py-2.5 font-mono text-xs font-bold text-charcoal-900">{tree.treeCode}</td>
                        <td className="px-4 py-2.5 text-xs text-charcoal-700">{tree.speciesName}</td>
                        <td className="px-4 py-2.5 text-xs text-charcoal-600">{organizationNames.get(tree.organizationId) || tree.organizationId || '—'}</td>
                        <td className="px-4 py-2.5 text-xs text-charcoal-600">{tree.plantationDate ? new Date(tree.plantationDate).toLocaleDateString() : '—'}</td>
                        <td className="px-4 py-2.5"><StatusBadge status={String(tree.adoptionStatus).toLowerCase()} label={titleCase(tree.adoptionStatus)} size="sm" /></td>
                        <td className="px-4 py-2.5"><StatusBadge status={String(tree.status).toLowerCase()} label={titleCase(tree.status)} size="sm" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 pb-4">
                <AdminPagination page={treeMeta.page || treePage} pages={treeMeta.pages || 1} total={treeMeta.total || 0} label="trees" onChange={setTreePage} />
                <p className="mt-2 text-xs text-charcoal-500">Preview shows up to {PAGE_SIZE} rows. Tree CSV export is limited to the first {TREE_EXPORT_LIMIT} filtered records.</p>
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'adoptions' && (
        <>
          <Card className="p-4">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
              <form onSubmit={(event) => { event.preventDefault(); setAdoptionPage(1); setAdoptionFilters((current) => ({ ...current, search: adoptionSearchDraft.trim() })); }}>
                <Input value={adoptionSearchDraft} onChange={(event) => setAdoptionSearchDraft(event.target.value)} placeholder="Search certificate, tree, adopter, or email" leftIcon={<Search className="h-4 w-4" />} aria-label="Search adoptions for report" />
              </form>
              <Select value={adoptionFilters.status} onChange={(event) => { setAdoptionPage(1); setAdoptionFilters((current) => ({ ...current, status: event.target.value })); }} options={ADOPTION_STATUS_OPTIONS} aria-label="Adoption status filter" />
            </div>
          </Card>

          {adoptionsQuery.isLoading ? (
            <Loading variant="pulse-tree" size="lg" text="Loading adoption report..." className="py-20" />
          ) : adoptionsQuery.isError ? (
            <DataErrorState error={adoptionsQuery.error} resource="adoption report" onRetry={() => adoptionsQuery.refetch()} />
          ) : adoptions.length === 0 ? (
            <EmptyState icon={Heart} title="No adoption records match" description="Adjust the search or status filter." />
          ) : (
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-charcoal-500">
                    <tr>{['Certificate', 'Tree', 'Adopter', 'Adopted', 'Status'].map((heading) => <th key={heading} className="px-4 py-3 font-bold">{heading}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {adoptions.map((adoption) => (
                      <tr key={adoption.id}>
                        <td className="px-4 py-2.5 font-mono text-xs text-charcoal-900">{adoption.certificateId || adoption.id}</td>
                        <td className="px-4 py-2.5 text-xs text-charcoal-700">{adoption.tree?.treeCode || 'Unavailable'} · {adoption.tree?.speciesName || '—'}</td>
                        <td className="px-4 py-2.5 text-xs text-charcoal-700">{adoption.adopter?.displayName || '—'}<span className="block text-charcoal-500">{adoption.adopter?.email || '—'}</span></td>
                        <td className="px-4 py-2.5 text-xs text-charcoal-600">{formatDateTime(adoption.adoptedAt)}</td>
                        <td className="px-4 py-2.5"><StatusBadge status={String(adoption.status).toLowerCase()} label={adoption.status} size="sm" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 pb-4">
                <AdminPagination page={adoptionMeta.page || adoptionPage} pages={adoptionMeta.pages || 1} total={adoptionMeta.total || 0} label="adoptions" onChange={setAdoptionPage} />
                <p className="mt-2 text-xs text-charcoal-500">The server reviews up to 500 adoption records. CSV export is limited to the first {ADOPTION_EXPORT_LIMIT} filtered records.</p>
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'monitoring' && (
        <>
          {readingsQuery.isError && (
            <AdminNotice tone="danger">
              Latest sensor readings are unavailable. Zone and station status are still exported from device records. {readingsQuery.error?.message}
            </AdminNotice>
          )}
          {zonesQuery.isLoading || devicesQuery.isLoading ? (
            <Loading variant="pulse-tree" size="lg" text="Loading monitoring report..." className="py-20" />
          ) : zonesQuery.isError ? (
            <DataErrorState error={zonesQuery.error} resource="monitoring zones" onRetry={() => zonesQuery.refetch()} />
          ) : zones.length === 0 ? (
            <EmptyState icon={Radio} title="No monitoring zones" description="Create a zone before exporting monitoring data." />
          ) : (
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-charcoal-500">
                    <tr>{['Zone', 'Organization', 'Station', 'Connectivity', 'Oxygen', 'Air quality', 'Reading timestamp'].map((heading) => <th key={heading} className="px-4 py-3 font-bold">{heading}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {zones.map((zone) => {
                      const device = devicesByZone.get(zone.id);
                      const reading = readingsByZone.get(zone.id);
                      return (
                        <tr key={zone.id}>
                          <td className="px-4 py-2.5">
                            <p className="text-xs font-bold text-charcoal-900">{zone.name}</p>
                            <p className="font-mono text-[11px] text-charcoal-500">{zone.zoneCode}</p>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-charcoal-600">{organizationNames.get(zone.organizationId) || zone.organizationId || '—'}</td>
                          <td className="px-4 py-2.5 font-mono text-xs text-charcoal-700">{device?.deviceId || 'Unassigned'}</td>
                          <td className="px-4 py-2.5"><StatusBadge status={String(device?.computedStatus || 'no_data').toLowerCase()} label={titleCase(device?.computedStatus || 'NO_DATA')} size="sm" /></td>
                          <td className="px-4 py-2.5 text-xs text-charcoal-700">{reading ? `${reading.oxygen?.value ?? '—'} ${reading.oxygen?.unit || '%'}` : '—'}</td>
                          <td className="px-4 py-2.5 text-xs text-charcoal-700">{reading ? `${displayAirQuality(reading.airQuality)?.value ?? '—'} ${displayAirQuality(reading.airQuality)?.unit || 'AQI'}` : '—'}</td>
                          <td className="px-4 py-2.5 text-xs text-charcoal-600">{reading ? formatDateTime(reading.timestamp) : 'No reading'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-4 pb-4 pt-3">
                <p className="text-xs text-charcoal-500">Sensor values are shared zone measurements. Up to 100 zones are included. Blank reading fields mean no validated telemetry was available.</p>
              </div>
            </Card>
          )}
        </>
      )}

      <AdminNotice tone="neutral">
        <span className="inline-flex items-center gap-2 font-semibold"><FileText className="h-4 w-4" />Export scope:</span> CSV files contain only fields returned by the live API. Search-based exports cover a bounded server scan; use narrower filters for large datasets.
      </AdminNotice>
    </div>
  );
};

export default AdminReportsPage;
