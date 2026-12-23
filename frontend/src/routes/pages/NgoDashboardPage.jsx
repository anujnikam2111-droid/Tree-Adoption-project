import { useEffect, useMemo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Activity, Building2, Cpu, Layers, Plus, Sprout, Trees, Wifi, WifiOff } from 'lucide-react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { authService, deviceService, monitoringZoneService, organizationService, treeService } from '@/services';

const Stat = ({ icon: Icon, label, value, tone = 'forest' }) => (
  <Card className="p-5">
    <Icon className={`h-5 w-5 ${tone === 'amber' ? 'text-amber-700' : tone === 'rose' ? 'text-rose-700' : 'text-forest-700'}`} />
    <p className="mt-4 text-sm text-charcoal-600">{label}</p>
    <p className="mt-1 text-3xl font-extrabold text-charcoal-900">{value}</p>
  </Card>
);

const OrganizationOnboarding = ({ linkedOrganizationId, onRetry }) => (
  <div className="py-12">
    <EmptyState
      icon={Building2}
      title={linkedOrganizationId ? 'Organization profile unavailable' : 'Organization profile required'}
      description={linkedOrganizationId
        ? 'Your account is linked to an organization, but its profile could not be found. Ask a GreenRoots administrator to restore the organization profile, then check again.'
        : 'Your account is not linked to an NGO organization yet. Ask a GreenRoots administrator to assign your account to your organization, then check again.'}
      actionLabel="Check again"
      onAction={onRetry}
    />
  </div>
);

const RESOURCE_LABELS = ['tree registry', 'monitoring zones', 'device fleet'];

export const NgoDashboardPage = () => {
  const navigate = useNavigate();
  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getCurrentUser,
    // RoleRoute already resolves the profile before rendering this page; reuse that cache
    // instead of issuing another /auth/me request on every dashboard mount.
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const organizationId = profileQuery.data?.organizationId || null;

  const organizationQuery = useQuery({
    queryKey: ['ngo-organization', organizationId],
    queryFn: () => organizationService.getOrganization(organizationId),
    enabled: Boolean(organizationId),
    retry: (failureCount, error) => error?.status !== 404 && failureCount < 2,
  });
  const organizationReady = organizationQuery.isSuccess && Boolean(organizationQuery.data);

  // Listing endpoints are scoped server-side by the authenticated user's organization.
  // Keys include the organization so a role or account switch never reuses another NGO's data.
  const queries = useQueries({
    queries: [
      { queryKey: ['ngo-trees', organizationId], queryFn: () => treeService.listTrees({ limit: 100, organizationId }), enabled: organizationReady },
      { queryKey: ['ngo-zones', organizationId], queryFn: () => monitoringZoneService.getZones(), enabled: organizationReady },
      { queryKey: ['ngo-devices', organizationId], queryFn: () => deviceService.listDevices(), enabled: organizationReady },
    ],
  });
  const [treesQuery, zonesQuery, devicesQuery] = queries;
  const failures = queries
    .map((query, index) => ({ query, resource: RESOURCE_LABELS[index] }))
    .filter(({ query }) => query.isError);
  const firstFailure = failures[0] || null;
  const failureSignature = firstFailure
    ? `${firstFailure.resource}:${firstFailure.query.error?.status ?? ''}:${firstFailure.query.error?.code ?? ''}:${firstFailure.query.error?.requestId ?? ''}`
    : '';
  const trees = treesQuery.data?.trees || [];
  const zones = zonesQuery.data || [];
  const devices = devicesQuery.data || [];
  const counts = useMemo(() => ({
    available: trees.filter((tree) => tree.adoptionStatus === 'available').length,
    adopted: trees.filter((tree) => tree.adoptionStatus === 'adopted').length,
    online: devices.filter((device) => device.computedStatus === 'ONLINE' || device.computedStatus === 'online').length,
    stale: devices.filter((device) => device.computedStatus === 'STALE' || device.computedStatus === 'stale').length,
    offline: devices.filter((device) => ['OFFLINE', 'offline'].includes(device.computedStatus)).length,
  }), [trees, devices]);

  useEffect(() => {
    if (!failureSignature) return;
    const error = firstFailure.query.error;
    // Diagnostics only: no tokens, credentials, or request payloads are logged.
    console.error('[ngo-dashboard] data load failed', {
      resource: firstFailure.resource,
      status: error?.status ?? null,
      code: error?.code ?? null,
      requestId: error?.requestId ?? null,
    });
  }, [failureSignature]);

  const retryFailedRequests = () => failures.forEach(({ query }) => query.refetch());
  const retryOrganization = () => {
    profileQuery.refetch();
    if (organizationId) organizationQuery.refetch();
  };

  if (!profileQuery.data) return <Navigate to="/login" replace />;
  if (!organizationId) {
    // Platform admins pass the NGO route guard as superusers but have no organization scope.
    if (String(profileQuery.data?.role || '').toLowerCase() === 'admin') {
      return (
        <div className="py-12">
          <EmptyState
            icon={Building2}
            title="NGO workspace"
            description="This workspace is scoped to an NGO organization. Use the admin console to manage organizations, trees, and devices across all NGOs."
            actionLabel="Open admin console"
            onAction={() => navigate('/admin')}
          />
        </div>
      );
    }
    return <OrganizationOnboarding onRetry={retryOrganization} />;
  }
  if (organizationQuery.isLoading) return <Loading variant="pulse-tree" size="lg" text="Loading organization profile..." className="py-24" />;
  if (organizationQuery.isError) {
    if (organizationQuery.error?.isNotFound) return <OrganizationOnboarding linkedOrganizationId={organizationId} onRetry={retryOrganization} />;
    return <DataErrorState error={organizationQuery.error} resource="your organization profile" onRetry={() => organizationQuery.refetch()} />;
  }
  if (queries.some((query) => query.isLoading)) {
    return <Loading variant="pulse-tree" size="lg" text="Loading NGO operations..." className="py-24" />;
  }
  if (firstFailure) {
    const failedResources = failures.map(({ resource }) => resource).join(' and ');
    return <DataErrorState error={firstFailure.query.error} resource={failedResources} onRetry={retryFailedRequests} />;
  }

  const organizationName = organizationQuery.data?.name;
  const hasNoOperations = trees.length === 0 && zones.length === 0 && devices.length === 0;

  return (
    <div className="space-y-8 py-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">{organizationName || 'NGO operations'}</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900">Restoration control center</h1><p className="mt-2 max-w-2xl text-charcoal-600">Manage your tree registry, monitoring zones, and ESP32 fleet from one operational workspace.</p></div>
        <Link to="/ngo/trees/new"><Button leftIcon={<Plus className="h-4 w-4" />}>Create tree</Button></Link>
      </header>
      {hasNoOperations ? (
        <EmptyState
          icon={Sprout}
          title="No operations yet"
          description="Your organization has no trees, monitoring zones, or devices registered. Start by adding your first tree, then create a monitoring zone and assign a device."
          actionLabel="Create tree"
          onAction={() => navigate('/ngo/trees/new')}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Stat icon={Trees} label="Total trees" value={trees.length} />
            <Stat icon={Trees} label="Available trees" value={counts.available} />
            <Stat icon={Activity} label="Adopted trees" value={counts.adopted} />
            <Stat icon={Layers} label="Monitoring zones" value={zones.length} />
            <Stat icon={Cpu} label="Online devices" value={counts.online} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat icon={Wifi} label="Online devices" value={counts.online} />
            <Stat icon={Activity} label="Stale devices" value={counts.stale} tone="amber" />
            <Stat icon={WifiOff} label="Offline devices" value={counts.offline} tone="rose" />
          </div>
          <section>
            <div className="mb-4 flex items-center justify-between"><div><h2 className="text-xl font-extrabold">Recent monitoring activity</h2><p className="mt-1 text-sm text-charcoal-600">Latest telemetry and station status across your zones.</p></div><Link to="/ngo/monitoring-zones" className="text-sm font-bold text-forest-700">Open operations <span aria-hidden="true">→</span></Link></div>
            {zones.length === 0 ? <Card className="p-6"><p className="text-sm text-charcoal-600">No monitoring zones have been created yet.</p><Link to="/ngo/monitoring-zones" className="mt-3 inline-block text-sm font-bold text-forest-700">Create a zone</Link></Card> : <div className="grid gap-4 md:grid-cols-2">{zones.slice(0, 4).map((zone) => <Card key={zone._id} className="p-5"><div className="flex items-center justify-between"><div><p className="font-mono text-xs text-charcoal-500">{zone.zoneCode}</p><h3 className="mt-1 font-extrabold">{zone.name}</h3></div><StatusBadge status={(zone.status || 'NO_DEVICE').toLowerCase()} label={zone.status || 'NO_DEVICE'} size="sm" /></div><div className="mt-4 grid grid-cols-2 gap-3 text-sm"><p><span className="text-charcoal-500">Trees</span><br />{zone.treeCount || 0}</p><p><span className="text-charcoal-500">Device</span><br />{zone.deviceId || 'Unassigned'}</p></div><Link to={`/ngo/monitoring-zones/${zone._id}`} className="mt-4 inline-block text-sm font-bold text-forest-700">View zone <span aria-hidden="true">→</span></Link></Card>)}</div>}
          </section>
        </>
      )}
    </div>
  );
};

export default NgoDashboardPage;
