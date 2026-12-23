import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Radio, Trees, Wind } from 'lucide-react';
import { useQuery, useQueries } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { adoptionService, monitoringService } from '@/services';
import { displayAirQuality } from '@/utils/airQuality';

const formatDate = (value) => value ? new Date(value).toLocaleDateString() : '—';

export const AdopterDashboardPage = () => {
  const adoptions = useQuery({ queryKey: ['adoptions'], queryFn: () => adoptionService.getAdoptions() });
  const recent = useMemo(() => (adoptions.data || []).slice(0, 3), [adoptions.data]);
  const monitoringQueries = useQueries({ queries: recent.map((adoption) => ({
    queryKey: ['adopter-dashboard-monitoring', adoption.id],
    queryFn: () => monitoringService.getTreeLatest(adoption.tree?._id || adoption.treeId),
    enabled: Boolean(adoption.tree?._id || adoption.treeId),
  })) });

  if (adoptions.isLoading) return <Loading variant="pulse-tree" size="lg" text="Loading your GreenRoots dashboard..." className="py-24" />;
  if (adoptions.isError) return <DataErrorState error={adoptions.error} resource="your dashboard" onRetry={() => adoptions.refetch()} />;

  const monitored = monitoringQueries.filter((query) => query.data?.hasMonitoring).length;
  const latest = monitoringQueries.find((query) => query.data?.latestReading)?.data;

  return (
    <div className="space-y-8 py-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Adopter dashboard</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900">Your restoration portfolio</h1>
        <p className="mt-2 text-charcoal-600">Track adopted trees and the shared environmental conditions around them.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><Trees className="h-5 w-5 text-forest-700" /><p className="mt-4 text-sm text-charcoal-600">Adopted trees</p><p className="text-3xl font-extrabold">{adoptions.data.length}</p></Card>
        <Card className="p-5"><Radio className="h-5 w-5 text-forest-700" /><p className="mt-4 text-sm text-charcoal-600">Monitoring available</p><p className="text-3xl font-extrabold">{monitored}</p></Card>
        <Card className="p-5"><Activity className="h-5 w-5 text-forest-700" /><p className="mt-4 text-sm text-charcoal-600">Latest station status</p><p className="mt-1 text-xl font-extrabold">{latest?.status || 'NO_DATA'}</p></Card>
      </div>
      {adoptions.data.length === 0 ? (
        <EmptyState icon={Trees} title="No adopted trees yet" description="Browse the tree inventory to start your restoration portfolio." actionLabel="Browse trees" onAction={() => { window.location.href = '/trees'; }} />
      ) : (
        <section>
          <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-extrabold">Recent adopted trees</h2><Link to="/adopter/my-trees" className="text-sm font-bold text-forest-700">View all <ArrowRight className="inline h-4 w-4" /></Link></div>
          <div className="grid gap-4 md:grid-cols-3">
            {recent.map((adoption, index) => {
              const tree = adoption.tree;
              const monitoring = monitoringQueries[index]?.data;
              return <Card key={adoption.id} className="p-5"><div className="flex items-start justify-between"><Trees className="h-5 w-5 text-forest-700" /><StatusBadge status={(monitoring?.status || 'NO_DATA').toLowerCase()} label={monitoring?.status || 'NO_DATA'} size="sm" /></div><h3 className="mt-4 font-extrabold">{tree?.speciesName || tree?.speciesId || 'Adopted tree'}</h3><p className="mt-1 text-sm text-charcoal-600">{tree?.treeCode || tree?._id}</p><p className="mt-3 text-xs text-charcoal-500">Adopted {formatDate(adoption.adoptedAt)}</p><Link className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-forest-700" to={`/adopter/trees/${tree?._id || tree?.treeCode}/monitoring`}>View monitoring <ArrowRight className="h-4 w-4" /></Link></Card>;
            })}
          </div>
        </section>
      )}
      {monitoringQueries.some((query) => query.isError) ? <DataErrorState error={monitoringQueries.find((query) => query.isError)?.error} resource="monitoring data" onRetry={() => monitoringQueries.forEach((query) => query.refetch())} /> : latest?.latestReading ? <Card className="p-5"><div className="flex items-center gap-2"><Wind className="h-5 w-5 text-forest-700" /><h2 className="font-extrabold">Recent environmental reading</h2></div><div className="mt-4 grid gap-4 sm:grid-cols-3"><div><p className="text-xs text-charcoal-500">Oxygen</p><p className="text-xl font-bold">{latest.latestReading.oxygen?.value !== undefined ? `${latest.latestReading.oxygen.value} ${latest.latestReading.oxygen.unit}` : '—'}</p></div><div><p className="text-xs text-charcoal-500">Air quality</p><p className="text-xl font-bold">{displayAirQuality(latest.latestReading.airQuality)?.value} {displayAirQuality(latest.latestReading.airQuality)?.unit}</p></div><div><p className="text-xs text-charcoal-500">Updated</p><p className="text-xl font-bold">{formatDate(latest.sensorTimestamp)}</p></div></div></Card> : <EmptyState icon={Radio} title="No monitoring data available yet." description="Your adopted trees do not have a valid zone measurement yet." />}
    </div>
  );
};

export default AdopterDashboardPage;
