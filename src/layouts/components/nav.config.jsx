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
  ShieldAlert,
  Layers,
  Users,
  FileText,
  MapPin,
  Building2,
  ClipboardList,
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
export const ADMIN_NAV = [
  { label: 'Dashboard',  path: '/admin',          icon: ShieldAlert   },
  { label: 'Trees',      path: ROUTES.ADMIN_TREES, icon: Trees         },
  { label: 'Projects',   path: '/admin/projects', icon: FolderKanban  },
  { label: 'MRV Audit',  path: ROUTES.ADMIN_MRV,  icon: Layers        },
  { label: 'Carbon',     path: ROUTES.ADMIN_CARBON, icon: Coins       },
  { label: 'Reports',    path: '/admin/reports',  icon: FileText      },
  { label: 'Users',      path: '/admin/users',    icon: Users         },
];
