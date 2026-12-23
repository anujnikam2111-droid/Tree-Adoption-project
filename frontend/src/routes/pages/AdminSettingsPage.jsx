import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  Database,
  LogOut,
  RefreshCw,
  ServerCog,
  ShieldCheck,
  UserRound,
  XCircle,
} from 'lucide-react';
import { authService } from '@/services';
import { apiRequest } from '@/services/api/apiClient';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/feedback/Loading';
import { DataErrorState } from '@/components/feedback/DataState';
import { useToast } from '@/components/ui/Toast';
import { AdminPageHeader, AdminNotice, AdminScopeBadge } from '@/features/admin/AdminPageHeader';
import { ROUTES } from '@/routes/routes.config';
import { formatDateTime, titleCase } from '@/utils/format';

const fetchHealth = async () => {
  const response = await apiRequest('/system/health');
  return response.data;
};

const fetchReadiness = async () => {
  const response = await apiRequest('/system/ready');
  return response.data;
};

const DetailRow = ({ label, value }) => (
  <div className="grid grid-cols-[140px_1fr] gap-3 border-b border-slate-100 py-3 last:border-0 last:pb-0">
    <dt className="text-xs font-bold uppercase tracking-wide text-charcoal-500">{label}</dt>
    <dd className="break-words text-sm text-charcoal-800">{value || '—'}</dd>
  </div>
);

const StatusLine = ({ ok, label, detail }) => (
  <div className="flex items-start gap-3 py-3">
    {ok ? (
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
    ) : (
      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
    )}
    <div className="min-w-0">
      <p className="text-sm font-semibold text-charcoal-900">{label}</p>
      {detail && <p className="mt-0.5 text-xs leading-relaxed text-charcoal-500">{detail}</p>}
    </div>
  </div>
);

export const AdminSettingsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const accountQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getCurrentUser,
    retry: false,
    staleTime: 60000,
  });
  const healthQuery = useQuery({
    queryKey: ['system', 'health'],
    queryFn: fetchHealth,
    retry: false,
    staleTime: 15000,
    refetchInterval: 60000,
  });
  const readinessQuery = useQuery({
    queryKey: ['system', 'ready'],
    queryFn: fetchReadiness,
    retry: false,
    staleTime: 15000,
    refetchInterval: 60000,
  });

  const account = accountQuery.data;
  const readiness = readinessQuery.data;
  const database = readiness?.checks?.database;

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await authService.logout();
      queryClient.clear();
      navigate(ROUTES.ADMIN_LOGIN, { replace: true });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Sign out failed',
        message: error?.message || 'Unable to end the admin session. Try again.',
      });
      setIsSigningOut(false);
    }
  };

  if (accountQuery.isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading administrator account..." className="py-24" />;
  }
  if (accountQuery.isError) {
    return (
      <DataErrorState
        error={accountQuery.error}
        resource="administrator account"
        onRetry={() => accountQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Settings"
        title="Administrator settings"
        description="Review your administrative session and the platform services this console depends on. Server-side configuration is managed through deployment environment variables, not this page."
        badge={<AdminScopeBadge><ShieldCheck className="h-4 w-4" />Admin control</AdminScopeBadge>}
      />

      <AdminNotice tone="info">
        <span className="font-semibold">Read-only surface:</span> this build exposes no client-editable platform
        settings. Authentication, database access, and administrator provisioning are enforced by the API and
        are changed only through deployment configuration.
      </AdminNotice>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2 text-charcoal-900">
            <UserRound className="h-4 w-4 text-charcoal-500" />
            <h2 className="text-base font-bold">Signed-in account</h2>
          </div>
          <dl className="mt-4">
            <DetailRow label="Name" value={account?.displayName || account?.name} />
            <DetailRow label="Email" value={account?.email} />
            <DetailRow label="Role" value={titleCase(account?.role || 'ADMIN')} />
            <DetailRow label="Organization" value={account?.organizationId || 'No organization linked'} />
            <DetailRow label="Account status" value={account?.status || 'ACTIVE'} />
            <DetailRow label="User ID" value={account?.id} />
          </dl>
          <div className="mt-5 border-t border-slate-200 pt-4">
            <Button
              variant="danger"
              size="sm"
              onClick={handleSignOut}
              isLoading={isSigningOut}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              End admin session
            </Button>
            <p className="mt-3 text-xs leading-relaxed text-charcoal-500">
              Signing out revokes refresh tokens for this account and clears cached console data. Every admin API
              call is re-authorized against your current server-side role.
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-charcoal-900">
              <Activity className="h-4 w-4 text-charcoal-500" />
              <h2 className="text-base font-bold">Platform health</h2>
            </div>
            <Button
              variant="outline"
              size="xs"
              onClick={() => {
                healthQuery.refetch();
                readinessQuery.refetch();
              }}
              disabled={healthQuery.isFetching || readinessQuery.isFetching}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${healthQuery.isFetching || readinessQuery.isFetching ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {healthQuery.isError ? (
              <StatusLine ok={false} label="API service unreachable" detail={healthQuery.error?.message || 'The health check failed.'} />
            ) : healthQuery.isLoading ? (
              <div className="py-3 text-xs text-charcoal-500">Checking API service...</div>
            ) : (
              <StatusLine
                ok={healthQuery.data?.status === 'ok'}
                label={`API service ${healthQuery.data?.status === 'ok' ? 'operational' : 'reporting an unexpected status'}`}
                detail={`${healthQuery.data?.service || 'greenroots-backend'} · checked ${formatDateTime(healthQuery.data?.timestamp)}`}
              />
            )}

            {readinessQuery.isError ? (
              <StatusLine
                ok={false}
                label="Database readiness check failed"
                detail={readinessQuery.error?.message || 'The readiness check did not return a healthy state.'}
              />
            ) : readinessQuery.isLoading ? (
              <div className="py-3 text-xs text-charcoal-500">Checking database readiness...</div>
            ) : (
              <StatusLine
                ok={readiness?.status === 'ready' && Boolean(database?.connected)}
                label={`Firestore ${database?.connected ? 'connected' : 'not connected'}`}
                detail={`Readiness status: ${readiness?.status || 'unknown'} · checked ${formatDateTime(readiness?.timestamp)}`}
              />
            )}
          </div>

          {readinessQuery.isError && readinessQuery.error?.details && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-900">
              {typeof readinessQuery.error.details === 'string'
                ? readinessQuery.error.details
                : 'The API reported that the database is not ready. Verify Firebase Admin credentials in the backend environment.'}
            </div>
          )}

          <p className="mt-4 text-xs leading-relaxed text-charcoal-500">
            Health reflects only what the API reports. This page never substitutes a synthetic status when a
            check fails.
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-charcoal-900">
            <ServerCog className="h-4 w-4 text-charcoal-500" />
            <h2 className="text-base font-bold">Server-managed configuration</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-charcoal-700">
            <li className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="font-semibold text-charcoal-900">Administrator provisioning</span>
              <p className="mt-1 text-xs text-charcoal-500">
                The first administrator is granted through the server's <code className="font-mono">ADMIN_EMAILS</code>{' '}
                allowlist after verifying the Firebase email. Public registration can never self-assign ADMIN.
              </p>
            </li>
            <li className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="font-semibold text-charcoal-900">Authentication &amp; sessions</span>
              <p className="mt-1 text-xs text-charcoal-500">
                Firebase Authentication issues ID tokens; the API verifies them and resolves roles from Firestore
                user profiles on each request.
              </p>
            </li>
            <li className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="font-semibold text-charcoal-900">Sensors &amp; telemetry</span>
              <p className="mt-1 text-xs text-charcoal-500">
                ESP32 station credentials, reporting intervals, and sensor ranges are configured per device and per
                monitoring zone through the API, not from this settings page.
              </p>
            </li>
          </ul>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-charcoal-900">
            <Database className="h-4 w-4 text-charcoal-500" />
            <h2 className="text-base font-bold">Configuration checklist</h2>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            <StatusLine
              ok={Boolean(healthQuery.data?.status === 'ok')}
              label="Backend API responding"
              detail="Required for every admin operation and every console page."
            />
            <StatusLine
              ok={Boolean(database?.connected)}
              label="Firestore connection"
              detail="Required for user, tree, adoption, organization, zone, and telemetry records."
            />
            <StatusLine
              ok={healthQuery.data?.status === 'ok' && Boolean(database?.connected)}
              label="Console ready for administrative work"
              detail="Reflects the two checks above; it is not a substitute for signed-in end-to-end testing."
            />
          </div>
          {!healthQuery.isLoading && !database?.connected && !readinessQuery.isLoading && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              Administrative writes will fail while Firestore is unavailable. Verify the backend service account
              configuration with your deployment owner before making changes.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AdminSettingsPage;
