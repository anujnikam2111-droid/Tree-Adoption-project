import { Navigate, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { authService } from '@/services';
import { Loading } from '@/components/feedback/Loading';
import { DataErrorState } from '@/components/feedback/DataState';

export const RoleRoute = ({ roles, loginPath = '/login', deniedPath = '/dashboard' }) => {
  const query = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getCurrentUser,
    // Retry only transport failures (e.g. a restart), never real auth rejections.
    retry: (failureCount, error) => error?.status === 0 && failureCount < 2,
    // Never treat a cached signed-out profile as authoritative on remount.
    staleTime: 0,
  });
  if (query.isLoading) return <Loading variant="pulse-tree" size="lg" text="Checking access..." className="py-24" />;
  if (query.isError && !query.data) {
    // Only an actual auth rejection means signed out. Other failures must not bounce
    // between the protected page and the login page.
    return query.error?.isUnauthorized
      ? <Navigate to={loginPath} replace />
      : (
        <div>
          <DataErrorState error={query.error} resource="your session" onRetry={() => query.refetch()} />
          {import.meta.env.DEV && query.error && (
            <p className="pb-12 text-center text-xs text-charcoal-500">
              Session check failed: {query.error.code || 'ERROR'} — {query.error.message}
            </p>
          )}
        </div>
      );
  }
  if (!query.data) return <Navigate to={loginPath} replace />;
  const role = String(query.data.role || '').toUpperCase();
  const isAdmin = role === 'ADMIN';
  return isAdmin || roles.includes(role)
    ? <Outlet />
    : <Navigate to={deniedPath} replace />;
};
