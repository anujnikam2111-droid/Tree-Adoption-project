import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trees, Menu, X, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PUBLIC_NAV, PUBLIC_NAV_CTA } from './nav.config';

// ─── Shared: single nav-link pill ────────────────────────────────────────────
const NavPill = ({ path, label, icon: Icon, isActive, onClick }) => (
  <Link
    to={path}
    onClick={onClick}
    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-forest-50 text-forest-800 border border-forest-200 font-semibold shadow-2xs'
        : 'text-charcoal-600 hover:text-charcoal-900 hover:bg-warm-100'
    }`}
    aria-current={isActive ? 'page' : undefined}
  >
    <Icon className="w-4 h-4 shrink-0 opacity-80" />
    {label}
  </Link>
);

// ─── Logo mark ────────────────────────────────────────────────────────────────
export const LogoMark = ({ compact = false }) => (
  <Link to="/" className="flex items-center gap-2.5 group shrink-0">
    <div className="p-2 rounded-xl bg-forest-50 border border-forest-200 text-forest-700 group-hover:bg-forest-100 transition-all shadow-2xs">
      <Trees className="w-5 h-5" />
    </div>
    {!compact && (
      <div>
        <span className="font-display font-bold text-lg text-charcoal-900 tracking-tight flex items-center gap-0.5">
          Green<span className="text-forest-700">Roots</span>
        </span>
        <span className="hidden sm:block text-[10px] text-forest-600 font-mono tracking-wider leading-none">
          MRV &amp; Carbon Registry
        </span>
      </div>
    )}
  </Link>
);

// ─── Public Navbar ────────────────────────────────────────────────────────────
export const Navbar = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const drawerRef = useRef(null);

  // Backdrop-blur upgrade on scroll
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  // Close drawer on route change
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  // Trap focus / close on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const handler = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = [...drawerRef.current.querySelectorAll('a, button, [tabindex]:not([tabindex="-1"])')];
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handler);
    requestAnimationFrame(() => drawerRef.current?.querySelector('button, a')?.focus());
    return () => window.removeEventListener('keydown', handler);
  }, [mobileOpen]);

  return (
    <>
      {/* ── Desktop / Tablet Navbar ── */}
      <header
        className={`sticky top-0 z-40 w-full border-b transition-all duration-200 ${
          scrolled
            ? 'border-warm-200 bg-white/95 backdrop-blur-md shadow-sm'
            : 'border-warm-100 bg-white/80 backdrop-blur-sm'
        }`}
        role="banner"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <LogoMark />

          {/* Center links — hidden on mobile */}
          <nav
            className="hidden lg:flex items-center gap-0.5"
            aria-label="Primary navigation"
          >
            {PUBLIC_NAV.map((item) => (
              <NavPill
                key={item.path}
                {...item}
                isActive={
                  item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.path)
                }
              />
            ))}
          </nav>

          {/* CTA buttons — desktop */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {PUBLIC_NAV_CTA.map((item) => (
              <Link key={item.path} to={item.path}>
                <Button
                  variant={item.variant}
                  size="sm"
                  leftIcon={<item.icon className="w-4 h-4" />}
                >
                  {item.label}
                </Button>
              </Link>
            ))}
          </div>

          {/* Hamburger — mobile */}
          <button
            className="md:hidden p-2 rounded-xl text-charcoal-600 hover:text-charcoal-900 hover:bg-warm-100 transition-colors"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-drawer"
            type="button"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* ── Mobile Drawer ── */}
      {/* Overlay */}
      <div
        className={`fixed inset-0 bg-charcoal-950/40 backdrop-blur-xs z-50 transition-opacity duration-200 md:hidden ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        id="mobile-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={`fixed top-0 right-0 h-full w-72 bg-white z-50 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out md:hidden ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-warm-200">
          <LogoMark />
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-charcoal-400 hover:text-charcoal-800 hover:bg-warm-100 transition-colors"
            aria-label="Close navigation menu"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer nav links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Mobile navigation">
          {PUBLIC_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-forest-50 text-forest-800 border border-forest-200 font-semibold'
                    : 'text-charcoal-700 hover:bg-warm-100 hover:text-charcoal-900'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0 opacity-80" />
                  {item.label}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-charcoal-300" />
              </Link>
            );
          })}
        </nav>

        {/* Drawer CTAs */}
        <div className="px-4 py-5 border-t border-warm-200 space-y-2.5">
          {PUBLIC_NAV_CTA.map((item) => (
            <Link key={item.path} to={item.path} onClick={() => setMobileOpen(false)}>
              <Button
                variant={item.variant}
                size="md"
                className="w-full justify-center"
                leftIcon={<item.icon className="w-4 h-4" />}
              >
                {item.label}
              </Button>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
};
