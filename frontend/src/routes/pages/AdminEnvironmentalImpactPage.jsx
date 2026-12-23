import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, AlertTriangle, Leaf, Radio, RefreshCw, ShieldCheck, Sprout, Wind } from 'lucide-react';
import { adminService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { AdminPageHeader, AdminNotice, AdminScopeBadge } from '@/features/admin/AdminPageHeader';
import { formatDateTime } from '@/utils/format';
import { displayAirQuality } from '@/utils/airQuality';

const Metric = ({ label, value, detail, icon: Icon }) => (
  <Card className="p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal-500">{label}</p>
        <p className="mt-2 text-3xl font-extrabold text-charcoal-900">{value}</p>
      </div>
      <div className="rounded-xl bg-slate-100 p-2 text-charcoal-600"><Icon className="h-5 w-5" /></div>
    </div>
    <p className="mt-2 text-xs leading-relaxed text-charcoal-500">{detail}</p>
  </Card>
);

const average = (readings, selector) => {
  const values = readings.map(selector).filter((value) => Number.isFinite(value));
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

export const AdminEnvironmentalImpactPage = () => {
  const impactQuery = useQuery({
    queryKey: ['admin', 'impact'],
    queryFn: adminService.getImpact,
    staleTime: 30000,
  });

  const impact = impactQuery.data;
  const readings = impact?.measured?.readings || [];
  const averageOxygen = useMemo(() => average(readings, (reading) => Number(reading.oxygen?.value)), [readings]);
  const averageAirQuality = useMemo(() => average(readings, (reading) => Number(displayAirQuality(reading.airQuality)?.value)), [readings]);
  const latestReadingAt = useMemo(() => {
    const timestamps = readings
      .map((reading) => new Date(reading.timestamp).getTime())
      .filter((timestamp) => Number.isFinite(timestamp));
    return timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : null;
  }, [readings]);

  const totalTrees = impact?.trees?.total || 0;
  const adoptionTotal = (impact?.adoption?.available || 0) + (impact?.adoption?.reserved || 0) + (impact?.adoption?.adopted || 0);
  const adoptionRate = adoptionTotal ? Math.round(((impact.adoption.adopted || 0) / adoptionTotal) * 1000) / 10 : null;
  const maxSpeciesCarbon = Math.max(...(impact?.species || []).map((entry) => entry.estimatedCarbonTonnes), 1);
  const maxOrganizationCarbon = Math.max(...(impact?.organizations || []).map((entry) => entry.estimatedCarbonTonnes), 1);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Impact"
        title="Environmental impact"
        description="Separate recorded per-tree carbon estimates from measured, zone-level environmental readings. Neither is presented as a verified carbon credit."
        badge={<AdminScopeBadge><ShieldCheck className="h-4 w-4" />Admin control</AdminScopeBadge>}
        actions={<Button variant="outline" size="sm" onClick={() => impactQuery.refetch()} disabled={impactQuery.isFetching} leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${impactQuery.isFetching ? 'animate-spin' : ''}`} />}>Recalculate</Button>}
      />

      <AdminNotice tone="warning">
        <span className="font-semibold">Accounting boundary:</span> estimated carbon is the sum of <span className="font-mono">carbonSequesteredKg</span> already recorded on tree profiles. Measured oxygen and air-quality values come from ESP32 stations and describe shared monitoring zones, not individual trees. The console does not model new carbon or issue credits.
      </AdminNotice>

      {impactQuery.isLoading ? (
        <Loading variant="pulse-tree" size="lg" text="Calculating environmental impact..." className="py-24" />
      ) : impactQuery.isError ? (
        <DataErrorState error={impactQuery.error} resource="environmental impact" onRetry={() => impactQuery.refetch()} />
      ) : !impact ? (
        <EmptyState icon={Leaf} title="Impact data unavailable" description="The server did not return an impact summary. Try recalculating." />
      ) : (
        <>
          {impact.trees.scanLimited && (
            <AdminNotice tone="warning">
              Carbon estimates cover the first {impact.trees.scanned.toLocaleString()} tree records of {impact.trees.total.toLocaleString()} total. Narrow the dataset in Reports for a complete export.
            </AdminNotice>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Recorded carbon estimate" value={`${impact.trees.estimatedCarbonTonnes.toLocaleString()} t`} detail={`Summed from ${impact.trees.withRecordedEstimate.toLocaleString()} tree profiles with a recorded estimate.`} icon={Leaf} />
            <Metric label="Trees with recorded estimate" value={impact.trees.withRecordedEstimate.toLocaleString()} detail={`${impact.trees.unestimated.toLocaleString()} scanned trees have no recorded carbon value.`} icon={Sprout} />
            <Metric label="Adoption rate" value={adoptionRate === null ? '—' : `${adoptionRate}%`} detail={`${(impact.adoption.adopted || 0).toLocaleString()} adopted · ${(impact.adoption.reserved || 0).toLocaleString()} reserved · ${(impact.adoption.available || 0).toLocaleString()} available.`} icon={Activity} />
            <Metric label="Zones reporting" value={impact.measured.available ? readings.length.toString() : '—'} detail={impact.measured.available ? `Latest reading ${formatDateTime(latestReadingAt)}. Shared zone measurements.` : 'Measured telemetry is currently unavailable.'} icon={Radio} />
          </section>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Card className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-charcoal-900">Measured zone environment</h2>
                  <p className="mt-1 text-sm text-charcoal-600">Validated ESP32 readings by shared monitoring zone.</p>
                </div>
                <Wind className="h-5 w-5 text-charcoal-400" />
              </div>

              {!impact.measured.available ? (
                <div className="mt-5">
                  <AdminNotice tone={impact.measured.unavailableReason === 'NO_ZONES' ? 'neutral' : 'danger'}>
                    {impact.measured.unavailableReason === 'NO_ZONES'
                      ? 'No monitoring zones exist yet, so there are no measured environmental values.'
                      : 'Zone measurements could not be loaded. This usually means the telemetry Firestore composite index is missing.'}
                  </AdminNotice>
                  <p className="mt-3 text-xs leading-relaxed text-charcoal-500">
                    Values are intentionally omitted rather than displayed as zero. Trigger a retry after the index is deployed.
                  </p>
                  <Button className="mt-3" size="sm" variant="outline" onClick={() => impactQuery.refetch()}>Retry</Button>
                </div>
              ) : readings.length === 0 ? (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-charcoal-500">
                  No validated sensor readings are available yet.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Mean oxygen</p>
                      <p className="mt-1 text-2xl font-extrabold text-charcoal-900">{averageOxygen === null ? '—' : `${averageOxygen.toFixed(1)}%`}</p>
                      <p className="mt-1 text-xs text-charcoal-500">Across {readings.length} reporting zones</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Mean air quality</p>
                      <p className="mt-1 text-2xl font-extrabold text-charcoal-900">{averageAirQuality === null ? '—' : averageAirQuality.toFixed(1)}</p>
                      <p className="mt-1 text-xs text-charcoal-500">Mean of latest station values</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead className="bg-slate-50 text-[10px] uppercase tracking-[0.12em] text-charcoal-500">
                        <tr>
                          {['Zone', 'Station', 'Oxygen', 'Air quality', 'Reported'].map((heading) => (
                            <th key={heading} className="px-3 py-2 font-bold">{heading}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {readings.map((reading) => (
                          <tr key={reading.monitoringZoneId}>
                            <td className="px-3 py-2.5">
                              <p className="text-xs font-semibold text-charcoal-900">{reading.zoneName || reading.monitoringZoneId}</p>
                              <p className="font-mono text-[10px] text-charcoal-500">{reading.zoneCode || '—'}</p>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-xs text-charcoal-700">{reading.deviceId || '—'}</td>
                            <td className="px-3 py-2.5 text-xs font-semibold text-charcoal-800">{reading.oxygen?.value ?? '—'} {reading.oxygen?.unit || '%'}</td>
                            <td className="px-3 py-2.5 text-xs font-semibold text-charcoal-800">{displayAirQuality(reading.airQuality)?.value ?? '—'} {displayAirQuality(reading.airQuality)?.unit || 'AQI'}</td>
                            <td className="px-3 py-2.5 text-xs text-charcoal-600">{formatDateTime(reading.timestamp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="text-lg font-extrabold text-charcoal-900">Recorded carbon estimate by species</h2>
              <p className="mt-1 text-sm text-charcoal-600">Per-tree values stored on profiles, summed over the scanned registry.</p>
              <div className="mt-4 space-y-3">
                {(impact.species || []).length === 0 ? (
                  <p className="text-sm text-charcoal-500">No species records with carbon values are available.</p>
                ) : impact.species.map((entry) => (
                  <div key={entry.name}>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-semibold text-charcoal-800">{entry.name}</span>
                      <span className="shrink-0 font-mono text-charcoal-600">{entry.estimatedCarbonTonnes.toLocaleString()} t · {entry.trees} trees</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-forest-600" style={{ width: `${Math.max((entry.estimatedCarbonTonnes / maxSpeciesCarbon) * 100, 2)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </section>

          <Card className="p-5">
            <h2 className="text-lg font-extrabold text-charcoal-900">Recorded carbon estimate by organization</h2>
            <p className="mt-1 text-sm text-charcoal-600">Attribution follows the tree profile&apos;s owning organization.</p>
            <div className="mt-4 space-y-3">
              {(impact.organizations || []).length === 0 ? (
                <p className="text-sm text-charcoal-500">No organization-level carbon records are available.</p>
              ) : impact.organizations.map((entry) => (
                <div key={entry.organizationId}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-semibold text-charcoal-800">{entry.organizationName || entry.organizationId}</span>
                    <span className="shrink-0 font-mono text-charcoal-600">{entry.estimatedCarbonTonnes.toLocaleString()} t · {entry.trees} trees</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-slate-700" style={{ width: `${Math.max((entry.estimatedCarbonTonnes / maxOrganizationCarbon) * 100, 2)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Registry trees</p>
              <p className="mt-2 text-2xl font-extrabold text-charcoal-900">{totalTrees.toLocaleString()}</p>
              <p className="mt-1 text-xs text-charcoal-500">{impact.trees.scanned.toLocaleString()} inspected for recorded estimates</p>
            </Card>
            <Card className="p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Adopted trees</p>
              <p className="mt-2 text-2xl font-extrabold text-charcoal-900">{(impact.adoption.adopted || 0).toLocaleString()}</p>
              <p className="mt-1 text-xs text-charcoal-500">By current adoption status</p>
            </Card>
            <Card className="p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Verified credits</p>
              <p className="mt-2 text-2xl font-extrabold text-charcoal-900">Not issued</p>
              <p className="mt-1 inline-flex items-start gap-1 text-xs text-charcoal-500"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> No credit registry is connected to this console.</p>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminEnvironmentalImpactPage;
