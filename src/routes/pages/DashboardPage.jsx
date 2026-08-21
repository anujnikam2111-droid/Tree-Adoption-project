import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock3,
  Droplets,
  Leaf,
  Sprout,
  Target,
  TrendingUp,
  Trees,
  Zap,
} from 'lucide-react';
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
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mockTrees, mockSpecies } from '@/mock';

const speciesById = Object.fromEntries(mockSpecies.map((species) => [species.id, species]));

const impactSeries = [
  { month: 'Jan', trees: 8, carbon: 260 },
  { month: 'Feb', trees: 11, carbon: 310 },
  { month: 'Mar', trees: 14, carbon: 390 },
  { month: 'Apr', trees: 18, carbon: 470 },
  { month: 'May', trees: 21, carbon: 560 },
  { month: 'Jun', trees: 25, carbon: 640 },
  { month: 'Jul', trees: 28, carbon: 720 },
  { month: 'Aug', trees: 31, carbon: 810 },
];

const growthSeries = [
  { month: 'Jan', height: 0.7 },
  { month: 'Feb', height: 0.9 },
  { month: 'Mar', height: 1.2 },
  { month: 'Apr', height: 1.5 },
  { month: 'May', height: 1.9 },
  { month: 'Jun', height: 2.4 },
  { month: 'Jul', height: 2.9 },
  { month: 'Aug', height: 3.4 },
];

const activityFeed = [
  {
    title: 'Field verification completed',
    detail: 'Mangrove cluster in Sundarbans passed the latest MRV review.',
    time: '2 hours ago',
    type: 'success',
  },
  {
    title: 'Growth milestone reached',
    detail: 'Your Banyan tree crossed 5.8m in height this month.',
    time: 'Yesterday',
    type: 'info',
  },
  {
    title: 'Maintenance reminder',
    detail: 'Watering and mulch check are due for the Aravalli grove.',
    time: '2 days ago',
    type: 'warning',
  },
  {
    title: 'Certificate issued',
    detail: 'Prototype adoption certificate was generated for your Red Mangrove.',
    time: '1 week ago',
    type: 'success',
  },
];

const upcomingActions = [
  {
    title: 'Inspect West Bengal mangrove site',
    meta: 'Due in 3 days',
    status: 'healthy',
    label: 'On track',
  },
  {
    title: 'Review soil moisture report',
    meta: 'Due in 6 days',
    status: 'monitoring',
    label: 'Monitor',
  },
  {
    title: 'Submit community impact notes',
    meta: 'Due in 9 days',
    status: 'pending',
    label: 'Pending',
  },
];

const achievementBadges = [
  { name: 'Carbon Guardian', value: '1.2 tCO₂e', icon: ShieldIcon },
  { name: 'Forest Steward', value: '8 trees adopted', icon: Trees },
  { name: 'Impact Tracker', value: '92% survival', icon: Award },
  { name: 'Climate Advocate', value: 'Top 15%', icon: Target },
];

function ShieldIcon(props) {
  return <CheckCircle2 {...props} />;
}

export const DashboardPage = () => {
  const adoptedTrees = mockTrees.filter((tree) => tree.adoptionStatus === 'adopted');
  const survivingTrees = mockTrees.filter((tree) => ['healthy', 'moderate_stress'].includes(tree.health)).length;
  const totalEstimatedCo2e = mockTrees.reduce(
    (sum, tree) => sum + (tree.currentMetrics?.carbonSequesteredKg || 0),
    0
  );
  const environmentalPoints = Math.round(totalEstimatedCo2e * 2.6 + adoptedTrees.length * 140);

  const myTrees = mockTrees.slice(0, 3).map((tree) => ({
    ...tree,
    species: speciesById[tree.speciesId],
  }));

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Dashboard</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">
            Good morning, Anuj 🌱
          </h1>
          <p className="mt-2 text-base text-charcoal-600">Here&apos;s your environmental impact so far.</p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-forest-200 bg-white px-4 py-2 shadow-subtle">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="text-sm font-medium text-charcoal-700">Impact tracking live</span>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card variant="hover" className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Trees Adopted</p>
              <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{adoptedTrees.length}</p>
            </div>
            <div className="rounded-2xl bg-emerald-100 p-2 text-emerald-700">
              <Trees className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
            <TrendingUp className="h-4 w-4" />
            +12% vs last month
          </div>
        </Card>

        <Card variant="hover" className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Trees Surviving</p>
              <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{survivingTrees}</p>
            </div>
            <div className="rounded-2xl bg-leaf-100 p-2 text-leaf-700">
              <Sprout className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-leaf-700">
            <CheckCircle2 className="h-4 w-4" />
            92% survival rate
          </div>
        </Card>

        <Card variant="hover" className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Estimated CO₂e</p>
              <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{totalEstimatedCo2e.toFixed(0)} kg</p>
            </div>
            <div className="rounded-2xl bg-amber-100 p-2 text-amber-700">
              <Leaf className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-amber-700">
            <Zap className="h-4 w-4" />
            0.87 tCO₂e this season
          </div>
        </Card>

        <Card variant="hover" className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Environmental Points</p>
              <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{environmentalPoints.toLocaleString()}</p>
            </div>
            <div className="rounded-2xl bg-sky-100 p-2 text-sky-700">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-sky-700">
            <Target className="h-4 w-4" />
            18 pts from recent milestones
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">My Trees</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Active stewardship</h2>
            </div>
            <Link to="/my-trees">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                View all
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {myTrees.map((tree) => (
              <div
                key={tree.id}
                className="flex flex-col gap-3 rounded-2xl border border-warm-200 bg-warm-50 p-3 md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={tree.species?.imageUrl}
                    alt={tree.species?.commonName}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest-700">{tree.id}</p>
                    <p className="mt-1 text-base font-bold text-charcoal-900">{tree.species?.commonName}</p>
                    <p className="text-sm text-charcoal-600">{tree.location}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 md:min-w-[180px]">
                  <div className="text-left md:text-right">
                    <p className="text-xs text-charcoal-500">Growth</p>
                    <p className="text-base font-extrabold text-charcoal-900">{tree.currentMetrics?.heightMeters || 0} m</p>
                  </div>
                  <StatusBadge status={tree.health} size="sm" label={tree.health === 'healthy' ? 'Healthy' : 'Monitoring'} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Achievement badges</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Milestones</h2>
            </div>
            <Award className="h-5 w-5 text-amber-600" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            {achievementBadges.map(({ name, value, icon: Icon }) => (
              <div key={name} className="flex items-center gap-3 rounded-2xl border border-warm-200 bg-warm-50 p-3">
                <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-charcoal-900">{name}</p>
                  <p className="text-xs text-charcoal-600">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Growth chart</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Tree height trend</h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">+18.4%</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#e7e0d6" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#5f6b5e', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#5f6b5e', fontSize: 12 }} axisLine={false} tickLine={false} unit="m" />
                <Tooltip
                  formatter={(value) => [`${value} m`, 'Height']}
                  contentStyle={{ borderRadius: 14, border: '1px solid #d8d0c4', background: '#fff' }}
                />
                <Line type="monotone" dataKey="height" stroke="#1b5e4b" strokeWidth={3} dot={{ r: 4, fill: '#1b5e4b' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Environmental impact chart</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Monthly impact</h2>
            </div>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Live</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impactSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#e7e0d6" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#5f6b5e', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#5f6b5e', fontSize: 12 }} axisLine={false} tickLine={false} unit="kg" />
                <Tooltip
                  formatter={(value) => [`${value} kg`, 'CO₂e']}
                  contentStyle={{ borderRadius: 14, border: '1px solid #d8d0c4', background: '#fff' }}
                />
                <Bar dataKey="carbon" radius={[8, 8, 0, 0]} fill="#6db287" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Recent activity</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Latest updates</h2>
            </div>
            <Clock3 className="h-5 w-5 text-charcoal-500" />
          </div>

          <div className="space-y-4">
            {activityFeed.map((item) => (
              <div key={item.title} className="flex gap-3 rounded-2xl border border-warm-200 bg-warm-50 p-3">
                <div className="mt-1 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-forest-700 shadow-sm">
                  {item.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : item.type === 'warning' ? <Droplets className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-bold text-charcoal-900">{item.title}</p>
                    <span className="text-xs text-charcoal-500">{item.time}</span>
                  </div>
                  <p className="mt-1 text-sm text-charcoal-600">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Upcoming actions</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Priority tasks</h2>
            </div>
            <Leaf className="h-5 w-5 text-forest-700" />
          </div>

          <div className="space-y-3">
            {upcomingActions.map((action) => (
              <div key={action.title} className="rounded-2xl border border-warm-200 bg-white p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-charcoal-900">{action.title}</p>
                  <StatusBadge status={action.status} size="sm" label={action.label} />
                </div>
                <p className="mt-2 text-sm text-charcoal-600">{action.meta}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </div>
  );
};

export default DashboardPage;
