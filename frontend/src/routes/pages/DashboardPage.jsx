import { useEffect, useMemo, useState } from 'react';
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
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { authService, adoptionService, monitoringService } from '@/services';

const FALLBACK_TREE_IMAGE = 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=400&q=80';
const HEALTHY_STATES = ['healthy', 'moderate_stress'];

const treeLocation = (tree) => {
  if (!tree?.location) return '';
  if (typeof tree.location === 'string') return tree.location;
  return tree.location.address || tree.location.name || '';
};

const normalizeTree = (tree = {}) => {
  const health = String(tree.health || tree.healthStatus || '').toLowerCase();
  return {
    id: tree._id || tree.id || tree.treeCode,
    treeCode: tree.treeCode || tree._id || tree.id,
    speciesName: tree.speciesName || tree.speciesId || 'Adopted tree',
    location: treeLocation(tree),
    monitoringZoneId: tree.activeMonitoringZoneId || tree.monitoringZoneId || null,
    health: health || null,
    carbonKg: Number(tree.currentMetrics?.carbonSequesteredKg) || 0,
    heightMeters: Number(tree.currentMetrics?.heightMeters) || null,
  };
};

const relativeTime = (value) => {
  if (!value) return 'Date not recorded';
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff)) return 'Date not recorded';
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(value).toLocaleDateString();
};

const EmptyTrend = ({ message }) => (
  <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-warm-300 bg-warm-50/60 px-6 text-center">
    <p className="text-sm font-semibold text-charcoal-700">No recorded data yet</p>
    <p className="mt-1 max-w-xs text-xs text-charcoal-500">{message}</p>
  </div>
);

const ROLE_DASHBOARDS = {
  ngo: '/ngo/dashboard',
  government: '/government/dashboard',
  admin: '/admin',
};

export const DashboardPage = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [adoptions, setAdoptions] = useState([]);
  const [growthByTree, setGrowthByTree] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    authService
      .getCurrentUser()
      .then(async (user) => {
        if (!active) return null;
        setCurrentUser(user);
        if (!user) {
          setAdoptions([]);
          return [];
        }
        if (user.role !== 'adopter') {
          setAdoptions([]);
          return [];
        }

        const records = await adoptionService.getAdoptions();
        if (!active) return null;
        setAdoptions(records);
        setIsLoading(false);

        const treeIds = records
          .map((record) => record.tree?._id || record.tree?.id || record.treeId)
          .filter(Boolean)
          .slice(0, 6);
        Promise.all(
          treeIds.map((treeId) => monitoringService.getTreeGrowthUpdates(treeId).catch(() => [])),
        ).then((updates) => {
          if (!active) return;
          setGrowthByTree(Object.fromEntries(treeIds.map((treeId, index) => [treeId, updates[index]])));
        });
        return null;
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(error);
        setAdoptions([]);
        setGrowthByTree({});
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const adoptedTrees = useMemo(
    () => adoptions.map((record) => ({ ...normalizeTree(record.tree), adoption: record })),
    [adoptions],
  );

  const treeCount = adoptedTrees.length;
  const healthRecords = adoptedTrees.filter((tree) => tree.health);
  const survivingTrees = healthRecords.filter((tree) => HEALTHY_STATES.includes(tree.health)).length;
  const survivalRate = healthRecords.length ? Math.round((survivingTrees / healthRecords.length) * 100) : null;
  const monitoredTrees = adoptedTrees.filter((tree) => tree.monitoringZoneId).length;
  const totalCarbonKg = adoptedTrees.reduce((sum, tree) => sum + tree.carbonKg, 0);
  const carbonPoints = Math.round(totalCarbonKg * 2.6);
  const adoptionPoints = treeCount * 140;
  const environmentalPoints = carbonPoints + adoptionPoints;

  const myTrees = useMemo(
    () => adoptedTrees.slice(0, 3).map((tree) => {
      const latest = (growthByTree[tree.id] || [])[0];
      const latestHealth = String(latest?.healthStatus || '').toLowerCase();
      return {
        ...tree,
        health: latestHealth || tree.health,
        heightMeters: latest?.height ?? tree.heightMeters,
      };
    }),
    [adoptedTrees, growthByTree],
  );

  const growthSeries = useMemo(() => {
    const points = adoptedTrees
      .flatMap((tree) => (growthByTree[tree.id] || []).map((update) => ({
        date: update.date,
        height: Number(update.height),
      })))
      .filter((point) => point.date && Number.isFinite(point.height))
      .sort((left, right) => String(left.date).localeCompare(String(right.date)));

    return points.map((point) => ({
      month: new Date(point.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      height: point.height,
    }));
  }, [adoptedTrees, growthByTree]);

  const impactSeries = useMemo(
    () => (totalCarbonKg > 0 ? [{ month: 'Current estimate', carbon: Math.round(totalCarbonKg) }] : []),
    [totalCarbonKg],
  );

  const activityFeed = useMemo(
    () => adoptions.slice(0, 3).map((record) => {
      const tree = normalizeTree(record.tree);
      return {
        id: record.id || record.certificateId || tree.id,
        title: `Adopted ${tree.speciesName}`,
        detail: [tree.treeCode, tree.location].filter(Boolean).join(' · ') || 'Adoption recorded',
        time: relativeTime(record.adoptedAt || record.createdAt),
        type: 'success',
      };
    }),
    [adoptions],
  );

  const pendingActions = adoptedTrees
    .filter((tree) => !tree.monitoringZoneId)
    .map((tree) => ({
      id: tree.id,
      title: 'Monitoring zone not linked',
      status: 'pending',
      label: 'Pending',
      meta: `${tree.treeCode} is not linked to a monitoring zone yet.`,
    }));

  const achievementBadges = [
    {
      name: 'Carbon Guardian',
      value: totalCarbonKg > 0 ? `${(totalCarbonKg / 1000).toFixed(2)} tCO₂e estimated` : 'No carbon estimates yet',
      icon: CheckCircle2,
    },
    { name: 'Forest Steward', value: `${treeCount} tree${treeCount === 1 ? '' : 's'} adopted`, icon: Trees },
    {
      name: 'Impact Tracker',
      value: survivalRate === null ? 'No health records yet' : `${survivalRate}% survival across health records`,
      icon: Award,
    },
    {
      name: 'Zone Monitoring',
      value: `${monitoredTrees} tree${monitoredTrees === 1 ? '' : 's'} linked to a monitoring zone`,
      icon: Target,
    },
  ];

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading your portfolio..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <DataErrorState
          error={loadError}
          resource="your dashboard"
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="py-10">
        <EmptyState
          icon={Trees}
          title="Sign in required"
          description="Sign in to view your portfolio dashboard."
          actionLabel="Sign in"
          onAction={() => { window.location.href = '/login'; }}
        />
      </div>
    );
  }

  if (currentUser.role !== 'adopter') {
    return (
      <div className="py-10">
        <EmptyState
          icon={Trees}
          title="Portfolio dashboard"
          description="This dashboard shows adopter portfolios. Open the dashboard for your role to manage your organization's work."
          actionLabel="Open role dashboard"
          onAction={() => { window.location.href = ROLE_DASHBOARDS[currentUser.role] || '/trees'; }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Dashboard</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">
            {greeting}, {currentUser.name?.split(' ')[0] || 'Friend'} 🌱
          </h1>
          <p className="mt-2 text-base text-charcoal-600">Here&apos;s your environmental impact so far.</p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-forest-200 bg-white px-4 py-2 shadow-subtle">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          <span className="text-sm font-medium text-charcoal-700">Live portfolio data</span>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card variant="hover" className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Trees Adopted</p>
              <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{treeCount}</p>
            </div>
            <div className="rounded-2xl bg-emerald-100 p-2 text-emerald-700">
              <Trees className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
            <TrendingUp className="h-4 w-4" />
            {treeCount === 0 ? 'No adoptions yet' : `${monitoredTrees} of ${treeCount} linked to monitoring`}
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
            {survivalRate === null ? 'No health records yet' : `${survivalRate}% of recorded health checks`}
          </div>
        </Card>

        <Card variant="hover" className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Estimated CO₂e</p>
              <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{totalCarbonKg.toFixed(0)} kg</p>
            </div>
            <div className="rounded-2xl bg-amber-100 p-2 text-amber-700">
              <Leaf className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-amber-700">
            <Zap className="h-4 w-4" />
            {totalCarbonKg > 0 ? `${(totalCarbonKg / 1000).toFixed(2)} tCO₂e estimated` : 'No carbon estimates yet'}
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
            {treeCount === 0 ? 'No points yet' : `${adoptionPoints} pts from adopted trees`}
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

          {myTrees.length === 0 ? (
            <EmptyState
              icon={Trees}
              title="No adopted trees yet"
              description="Browse the tree inventory to start your restoration portfolio."
              actionLabel="Browse trees"
              onAction={() => { window.location.href = '/trees'; }}
            />
          ) : (
            <div className="space-y-3">
              {myTrees.map((tree) => (
                <Link
                  key={tree.id}
                  to={`/my-trees/${tree.id}`}
                  className="flex flex-col gap-3 rounded-2xl border border-warm-200 bg-warm-50 p-3 hover:bg-warm-100/80 transition-all md:flex-row md:items-center md:justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={FALLBACK_TREE_IMAGE}
                      alt={tree.speciesName}
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest-700">{tree.treeCode}</p>
                      <p className="mt-1 text-base font-bold text-charcoal-900 group-hover:text-forest-800 transition-colors">{tree.speciesName}</p>
                      <p className="text-sm text-charcoal-600">{tree.location || 'Location not recorded'}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 md:min-w-[180px]">
                    <div className="text-left md:text-right">
                      <p className="text-xs text-charcoal-500">Growth</p>
                      <p className="text-base font-extrabold text-charcoal-900">{tree.heightMeters != null ? `${tree.heightMeters} m` : 'Not recorded'}</p>
                    </div>
                    <StatusBadge
                      status={tree.health || 'pending'}
                      size="sm"
                      label={tree.health === 'healthy' ? 'Healthy' : tree.health ? 'Monitoring' : 'No field update'}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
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
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              {growthSeries.length} recorded
            </span>
          </div>

          <div className="h-64 w-full">
            {growthSeries.length === 0 ? (
              <EmptyTrend message="Record a growth update on an adopted tree to see its height trend here." />
            ) : (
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
            )}
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Environmental impact chart</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Carbon estimate</h2>
            </div>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Estimated</span>
          </div>

          <div className="h-64 w-full">
            {impactSeries.length === 0 ? (
              <EmptyTrend message="No carbon estimates are recorded for your adopted trees yet." />
            ) : (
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
            )}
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

          {activityFeed.length === 0 ? (
            <EmptyState
              icon={Clock3}
              title="No activity yet"
              description="Your adoption and growth records will appear here."
            />
          ) : (
            <div className="space-y-4">
              {activityFeed.map((item) => (
                <div key={item.id} className="flex gap-3 rounded-2xl border border-warm-200 bg-warm-50 p-3">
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
          )}
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Upcoming actions</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Priority tasks</h2>
            </div>
            <Leaf className="h-5 w-5 text-forest-700" />
          </div>

          {pendingActions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-warm-300 bg-warm-50/60 p-4 text-sm text-charcoal-600">
              No pending actions. Every adopted tree is linked to a monitoring zone.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingActions.map((action) => (
                <div key={action.id} className="rounded-2xl border border-warm-200 bg-white p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-bold text-charcoal-900">{action.title}</p>
                    <StatusBadge status={action.status} size="sm" label={action.label} />
                  </div>
                  <p className="mt-2 text-sm text-charcoal-600">{action.meta}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
};

export default DashboardPage;
