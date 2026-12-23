import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CircleHelp,
  FileCheck2,
  Leaf,
  LockKeyhole,
  Ruler,
  Send,
  TreePine,
  WalletCards,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { adoptionService, authService, treeService } from '@/services';

const lifecycle = [
  { label: 'Tree Monitoring', icon: TreePine, state: 'active' },
  { label: 'Measurement', icon: Ruler, state: 'active' },
  { label: 'Carbon Estimation', icon: Leaf, state: 'estimate' },
  { label: 'Reporting', icon: FileCheck2, state: 'pending' },
  { label: 'Verification', icon: LockKeyhole, state: 'pending' },
  { label: 'Potential Credit Eligibility', icon: CircleHelp, state: 'potential' },
  { label: 'Issuance', icon: WalletCards, state: 'pending' },
];

const formatTonnes = (value) => `${(Number.isFinite(value) ? value : 0).toFixed(1)} tCO₂e`;

const CarbonInfoTooltip = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Explain carbon accounting distinctions"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="rounded-full p-1 text-charcoal-500 transition-colors hover:bg-warm-100 hover:text-forest-700"
      >
        <CircleHelp className="h-5 w-5" />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-20 w-80 rounded-2xl border border-warm-200 bg-white p-4 text-left shadow-modal">
          <p className="text-sm font-bold text-charcoal-900">Carbon accounting, clearly separated</p>
          <p className="mt-2 text-xs leading-relaxed text-charcoal-600">
            Estimated CO₂e is a modeled environmental impact figure. Potential Credits are only a possible future eligibility amount. Verified CO₂e has passed the verification workflow; Credits Issued and Credits Retired refer only to registry-backed units after issuance and retirement.
          </p>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value, detail, icon: Icon, tone }) => (
  <Card variant="hover" className="p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">{label}</p>
        <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{value}</p>
      </div>
      <div className={`rounded-2xl p-2 ${tone}`}><Icon className="h-5 w-5" /></div>
    </div>
    <p className="mt-4 text-sm text-charcoal-600">{detail}</p>
  </Card>
);

const normalizeTree = (tree = {}) => ({
  id: tree._id || tree.id || tree.treeCode,
  treeCode: tree.treeCode || tree._id || tree.id,
  speciesName: tree.speciesName || 'Unspecified species',
  monitoringZoneId: tree.activeMonitoringZoneId || tree.monitoringZoneId || null,
  carbonKg: Number(tree.currentMetrics?.carbonSequesteredKg) || 0,
});

export const CarbonPage = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [trees, setTrees] = useState([]);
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
        if (!active) return;
        setCurrentUser(user);
        if (!user) {
          setTrees([]);
          return;
        }
        const records = user.role === 'adopter'
          ? (await adoptionService.getAdoptions()).map((adoption) => adoption.tree).filter(Boolean)
          : await treeService.getTrees();
        if (active) setTrees(records);
      })
      .catch((error) => {
        if (active) {
          setLoadError(error);
          setTrees([]);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const rows = useMemo(() => trees.map(normalizeTree), [trees]);
  const estimatedKg = rows.reduce((total, tree) => total + tree.carbonKg, 0);
  const estimatedTonnes = estimatedKg / 1000;
  const treesWithEstimates = rows.filter((tree) => tree.carbonKg > 0).length;
  const monitoredTrees = rows.filter((tree) => tree.monitoringZoneId).length;

  const speciesGroups = useMemo(() => {
    const groups = new Map();
    rows.forEach((tree) => {
      const group = groups.get(tree.speciesName) || { name: tree.speciesName, trees: 0, monitored: 0, carbonKg: 0 };
      group.trees += 1;
      group.monitored += tree.monitoringZoneId ? 1 : 0;
      group.carbonKg += tree.carbonKg;
      groups.set(tree.speciesName, group);
    });
    return [...groups.values()].sort((left, right) => right.carbonKg - left.carbonKg);
  }, [rows]);

  const isAdopter = currentUser?.role === 'adopter';
  const scopeLabel = isAdopter ? 'your adopted trees' : 'the platform tree registry';

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading carbon estimates..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <DataErrorState error={loadError} resource="carbon data" onRetry={() => setReloadKey((key) => key + 1)} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Carbon intelligence</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Carbon Impact Dashboard</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">
            Carbon estimates recorded for {scopeLabel}. No values are generated when measurements are missing.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800">
          <CircleHelp className="h-4 w-4" /> Estimates and credits are separate
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Estimated CO₂e"
          value={formatTonnes(estimatedTonnes)}
          detail={treesWithEstimates > 0 ? `${treesWithEstimates} of ${rows.length} trees have a stored carbon estimate` : 'No stored carbon estimates yet'}
          icon={Leaf}
          tone="bg-amber-100 text-amber-700"
        />
        <StatCard
          label="Verified CO₂e"
          value={formatTonnes(0)}
          detail="No verification records in the platform yet"
          icon={Check}
          tone="bg-emerald-100 text-emerald-700"
        />
        <StatCard
          label="Potential Credits"
          value={formatTonnes(0)}
          detail="No registry eligibility records yet"
          icon={CircleHelp}
          tone="bg-sky-100 text-sky-700"
        />
        <StatCard
          label="Retired Credits"
          value={formatTonnes(0)}
          detail="No retired credits recorded"
          icon={Send}
          tone="bg-charcoal-100 text-charcoal-700"
        />
      </section>

      <section className="rounded-3xl border border-forest-200 bg-forest-950 p-5 text-white shadow-card md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-leaf-200">MRV lifecycle</p>
            <h2 className="mt-2 text-xl font-extrabold text-[#91b9a5]">From living tree to eligible unit</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-100">Each stage creates evidence for the next. An estimate can inform reporting, but only verified and registry-approved results can progress to issuance.</p>
          </div>
          <CarbonInfoTooltip />
        </div>
        <div className="mt-8 grid gap-3 md:grid-cols-4 xl:grid-cols-7">
          {lifecycle.map(({ label, icon: Icon, state }, index) => (
            <div key={label} className="relative flex items-center gap-3 md:block">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${state === 'active' ? 'border-leaf-300 bg-leaf-500 text-white' : state === 'estimate' ? 'border-amber-300 bg-amber-400 text-charcoal-950' : state === 'potential' ? 'border-sky-300 bg-sky-400 text-charcoal-950' : 'border-white/20 bg-white/10 text-white/70'}`}><Icon className="h-5 w-5" /></div>
              <p className="mt-2 max-w-[130px] text-xs font-semibold leading-snug text-white/90">{label}</p>
              {index < lifecycle.length - 1 && <ArrowRight className="absolute right-[-10px] top-4 hidden h-4 w-4 text-white/35 md:block" />}
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Species overview</p>
            <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Carbon by species</h2>
          </div>
          <p className="text-xs text-charcoal-600">{rows.length} tree{rows.length === 1 ? '' : 's'} · {monitoredTrees} linked to monitoring</p>
        </div>

        {speciesGroups.length === 0 ? (
          <EmptyState
            icon={Leaf}
            title="No tree records yet"
            description={isAdopter ? 'Adopt a tree to start tracking its carbon data.' : 'No trees are registered for this account yet.'}
            actionLabel={isAdopter ? 'Browse trees' : undefined}
            onAction={isAdopter ? () => { window.location.href = '/trees'; } : undefined}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {speciesGroups.map((group) => (
              <Card key={group.name} variant="elevated" className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-forest-700">Species</p>
                    <h3 className="mt-1 text-lg font-extrabold text-charcoal-900">{group.name}</h3>
                  </div>
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${group.carbonKg > 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                    {group.carbonKg > 0 ? 'Estimated' : 'No estimate'}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-y border-warm-200 py-4">
                  <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Trees</p><p className="mt-1 font-bold text-charcoal-900">{group.trees}</p></div>
                  <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Monitored</p><p className="mt-1 font-bold text-charcoal-900">{group.monitored}</p></div>
                  <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700">Estimated tCO₂e</p><p className="mt-1 font-bold text-charcoal-900">{formatTonnes(group.carbonKg / 1000)}</p></div>
                  <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Verified tCO₂e</p><p className="mt-1 font-bold text-charcoal-900">{formatTonnes(0)}</p></div>
                </div>
                <p className="mt-4 text-xs text-charcoal-500">
                  {group.carbonKg > 0 ? 'Derived from the stored carbon estimate on each tree record.' : 'No stored carbon estimate for these trees yet.'}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-warm-200 bg-white p-5 text-sm text-charcoal-600 shadow-subtle md:flex-row md:items-center md:justify-between">
        <p><strong className="text-charcoal-900">Credits retired:</strong> {formatTonnes(0)}. No retired credit records exist in the platform yet.</p>
        <p className="flex items-center gap-2 text-xs text-charcoal-500"><CircleHelp className="h-4 w-4" /> Estimates never become credits automatically.</p>
      </section>
    </div>
  );
};

export default CarbonPage;
