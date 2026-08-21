import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  ShieldAlert,
  Menu,
  X,
  ArrowLeft,
  ExternalLink,
  Terminal,
} from 'lucide-react';
import { PersonaSwitcher } from './components/PersonaSwitcher';
import { ADMIN_NAV } from './components/nav.config';

// ─── Admin sidebar nav link ───────────────────────────────────────────────────
const AdminLink = ({ path, label, icon: Icon, isActive, onClick }) => (
  <Link
    to={path}
    onClick={onClick}
    aria-current={isActive ? 'page' : undefined}
    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-red-50 text-red-900 border border-red-200 font-semibold shadow-2xs'
        : 'text-charcoal-600 hover:text-charcoal-900 hover:bg-warm-100'
    }`}
  >
    <Icon
      className={`w-4 h-4 shrink-0 transition-colors ${
        isActive ? 'text-red-700' : 'text-charcoal-400'
      }`}
    />
    <span className="truncate">{label}</span>
  </Link>
);

export const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Close on route change
  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  const isActive = (path) =>
    path === '/admin'
      ? location.pathname === path
      : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-warm-50 flex text-charcoal-900 selection:bg-red-100 selection:text-red-900">
      {/* ── Mobile overlay ── */}
      <div
        className={`fixed inset-0 bg-charcoal-950/40 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200 ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* ── Admin sidebar ── */}
      <aside
        role="navigation"
        aria-label="Admin navigation sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-warm-200 flex flex-col transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-red-100 bg-red-50/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-red-100 border border-red-200 text-red-700 shadow-2xs">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-sm text-charcoal-900 block leading-tight">
                Admin Console
              </span>
              <span className="text-[10px] text-red-700 font-mono uppercase font-bold tracking-wider block">
                SuperAdmin
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-charcoal-400 hover:text-charcoal-800 hover:bg-warm-100 transition-colors"
            aria-label="Close admin sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Environment badge */}
        <div className="px-4 py-2.5 bg-red-50/60 border-b border-red-100">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-red-700 uppercase tracking-widest">
            <Terminal className="w-3 h-3" />
            Production Environment
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Admin navigation">
          {ADMIN_NAV.map((item) => (
            <AdminLink
              key={item.path}
              {...item}
              isActive={isActive(item.path)}
              onClick={() => setSidebarOpen(false)}
            />
          ))}
        </nav>

        {/* Bottom — back to user portal */}
        <div className="shrink-0 px-3 py-3 border-t border-warm-200 space-y-1.5">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-charcoal-600 hover:text-forest-700 hover:bg-warm-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Return to User Portal
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-charcoal-600 hover:text-forest-700 hover:bg-warm-100 transition-colors"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            View Public Site
          </Link>
        </div>
      </aside>

      {/* ── Main admin area ── */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Sticky top header */}
        <header
          className="sticky top-0 z-30 h-16 border-b border-warm-200 bg-white/90 backdrop-blur-md flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
          role="banner"
        >
          <div className="flex items-center gap-3">
            {/* Hamburger */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-charcoal-500 hover:text-charcoal-900 hover:bg-warm-100 transition-colors"
              aria-label="Open admin sidebar"
              aria-expanded={sidebarOpen}
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb context */}
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-800 font-mono uppercase font-bold tracking-wider">
                Admin
              </span>
              {location.pathname !== '/admin' && (
                <>
                  <span className="text-charcoal-300 text-xs">/</span>
                  <span className="text-xs font-semibold text-charcoal-700 capitalize">
                    {location.pathname.replace('/admin/', '').replace(/-/g, ' ')}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right side — quick back link */}
          <Link
            to="/dashboard"
            className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-charcoal-500 hover:text-forest-700 hover:bg-warm-100 px-3 py-1.5 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            User Portal
          </Link>
        </header>

        {/* Page content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <PersonaSwitcher />
    </div>
  );
};
