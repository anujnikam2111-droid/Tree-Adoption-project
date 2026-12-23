/**
 * nav.config.jsx
 * Single source of truth for all navigation definitions.
 * Import from layouts that need to render menus.
 */

import {
  Home,
  Compass,
  FolderKanban,
  Coins,
  Info,
  LogIn,
  Sprout,
  LayoutDashboard,
  Trees,
  Activity,
  BarChart3,
  Trophy,
  Bell,
  User,
  Users,
  FileText,
  MapPin,
  Building2,
  ClipboardList,
  Radio,
  Cpu,
  Heart,
  Leaf,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { ROUTES } from '@/routes/routes.config';

// ─── Public / Marketing Nav ───────────────────────────────────────────────────
export const PUBLIC_NAV = [
  { label: 'Home',          path: ROUTES.HOME,      icon: Home },
  { label: 'Trees',         path: ROUTES.TREES,     icon: Compass },
  { label: 'Projects',      path: ROUTES.PROJECTS,  icon: FolderKanban },
  { label: 'Carbon Credits', path: ROUTES.CARBON_CREDITS, icon: Coins },
  { label: 'About',         path: '/about',         icon: Info },
];

export const PUBLIC_NAV_CTA = [
  { label: 'Login',       path: '/login',      icon: LogIn,  variant: 'outline' },
  { label: 'Get Started', path: ROUTES.TREES,  icon: Sprout, variant: 'primary' },
];

// ─── Authenticated User Nav ───────────────────────────────────────────────────
export const USER_NAV = [
  { label: 'Dashboard',    path: '/dashboard',     icon: LayoutDashboard },
  { label: 'My Trees',     path: '/my-trees',      icon: Trees },
  { label: 'Impact',       path: ROUTES.IMPACT,     icon: Activity },
  { label: 'Carbon',       path: ROUTES.CARBON,     icon: Coins },
  { label: 'Field Ops',    path: '/field-ops',     icon: ClipboardList },
  { label: 'GIS Map',      path: '/map',           icon: MapPin },
  { label: 'MRV Engine',   path: '/mrv-engine',    icon: BarChart3 },
  { label: 'ESG Portal',   path: '/esg-portfolio', icon: Building2 },
];

// Compact top-bar links (desktop, 6 max to avoid overflow)
export const USER_NAV_COMPACT = [
  { label: 'Dashboard',  path: '/dashboard',     icon: LayoutDashboard },
  { label: 'My Trees',   path: '/my-trees',      icon: Trees },
  { label: 'Impact',     path: ROUTES.IMPACT,     icon: Activity },
  { label: 'Carbon',     path: ROUTES.CARBON,     icon: Coins },
  { label: 'Leaderboard', path: '/leaderboard',  icon: Trophy },
];

export const USER_ICON_ACTIONS = [
  { label: 'Notifications', icon: Bell,    id: 'notifications' },
  { label: 'Profile',       icon: User,    id: 'profile'        },
];

// ─── Admin Nav ────────────────────────────────────────────────────────────────
export const ADMIN_NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', path: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard },
    ],
  },
  {
    label: 'People & access',
    items: [
      { label: 'Users',               path: ROUTES.ADMIN_USERS,      icon: Users        },
      { label: 'NGO organizations',   path: ROUTES.ADMIN_NGOS,       icon: Building2    },
      { label: 'Government',          path: ROUTES.ADMIN_GOVERNMENT, icon: ShieldCheck  },
    ],
  },
  {
    label: 'Registry',
    items: [
      { label: 'Trees',     path: ROUTES.ADMIN_TREES,     icon: Trees },
      { label: 'Adoptions', path: ROUTES.ADMIN_ADOPTIONS, icon: Heart },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { label: 'Monitoring zones', path: ROUTES.ADMIN_MONITORING_ZONES, icon: Radio },
      { label: 'Sensors',          path: ROUTES.ADMIN_SENSORS,          icon: Cpu   },
    ],
  },
  {
    label: 'Impact',
    items: [
      { label: 'Environmental impact', path: ROUTES.ADMIN_ENVIRONMENTAL_IMPACT, icon: Leaf     },
      { label: 'Reports',              path: ROUTES.ADMIN_REPORTS,              icon: FileText },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Settings', path: ROUTES.ADMIN_SETTINGS, icon: Settings },
    ],
  },
];

export const ADMIN_NAV = ADMIN_NAV_GROUPS.flatMap((group) => group.items);
