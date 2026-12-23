import { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Trees,
  Menu,
  X,
  Bell,
  User,
  ChevronDown,
  Trophy,
  Sparkles,
  LogOut,
  Settings,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { authService } from '@/services';
import { useToast } from '@/components/ui/Toast';
import { PersonaSwitcher } from './components/PersonaSwitcher';
import { LogoMark } from './components/Navbar';
import { USER_NAV, USER_NAV_COMPACT, USER_ICON_ACTIONS } from './components/nav.config';
import { StatusBadge } from '@/components/ui/StatusBadge';

// ─── Shared sidebar link ──────────────────────────────────────────────────────
const SidebarLink = ({ path, label, icon: Icon, isActive, onClick }) => (
  <Link
    to={path}
    onClick={onClick}
    aria-current={isActive ? 'page' : undefined}
    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-forest-50 text-forest-800 border border-forest-200 font-semibold shadow-2xs'
        : 'text-charcoal-600 hover:text-charcoal-900 hover:bg-warm-100'
    }`}
  >
    <Icon
      className={`w-4 h-4 shrink-0 transition-colors ${
        isActive ? 'text-forest-700' : 'text-charcoal-400'
      }`}
    />
    <span className="truncate">{label}</span>
  </Link>
);

// ─── Compact top-bar nav pill ─────────────────────────────────────────────────
const TopNavPill = ({ path, label, icon: Icon, isActive }) => (
  <Link
    to={path}
    aria-current={isActive ? 'page' : undefined}
    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-forest-50 text-forest-800 border border-forest-200 font-semibold shadow-2xs'
        : 'text-charcoal-500 hover:text-charcoal-900 hover:bg-warm-100'
    }`}
  >
    <Icon className="w-3.5 h-3.5 shrink-0" />
    <span className="hidden xl:inline">{label}</span>
  </Link>
);

// ─── Profile dropdown ─────────────────────────────────────────────────────────
const ProfileMenu = ({ user }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSignOut = async () => {
    setOpen(false);
    try {
      await authService.logout();
      localStorage.removeItem('greenroots_auth_user');
      localStorage.removeItem('greenroots_access_token');
      queryClient.clear();
      showToast({
        type: 'info',
        title: 'Signed out',
        message: 'You have been signed out of your account.',
      });
      navigate('/login', { replace: true });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Sign out failed',
        message: error.message || 'Please try signing out again.',
      });
    }
  };

  const roleBadgeColors = {
    adopter:     'bg-emerald-50  text-emerald-800  border-emerald-200',
    ngo:         'bg-teal-50     text-teal-800     border-teal-200',
    government:  'bg-indigo-50   text-indigo-800   border-indigo-200',
    corporate:   'bg-amber-50    text-amber-800    border-amber-200',
    forester:    'bg-leaf-50     text-leaf-800     border-leaf-200',
    auditor:     'bg-sky-50      text-sky-800      border-sky-200',
    admin:       'bg-red-50      text-red-800      border-red-200',
  };

  const menuItems = [
    { label: 'My Profile',    icon: User,       path: '/profile'    },
    { label: 'Leaderboard',   icon: Trophy,     path: '/leaderboard'},
    { label: 'Settings',      icon: Settings,   path: '/settings'   },
    ...(user?.role === 'admin' ? [{ label: 'Admin Console', icon: ShieldAlert, path: '/admin' }] : []),
    { label: 'Public Site',   icon: ExternalLink, path: '/'         },
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl hover:bg-warm-100 border border-transparent hover:border-warm-200 transition-all cursor-pointer"
      >
        <img
          src={
            user?.avatarUrl ||
            'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80'
          }
          alt={user?.name || 'Profile'}
          width="36"
          height="36"
          loading="lazy"
          className="w-7 h-7 rounded-full object-cover border border-forest-200 shrink-0"
        />
        <span className="hidden sm:block text-xs font-bold text-charcoal-800 max-w-[90px] truncate">
          {user?.name?.split(' ')[0] || 'Account'}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-charcoal-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-white border border-warm-200 shadow-modal p-1.5 z-50 animate-in fade-in slide-in-from-top-2"
        >
          {/* User info header */}
          <div className="px-3 py-2.5 border-b border-warm-200 mb-1">
            <p className="text-xs font-bold text-charcoal-900">{user?.name}</p>
            <p className="text-[11px] text-charcoal-500 mt-0.5">{user?.email}</p>
            <span
              className={`mt-1.5 inline-block text-[9px] px-2 py-0.5 rounded-md border uppercase font-mono font-bold ${
                user?.role ? roleBadgeColors[user.role] : ''
              }`}
            >
              {user?.role}
            </span>
          </div>

          {menuItems.map(({ label, icon: Icon, path }) => (
            <Link
              key={label}
              to={path}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-charcoal-700 hover:bg-warm-100 hover:text-charcoal-900 transition-colors"
            >
              <Icon className="w-4 h-4 text-charcoal-400" />
              {label}
            </Link>
          ))}

          <div className="border-t border-warm-200 mt-1 pt-1">
            <button
              role="menuitem"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Notification button with badge ─────────────────────────────────────────
const NotificationButton = () => (
  <Link
    to="/notifications"
    aria-label="View notifications"
    className="relative p-2 rounded-xl text-charcoal-500 hover:text-charcoal-900 hover:bg-warm-100 border border-transparent hover:border-warm-200 transition-all"
  >
    <Bell className="w-4.5 h-4.5" />
    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-forest-500 border-2 border-white" />
  </Link>
);

// ─── User Layout ──────────────────────────────────────────────────────────────
export const UserLayout = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const sidebarRef = useRef(null);

  useEffect(() => {
    authService.getCurrentUser().then(setCurrentUser).catch(() => setCurrentUser(null));
  }, [location.pathname]);

  // Close mobile sidebar on route change
  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !sidebarRef.current) return;
      const focusable = [...sidebarRef.current.querySelectorAll('a, button, [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    requestAnimationFrame(() => sidebarRef.current?.querySelector('button, a')?.focus());
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const isActive = (path) =>
    path === '/dashboard'
      ? location.pathname === path
      : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-warm-50 flex text-charcoal-900 selection:bg-forest-100 selection:text-forest-800">
      {/* ── Mobile Overlay ── */}
      <div
        className={`fixed inset-0 bg-charcoal-950/40 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200 ${
          sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* ── Sidebar ── */}
      <aside
        ref={sidebarRef}
        role="navigation"
        aria-label="User navigation sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-warm-200 flex flex-col transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-warm-200 shrink-0">
          <LogoMark />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-charcoal-400 hover:text-charcoal-800 hover:bg-warm-100 transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="User navigation">
          {/* Adopt CTA inside sidebar */}
          <Link
            to="/adopt"
            className="flex items-center gap-2.5 mb-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-white bg-forest-700 hover:bg-forest-800 transition-colors shadow-sm"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            + Adopt a Tree
          </Link>

          {USER_NAV.map((item) => (
            <SidebarLink
              key={item.path}
              {...item}
              isActive={isActive(item.path)}
              onClick={() => setSidebarOpen(false)}
            />
          ))}

          {currentUser?.role === 'admin' && (
            <SidebarLink
              path="/admin"
              label="Admin Console"
              icon={ShieldAlert}
              isActive={isActive('/admin')}
              onClick={() => setSidebarOpen(false)}
            />
          )}
        </nav>

        {/* User card at bottom */}
        <div className="shrink-0 p-3 border-t border-warm-200">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-warm-100 border border-warm-200/80">
            <img
              src={
                currentUser?.avatarUrl ||
                'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80'
              }
              alt={currentUser?.name || 'User'}
              width="36"
              height="36"
              loading="lazy"
              className="w-9 h-9 rounded-full object-cover border border-forest-200 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-charcoal-900 truncate">
                {currentUser?.name || 'Loading...'}
              </p>
              <p className="text-[10px] text-forest-700 font-semibold uppercase font-mono truncate">
                {currentUser?.role}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main content area ── */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Sticky top-bar */}
        <header
          className="sticky top-0 z-30 h-16 border-b border-warm-200 bg-white/90 backdrop-blur-md flex items-center gap-2 px-4 sm:px-6"
          role="banner"
        >
          <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-forest-800">
            Skip to main content
          </a>
          {/* Hamburger (mobile) */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-charcoal-500 hover:text-charcoal-900 hover:bg-warm-100 transition-colors shrink-0"
            aria-label="Open navigation sidebar"
            aria-expanded={sidebarOpen}
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Compact top nav — large screens only */}
          <nav
            className="hidden lg:flex items-center gap-0.5 flex-1 min-w-0"
            aria-label="Quick navigation"
          >
            {USER_NAV_COMPACT.map((item) => (
              <TopNavPill
                key={item.path}
                {...item}
                isActive={isActive(item.path)}
              />
            ))}
          </nav>

          {/* Spacer on mobile */}
          <div className="flex-1 lg:hidden" />

          {/* Right actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <NotificationButton />
            <ProfileMenu user={currentUser} />
          </div>
        </header>

        {/* Page content */}
        <main id="main-content" tabIndex="-1" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <PersonaSwitcher />
    </div>
  );
};
