import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  CircleDot,
  Leaf,
  ShieldCheck,
  Sprout,
  Target,
  Trees,
  Trophy,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { adoptionService, authService, treeService } from '@/services';

const chartColors = {
  forest: '#1b5e4b',
  leaf: '#6db287',
  amber: '#d99032',
  sky: '#4f91a4',
  grid: '#e7e0d6',
  text: '#5f6b5e',
};

const EmptyTrend = ({ message }) => (
  <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-warm-300 bg-warm-50/60 px-6 text-center">
    <p className="text-sm font-semibold text-charcoal-700">No verified time-series data yet</p>
    <p className="mt-1 max-w-xs text-xs text-charcoal-500">{message}</p>
  </div>
);

const healthColors = {
  healthy: '#2f8f62',
  monitoring: '#d99032',
  moderate_stress: '#d36b4b',
};

const healthLabels = {
  healthy: 'Healthy',
  monitoring: 'Monitoring',
  moderate_stress: 'Needs care',
};

const chartTooltipStyle = {
  borderRadius: 14,
  border: '1px solid #d8d0c4',
  background: '#fff',
};

const achievements = [
  { name: 'First Tree', detail: 'Your first adoption', icon: Sprout, color: 'bg-emerald-100 text-emerald-700' },
  { name: 'Tree Guardian', detail: 'Kept a tree thriving', icon: ShieldCheck, color: 'bg-sky-100 text-sky-700' },
  { name: 'Forest Builder', detail: 'Adopted five trees', icon: Trees, color: 'bg-leaf-100 text-leaf-700' },
  { name: 'Climate Champion', detail: 'Passed 500 estimated kg CO₂e', icon: Trophy, color: 'bg-amber-100 text-amber-700' },
];

const ChartHeader = ({ eyebrow, title, detail, icon: Icon }) => (
  <div className="mb-5 flex items-start justify-between gap-3">
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">{eyebrow}</p>
      <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">{title}</h2>
      {detail && <p className="mt-1 text-sm text-charcoal-600">{detail}</p>}
    </div>
    <Icon className="h-5 w-5 shrink-0 text-forest-700" />
  </div>
);

const ChartFrame = ({ children }) => <div className="h-64 w-full">{children}</div>;

export const ImpactPage = () => {
  const [adoptedTrees, setAdoptedTrees] = useState([]);

  useEffect(() => {
    let active = true;
    const unsubscribe = authService.subscribe((user) => {
      if (!active) return;
      if (!user) {
        setAdoptedTrees([]);
        return;
      }
      adoptionService.getAdoptions()
        .then((adoptions) => {
          if (!active) return;
          setAdoptedTrees(
            adoptions
              .map((adoption) => (adoption.tree ? treeService.toFrontendTree(adoption.tree) : null))
              .filter(Boolean)
          );
        })
        .catch(() => { if (active) setAdoptedTrees([]); });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const survivingTrees = adoptedTrees.filter((tree) => tree.health === 'healthy').length;
  const estimatedCarbon = adoptedTrees.reduce(
    (total, tree) => total + (tree.currentMetrics?.carbonSequesteredKg || 0),
    0
  );
  const environmentalPoints = Math.round(estimatedCarbon * 2.6 + adoptedTrees.length * 140);
  const restorationSites = new Set(
    adoptedTrees.map((tree) => tree.projectName || tree.monitoringZoneId).filter(Boolean)
  ).size;
  const healthDistribution = Object.keys(healthLabels).map((status) => ({
    name: healthLabels[status],
    value: adoptedTrees.filter((tree) => tree.health === status).length,
    status,
  }));
  const survivalStatistics = [
    { label: 'Surviving', value: survivingTrees },
    { label: 'At risk', value: adoptedTrees.filter((tree) => ['moderate_stress', 'diseased'].includes(tree.health)).length },
  ];
  const survivalRate = adoptedTrees.length ? Math.round((survivingTrees / adoptedTrees.length) * 100) : 0;

  const stats = [
    { label: 'Trees Adopted', value: adoptedTrees.length, note: restorationSites ? `Across ${restorationSites} restoration site${restorationSites === 1 ? '' : 's'}` : 'No restoration sites yet', icon: Trees, color: 'bg-emerald-100 text-emerald-700' },
    { label: 'Trees Surviving', value: survivingTrees, note: `${survivalRate}% estimated survival rate`, icon: Sprout, color: 'bg-leaf-100 text-leaf-700' },
    { label: 'Estimated CO₂e', value: `${estimatedCarbon.toFixed(0)} kg`, note: 'Estimated sequestration to date', icon: Leaf, color: 'bg-amber-100 text-amber-700' },
    { label: 'Environmental Points', value: environmentalPoints.toLocaleString(), note: 'Earned through milestones', icon: Target, color: 'bg-sky-100 text-sky-700' },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Impact report</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Your Environmental Impact</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">See how your adopted trees are growing, surviving, and contributing to restoration.</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-forest-200 bg-white px-4 py-2 shadow-subtle">
          <CircleDot className="h-4 w-4 text-emerald-600" />
          <span className="text-sm font-medium text-charcoal-700">Reflecting current Firestore data</span>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, note, icon: Icon, color }) => (
          <Card key={label} variant="hover" className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">{label}</p>
                <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{value}</p>
              </div>
              <div className={`rounded-2xl p-2 ${color}`}><Icon className="h-5 w-5" /></div>
            </div>
            <p className="mt-4 text-sm text-charcoal-600">{note}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card variant="elevated" className="p-5 md:p-6">
          <ChartHeader eyebrow="Carbon trend" title="CO₂e over time" detail="Estimated cumulative sequestration" icon={Leaf} />
          <ChartFrame>
            <EmptyTrend message="Cumulative carbon trends will appear once verified growth updates are recorded for your adopted trees." />
          </ChartFrame>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <ChartHeader eyebrow="Growth trend" title="Tree growth over time" detail="Average height and canopy area" icon={Sprout} />
          <ChartFrame>
            <EmptyTrend message="Height and canopy trends will appear after field teams record growth updates for your trees." />
          </ChartFrame>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <ChartHeader eyebrow="Forest health" title="Tree health distribution" detail="Latest field health readings" icon={ShieldCheck} />
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
            <div className="h-56 w-56 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={healthDistribution} dataKey="value" nameKey="name" innerRadius={62} outerRadius={90} paddingAngle={4} stroke="none">{healthDistribution.map((entry) => <Cell key={entry.status} fill={healthColors[entry.status]} />)}</Pie><Tooltip formatter={(value, name) => [`${value} trees`, name]} contentStyle={chartTooltipStyle} /></PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full max-w-[190px] space-y-3">
              {healthDistribution.map(({ name, value, status }) => <div key={status} className="flex items-center justify-between gap-4 text-sm"><span className="flex items-center gap-2 text-charcoal-700"><i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: healthColors[status] }} />{name}</span><strong className="text-charcoal-900">{value}</strong></div>)}
            </div>
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <ChartHeader eyebrow="Long-term outcome" title="Survival statistics" detail="Adopted trees only" icon={CheckCircle2} />
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={survivalStatistics} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid stroke={chartColors.grid} strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: chartColors.text, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" tick={{ fill: chartColors.text, fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
                <Tooltip formatter={(value) => [`${value} trees`, 'Count']} contentStyle={chartTooltipStyle} />
                <Bar dataKey="value" radius={[0, 8, 8, 0]}>{survivalStatistics.map((entry) => <Cell key={entry.label} fill={entry.label === 'Surviving' ? chartColors.forest : chartColors.amber} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-forest-700"><CheckCircle2 className="h-4 w-4" />{survivalRate}% estimated survival rate</div>
        </Card>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Achievement badges</p><h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Milestones to unlock</h2></div><Award className="h-5 w-5 text-amber-600" /></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {achievements.map(({ name, detail, icon: Icon, color }) => <Card key={name} variant="hover" className="flex items-center gap-3 p-4"><div className={`rounded-xl p-2.5 ${color}`}><Icon className="h-5 w-5" /></div><div><p className="text-sm font-bold text-charcoal-900">{name}</p><p className="mt-1 text-xs text-charcoal-600">{detail}</p></div></Card>)}
        </div>
      </section>
    </div>
  );
};

export default ImpactPage;
