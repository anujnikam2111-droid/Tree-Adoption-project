import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Cpu,
  Eye,
  KeyRound,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Wind,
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
import { displayAirQuality } from '@/utils/airQuality';
import { AdminPageHeader, AdminNotice, AdminScopeBadge } from '@/features/admin/AdminPageHeader';
import { formatDateTime, titleCase } from '@/utils/format';

const TIMEFRAMES = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

const chartTooltipStyle = { borderRadius: 12, border: '1px solid #e2e8f0', background: '#fff', fontSize: 12 };
const chartAxis = { fill: '#64748b', fontSize: 11 };

const emptyRegisterForm = {
  deviceId: '',
  organizationId: '',
  firmwareVersion: '1.2.4',
  expectedIntervalSeconds: '60',
};

export const AdminSensorsPage = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [timeframe, setTimeframe] = useState('24h');
  const [readingZone, setReadingZone] = useState(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [registerForm, setRegisterForm] = useState(emptyRegisterForm);
  const [provisionedKey, setProvisionedKey] = useState(null);

  const devicesQuery = useQuery({
    queryKey: ['admin', 'devices'],
    queryFn: () => deviceService.listDevices(),
    staleTime: 15000,
  });
  const zonesQuery = useQuery({
    queryKey: ['admin', 'zones'],
    queryFn: async () => (await monitoringZoneService.getZones({ limit: 100 })).zones,
    staleTime: 30000,
  });
  const summaryQuery = useQuery({
    queryKey: ['admin', 'device-summary'],
    queryFn: deviceService.getStatusSummary,
    staleTime: 15000,
  });
  const latestQuery = useQuery({
    queryKey: ['admin', 'zone-latest-readings'],
    queryFn: () => monitoringZoneService.getLatestZoneReadings({ limit: 100 }),
    retry: false,
    staleTime: 15000,
  });
  const historyQuery = useQuery({
    queryKey: ['admin', 'zone-history', selectedZoneId, timeframe],
    queryFn: () => monitoringZoneService.getZoneHistoricalMonitoring(selectedZoneId, { timeframe, limit: 200 }),
    enabled: Boolean(selectedZoneId),
    retry: false,
    staleTime: 15000,
  });

  const organizationsQuery = useQuery({
    queryKey: ['admin', 'organizations'],
    queryFn: adminService.getOrganizations,
    staleTime: 60000,
  });

  const registerMutation = useMutation({
    mutationFn: (payload) => deviceService.registerDevice(payload),
    onSuccess: (device) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'devices'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'device-summary'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      setProvisionedKey(device.provisioningApiKey || null);
      setRegisterForm(emptyRegisterForm);
      showToast({ type: 'success', title: 'Station registered', message: `${device.deviceId} is ready for zone assignment.` });
    },
    onError: (error) => showToast({ type: 'error', title: 'Registration failed', message: error.message }),
  });

  const devices = devicesQuery.data || [];
  const zones = zonesQuery.data || [];
  const organizations = organizationsQuery.data || [];
  const summary = summaryQuery.data || {};
  const readings = latestQuery.data?.readings || [];

  const zoneNameById = useMemo(() => new Map(zones.map((zone) => [zone._id, zone.name])), [zones]);
  const selectedZone = zones.find((zone) => zone._id === selectedZoneId) || null;
  const devicesById = useMemo(() => new Map(devices.map((device) => [device._id, device])), [devices]);

  const historyReadings = historyQuery.data?.readings || [];
  const chartData = historyReadings
    .filter((reading) => reading.oxygen?.value !== undefined || reading.airQuality?.value !== undefined)
    .map((reading) => ({
      time: new Date(reading.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      oxygen: reading.oxygen?.value ?? null,
      airQuality: displayAirQuality(reading.airQuality)?.value ?? null,
    }));

  const submitRegister = (event) => {
    event.preventDefault();
    registerMutation.mutate({
      deviceId: registerForm.deviceId.trim(),
      organizationId: registerForm.organizationId,
      firmwareVersion: registerForm.firmwareVersion.trim() || '1.0.0',
      expectedIntervalSeconds: Number(registerForm.expectedIntervalSeconds),
    });
  };

  const closeRegister = () => {
    if (registerMutation.isPending) return;
    setIsRegisterOpen(false);
    setProvisionedKey(null);
    setRegisterForm(emptyRegisterForm);
  };

  const summaryTiles = [
    { label: 'Online', value: summaryQuery.isError ? '—' : (summary.online || 0), detail: 'Reporting within the expected interval' },
    { label: 'Stale', value: summaryQuery.isError ? '—' : (summary.stale || 0), detail: 'Late but within the offline threshold' },
    { label: 'Offline', value: summaryQuery.isError ? '—' : (summary.offline || 0), detail: 'Past the offline threshold' },
    { label: 'No data', value: summaryQuery.isError ? '—' : (summary.no_data || 0), detail: 'Unassigned or never contacted' },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Monitoring"
        title="Sensor monitoring"
        description="Oversee ESP32 stations and inspect shared zone measurements. Readings are reported per monitoring zone, not per tree."
        badge={<AdminScopeBadge><ShieldCheck className="h-4 w-4" />Admin control</AdminScopeBadge>}
        actions={(
          <>
            <Button variant="outline" size="sm" onClick={() => { devicesQuery.refetch(); summaryQuery.refetch(); latestQuery.refetch(); }} disabled={devicesQuery.isFetching} leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${devicesQuery.isFetching ? 'animate-spin' : ''}`} />}>Refresh</Button>
            <Button variant="primary" size="sm" onClick={() => { setProvisionedKey(null); setIsRegisterOpen(true); }} leftIcon={<Plus className="h-4 w-4" />}>Register station</Button>
          </>
        )}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryTiles.map((tile) => (
          <Card key={tile.label} className="p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal-500">{tile.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-charcoal-900">{tile.value}</p>
            <p className="mt-1 text-xs text-charcoal-500">{tile.detail}</p>
          </Card>
        ))}
      </section>
      {summaryQuery.isError && (
        <AdminNotice tone="danger">Station status summary could not be loaded. Values are hidden rather than shown as zero.</AdminNotice>
      )}

      <AdminNotice tone="warning">
        Only validated telemetry accepted from registered hardware is shown. The admin console does not include simulation controls and never fabricates readings.
      </AdminNotice>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-charcoal-900">ESP32 fleet</h2>
              <p className="text-xs text-charcoal-500">Registered stations and connectivity</p>
            </div>
            <Cpu className="h-4 w-4 text-charcoal-400" />
          </div>
          {devicesQuery.isLoading ? (
            <Loading variant="pulse-tree" size="md" text="Loading stations..." className="py-12" />
          ) : devicesQuery.isError ? (
            <div className="p-4"><DataErrorState error={devicesQuery.error} resource="stations" onRetry={() => devicesQuery.refetch()} /></div>
          ) : devices.length === 0 ? (
            <div className="p-4"><EmptyState icon={Cpu} title="No stations registered" description="Register an ESP32 station, then assign it to a monitoring zone." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-charcoal-500">
                  <tr>
                    {['Station', 'Organization', 'Zone', 'Status', 'Last seen', 'Interval'].map((heading) => (
                      <th key={heading} className="px-4 py-2.5 font-bold">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {devices.map((device) => (
                    <tr key={device._id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-charcoal-900">{device.deviceId}</p>
                        <p className="text-[11px] text-charcoal-500">{device.firmwareVersion || 'Firmware not recorded'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-600">
                        {(organizations.find((organization) => organization.id === device.organizationId)?.name) || device.organizationId || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-700">
                        {device.assignedMonitoringZoneId ? (zoneNameById.get(device.assignedMonitoringZoneId) || device.assignedMonitoringZoneId) : <span className="text-charcoal-400">Unassigned</span>}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={String(device.computedStatus || 'no_data').toLowerCase()} label={titleCase(device.computedStatus || 'NO_DATA')} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-600">{device.lastSeenAt ? formatDateTime(device.lastSeenAt) : 'Never'}</td>
                      <td className="px-4 py-3 font-mono text-xs text-charcoal-600">{device.expectedReportingInterval || 60}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-charcoal-900">Latest zone readings</h2>
              <p className="text-xs text-charcoal-500">Shared environmental measurements</p>
            </div>
            <Radio className="h-4 w-4 text-charcoal-400" />
          </div>
          {latestQuery.isLoading ? (
            <Loading variant="pulse-tree" size="md" text="Loading latest readings..." className="py-12" />
          ) : latestQuery.isError ? (
            <div className="space-y-3 p-4">
              <AdminNotice tone="danger">
                Latest readings could not be loaded. {latestQuery.error?.message}
              </AdminNotice>
              <p className="text-xs leading-relaxed text-charcoal-500">
                The telemetry query may require a Firestore composite index on <span className="font-mono">telemetry</span>. No values are displayed rather than showing zeros.
              </p>
              <Button size="sm" variant="outline" onClick={() => latestQuery.refetch()}>Retry</Button>
            </div>
          ) : readings.length === 0 ? (
            <div className="p-4"><EmptyState icon={Wind} title="No readings yet" description="Validated telemetry will appear here after an assigned station reports." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-charcoal-500">
                  <tr>
                    {['Zone', 'Station', 'Oxygen', 'Air quality', 'Reported', 'View'].map((heading) => (
                      <th key={heading} className="px-4 py-2.5 font-bold">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {readings.map((reading) => {
                    const zone = zones.find((item) => item._id === reading.monitoringZoneId);
                    return (
                      <tr key={reading.monitoringZoneId} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3">
                          <p className="text-xs font-bold text-charcoal-900">{zone?.name || reading.monitoringZoneId}</p>
                          <p className="font-mono text-[11px] text-charcoal-500">{zone?.zoneCode || '—'}</p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-charcoal-700">{reading.deviceId || '—'}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-charcoal-800">{reading.oxygen?.value ?? '—'} {reading.oxygen?.unit || '%'}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-charcoal-800">{displayAirQuality(reading.airQuality)?.value ?? '—'} {displayAirQuality(reading.airQuality)?.unit || 'AQI'}</td>
                        <td className="px-4 py-3 text-xs text-charcoal-600">{formatDateTime(reading.timestamp)}</td>
                        <td className="px-4 py-3">
                          <Button
                            size="xs"
                            variant="ghost"
                            disabled={!zone}
                            onClick={() => zone && setReadingZone(zone)}
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                          >
                            Detail
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <Card className="p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-charcoal-900">Telemetry history</h2>
            <p className="mt-1 text-sm text-charcoal-600">Validated readings for one shared zone over time.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 md:w-[420px]">
            <Select
              label="Monitoring zone"
              value={selectedZoneId}
              onChange={(event) => setSelectedZoneId(event.target.value)}
              options={[{ value: '', label: 'Select a zone' }, ...zones.map((zone) => ({ value: zone._id, label: `${zone.zoneCode} · ${zone.name}` }))]}
            />
            <Select
              label="Timeframe"
              value={timeframe}
              onChange={(event) => setTimeframe(event.target.value)}
              options={TIMEFRAMES}
            />
          </div>
        </div>

        <div className="mt-5">
          {!selectedZoneId ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-charcoal-500">
              Select a monitoring zone to load its telemetry history.
            </div>
          ) : historyQuery.isLoading ? (
            <Loading variant="pulse-tree" size="md" text="Loading telemetry history..." className="py-12" />
          ) : historyQuery.isError ? (
            <div className="space-y-3">
              <DataErrorState error={historyQuery.error} resource="telemetry history" onRetry={() => historyQuery.refetch()} />
              <p className="text-center text-xs text-charcoal-500">
                If this persists, verify the Firestore composite index for telemetry zone, status, and sensor timestamp. No readings are inferred.
              </p>
            </div>
          ) : historyReadings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-charcoal-500">
              No validated readings were recorded for {selectedZone?.name || 'this zone'} in the selected timeframe.
            </div>
          ) : (
            <div className="space-y-5">
              {selectedZone && (
                <SharedZoneBanner
                  zoneCode={selectedZone.zoneCode}
                  zoneName={selectedZone.name}
                  deviceId={devicesById.get(selectedZone.activeDeviceId)?.deviceId}
                />
              )}
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="time" tick={chartAxis} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tick={chartAxis} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Line type="monotone" dataKey="oxygen" name="Oxygen" stroke="#1b5e4b" strokeWidth={2.5} dot={false} connectNulls />
                    <Line type="monotone" dataKey="airQuality" name="Air quality" stroke="#d99032" strokeWidth={2.5} dot={false} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-charcoal-500">
                    <tr>
                      {['Sensor timestamp', 'Station', 'Oxygen', 'Air quality', 'Validation', 'Received'].map((heading) => (
                        <th key={heading} className="px-4 py-2.5 font-bold">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {historyReadings.map((reading) => (
                      <tr key={`${reading.timestamp}-${reading.deviceId}`}>
                        <td className="px-4 py-2.5 text-xs text-charcoal-700">{formatDateTime(reading.timestamp)}</td>
                        <td className="px-4 py-2.5 font-mono text-xs text-charcoal-700">{reading.deviceId || '—'}</td>
                        <td className="px-4 py-2.5 text-xs font-semibold text-charcoal-800">{reading.oxygen?.value ?? '—'} {reading.oxygen?.unit || '%'}</td>
                        <td className="px-4 py-2.5 text-xs font-semibold text-charcoal-800">{displayAirQuality(reading.airQuality)?.value ?? '—'} {displayAirQuality(reading.airQuality)?.unit || 'AQI'}</td>
                        <td className="px-4 py-2.5 text-xs text-charcoal-600">{titleCase(reading.validationStatus)}</td>
                        <td className="px-4 py-2.5 text-xs text-charcoal-600">{formatDateTime(reading.receivedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-charcoal-500">
                Showing {historyReadings.length} of {historyQuery.data?.pagination?.total ?? historyReadings.length} readings in the selected timeframe. Values are shared zone measurements.
              </p>
            </div>
          )}
        </div>
      </Card>

      <Modal isOpen={Boolean(readingZone)} onClose={() => setReadingZone(null)} title="Zone reading detail" description={readingZone ? `${readingZone.zoneCode} · ${readingZone.name}` : undefined} maxWidth="3xl">
        {readingZone && <ZoneReadingDetail zone={readingZone} device={devicesById.get(readingZone.activeDeviceId)} onClose={() => setReadingZone(null)} />}
      </Modal>

      <Modal isOpen={isRegisterOpen} onClose={closeRegister} title="Register ESP32 station" description="Provision credentials for a physical telemetry station." maxWidth="2xl">
        {provisionedKey ? (
          <div className="space-y-4">
            <AdminNotice tone="warning">
              <p className="flex items-center gap-2 font-bold"><KeyRound className="h-4 w-4" /> Station credential created</p>
              <p className="mt-2">Flash this API key to the device firmware now. The server stores only a hash and cannot display it again.</p>
              <div className="mt-3 select-all break-all rounded-lg border border-amber-300 bg-white p-3 font-mono text-xs text-charcoal-900">{provisionedKey}</div>
            </AdminNotice>
            <div className="flex justify-end">
              <Button variant="primary" onClick={closeRegister}>Done</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submitRegister} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Station ID" value={registerForm.deviceId} onChange={(event) => setRegisterForm({ ...registerForm, deviceId: event.target.value })} placeholder="ESP32-004" required minLength={2} />
              <Select
                label="Owning organization"
                value={registerForm.organizationId}
                onChange={(event) => setRegisterForm({ ...registerForm, organizationId: event.target.value })}
                options={[{ value: '', label: 'Select an organization' }, ...organizations.map((organization) => ({ value: organization.id, label: `${organization.name} · ${organization.type}` }))]}
                required
              />
              <Input label="Firmware version" value={registerForm.firmwareVersion} onChange={(event) => setRegisterForm({ ...registerForm, firmwareVersion: event.target.value })} maxLength={40} />
              <Input label="Expected interval (seconds)" type="number" min="1" value={registerForm.expectedIntervalSeconds} onChange={(event) => setRegisterForm({ ...registerForm, expectedIntervalSeconds: event.target.value })} required />
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={closeRegister} disabled={registerMutation.isPending}>Cancel</Button>
              <Button type="submit" variant="primary" isLoading={registerMutation.isPending} disabled={!registerForm.organizationId}>Register station</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

const ZoneReadingDetail = ({ zone, device }) => {
  const query = useQuery({
    queryKey: ['admin', 'zone-latest', zone.id],
    queryFn: () => monitoringZoneService.getZoneLatestMonitoring(zone.id),
    retry: false,
    staleTime: 5000,
  });

  if (query.isLoading) return <Loading variant="pulse-tree" size="md" text="Loading latest reading..." className="py-10" />;
  if (query.isError) return <DataErrorState error={query.error} resource="latest zone reading" onRetry={() => query.refetch()} />;

  return (
    <div className="space-y-4">
      <SharedZoneBanner zoneCode={zone.zoneCode} zoneName={zone.name} deviceId={query.data?.deviceId || device?.deviceId} />
      <MonitoringSummary
        latestReading={query.data?.latestReading}
        zoneStatus={String(query.data?.status || 'NO_DATA').toLowerCase()}
        deviceId={query.data?.deviceId || device?.deviceId || 'Unassigned station'}
        zoneName={zone.name}
        lastSeenAt={query.data?.lastSeenAt}
        onRefresh={() => query.refetch()}
        isRefreshing={query.isFetching}
      />
    </div>
  );
};

export default AdminSensorsPage;
