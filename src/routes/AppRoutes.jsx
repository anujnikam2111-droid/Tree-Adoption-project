import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from './routes.config';
import { PublicLayout } from '@/layouts/PublicLayout';
import { UserLayout } from '@/layouts/UserLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { HomePage } from './pages/HomePage';
import { TreesPage } from './pages/TreesPage';
import { TreeDetailPage } from './pages/TreeDetailPage';
import { MyTreesPage } from './pages/MyTreesPage';
import { MyTreeDetailPage } from './pages/MyTreeDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdoptionCertificatePage } from './pages/AdoptionCertificatePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { RoutePlaceholder } from './components/RoutePlaceholder';
import {
  Compass,
  MapPin,
  Trees,
  BarChart3,
  Building2,
  Coins,
  ClipboardList,
  ShieldAlert,
  FolderKanban,
  Users,
  Award,
  Layers,
  Sprout,
  Info,
  LogIn,
  Trophy,
  User,
  Settings,
  FileText,
} from 'lucide-react';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Public Routes Layout */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.TREES} element={<TreesPage />} />
        <Route path={ROUTES.PROJECTS} element={<ProjectsPage />} />
        
        <Route
          path={ROUTES.EXPLORE}
          element={
            <RoutePlaceholder
              title="Species & Project Catalog"
              category="Marketplace"
              description="Explore indigenous and carbon-dense tree species across global restoration sites with live cost and carbon yield projections."
              icon={Compass}
              features={[
                'Multi-criteria species filter (growth rate, biome, carbon/year)',
                'Planting site project profiles and NGO partner credentials',
                'Interactive adoption calculator and bulk sponsorship options',
                'Gift-a-tree dedication builder',
              ]}
              ctaLink="/dashboard"
              ctaText="Go to Dashboard"
            />
          }
        />

        <Route
          path={ROUTES.PROJECT_DETAIL}
          element={
            <RoutePlaceholder
              title="Restoration Project Site Detail"
              category="Project Site"
              description="In-depth ecological metrics, GIS boundaries, community partners, and planting milestones."
              icon={FolderKanban}
              features={[
                'GeoJSON polygon boundary inspection',
                'Species distribution and canopy density history',
                'Local planter community impact stories',
                'Historical carbon sequestration curves',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.ADOPT}
          element={
            <RoutePlaceholder
              title="Adoption & Sponsorship Flow"
              category="Adoption Engine"
              description="3-step adoption wizard for individuals and corporate sponsorships with digital certificates."
              icon={Trees}
              features={[
                'Individual tree adoption with personalized tag',
                'Gift a tree with custom dedication email card',
                'Corporate bulk sponsorship batch allocator',
                'Simulated instant checkout with digital ledger minting',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.MAP}
          element={
            <RoutePlaceholder
              title="Interactive GIS Environmental Map"
              category="Geospatial Intelligence"
              description="High-performance GIS viewer with satellite layers, tree cluster pins, and real-time NDVI vegetation health heatmaps."
              icon={MapPin}
              features={[
                'Clustered tree markers with real-time detail flyout',
                'Satellite, terrain, and NDVI vegetation health overlays',
                'Project site boundary polygons',
                'Dendrometric filter controls (age, species, health status)',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.ABOUT}
          element={
            <RoutePlaceholder
              title="About GreenRoots"
              category="Mission"
              description="Our mission is to make tree adoption verifiable, transparent, and impactful through cutting-edge carbon MRV technology."
              icon={Info}
              features={[
                'Founded by environmental scientists and climate-tech engineers',
                'IPCC Tier 2 allometric biomass methodology',
                'VM0042 and Gold Standard registry compliance',
                'Transparent on-chain verification hashes',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.LOGIN}
          element={
            <RoutePlaceholder
              title="Sign In to GreenRoots"
              category="Authentication"
              description="Secure login portal for adopters, corporate sponsors, foresters, auditors and platform administrators."
              icon={LogIn}
              features={[
                'SSO and social login (Google, Microsoft)',
                'Role-based portal redirection post-login',
                'Two-factor authentication support',
                'Corporate organization invite flow',
              ]}
              ctaLink="/dashboard"
              ctaText="Go to Dashboard (Demo)"
            />
          }
        />

        <Route
          path={ROUTES.CERTIFICATE_VIEW}
          element={
            <RoutePlaceholder
              title="Verifiable Digital Certificate"
              category="Certificate Registry"
              description="Cryptographically verifiable digital tree adoption and carbon offset certificates."
              icon={Award}
              features={[
                'Unique serial number and QR code verification link',
                'GPS coordinates and high-res species photography',
                'Export to high-resolution printable PDF and social cards',
                'Simulated on-chain hash integrity validation',
              ]}
            />
          }
        />
      </Route>

      {/* 2. User & Portal Routes Layout */}
      <Route element={<UserLayout />}>
        <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />

        <Route path={ROUTES.MY_TREES} element={<MyTreesPage />} />

        <Route path="/my-trees/:id" element={<MyTreeDetailPage />} />

        <Route path={ROUTES.TREE_DETAIL} element={<TreeDetailPage />} />

        <Route path={ROUTES.CERTIFICATE_VIEW} element={<AdoptionCertificatePage />} />

        <Route
          path={ROUTES.ESG_PORTFOLIO}
          element={
            <RoutePlaceholder
              title="Corporate ESG & Scope Offsetting"
              category="Corporate Sustainability"
              description="Enterprise ESG reporting suite for corporate sponsors with Scope 1, 2, and 3 carbon offset ledger."
              icon={Building2}
              features={[
                'Scope 1, 2, and 3 emission offset allocation breakdowns',
                'Bulk tree allocation to departments or employee gifting',
                'Audit-ready ESG disclosure PDF and CSV exports',
                'United Nations SDG alignment impact indicators',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.MRV_ENGINE}
          element={
            <RoutePlaceholder
              title="Carbon MRV Engine & Audit Ledger"
              category="Measurement & Verification"
              description="IPCC Tier 2 allometric carbon biomass calculator and third-party auditor verification pipeline."
              icon={Layers}
              features={[
                'Allometric equation runner (Species wood density * DBH * Height)',
                'Auditor verification queue and discrepancy flags',
                'Methodology compliance checklists (VM0042 / Gold Standard)',
                'Verifiable cryptographic audit hash generation',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.CARBON_MARKET}
          element={
            <RoutePlaceholder
              title="Carbon Credit Hub & Retirement Registry"
              category="Carbon Credit Registry"
              description="Minted tCO2e carbon credit inventory, serial number tracker, and irreversible offset retirement."
              icon={Coins}
              features={[
                'Serialized credit inventory with vintage year verification',
                'Retirement / Burn workflow with beneficiary dedication',
                'Instant downloadable Retirement Certificate',
                'Public verifiable registry ledger search',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.LEADERBOARD}
          element={
            <RoutePlaceholder
              title="Impact Leaderboard"
              category="Community"
              description="Gamified impact rankings celebrating top adopters, corporate sponsors, and restoration projects."
              icon={Trophy}
              features={[
                'Individual adopter carbon-sequestration rankings',
                'Corporate sponsor league tables',
                'Monthly and all-time tree planting milestones',
                'Project site biodiversity recovery scores',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.PROFILE}
          element={
            <RoutePlaceholder
              title="My Profile"
              category="Account"
              description="Manage your personal details, adoption certificates, notification preferences, and connected organizations."
              icon={User}
              features={[
                'Profile photo and bio management',
                'Linked adoption certificate gallery',
                'Organization membership and invite management',
                'Export personal impact report PDF',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.SETTINGS}
          element={
            <RoutePlaceholder
              title="Account Settings"
              category="Preferences"
              description="Configure notification preferences, privacy controls, and API access for third-party integrations."
              icon={Settings}
              features={[
                'Email and push notification controls',
                'Privacy and data export (GDPR)',
                'API key management for corporate integrations',
                'Dark mode and accessibility settings',
              ]}
            />
          }
        />

        <Route
          path={ROUTES.FIELD_OPS}
          element={
            <RoutePlaceholder
              title="Forester Field Operations & Logger"
              category="Field Telemetry"
              description="Mobile-optimized field data logging with geo-tagging, QR scanner, and offline sync queue."
              icon={ClipboardList}
              features={[
                'Rapid field tree tagging and health inspection form',
                'GPS coordinate auto-capture and photo upload',
                'Offline storage queue via IndexedDB',
                'Batch upload and sync indicator upon network reconnection',
              ]}
            />
          }
        />
      </Route>

      {/* 3. Platform Admin Routes Layout */}
      <Route element={<AdminLayout />}>
        <Route
          path={ROUTES.ADMIN}
          element={
            <RoutePlaceholder
              title="Platform Administration Console"
              category="System Administration"
              description="Central platform governance, user permissions, project approvals, and registry health."
              icon={ShieldAlert}
              features={[
                'Platform-wide carbon and adoption metrics',
                'Project onboarding and verification approval workflow',
                'Species catalog and pricing management',
                'Audit logs and system activity monitoring',
              ]}
            />
          }
        />
        <Route
          path={ROUTES.ADMIN_PROJECTS}
          element={
            <RoutePlaceholder
              title="Project Sites Management"
              category="Admin Governance"
              description="Onboard new ecological restoration sites and configure target metrics."
              icon={FolderKanban}
              features={['Project creation wizard', 'Polygon boundary geo-editor', 'NGO partner verification']}
            />
          }
        />
        <Route
          path={ROUTES.ADMIN_SPECIES}
          element={
            <RoutePlaceholder
              title="Species Registry Management"
              category="Admin Governance"
              description="Manage the botanical species catalog, allometric coefficients, and adoption prices."
              icon={Sprout}
              features={['Add/edit species profile', 'Allometric formula parameter tuning', 'Carbon yield benchmarks']}
            />
          }
        />
        <Route
          path={ROUTES.ADMIN_USERS}
          element={
            <RoutePlaceholder
              title="User & Access Control"
              category="Admin Governance"
              description="Manage platform users, roles, and corporate organization memberships."
              icon={Users}
              features={['Role assignments (Forester, Auditor, Corporate)', 'Activity audit trail', 'Organization grouping']}
            />
          }
        />
        <Route
          path={ROUTES.ADMIN_AUDIT}
          element={
            <RoutePlaceholder
              title="MRV Ledger Audit & Integrity"
              category="Admin Governance"
              description="Inspect cryptographic verification hashes and platform-wide registry consistency."
              icon={Layers}
              features={['Cryptographic hash validation', 'Discrepancy logs', 'Registry export & sync']}
            />
          }
        />
        <Route
          path={ROUTES.ADMIN_REPORTS}
          element={
            <RoutePlaceholder
              title="Reports & Analytics Export"
              category="Admin Governance"
              description="Generate platform-wide impact reports, carbon registry summaries, and audit exports."
              icon={FileText}
              features={['PDF impact report generation', 'Carbon credit registry CSV export', 'UN SDG alignment dashboards']}
            />
          }
        />
      </Route>

      {/* Catch-all fallback */}
      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
};
