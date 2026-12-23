import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ShieldAlert,
  Menu,
  X,
  ExternalLink,
  LogOut,
  Loader2,
} from 'lucide-react';
import { authService } from '@/services';
import { useToast } from '@/components/ui/Toast';
import { ADMIN_NAV, ADMIN_NAV_GROUPS } from './components/nav.config';
import { ROUTES } from '@/routes/routes.config';
import { titleCase } from '@/utils/format';

const AdminLink = ({ path, label, icon: Icon, isActive, onClick }) => (
  <Link
    to={path}
    onClick={onClick}
    aria-current={isActive ? 'page' : undefined}
    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors duration-150 ${
      isActive
        ? 'bg-white/10 text-white border border-white/10 font-semibold'
        : 'text-charcoal-300 hover:text-white hover:bg-white/5 font-medium'
    }`}
  >
    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-leaf-300' : 'text-charcoal-500'}`} />
    <span className="truncate">{label}</span>
  </Link>
);

export const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const userQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getCurrentUser,
    retry: false,
    staleTime: 60000,
  });
  const user = userQuery.data;

  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  const isActive = (path) => (
    path === ROUTES.ADMIN_DASHBOARD
      ? location.pathname === path || location.pathname === ROUTES.ADMIN
      : location.pathname.startsWith(path)
  );

  const currentItem = ADMIN_NAV.find((item) => isActive(item.path));
  const breadcrumb = currentItem?.label || titleCase(location.pathname.replace('/admin/', '').replace(/-/g, ' '));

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

  return (
    <div className="min-h-screen bg-slate-50 flex text-charcoal-900">
      <div
        className={`fixed inset-0 bg-charcoal-950/50 z-40 lg:hidden transition-opacity duration-200 ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside
        role="navigation"
        aria-label="Admin navigation sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-charcoal-950 text-white border-r border-charcoal-800 flex flex-col transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 h-16 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-white/10 border border-white/10 text-leaf-300">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-sm text-white block leading-tight truncate">
                GreenRoots Admin
              </span>
              <span className="text-[10px] text-charcoal-400 font-mono uppercase font-bold tracking-wider block">
                Platform console
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-charcoal-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close admin sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-white/5 border-b border-white/10">
          <span className="text-[10px] font-mono font-bold text-charcoal-400 uppercase tracking-widest">
            Authorized access only
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin navigation">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3.5 text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal-500">
                {group.label}
              </p>
              {group.items.map((item) => (
                <AdminLink
                  key={item.path}
                  {...item}
                  isActive={isActive(item.path)}
                  onClick={() => setSidebarOpen(false)}
                />
              ))}
            </div>
          ))}
        </nav>

        <div className="shrink-0 px-3 py-3 border-t border-white/10 space-y-2">
          <div className="px-3.5 py-2 rounded-lg bg-white/5 border border-white/10">
            <p className="text-xs font-semibold text-white truncate">
              {user?.displayName || 'Administrator'}
            </p>
            <p className="text-[11px] text-charcoal-400 truncate">{user?.email || 'Signed in'}</p>
          </div>
          <Link
            to={ROUTES.HOME}
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-charcoal-300 hover:text-white hover:bg-white/5 transition-colors"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            View public site
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-rose-200 hover:text-white hover:bg-rose-500/15 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSigningOut ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" /> : <LogOut className="w-4 h-4 shrink-0" />}
            {isSigningOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </aside>

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header
          className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
          role="banner"
        >
          <a href="#admin-main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-forest-800">
            Skip to main content
          </a>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-charcoal-500 hover:text-charcoal-900 hover:bg-slate-100 transition-colors"
              aria-label="Open admin sidebar"
              aria-expanded={sidebarOpen}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] px-2 py-1 rounded-md bg-slate-100 border border-slate-200 text-charcoal-700 font-mono uppercase font-bold tracking-wider">
                Admin
              </span>
              <span className="text-slate-300 text-xs">/</span>
              <span className="text-sm font-semibold text-charcoal-800 truncate">{breadcrumb}</span>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-charcoal-500">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Authenticated session
          </div>
        </header>

        <main id="admin-main-content" tabIndex="-1" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
