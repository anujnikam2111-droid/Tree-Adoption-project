import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CircleHelp,
  Download,
  Leaf,
  LockKeyhole,
  MapPin,
  Ruler,
  Trees,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { adoptionService, authService, monitoringService, treeService } from '@/services';

const healthStyles = {
  healthy: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  moderate_stress: 'border-amber-200 bg-amber-50 text-amber-800',
  monitoring: 'border-sky-200 bg-sky-50 text-sky-800',
  diseased: 'border-red-200 bg-red-50 text-red-800',
};

const healthLabels = {
  healthy: 'Healthy',
  moderate_stress: 'Needs care',
  monitoring: 'Monitoring',
  diseased: 'Diseased',
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
};

const formatTonnes = (carbonKg) => `${(carbonKg / 1000).toFixed(2)} tCO₂e`;

const adoptionTreeId = (adoption) => (
  adoption.tree?._id || adoption.tree?.id || adoption.treeId || adoption.id || null
);

const csvCell = (value) => {
  const text = String(value ?? '');
  const guarded = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${guarded.replace(/"/g, '""')}"`;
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

export const EsgPortfolioPage = () => {
  const navigate = useNavigate();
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
        if (!active) return;
        setCurrentUser(user);
        if (!user) {
          setAdoptions([]);
          setGrowthByTree({});
          return;
        }

        const records = await adoptionService.getAdoptions();
        if (!active) return;
        setAdoptions(records);
        setIsLoading(false);

        const treeIds = [...new Set(records.map(adoptionTreeId).filter(Boolean))];
        Promise.all(
          treeIds.map((treeId) => monitoringService
            .getTreeGrowthUpdates(treeId)
            .then((updates) => [treeId, updates])
            .catch(() => [treeId, []])),
        ).then((pairs) => {
          if (active) setGrowthByTree(Object.fromEntries(pairs));
        });
      })
      .catch((error) => {
        if (active) {
          setLoadError(error);
          setAdoptions([]);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const rows = useMemo(
    () => adoptions.map((adoption) => {
      const tree = treeService.toFrontendTree(adoption.tree || {});
      const treeId = adoptionTreeId(adoption);
      const latest = (growthByTree[treeId] || [])[0] || null;
      const health = String(latest?.healthStatus || tree.health || '').toLowerCase();

      return {
        id: adoption.id || adoption._id || treeId,
        treeCode: tree.treeCode || treeId || 'Unrecorded tree',
        speciesName: tree.speciesName || 'Unspecified species',
        zoneId: tree.monitoringZoneId,
        adoptedAt: adoption.adoptedAt || null,
        height: Number(latest?.height) || 0,
        dbh: Number(latest?.dbh) || 0,
        measuredAt: latest?.date || null,
        health: health || null,
        carbonKg: Number(tree.currentMetrics?.carbonSequesteredKg) || 0,
      };
    }),
    [adoptions, growthByTree],
  );

  const estimatedCarbonKg = rows.reduce((total, row) => total + row.carbonKg, 0);
  const measuredTrees = rows.filter((row) => row.measuredAt).length;
  const monitoringZones = new Set(rows.map((row) => row.zoneId).filter(Boolean)).size;

  const exportCsv = () => {
    const header = [
      'Tree code',
      'Species',
      'Monitoring zone',
      'Adopted on',
      'Latest measurement date',
      'Height (m)',
      'DBH (cm)',
      'Health',
      'Estimated tCO2e',
    ];
    const lines = rows.map((row) => [
      row.treeCode,
      row.speciesName,
      row.zoneId || '',
      row.adoptedAt ? formatDate(row.adoptedAt) : '',
      row.measuredAt ? formatDate(row.measuredAt) : '',
      row.height || '',
      row.dbh || '',
      healthLabels[row.health] || 'Not recorded',
      (row.carbonKg / 1000).toFixed(4),
    ]);
    const csv = [header, ...lines].map((cells) => cells.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `greenroots-esg-portfolio-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading ESG portfolio..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <DataErrorState error={loadError} resource="ESG portfolio" onRetry={() => setReloadKey((key) => key + 1)} />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="py-10">
        <EmptyState
          icon={LockKeyhole}
          title="Sign in required"
          description="Sign in to view the adoption records linked to your account."
          actionLabel="Sign in"
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Corporate sustainability</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">ESG Portfolio</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">
            A portfolio ledger built from the tree adoptions and field measurements recorded for your account.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-forest-200 bg-white px-4 py-2 shadow-subtle">
          <Building2 className="h-4 w-4 text-forest-700" />
          <span className="text-sm font-medium text-charcoal-700">Recorded data only</span>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Adopted trees"
          value={rows.length}
          detail={rows.length ? 'Linked to your account' : 'No adoptions recorded yet'}
          icon={Trees}
          tone="bg-emerald-100 text-emerald-700"
        />
        <StatCard
          label="Estimated CO₂e"
          value={formatTonnes(estimatedCarbonKg)}
          detail={estimatedCarbonKg > 0 ? 'Sum of stored tree estimates' : 'No stored carbon estimates yet'}
          icon={Leaf}
          tone="bg-amber-100 text-amber-700"
        />
        <StatCard
          label="Field-measured trees"
          value={measuredTrees}
          detail={measuredTrees ? 'Have at least one growth update' : 'No growth updates recorded'}
          icon={Ruler}
          tone="bg-sky-100 text-sky-700"
        />
        <StatCard
          label="Monitoring zones"
          value={monitoringZones}
          detail={monitoringZones ? 'Distinct zones across the portfolio' : 'No monitoring zone links yet'}
          icon={MapPin}
          tone="bg-charcoal-100 text-charcoal-700"
        />
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Disclosure supporting detail</p>
            <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Portfolio ledger</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={exportCsv}
            disabled={!rows.length}
          >
            Export CSV
          </Button>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={Trees}
            title="No adoptions in this portfolio"
            description="Adopt a tree to build an ESG ledger from recorded adoptions and field measurements."
            actionLabel="Browse trees"
            onAction={() => navigate('/trees')}
          />
        ) : (
          <Card variant="elevated" padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="border-b border-warm-200 bg-warm-50/80">
                  <tr className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">
                    <th className="px-5 py-3">Tree</th>
                    <th className="px-5 py-3">Species</th>
                    <th className="px-5 py-3">Monitoring zone</th>
                    <th className="px-5 py-3">Adopted</th>
                    <th className="px-5 py-3">Latest measurement</th>
                    <th className="px-5 py-3">Health</th>
                    <th className="px-5 py-3 text-right">Estimated CO₂e</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-warm-200">
                  {rows.map((row) => (
                    <tr key={row.id} className="text-charcoal-700">
                      <td className="px-5 py-4 font-semibold text-charcoal-900">{row.treeCode}</td>
                      <td className="px-5 py-4">{row.speciesName}</td>
                      <td className="px-5 py-4">{row.zoneId || <span className="text-charcoal-400">Not linked</span>}</td>
                      <td className="px-5 py-4">{formatDate(row.adoptedAt)}</td>
                      <td className="px-5 py-4">
                        {row.measuredAt ? (
                          <span className="flex flex-col">
                            <span className="font-medium text-charcoal-900">
                              {row.height ? `${row.height} m` : 'Height not recorded'}
                              {row.dbh ? ` · ${row.dbh} cm DBH` : ''}
                            </span>
                            <span className="text-xs text-charcoal-500">{formatDate(row.measuredAt)}</span>
                          </span>
                        ) : (
                          <span className="text-charcoal-400">No growth update</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${healthStyles[row.health] || 'border-warm-200 bg-warm-50 text-charcoal-600'}`}>
                          {healthLabels[row.health] || 'Not recorded'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right font-semibold text-charcoal-900">{formatTonnes(row.carbonKg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Scope accounting</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Scope 1, 2, and 3 emissions</h2>
            </div>
            <CircleHelp className="h-5 w-5 shrink-0 text-charcoal-400" />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-600">
            GreenRoots stores tree adoptions and field measurements. It does not hold emission-source inventories or allocation records, so Scope 1, 2, and 3 figures cannot be calculated here.
          </p>
          <div className="mt-5 space-y-2">
            {['Scope 1 — direct emissions', 'Scope 2 — purchased energy', 'Scope 3 — value chain'].map((label) => (
              <div key={label} className="flex items-center justify-between gap-3 rounded-xl border border-warm-200 bg-warm-50 px-3.5 py-3">
                <span className="text-sm font-medium text-charcoal-700">{label}</span>
                <span className="rounded-full border border-warm-300 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-charcoal-500">
                  No emission data
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Reporting boundary</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">What this ledger contains</h2>
            </div>
            <Leaf className="h-5 w-5 shrink-0 text-forest-700" />
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-800">Included</p>
              <ul className="mt-2 space-y-1.5 text-sm text-charcoal-700">
                <li>Tree adoption records</li>
                <li>Species and monitoring zone links</li>
                <li>Field growth measurements</li>
                <li>Stored carbon estimates</li>
              </ul>
            </div>
            <div className="rounded-xl border border-warm-300 bg-warm-50 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Not included</p>
              <ul className="mt-2 space-y-1.5 text-sm text-charcoal-700">
                <li>Emission-source inventories</li>
                <li>Department or employee allocation</li>
                <li>Verified or issued carbon credits</li>
                <li>Registry retirement records</li>
              </ul>
            </div>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-charcoal-500">
            Figures are derived only from records stored in GreenRoots. A missing measurement is shown as not recorded, never filled with an estimate.
          </p>
        </Card>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-warm-200 bg-white p-5 text-sm text-charcoal-600 shadow-subtle md:flex-row md:items-center md:justify-between">
        <p>
          <strong className="text-charcoal-900">Verified CO₂e and credits:</strong> none recorded for this portfolio. Estimates never become credits automatically.
        </p>
        <p className="flex items-center gap-2 text-xs text-charcoal-500">
          <CircleHelp className="h-4 w-4" /> Export contains only the ledger rows shown above.
        </p>
      </section>
    </div>
  );
};

export default EsgPortfolioPage;
