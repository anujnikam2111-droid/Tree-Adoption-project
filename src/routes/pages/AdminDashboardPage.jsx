import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, CircleAlert, Leaf, ShieldCheck, Trees, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { mockCarbonCredits, mockProjects, mockTrees, mockUsers } from '@/mock';

const chartStyle = { borderRadius: 12, border: '1px solid #d8d0c4', background: '#fff' };
const axis = { fill: '#5f6b5e', fontSize: 11 };

const adoptionGrowth = [
  { month: 'Jan', adopted: 42 }, { month: 'Feb', adopted: 58 }, { month: 'Mar', adopted: 76 },
  { month: 'Apr', adopted: 101 }, { month: 'May', adopted: 132 }, { month: 'Jun', adopted: 168 },
  { month: 'Jul', adopted: 207 }, { month: 'Aug', adopted: 251 },
];

const survivalTrend = [
  { month: 'Jan', rate: 86 }, { month: 'Feb', rate: 87 }, { month: 'Mar', rate: 88 },
  { month: 'Apr', rate: 89 }, { month: 'May', rate: 90 }, { month: 'Jun', rate: 91 },
  { month: 'Jul', rate: 92 }, { month: 'Aug', rate: 92 },
];

const carbonImpact = [
  { month: 'Jan', estimated: 182, verified: 28 }, { month: 'Feb', estimated: 244, verified: 44 },
  { month: 'Mar', estimated: 321, verified: 66 }, { month: 'Apr', estimated: 418, verified: 92 },
  { month: 'May', estimated: 536, verified: 128 }, { month: 'Jun', estimated: 672, verified: 171 },
  { month: 'Jul', estimated: 821, verified: 214 }, { month: 'Aug', estimated: 954, verified: 250 },
];

const projectPerformance = mockProjects.map((project) => ({
  name: project.name.split(' ').slice(0, 2).join(' '),
  planted: Math.round(project.totalTreesPlanted / 1000),
  target: Math.round(project.targetTrees / 1000),
}));

const Stat = ({ label, value, detail, icon: Icon, tone }) => (
  <Card variant="hover" className="p-5">
    <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">{label}</p><p className="mt-3 text-3xl font-extrabold text-charcoal-900">{value}</p></div><div className={`rounded-2xl p-2 ${tone}`}><Icon className="h-5 w-5" /></div></div>
    <p className="mt-3 text-sm text-charcoal-600">{detail}</p>
  </Card>
);

const ChartCard = ({ eyebrow, title, children }) => (
  <Card variant="elevated" className="p-5 md:p-6"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">{eyebrow}</p><h2 className="mt-2 text-xl font-extrabold text-charcoal-900">{title}</h2><div className="mt-5 h-64">{children}</div></Card>
);

export const AdminDashboardPage = () => {
  const adopted = mockTrees.filter((tree) => tree.adoptionStatus === 'adopted');
  const surviving = mockTrees.filter((tree) => tree.health === 'healthy').length;
  const estimatedCarbon = mockTrees.reduce((sum, tree) => sum + (tree.currentMetrics?.carbonSequesteredKg || 0), 0) / 1000;
  const verifiedCarbon = mockCarbonCredits.reduce((sum, credit) => sum + credit.tonnesCO2e, 0);
  const potentialCredits = Math.max(estimatedCarbon - verifiedCarbon, 0);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-red-700">System administration</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Admin Dashboard</h1><p className="mt-2 max-w-2xl text-base text-charcoal-600">Monitor platform adoption, restoration performance, and carbon registry readiness.</p></div><span className="inline-flex items-center gap-2 self-start rounded-full border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-red-800 md:self-auto"><CircleAlert className="h-4 w-4" />Admin view</span></header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"><Stat label="Total users" value={mockUsers.length} detail="Registered platform accounts" icon={Users} tone="bg-sky-100 text-sky-700" /><Stat label="Trees planted" value={mockProjects.reduce((sum, project) => sum + project.totalTreesPlanted, 0).toLocaleString()} detail="Across active projects" icon={Trees} tone="bg-emerald-100 text-emerald-700" /><Stat label="Trees adopted" value={adopted.length} detail="Adoption records in platform" icon={Leaf} tone="bg-leaf-100 text-leaf-700" /><Stat label="Trees surviving" value={surviving} detail="Latest healthy readings" icon={CheckCircle2} tone="bg-teal-100 text-teal-700" /><Stat label="Estimated CO₂e" value={`${estimatedCarbon.toFixed(1)} t`} detail="Modeled environmental estimate" icon={Leaf} tone="bg-amber-100 text-amber-700" /><Stat label="Verified CO₂e" value={`${verifiedCarbon.toFixed(1)} t`} detail="Credit registry records" icon={ShieldCheck} tone="bg-emerald-100 text-emerald-700" /><Stat label="Potential credits" value={`${potentialCredits.toFixed(1)} t`} detail="Eligibility potential, not issued" icon={CircleAlert} tone="bg-orange-100 text-orange-700" /></section>

      <section className="grid gap-6 xl:grid-cols-2"><ChartCard eyebrow="Adoption trend" title="Tree adoption growth"><ResponsiveContainer width="100%" height="100%"><LineChart data={adoptionGrowth}><CartesianGrid stroke="#e7e0d6" strokeDasharray="4 4" vertical={false} /><XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} /><YAxis tick={axis} axisLine={false} tickLine={false} /><Tooltip contentStyle={chartStyle} /><Line type="monotone" dataKey="adopted" name="Trees adopted" stroke="#1b5e4b" strokeWidth={3} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></ChartCard><ChartCard eyebrow="Survival monitoring" title="Tree survival"><ResponsiveContainer width="100%" height="100%"><LineChart data={survivalTrend}><CartesianGrid stroke="#e7e0d6" strokeDasharray="4 4" vertical={false} /><XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} /><YAxis domain={[80, 100]} tick={axis} axisLine={false} tickLine={false} unit="%" /><Tooltip formatter={(value) => [`${value}%`, 'Survival rate']} contentStyle={chartStyle} /><Line type="monotone" dataKey="rate" stroke="#2f8f62" strokeWidth={3} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></ChartCard><ChartCard eyebrow="Carbon accounting" title="Carbon impact"><ResponsiveContainer width="100%" height="100%"><LineChart data={carbonImpact}><CartesianGrid stroke="#e7e0d6" strokeDasharray="4 4" vertical={false} /><XAxis dataKey="month" tick={axis} axisLine={false} tickLine={false} /><YAxis tick={axis} axisLine={false} tickLine={false} unit="t" /><Tooltip formatter={(value, name) => [`${value} tCO₂e`, name === 'estimated' ? 'Estimated' : 'Verified']} contentStyle={chartStyle} /><Line type="monotone" dataKey="estimated" name="Estimated" stroke="#d99032" strokeWidth={3} /><Line type="monotone" dataKey="verified" name="Verified" stroke="#1b5e4b" strokeWidth={3} /></LineChart></ResponsiveContainer></ChartCard><ChartCard eyebrow="Restoration portfolio" title="Project performance"><ResponsiveContainer width="100%" height="100%"><BarChart data={projectPerformance} layout="vertical" margin={{ left: 12, right: 12 }}><CartesianGrid stroke="#e7e0d6" strokeDasharray="4 4" horizontal={false} /><XAxis type="number" tick={axis} axisLine={false} tickLine={false} unit="k" /><YAxis type="category" dataKey="name" tick={axis} axisLine={false} tickLine={false} width={90} /><Tooltip formatter={(value, name) => [`${value}k trees`, name === 'planted' ? 'Planted' : 'Target']} contentStyle={chartStyle} /><Bar dataKey="planted" name="Planted" fill="#1b5e4b" radius={[0, 6, 6, 0]} /><Bar dataKey="target" name="Target" fill="#b9dbc9" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></ChartCard></section>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"><strong>Accounting note:</strong> Estimated CO₂e and potential credits are modeled admin metrics. They are not automatically verified or issued credits.</div>
    </div>
  );
};

export default AdminDashboardPage;
