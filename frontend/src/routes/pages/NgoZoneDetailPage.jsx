import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Cpu, Radio, Trees } from 'lucide-react';
import { monitoringZoneService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SharedZoneBanner } from '@/features/monitoring/SharedZoneBanner';

export const NgoZoneDetailPage = () => {
  const { id } = useParams();
  const query = useQuery({ queryKey: ['ngo-zone', id], queryFn: () => monitoringZoneService.getZoneById(id) });
  if (query.isLoading) return <Loading variant="pulse-tree" size="lg" text="Loading monitoring zone..." className="py-24" />;
  if (query.isError) return <DataErrorState error={query.error} resource="monitoring zone" onRetry={() => query.refetch()} />;
  const zone = query.data;
  return <div className="space-y-6 py-6"><Link to="/ngo/monitoring-zones" className="inline-flex items-center gap-2 text-sm font-bold text-forest-700"><ArrowLeft className="h-4 w-4" />Back to monitoring zones</Link><header><p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-forest-700">{zone.zoneCode}</p><h1 className="mt-2 text-3xl font-extrabold">{zone.name}</h1><p className="mt-2 text-charcoal-600">{zone.description || 'Shared environmental monitoring zone.'}</p></header><SharedZoneBanner zoneName={zone.name} zoneCode={zone.zoneCode} deviceId={zone.activeDeviceId?.deviceId || zone.deviceId} treeCount={zone.treeCount || zone.trees?.length || 0} /><div className="grid gap-4 sm:grid-cols-3"><Card className="p-5"><StatusBadge status={(zone.status || 'NO_DEVICE').toLowerCase()} label={zone.status || 'NO_DEVICE'} /><p className="mt-3 text-sm text-charcoal-500">Zone status</p></Card><Card className="p-5"><Cpu className="h-5 w-5 text-forest-700" /><p className="mt-3 text-sm text-charcoal-500">Assigned ESP32</p><p className="mt-1 font-bold">{zone.activeDeviceId?.deviceId || zone.deviceId || 'Unassigned'}</p></Card><Card className="p-5"><Trees className="h-5 w-5 text-forest-700" /><p className="mt-3 text-sm text-charcoal-500">Trees in zone</p><p className="mt-1 text-2xl font-extrabold">{zone.treeCount || zone.trees?.length || 0}</p></Card></div><Card className="p-5"><div className="flex items-center gap-2"><Radio className="h-5 w-5 text-forest-700" /><h2 className="font-extrabold">Trees assigned to this zone</h2></div>{zone.trees?.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{zone.trees.map((tree) => <Link key={tree._id || tree.id} to={`/tree/${tree._id || tree.id}`} className="rounded-xl border border-warm-200 p-3 text-sm hover:border-forest-300"><span className="font-bold">{tree.treeCode}</span><span className="ml-2 text-charcoal-600">{tree.speciesName || tree.speciesId}</span></Link>)}</div> : <p className="mt-4 text-sm text-charcoal-600">No trees assigned yet. Use the zone management screen to add nearby trees.</p>}</Card></div>;
};

export default NgoZoneDetailPage;
