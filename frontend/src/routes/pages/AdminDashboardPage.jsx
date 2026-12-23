import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Activity,
  Building2,
  Cpu,
  Heart,
  Leaf,
  Radio,
  RefreshCw,
  ShieldCheck,
  Trees,
  Users,
} from 'lucide-react';
import { adminService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/feedback/Loading';
import { DataErrorState } from '@/components/feedback/DataState';
import { ROUTES } from '@/routes/routes.config';
import { formatDateTime, titleCase } from '@/utils/format';

const KpiCard = ({ label, value, detail, icon: Icon, to }) => {
  const content = (
    <Card className="h-full p-5 transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal-500">{label}</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-charcoal-900">{value}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-charcoal-600">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-charcoal-600">{detail}</p>
    </Card>
  );
  return to ? <Link to={to} className="block h-full">{content}</Link> : content;
};

const StatusRow = ({ label, value, total, tone }) => {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-charcoal-700">{label}</span>
        <span className="text-charcoal-600">{value}</span>
      </div>
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
        role="img"
        aria-label={`${label}: ${value} of ${total} devices`}
      >
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
};

const QuickLink = ({ to, label, description, icon: Icon }) => (
  <Link
    to={to}
    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
  >
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-charcoal-600">
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0">
      <p className="text-sm font-bold text-charcoal-900">{label}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-charcoal-500">{description}</p>
    </div>
  </Link>
);

export const AdminDashboardPage = () => {
  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: adminService.getOverview,
    staleTime: 15000,
  });

  if (overviewQuery.isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading platform overview..." className="py-24" />;
  }
  if (overviewQuery.isError) {
    return (
      <DataErrorState
        error={overviewQuery.error}
        resource="platform overview"
        onRetry={() => overviewQuery.refetch()}
      />
    );
  }

  const counts = overviewQuery.data?.counts || {};
  const trees = counts.trees || { total: 0, available: 0, adopted: 0 };
  const adoptions = counts.adoptions || { total: 0, active: 0 };
  const organizations = counts.organizations || { total: 0, ngo: 0, government: 0 };
  const devices = counts.devices || { total: 0, online: 0, stale: 0, offline: 0, noData: 0 };
  const recentActivity = overviewQuery.data?.recentActivity || [];
  const adoptionRate = trees.total > 0 ? Math.round((trees.adopted / trees.total) * 100) : 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Platform overview</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900">Admin dashboard</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">
            Live registry, adoption, organization, and monitoring counts from Firestore. No demo values are shown.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
          <p className="text-xs text-charcoal-500">
            Updated {formatDateTime(overviewQuery.data?.generatedAt)}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => overviewQuery.refetch()}
            isLoading={overviewQuery.isFetching}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </header>

      <section aria-label="Platform totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Registered users"
          value={counts.users ?? 0}
          detail="Firebase-linked profiles in the platform"
          icon={Users}
          to={ROUTES.ADMIN_USERS}
        />
        <KpiCard
          label="Trees in registry"
          value={trees.total}
          detail={`${trees.available} available · ${trees.adopted} adopted`}
          icon={Trees}
          to={ROUTES.ADMIN_TREES}
        />
        <KpiCard
          label="Active adoptions"
          value={adoptions.active}
          detail={`${adoptions.total} adoption records retained in history`}
          icon={Heart}
          to={ROUTES.ADMIN_ADOPTIONS}
        />
        <KpiCard
          label="NGO organizations"
          value={organizations.ngo}
          detail={`${organizations.government} government · ${organizations.total} organizations total`}
          icon={Building2}
          to={ROUTES.ADMIN_NGOS}
        />
        <KpiCard
          label="Monitoring zones"
          value={counts.zones ?? 0}
          detail="Shared sensor zones across all organizations"
          icon={Radio}
          to={ROUTES.ADMIN_MONITORING_ZONES}
        />
        <KpiCard
          label="Devices online"
          value={devices.online}
          detail={`${devices.offline} offline · ${devices.stale} stale · ${devices.noData} without data`}
          icon={Cpu}
          to={ROUTES.ADMIN_SENSORS}
        />
        <KpiCard
          label="Tree adoption rate"
          value={`${adoptionRate}%`}
          detail={`${trees.adopted} of ${trees.total} registry trees adopted`}
          icon={Leaf}
          to={ROUTES.ADMIN_ADOPTIONS}
        />
        <KpiCard
          label="Government accounts"
          value={organizations.government}
          detail="Government organizations in the registry"
          icon={ShieldCheck}
          to={ROUTES.ADMIN_GOVERNMENT}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Hardware status</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">ESP32 fleet</h2>
            </div>
            <Link to={ROUTES.ADMIN_SENSORS} className="text-xs font-bold text-forest-700 hover:text-forest-900">
              Open sensors
            </Link>
          </div>
          <p className="mt-2 text-sm text-charcoal-600">
            Device status is computed from the last telemetry timestamp and each zone's expected reporting interval.
          </p>
          <div className="mt-5 space-y-4">
            <StatusRow label="Online" value={devices.online} total={devices.total} tone="bg-emerald-500" />
            <StatusRow label="Stale" value={devices.stale} total={devices.total} tone="bg-amber-500" />
            <StatusRow label="Offline" value={devices.offline} total={devices.total} tone="bg-rose-500" />
            <StatusRow label="No data" value={devices.noData} total={devices.total} tone="bg-slate-400" />
          </div>
          {devices.total === 0 && (
            <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-charcoal-600">
              No ESP32 devices are registered yet.
            </p>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Audit trail</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Recent activity</h2>
            </div>
            <Activity className="h-5 w-5 text-charcoal-400" />
          </div>
          {overviewQuery.data?.activityUnavailable ? (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Recent activity could not be loaded from the audit log.
            </p>
          ) : recentActivity.length === 0 ? (
            <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-charcoal-600">
              No administrative activity has been recorded yet.
            </p>
          ) : (
            <ol className="mt-4 space-y-3">
              {recentActivity.map((entry) => (
                <li key={entry.id} className="flex gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${entry.result === 'FAILURE' ? 'bg-rose-500' : 'bg-emerald-500'}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-charcoal-800">{titleCase(entry.action)}</p>
                    <p className="mt-0.5 text-xs text-charcoal-500">
                      {entry.actorRole || 'System'}
                      {entry.resourceType ? ` · ${entry.resourceType}` : ''}
                      {entry.role ? ` → ${entry.role}` : ''}
                      {entry.result === 'FAILURE' ? ' · failed' : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-charcoal-400">{formatDateTime(entry.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </section>

      <section aria-label="Administration shortcuts" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <QuickLink to={ROUTES.ADMIN_TREES} label="Tree registry" description="Create, review, edit, and retire records" icon={Trees} />
        <QuickLink to={ROUTES.ADMIN_ADOPTIONS} label="Adoptions" description="Preserved adoption history with adopters" icon={Heart} />
        <QuickLink to={ROUTES.ADMIN_MONITORING_ZONES} label="Monitoring zones" description="Zones, tree membership, and device assignment" icon={Radio} />
        <QuickLink to={ROUTES.ADMIN_REPORTS} label="Reports" description="Filtered CSV exports from live data" icon={Activity} />
      </section>
    </div>
  );
};

export default AdminDashboardPage;
