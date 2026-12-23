import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Trees } from 'lucide-react';
import { treeService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { StatusBadge } from '@/components/ui/StatusBadge';

export const NgoTreesPage = () => {
  const query = useQuery({ queryKey: ['ngo-trees'], queryFn: () => treeService.listOrganizationTrees({ limit: 100 }) });
  if (query.isLoading) return <Loading variant="pulse-tree" size="lg" text="Loading tree registry..." className="py-24" />;
  if (query.isError) return <DataErrorState error={query.error} resource="tree registry" onRetry={() => query.refetch()} />;
  const trees = query.data?.trees || [];
  return <div className="space-y-6 py-6"><header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">NGO registry</p><h1 className="mt-2 text-3xl font-extrabold">Trees</h1><p className="mt-2 text-charcoal-600">Create and maintain the trees managed by your organization.</p></div><Link to="/ngo/trees/new"><Button leftIcon={<Plus className="h-4 w-4" />}>Create tree</Button></Link></header>{trees.length === 0 ? <EmptyState icon={Trees} title="No trees yet" description="Create your first tree to begin the monitoring workflow." actionLabel="Create tree" onAction={() => { window.location.href = '/ngo/trees/new'; }} /> : <Card padding="none" className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-warm-200 bg-warm-50"><tr>{['Tree', 'Species', 'Status', 'Adoption', 'Monitoring zone', 'Action'].map((heading) => <th key={heading} className="px-5 py-4 text-xs font-bold uppercase tracking-wide text-charcoal-500">{heading}</th>)}</tr></thead><tbody className="divide-y divide-warm-100">{trees.map((tree) => <tr key={tree.id}><td className="px-5 py-4 font-bold">{tree.treeCode || tree.id}</td><td className="px-5 py-4">{tree.speciesName || tree.speciesId}</td><td className="px-5 py-4"><StatusBadge status={tree.status} label={tree.status} size="sm" /></td><td className="px-5 py-4"><StatusBadge status={tree.adoptionStatus} label={tree.adoptionStatus} size="sm" /></td><td className="px-5 py-4">{tree.monitoringZoneId || 'Unassigned'}</td><td className="px-5 py-4"><Link className="font-bold text-forest-700" to={`/tree/${tree.id}`}>Open</Link></td></tr>)}</tbody></table></div></Card>}</div>;
};

export default NgoTreesPage;
