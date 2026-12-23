import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Activity, Building2, Cpu, ExternalLink, Radio, Search, TreePine, Wifi, WifiOff } from 'lucide-react';
import { treeService, organizationService, monitoringZoneService, deviceService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { displayAirQuality } from '@/utils/airQuality';

const unwrap = (value) => Array.isArray(value) ? value : value?.data || value?.trees || value?.organizations || [];
const idOf = (item) => item?._id || item?.id || item?.treeCode || item?.zoneCode || item?.deviceId;
const formatDate = (value) => value ? new Date(value).toLocaleString() : '—';
const formatSensor = (reading, key) => {
  const sensor = key === 'airQuality' ? displayAirQuality(reading?.[key]) : reading?.[key];
  if (sensor === null || sensor === undefined) return '—';
  if (typeof sensor === 'object') {
    if (sensor.value === null || sensor.value === undefined) return '—';
    return sensor.unit ? `${sensor.value} ${sensor.unit}` : String(sensor.value);
  }
  return String(sensor);
};
const statusOf = (device) => String(device?.computedStatus || device?.status || 'NO_DATA').toUpperCase();

const useGovernmentData = () => {
  const trees = useQuery({ queryKey: ['government', 'trees'], queryFn: () => treeService.listTrees({ limit: 100 }) , staleTime: 30000 });
  const adoptedTrees = useQuery({ queryKey: ['government', 'adopted-trees'], queryFn: () => treeService.listTrees({ adoptionStatus: 'ADOPTED', limit: 1 }), staleTime: 30000 });
  const organizations = useQuery({ queryKey: ['government', 'organizations'], queryFn: () => organizationService.listOrganizations({ limit: 100 }), staleTime: 30000 });
  const zones = useQuery({ queryKey: ['government', 'zones'], queryFn: () => monitoringZoneService.getZones({ limit: 100 }), staleTime: 30000 });
  const devices = useQuery({ queryKey: ['government', 'devices'], queryFn: () => deviceService.listDevices({ limit: 100 }), staleTime: 30000 });
  const deviceSummary = useQuery({ queryKey: ['government', 'device-summary'], queryFn: () => deviceService.getStatusSummary(), staleTime: 15000 });
  return {
    trees: unwrap(trees.data?.trees || trees.data),
    organizations: unwrap(organizations.data?.organizations || organizations.data),
    zones: unwrap(zones.data?.zones || zones.data),
    devices: unwrap(devices.data?.devices || devices.data),
    totals: {
      trees: trees.data?.meta?.total ?? trees.data?.trees?.length ?? 0,
      adoptedTrees: adoptedTrees.data?.meta?.total ?? adoptedTrees.data?.trees?.length ?? 0,
      organizations: organizations.data?.meta?.total ?? organizations.data?.organizations?.length ?? 0,
      zones: zones.data?.meta?.total ?? zones.data?.zones?.length ?? 0,
      devices: devices.data?.meta?.total ?? devices.data?.devices?.length ?? 0,
    },
    deviceSummary: deviceSummary.data || {},
    isLoading: [trees, adoptedTrees, organizations, zones, devices, deviceSummary].some((query) => query.isLoading),
    error: [trees, adoptedTrees, organizations, zones, devices, deviceSummary].find((query) => query.isError)?.error,
    refetch: () => [trees, adoptedTrees, organizations, zones, devices, deviceSummary].forEach((query) => query.refetch()),
  };
};

const OperationsTable = ({ columns, rows, empty = 'No records match the current filter.' }) => (
  <OperationsTableContent columns={columns} rows={rows} empty={empty} />
);

const OperationsTableContent = ({ columns, rows, empty }) => {
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  return <Card padding="none" className="overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left">
        <thead className="border-b border-warm-200 bg-warm-50">
          <tr>{columns.map((column) => <th key={column} className="px-5 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">{column}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-warm-200">
          {visibleRows.length ? visibleRows.map((row, index) => <tr key={row.key || index} className="hover:bg-warm-50/70">{row.cells.map((cell, cellIndex) => <td key={cellIndex} className={`px-5 py-3 text-sm text-charcoal-700 ${cellIndex === 0 ? 'font-bold text-charcoal-900' : ''}`}>{cell}</td>)}</tr>) : <tr><td colSpan={columns.length} className="px-5 py-10 text-center text-sm text-charcoal-500">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
    {rows.length > pageSize && <div className="flex items-center justify-between border-t border-warm-200 px-5 py-3 text-xs text-charcoal-600"><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, rows.length)} of {rows.length}</span><div className="flex gap-2"><button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => value - 1)} className="rounded-md border border-warm-300 px-2 py-1 disabled:opacity-40">Previous</button><button type="button" disabled={currentPage === pageCount} onClick={() => setPage((value) => value + 1)} className="rounded-md border border-warm-300 px-2 py-1 disabled:opacity-40">Next</button></div></div>}
  </Card>;
};

const GovernmentHeader = ({ eyebrow, title, description }) => (
  <header>
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-700">{eyebrow}</p>
    <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900">{title}</h1>
    <p className="mt-2 max-w-3xl text-sm text-charcoal-600">{description}</p>
  </header>
);

const FilterBar = ({ value, onChange, placeholder = 'Search by name, code, or ID' }) => (
  <div className="relative max-w-md">
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
    <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="pl-9" aria-label={placeholder} />
  </div>
);

export const GovernmentDashboardPage = () => {
  const data = useGovernmentData();
  const latestQuery = useQuery({
    queryKey: ['government', 'latest-zone-readings'],
    queryFn: () => monitoringZoneService.getLatestZoneReadings({ limit: 100 }),
    enabled: !data.isLoading,
    staleTime: 15000,
  });
  if (data.isLoading) return <Loading variant="pulse-tree" size="lg" text="Loading government operations..." className="py-24" />;
  if (data.error) return <DataErrorState error={data.error} resource="government data" onRetry={data.refetch} />;
  const counts = data.deviceSummary;
  const latestByZone = new Map((latestQuery.data?.readings || []).map((reading) => [String(reading.monitoringZoneId), reading]));
  const activity = data.zones.map((zone) => ({ zone, reading: latestByZone.get(String(idOf(zone))) })).filter((item) => item.reading);
  return <div className="space-y-7"><GovernmentHeader eyebrow="Government oversight" title="Environmental operations" description="A platform-wide view of restoration coverage, monitoring readiness, and the latest field activity." /><div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-8">{[['Trees', data.totals.trees, TreePine], ['Organizations', data.totals.organizations, Building2], ['Zones', data.totals.zones, Radio], ['ESP32 devices', data.totals.devices, Cpu], ['Online', counts.online || 0, Wifi], ['Stale', counts.stale || 0, Activity], ['Offline', counts.offline || 0, WifiOff], ['Adopted trees', data.totals.adoptedTrees, TreePine]].map(([label, value, Icon]) => <Card key={label} className="p-4"><Icon className="h-4 w-4 text-indigo-700" /><p className="mt-3 text-2xl font-extrabold">{value}</p><p className="mt-1 text-xs text-charcoal-500">{label}</p></Card>)}</div><section className="space-y-3"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-extrabold">Monitoring activity</h2><p className="mt-1 text-sm text-charcoal-600">Latest readings from active monitoring zones.</p></div><Link to="/government/monitoring" className="text-sm font-bold text-indigo-700">Open monitoring <ExternalLink className="ml-1 inline h-3.5 w-3.5" /></Link></div>{latestQuery.isLoading ? <Loading size="sm" text="Loading monitoring activity..." /> : latestQuery.isError ? <DataErrorState error={latestQuery.error} resource="monitoring activity" onRetry={() => latestQuery.refetch()} /> : <OperationsTable columns={['Zone', 'Device', 'Oxygen', 'Air quality', 'Sensor timestamp']} rows={activity.map(({ zone, reading }) => ({ key: idOf(zone), cells: [zone.name || zone.zoneCode, reading.deviceId || '—', reading.oxygen?.value != null ? `${reading.oxygen.value} ${reading.oxygen.unit || ''}` : '—', reading.airQuality?.value != null ? `${reading.airQuality.value} ${reading.airQuality.unit || ''}` : '—', formatDate(reading.timestamp)] }))} empty="No monitoring data available yet." />}</section></div>;
};

const ResourceTablePage = ({ type }) => {
  const data = useGovernmentData();
  const [search, setSearch] = useState('');
  if (data.isLoading) return <Loading variant="pulse-tree" size="lg" text="Loading records..." className="py-24" />;
  if (data.error) return <DataErrorState error={data.error} resource={`${type} records`} onRetry={data.refetch} />;
  const source = data[type];
  const needle = search.toLowerCase();
  const filtered = source.filter((item) => JSON.stringify(item).toLowerCase().includes(needle));
  const config = {
    organizations: { title: 'Organizations', description: 'Inspect participating organizations and their operational footprint.', columns: ['Organization', 'Type', 'Contact', 'Status'], rows: filtered.map((item) => ({ key: idOf(item), cells: [item.name || item.organizationName || idOf(item), item.type || item.organizationType || '—', item.email || item.contactEmail || '—', <StatusBadge key="status" status={String(item.status || 'active').toLowerCase()} label={item.status || 'Active'} size="sm" />] })) },
    trees: { title: 'Tree registry', description: 'Search planting records and trace each tree to its monitoring zone.', columns: ['Tree', 'Species', 'Organization', 'Adoption', 'Monitoring zone'], rows: filtered.map((item) => ({ key: idOf(item), cells: [item.treeCode || idOf(item), item.speciesName || item.speciesId || '—', item.organizationName || item.organizationId || '—', item.adoptionStatus || 'AVAILABLE', item.monitoringZoneId || 'Unassigned'] })) },
    zones: { title: 'Monitoring zones', description: 'Review zone coverage and follow the chain from zones to trees and devices.', columns: ['Zone', 'Organization', 'Trees', 'Device', 'Status'], rows: filtered.map((item) => ({ key: idOf(item), cells: [item.name || item.zoneCode || idOf(item), item.organizationName || item.organizationId || '—', item.treeCount || item.trees?.length || 0, item.deviceId || item.activeDeviceId?.deviceId || 'Unassigned', <StatusBadge key="status" status={String(item.status || 'no_data').toLowerCase()} label={item.status || 'NO_DATA'} size="sm" />] })) },
    devices: { title: 'ESP32 devices', description: 'Identify connectivity risks and the monitoring zones affected by each device.', columns: ['Device ID', 'Organization', 'Zone', 'Status', 'Last seen'], rows: filtered.map((item) => ({ key: idOf(item), cells: [item.deviceId || idOf(item), item.organizationName || item.organizationId || '—', item.monitoringZoneId || item.assignedMonitoringZoneId || 'Unassigned', <StatusBadge key="status" status={statusOf(item).toLowerCase()} label={statusOf(item)} size="sm" />, formatDate(item.lastSeenAt || item.lastTelemetryAt)] })) },
  }[type];
  return <div className="space-y-6"><GovernmentHeader eyebrow="Government oversight" title={config.title} description={config.description} /><FilterBar value={search} onChange={setSearch} /><OperationsTable columns={config.columns} rows={config.rows} /></div>;
};

export const GovernmentMonitoringPage = () => {
  const data = useGovernmentData();
  const [params, setParams] = useSearchParams();
  const zoneId = params.get('zone');
  const [range, setRange] = useState('24h');
  const history = useQuery({ queryKey: ['government', 'history', zoneId, range], queryFn: () => monitoringZoneService.getZoneHistoricalMonitoring(zoneId, { interval: range, limit: 100 }), enabled: Boolean(zoneId) });
  if (data.isLoading) return <Loading variant="pulse-tree" size="lg" text="Loading monitoring data..." className="py-24" />;
  if (data.error) return <DataErrorState error={data.error} resource="monitoring zones" onRetry={data.refetch} />;
  if (history.isError) return <DataErrorState error={history.error} resource="historical monitoring data" onRetry={() => history.refetch()} />;
  const readings = history.data?.readings || history.data || [];
  return <div className="space-y-6"><GovernmentHeader eyebrow="Government oversight" title="Monitoring telemetry" description="Inspect latest zone telemetry and drill into immutable historical readings by zone." /><div className="grid gap-6 lg:grid-cols-[280px_1fr]"><Card className="p-4"><h2 className="font-extrabold">Monitoring zones</h2>{data.zones.length === 0 ? <p className="mt-3 text-sm text-charcoal-600">No monitoring zones available.</p> : <div className="mt-3 space-y-1">{data.zones.map((zone) => <button type="button" key={idOf(zone)} onClick={() => setParams({ zone: idOf(zone) })} aria-pressed={zoneId === idOf(zone)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${zoneId === idOf(zone) ? 'bg-indigo-50 font-bold text-indigo-800' : 'hover:bg-warm-50'}`}>{zone.name || zone.zoneCode}</button>)}</div>}</Card><div className="space-y-4">{!zoneId ? <EmptyState title="Select a monitoring zone" description="Choose a zone to inspect its latest and historical telemetry." /> : history.isLoading ? <Loading text="Loading historical monitoring..." /> : <><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-extrabold">{data.zones.find((zone) => idOf(zone) === zoneId)?.name || 'Zone telemetry'}</h2><div className="flex flex-wrap gap-2" role="group" aria-label="Historical range">{['24h', '7d', '30d'].map((value) => <button type="button" key={value} onClick={() => setRange(value)} aria-pressed={range === value} className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${range === value ? 'border-indigo-300 bg-indigo-50 text-indigo-800' : 'border-warm-200'}`}>{value}</button>)}</div></div><OperationsTable columns={['Timestamp', 'Device ID', 'Zone', 'Oxygen', 'Air quality', 'Validation']} rows={readings.map((reading, index) => ({ key: reading._id || `${reading.timestamp}-${index}`, cells: [formatDate(reading.timestamp || reading.sensorTimestamp), reading.deviceId || '—', reading.monitoringZoneId || zoneId, formatSensor(reading, 'oxygen'), formatSensor(reading, 'airQuality'), reading.validationStatus || reading.validation?.status || '—'] }))} empty="No readings were recorded during this period." /></>}</div></div></div>;
};

export const GovernmentOrganizationsPage = () => <ResourceTablePage type="organizations" />;
export const GovernmentTreesPage = () => <ResourceTablePage type="trees" />;
export const GovernmentZonesPage = () => <ResourceTablePage type="zones" />;
export const GovernmentDevicesPage = () => <ResourceTablePage type="devices" />;

export default function GovernmentOperationsPage({ view = 'dashboard' }) {
  const pages = {
    dashboard: GovernmentDashboardPage,
    trees: GovernmentTreesPage,
    organizations: GovernmentOrganizationsPage,
    zones: GovernmentZonesPage,
    devices: GovernmentDevicesPage,
    monitoring: GovernmentMonitoringPage,
  };
  const Page = pages[view] || GovernmentDashboardPage;
  return <Page />;
}
