import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, CircleAlert, FileText, FolderKanban, Layers, Trees, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { mockCarbonCredits, mockProjects, mockTrees } from '@/mock';

const sectionConfig = {
  trees: { eyebrow: 'Admin governance', title: 'Tree Registry', description: 'Review planting records, health readings, adoption states, and field telemetry.', icon: Trees, columns: ['Tree ID', 'Species', 'Project', 'Health', 'Adoption'], rows: mockTrees.slice(0, 8).map((tree) => [tree.id, tree.speciesName, tree.projectName, tree.health, tree.adoptionStatus]) },
  projects: { eyebrow: 'Admin governance', title: 'Project Sites', description: 'Monitor restoration sites, planting targets, partners, and modeled impact.', icon: FolderKanban, columns: ['Project', 'Location', 'Planted', 'Target', 'Status'], rows: mockProjects.map((project) => [project.name, `${project.region}, ${project.country}`, project.totalTreesPlanted.toLocaleString(), project.targetTrees.toLocaleString(), project.status]) },
  mrv: { eyebrow: 'Measurement and verification', title: 'MRV Review Queue', description: 'Inspect measurement records and verification readiness before registry progression.', icon: Layers, columns: ['Record', 'Project', 'Estimated CO₂e', 'Audit state', 'Next step'], rows: mockTrees.slice(0, 6).map((tree, index) => [`MRV-${String(index + 1).padStart(3, '0')}`, tree.projectName, `${((tree.currentMetrics?.carbonSequesteredKg || 0) / 1000).toFixed(3)} t`, index < 2 ? 'Verified' : 'Review required', index < 2 ? 'Registry sync' : 'Auditor review']) },
  carbon: { eyebrow: 'Carbon registry', title: 'Carbon Registry', description: 'Review verified, issued, and retired carbon-credit records.', icon: CircleAlert, columns: ['Credit ID', 'Project', 'Quantity', 'Status', 'Owner'], rows: mockCarbonCredits.map((credit) => [credit.serialNumber, credit.projectName, `${credit.tonnesCO2e.toFixed(1)} tCO₂e`, credit.status, credit.ownerName]) },
  reports: { eyebrow: 'Admin exports', title: 'Reports and Analytics', description: 'Prepare platform-wide impact, project, and registry reporting packages.', icon: FileText, columns: ['Report', 'Coverage', 'Last generated', 'Status', 'Action'], rows: [['Platform impact summary', 'All users and projects', '2024-08-21', 'Ready', 'View report'], ['Carbon registry export', 'Credits and retirement', '2024-08-20', 'Ready', 'Download demo'], ['MRV verification digest', 'Verification queue', '2024-08-18', 'Draft', 'Review draft']] },
};

import { ZoneManagementView } from '@/features/monitoring/ZoneManagementView';

export const AdminSectionPage = ({ section }) => {
  if (section === 'zones' || section === 'devices') {
    return <ZoneManagementView />;
  }

  const navigate = useNavigate();
  const { showToast } = useToast();
  const config = sectionConfig[section] || sectionConfig.projects;
  const Icon = config.icon;
  const summary = useMemo(() => ({ records: config.rows.length, active: config.rows.filter((row) => ['active', 'healthy', 'Verified', 'Ready'].includes(row[row.length - 1]) || row[row.length - 2] === 'Verified').length }), [config]);

  const handleRowAction = (row) => {
    if (section === 'trees') {
      navigate(`/tree/${row[0]}`);
    } else if (section === 'projects') {
      navigate('/projects');
    } else if (section === 'mrv') {
      navigate('/admin/mrv');
    } else if (section === 'carbon') {
      navigate('/carbon-credits');
    } else if (section === 'reports') {
      showToast({
        type: 'success',
        title: 'Report generated',
        message: `Prepared download package for "${row[0]}". Export simulated.`,
      });
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-red-700">{config.eyebrow}</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">{config.title}</h1><p className="mt-2 max-w-2xl text-base text-charcoal-600">{config.description}</p></div><div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-red-700"><Icon className="h-6 w-6" /></div></header>
      <div className="grid gap-4 sm:grid-cols-3"><Card variant="warm" className="p-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Records</p><p className="mt-3 text-3xl font-extrabold text-charcoal-900">{summary.records}</p><p className="mt-2 text-sm text-charcoal-600">Current demo records</p></Card><Card variant="warm" className="p-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Ready / active</p><p className="mt-3 text-3xl font-extrabold text-charcoal-900">{summary.active}</p><p className="mt-2 text-sm text-charcoal-600">Items requiring no action</p></Card><Card variant="warm" className="p-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Environment</p><p className="mt-3 text-xl font-extrabold text-red-800">Prototype</p><p className="mt-2 text-sm text-charcoal-600">Admin demo workspace</p></Card></div>
      <Card padding="none" className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="border-b border-warm-200 bg-warm-50"><tr>{config.columns.map((column) => <th key={column} className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">{column}</th>)}<th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Manage</th></tr></thead><tbody className="divide-y divide-warm-200">{config.rows.map((row, rowIndex) => <tr key={`${row[0]}-${rowIndex}`} className="hover:bg-warm-50/70">{row.map((value, index) => <td key={`${value}-${index}`} className="max-w-[240px] px-5 py-4 text-sm text-charcoal-700">{index === row.length - 1 && section !== 'reports' ? <StatusBadge status={String(value).toLowerCase().replace(/ /g, '_')} label={String(value)} size="sm" /> : <span className={index === 0 ? 'font-bold text-charcoal-900' : ''}>{value}</span>}</td>)}<td className="px-5 py-4"><button type="button" onClick={() => handleRowAction(row)} className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:text-red-900 cursor-pointer">Open <ArrowUpRight className="h-3.5 w-3.5" /></button></td></tr>)}</tbody></table></div></Card>
      <p className="flex items-center gap-2 text-xs text-charcoal-500"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Data shown is a frontend administration prototype and does not perform destructive actions.</p>
    </div>
  );
};

export default AdminSectionPage;
