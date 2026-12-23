import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowLeft, CheckCircle2, Droplets, Radio, RefreshCw, Thermometer, Wind } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SharedZoneBanner } from '@/features/monitoring/SharedZoneBanner';
import { POLLING_INTERVALS, useMonitoringPolling } from '@/features/monitoring/useMonitoringPolling';
import { adoptionService, monitoringService, treeService } from '@/services';
import { displayAirQuality } from '@/utils/airQuality';

const ranges = ['24h', '7d', '30d', 'custom'];
const dateText = (value) => value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const statusLabel = (status) => status || 'NO DATA';
const statusKey = (status) => String(status || 'NO_DATA').toLowerCase().replace(/\s+/g, '_');

const ReadingValue = ({ reading, field }) => {
  const value = field === 'airQuality' ? displayAirQuality(reading?.[field]) : reading?.[field];
  return <>{value?.value ?? '—'} <span className="text-sm font-medium text-charcoal-500">{value?.unit || ''}</span></>;
};

const LatestMetric = ({ icon: Icon, label, reading, field, timestamp, unavailable, className = '' }) => (
  <div className={`bg-white p-5 ${className}`}>
    <div className="flex items-center gap-2 text-sm font-semibold text-charcoal-600">
      <Icon className="h-4 w-4" />
      {unavailable ? `Last available ${label.toLowerCase()}` : label}
    </div>
    <p className="mt-3 text-3xl font-extrabold">{reading ? <ReadingValue reading={reading} field={field} /> : '—'}</p>
    <p className="mt-2 text-xs text-charcoal-500">{dateText(timestamp)}</p>
  </div>
);

const Trend = ({ title, unit, dataKey, color, readings }) => (
  <div className="min-w-0 border-t border-warm-200 pt-4 first:border-t-0 first:pt-0 sm:first:border-t-0">
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h3 className="text-sm font-bold text-charcoal-800">{title}</h3>
      <span className="text-xs text-charcoal-500">{unit}</span>
    </div>
    {readings.length === 0 ? <p className="py-12 text-center text-sm text-charcoal-500">No readings were recorded during this period.</p> : (
      <div className="h-56 w-full" aria-label={`${title} over time`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={readings} margin={{ top: 8, right: 8, left: -20, bottom: 4 }}>
            <XAxis dataKey="chartTime" tick={{ fontSize: 11 }} minTickGap={28} />
            <YAxis width={44} tick={{ fontSize: 11 }} domain={['auto', 'auto']} tickFormatter={(value) => `${value}`} />
            <Tooltip labelFormatter={(value) => value} formatter={(value) => [`${value} ${unit}`, title]} />
            <Line type="linear" dataKey={dataKey} stroke={color} strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 4 }} connectNulls={false} name={title} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )}
  </div>
);

export const AdopterMonitoringPage = () => {
  const { treeId } = useParams();
  const [tree, setTree] = useState(null);
  const [range, setRange] = useState('24h');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);
  const [historyError, setHistoryError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30000);

  const load = async () => {
    setLoading(true);
    setError(null);
    setHistoryError(null);
    try {
      const loadedTree = await treeService.getTreeById(treeId);
      const adoptions = await adoptionService.getAdoptions();
      const belongs = adoptions.some((item) => (item.tree?._id || item.tree?.treeCode || item.treeId) === treeId);
      if (!belongs) throw new Error('This tree is not in your adoption portfolio.');
      const options = range === 'custom' ? custom : { interval: range };
      // History is supplementary: a history failure must not hide a live zone reading.
      const [latestResult, historyResult] = await Promise.allSettled([
        monitoringService.getTreeLatest(treeId),
        monitoringService.getTreeHistoricalMonitoring(treeId, options),
      ]);
      if (latestResult.status === 'rejected') throw latestResult.reason;
      setTree(loadedTree);
      setLatest(latestResult.value);
      if (historyResult.status === 'rejected') {
        setHistory(null);
        setHistoryError(historyResult.reason);
      } else {
        setHistory(historyResult.value);
      }
    } catch (cause) {
      setError(cause);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (range !== 'custom' || (custom.from && custom.to)) load();
  }, [treeId, range, custom.from, custom.to]);

  const polling = useMonitoringPolling({
    treeId,
    enabled: Boolean(latest?.hasMonitoring),
    interval: refreshInterval,
    initialData: latest,
  });
  const liveLatest = polling.data || latest;

  const readings = history?.readings || [];
  const chartData = useMemo(() => readings.map((reading) => ({
    ...reading,
    chartTime: new Date(reading.timestamp).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric' }),
    oxygen: reading.oxygen?.value ?? null,
    airQuality: displayAirQuality(reading.airQuality)?.value ?? null,
    temperature: reading.temperature?.value ?? null,
    humidity: reading.humidity?.value ?? null,
  })), [readings]);
  const status = polling.networkError ? 'STALE' : statusLabel(liveLatest?.status);
  const hasReading = Boolean(liveLatest?.latestReading);
  const hasOxygen = liveLatest?.latestReading?.oxygen?.value !== undefined;
  const hasOxygenHistory = readings.some((reading) => reading.oxygen?.value !== undefined);
  const isUnavailable = ['OFFLINE', 'STALE', 'NO_DATA'].includes(status);

  if (loading) return <Loading variant="pulse-tree" size="lg" text="Loading monitoring..." className="py-24" />;
  if (error) return <DataErrorState error={error} resource="monitoring data" onRetry={load} />;
  if (!liveLatest?.hasMonitoring) return <EmptyState icon={Radio} title="Monitoring unavailable" description="This tree is not currently assigned to a monitoring zone." />;

  return (
    <div className="mx-auto max-w-6xl space-y-8 py-6">
      <Link to="/adopter/my-trees" className="inline-flex items-center gap-2 text-sm font-semibold text-forest-700 hover:text-forest-900"><ArrowLeft className="h-4 w-4" />Back to My Trees</Link>

      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest-700">Tree monitoring</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900">{tree?.speciesName || tree?.speciesId || 'Adopted tree'}</h1>
        <p className="mt-2 text-sm text-charcoal-600"><span className="font-mono">{tree?.treeCode || treeId}</span><span className="mx-2 text-charcoal-300">·</span>{tree?.location || 'Location not available'}</p>
      </header>

      <section aria-labelledby="tree-identity">
        <h2 id="tree-identity" className="mb-3 text-lg font-extrabold">Tree identity</h2>
        <Card className="grid gap-4 border-warm-200 p-5 sm:grid-cols-3">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Species</p><p className="mt-1 text-sm font-semibold">{tree?.speciesName || tree?.speciesId || '—'}</p></div>
          <div><p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Location</p><p className="mt-1 text-sm font-semibold">{tree?.location || '—'}</p></div>
          <div><p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Tree ID</p><p className="mt-1 font-mono text-sm font-semibold">{tree?.treeCode || treeId}</p></div>
        </Card>
      </section>

      <SharedZoneBanner zoneName={liveLatest.monitoringZone?.name} zoneCode={liveLatest.monitoringZone?.zoneCode} deviceId={liveLatest.deviceId} treeCount={liveLatest.monitoringZone?.treeCount || 1} />

      {isUnavailable && <Card role="status" className="border-amber-300 bg-amber-50 p-4"><div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" /><div><h2 className="font-bold text-amber-950">{status === 'NO_DATA' ? 'No monitoring data available yet.' : 'Monitoring station offline.'}</h2><p className="mt-1 text-sm text-amber-950">{status === 'NO_DATA' ? 'No valid measurement has been received for this zone.' : 'These trees are currently showing the last available zone measurement.'}</p></div></div></Card>}

      <section aria-labelledby="status-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h2 id="status-heading" className="text-lg font-extrabold">Zone and device status</h2><p className="mt-1 text-xs text-charcoal-500">{polling.networkError ? 'Network unavailable. Showing the last known monitoring response as stale.' : polling.isUpdating ? 'Updating monitoring data…' : polling.lastUpdatedAt ? `Last updated ${dateText(polling.lastUpdatedAt)}` : 'Waiting for monitoring data'}</p></div><div className="flex flex-wrap items-center gap-3"><label className="text-xs font-semibold text-charcoal-600">Refresh<select value={refreshInterval} onChange={(event) => setRefreshInterval(Number(event.target.value))} className="ml-2 rounded-lg border border-warm-300 bg-white px-2 py-1.5 text-xs font-semibold text-charcoal-700"><option value="0">Paused</option>{POLLING_INTERVALS.filter((item) => item.value > 0).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><StatusBadge status={statusKey(status)} label={status} />{polling.isUpdating && <span className="text-xs font-semibold text-charcoal-500" role="status">Updating</span>}</div></div>
        <Card className="grid gap-4 border-warm-200 p-5 sm:grid-cols-4">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Monitoring zone</p><p className="mt-1 text-sm font-semibold">{liveLatest.monitoringZone?.name || liveLatest.monitoringZoneId || '—'}</p></div>
          <div><p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Device ID</p><p className="mt-1 font-mono text-sm font-semibold">{liveLatest.deviceId || '—'}</p></div>
          <div><p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Last device update</p><p className="mt-1 text-sm font-semibold">{dateText(liveLatest.lastSeenAt)}</p></div>
          <div><p className="text-xs font-semibold uppercase tracking-wide text-charcoal-500">Latest sensor timestamp</p><p className="mt-1 text-sm font-semibold">{dateText(liveLatest.sensorTimestamp)}</p></div>
        </Card>
      </section>

      <section aria-labelledby="latest-heading">
        <h2 id="latest-heading" className="mb-3 text-lg font-extrabold">Latest measurements</h2>
        <Card padding="none" className={`grid gap-px border-warm-200 bg-warm-200 ${hasOxygen ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
          {hasOxygen && <LatestMetric icon={Wind} label="Oxygen" reading={hasReading ? liveLatest.latestReading : null} field="oxygen" timestamp={liveLatest.sensorTimestamp} unavailable={isUnavailable} />}
          <LatestMetric icon={Activity} label="Air quality" reading={hasReading ? liveLatest.latestReading : null} field="airQuality" timestamp={liveLatest.sensorTimestamp} unavailable={isUnavailable} />
          <LatestMetric icon={Thermometer} label="Temperature" reading={hasReading ? liveLatest.latestReading : null} field="temperature" timestamp={liveLatest.sensorTimestamp} unavailable={isUnavailable} className={hasOxygen ? '' : 'sm:col-span-2 lg:col-span-1'} />
          <LatestMetric icon={Droplets} label="Humidity" reading={hasReading ? liveLatest.latestReading : null} field="humidity" timestamp={liveLatest.sensorTimestamp} unavailable={isUnavailable} />
        </Card>
      </section>

      <section aria-labelledby="history-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h2 id="history-heading" className="text-lg font-extrabold">Historical trend</h2><p className="mt-1 text-sm text-charcoal-600">Separate scales keep each measurement readable. Empty periods remain gaps.</p></div><Button size="sm" variant="outline" onClick={load}><RefreshCw className="mr-1 h-4 w-4" />Refresh</Button></div>
        {historyError && (
          <Card role="status" className="mb-4 border-amber-300 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
              <div>
                <h3 className="font-bold text-amber-950">Historical telemetry unavailable</h3>
                <p className="mt-1 text-sm text-amber-950">{historyError.message || 'Unable to load historical telemetry.'} The latest zone reading above is still live.</p>
              </div>
            </div>
          </Card>
        )}
        <Card className="space-y-6 border-warm-200 p-5">{hasOxygenHistory && <Trend title="Oxygen" unit={readings.find((item) => item.oxygen?.unit)?.oxygen?.unit || 'unit'} dataKey="oxygen" color="#334155" readings={chartData} />}<Trend title="Air quality" unit={readings.find((item) => item.airQuality?.unit)?.airQuality?.unit || 'unit'} dataKey="airQuality" color="#0f766e" readings={chartData} /><Trend title="Temperature" unit={readings.find((item) => item.temperature?.unit)?.temperature?.unit || '°C'} dataKey="temperature" color="#b45309" readings={chartData} /><Trend title="Humidity" unit={readings.find((item) => item.humidity?.unit)?.humidity?.unit || '%'} dataKey="humidity" color="#0369a1" readings={chartData} /></Card>
      </section>

      <section aria-labelledby="controls-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 id="controls-heading" className="text-lg font-extrabold">Historical data</h2><div className="flex flex-wrap gap-2" role="group" aria-label="Date range">{ranges.map((item) => <button key={item} type="button" onClick={() => setRange(item)} aria-pressed={range === item} className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${range === item ? 'border-forest-700 bg-forest-700 text-white' : 'border-warm-300 bg-white text-charcoal-700 hover:bg-warm-50'}`}>{item === 'custom' ? 'Custom range' : item}</button>)}</div></div>
        {range === 'custom' && <Card className="mb-4 flex flex-wrap items-end gap-3 border-warm-200 p-4"><label className="text-xs font-semibold text-charcoal-700">From<input type="datetime-local" value={custom.from} onChange={(event) => setCustom({ ...custom, from: event.target.value })} className="mt-1 block rounded-lg border border-warm-300 px-3 py-2 text-sm" /></label><label className="text-xs font-semibold text-charcoal-700">To<input type="datetime-local" value={custom.to} onChange={(event) => setCustom({ ...custom, to: event.target.value })} className="mt-1 block rounded-lg border border-warm-300 px-3 py-2 text-sm" /></label></Card>}
        <Card padding="none" className="overflow-hidden border-warm-200"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><caption className="sr-only">Historical monitoring readings</caption><thead className="border-b border-warm-200 bg-warm-50"><tr>{['Device ID', 'Sensor timestamp', 'Server received', 'Temperature', 'Humidity', 'Oxygen', 'Air quality', 'Validation'].map((heading) => <th key={heading} scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-charcoal-500">{heading}</th>)}</tr></thead><tbody className="divide-y divide-warm-100">{readings.length === 0 ? <tr><td colSpan="8" className="px-4 py-10 text-center text-sm text-charcoal-500">No readings were recorded during this period.</td></tr> : readings.map((reading, index) => <tr key={`${reading.timestamp}-${reading.deviceId}-${index}`} className="hover:bg-warm-50/60"><td className="px-4 py-3 font-mono text-xs">{reading.deviceId || '—'}</td><td className="px-4 py-3 whitespace-nowrap">{dateText(reading.timestamp)}</td><td className="px-4 py-3 whitespace-nowrap">{dateText(reading.receivedAt)}</td><td className="px-4 py-3">{reading.temperature?.value ?? '—'} {reading.temperature?.unit || ''}</td><td className="px-4 py-3">{reading.humidity?.value ?? '—'} {reading.humidity?.unit || ''}</td><td className="px-4 py-3">{reading.oxygen?.value ?? '—'} {reading.oxygen?.unit || ''}</td>        <td className="px-4 py-3">{displayAirQuality(reading.airQuality)?.value ?? '—'} {displayAirQuality(reading.airQuality)?.unit || ''}</td><td className="px-4 py-3"><StatusBadge status={statusKey(reading.validationStatus || 'VALID')} label={reading.validationStatus || 'VALID'} size="sm" /></td></tr>)}</tbody></table></div></Card>
      </section>

      <section aria-labelledby="quality-heading"><Card className="border-warm-200 bg-warm-50/50 p-5"><div className="flex items-start gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-charcoal-700" /><div><h2 id="quality-heading" className="font-bold">Data quality</h2><p className="mt-1 text-sm leading-6 text-charcoal-600">Measurements are reported by the assigned device and retain their original sensor and server timestamps. This history is shared by trees in the zone; missing periods are preserved and no values are interpolated.</p><p className="mt-2 text-xs text-charcoal-500">All timestamps are displayed in your local timezone from UTC API timestamps.</p></div></div></Card></section>
    </div>
  );
};

export default AdopterMonitoringPage;
