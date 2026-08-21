import { Link } from 'react-router-dom';
import {
  Trees,
  Globe,
  Shield,
  Terminal,
  Link2,
  ArrowRight,
  Leaf,
} from 'lucide-react';
import { PUBLIC_NAV } from './nav.config';

const FOOTER_PORTALS = [
  { label: 'User Dashboard',     path: '/dashboard'    },
  { label: 'Corporate ESG',      path: '/esg-portfolio'},
  { label: 'Field Operations',   path: '/field-ops'    },
  { label: 'Carbon Credit Hub',  path: '/carbon-market'},
  { label: 'Platform Admin',     path: '/admin'        },
];

const FOOTER_METHODOLOGY = [
  { label: 'IPCC Tier 2 MRV',     href: '#' },
  { label: 'VM0042 Methodology',  href: '#' },
  { label: 'Gold Standard',       href: '#' },
  { label: 'Registry Protocol',   href: '#' },
];

const SOCIAL_LINKS = [
  { label: 'Twitter / X', href: '#' },
  { label: 'GitHub',      href: '#' },
  { label: 'LinkedIn',    href: '#' },
  { label: 'Email',       href: '#' },
];

export const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-warm-200 bg-white mt-16" role="contentinfo">
      {/* ── Main grid ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">

        {/* Col 1 — Brand */}
        <div className="sm:col-span-2 lg:col-span-1 space-y-4">
          <Link to="/" className="flex items-center gap-2.5 group w-fit">
            <div className="p-2 rounded-xl bg-forest-50 border border-forest-200 text-forest-700 group-hover:bg-forest-100 transition-all shadow-2xs">
              <Trees className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-lg text-charcoal-900">
              Green<span className="text-forest-700">Roots</span>
            </span>
          </Link>

          <p className="text-sm text-charcoal-500 leading-relaxed max-w-xs">
            Enterprise-grade tree adoption, allometric carbon MRV verification, and transparent serialized carbon credit management platform.
          </p>

          {/* Trust badges */}
          <div className="flex flex-col gap-1.5 text-xs text-charcoal-600 font-mono pt-1">
            <span className="flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-forest-600 shrink-0" />
              IPCC Tier 2 / VM0042 Compliant
            </span>
            <span className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-forest-600 shrink-0" />
              Verifiable Carbon Registry
            </span>
            <span className="flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-forest-600 shrink-0" />
              Real-Time IoT Telemetry
            </span>
          </div>

          {/* Social */}
          <div className="flex items-center gap-2 pt-1">
            {SOCIAL_LINKS.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              aria-label={label}
              className="p-2 rounded-xl text-charcoal-400 hover:text-forest-700 hover:bg-forest-50 border border-transparent hover:border-forest-200 transition-all text-xs font-mono font-bold"
            >
              {label.slice(0, 2)}
            </a>
          ))}
          </div>
        </div>

        {/* Col 2 — Navigation */}
        <div>
          <h3 className="text-xs font-bold text-charcoal-900 uppercase font-mono tracking-wider mb-4">
            Explore
          </h3>
          <ul className="space-y-2.5">
            {PUBLIC_NAV.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className="group flex items-center gap-1.5 text-sm text-charcoal-500 hover:text-forest-700 transition-colors"
                >
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 -ml-1 transition-opacity" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 3 — Portals */}
        <div>
          <h3 className="text-xs font-bold text-charcoal-900 uppercase font-mono tracking-wider mb-4">
            Portals
          </h3>
          <ul className="space-y-2.5">
            {FOOTER_PORTALS.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className="group flex items-center gap-1.5 text-sm text-charcoal-500 hover:text-forest-700 transition-colors"
                >
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 -ml-1 transition-opacity" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Col 4 — Methodology */}
        <div>
          <h3 className="text-xs font-bold text-charcoal-900 uppercase font-mono tracking-wider mb-4">
            Methodology
          </h3>
          <ul className="space-y-2.5">
            {FOOTER_METHODOLOGY.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  className="group flex items-center gap-1.5 text-sm text-charcoal-500 hover:text-forest-700 transition-colors"
                >
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 -ml-1 transition-opacity" />
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          {/* Newsletter micro-CTA */}
          <div className="mt-6 p-3.5 rounded-2xl bg-forest-50 border border-forest-200">
            <p className="text-xs font-bold text-forest-800 flex items-center gap-1.5 mb-1.5">
              <Leaf className="w-3.5 h-3.5" />
              Stay Updated
            </p>
            <p className="text-[11px] text-forest-700 leading-relaxed">
              Get quarterly reforestation impact reports and platform updates.
            </p>
          </div>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="border-t border-warm-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-charcoal-400">
          <p>© {year} GreenRoots Environmental Registry. All rights reserved.</p>
          <div className="flex items-center gap-4 font-mono">
            <span className="text-forest-700">Warm Off-White Surface</span>
            <span>•</span>
            <span className="text-forest-700">Forest Green Palette</span>
            <span>•</span>
            <Link to="/privacy" className="hover:text-charcoal-700 transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-charcoal-700 transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
