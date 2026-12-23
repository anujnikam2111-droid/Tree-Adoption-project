import { lazy, Suspense } from 'react';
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
import { AdopterDashboardPage } from './pages/AdopterDashboardPage';
import { AdopterMonitoringPage } from './pages/AdopterMonitoringPage';
import { NgoDashboardPage } from './pages/NgoDashboardPage';
import { NgoTreesPage } from './pages/NgoTreesPage';
import { NgoTreeCreatePage } from './pages/NgoTreeCreatePage';
import { NgoZoneDetailPage } from './pages/NgoZoneDetailPage';
import { Loading } from '@/components/feedback/Loading';

const GovernmentOperationsPage = lazy(() => import('./pages/GovernmentOperationsPage'));
import { DashboardPage } from './pages/DashboardPage';
import { ImpactPage } from './pages/ImpactPage';
import { CarbonPage } from './pages/CarbonPage';
import { CarbonCreditsPage } from './pages/CarbonCreditsPage';
import { EsgPortfolioPage } from './pages/EsgPortfolioPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminTreesPage } from './pages/AdminTreesPage';
import { AdminAdoptionsPage } from './pages/AdminAdoptionsPage';
import { AdminOrganizationsPage } from './pages/AdminOrganizationsPage';
import { AdminMonitoringZonesPage } from './pages/AdminMonitoringZonesPage';
import { AdminSensorsPage } from './pages/AdminSensorsPage';
import { AdminEnvironmentalImpactPage } from './pages/AdminEnvironmentalImpactPage';
import { AdminReportsPage } from './pages/AdminReportsPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { AuthPage } from './pages/AuthPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdoptPage } from './pages/AdoptPage';
import { MapPage } from './pages/MapPage';
import { LegalPage } from './pages/LegalPage';
import { AdoptionCertificatePage } from './pages/AdoptionCertificatePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { FieldOpsPage } from './pages/FieldOpsPage';
import { RoutePlaceholder } from './components/RoutePlaceholder';
import { ZoneManagementView } from '@/features/monitoring/ZoneManagementView';
import { RoleRoute } from './RoleRoute';
import {
  Compass,
  Coins,
  FolderKanban,
  Layers,
  Info,
  Settings,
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

        <Route path={ROUTES.ADOPT} element={<AdoptPage />} />

        <Route path={ROUTES.MAP} element={<MapPage />} />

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

        <Route path={ROUTES.PRIVACY} element={<LegalPage type="privacy" />} />
        <Route path={ROUTES.TERMS} element={<LegalPage type="terms" />} />

        <Route path={ROUTES.LOGIN} element={<AuthPage mode="login" />} />
        <Route path={ROUTES.REGISTER} element={<AuthPage mode="register" />} />

        <Route
          path={ROUTES.CERTIFICATE_VIEW}
          element={<AdoptionCertificatePage />}
        />
      </Route>

      {/* Admin sign-in (standalone, no public or portal chrome) */}
      <Route path={ROUTES.ADMIN_LOGIN} element={<AdminLoginPage />} />

      {/* 2. User & Portal Routes Layout */}
      <Route element={<UserLayout />}>
        <Route element={<RoleRoute roles={['NGO']} />}>
          <Route path={ROUTES.NGO_DASHBOARD} element={<NgoDashboardPage />} />
          <Route path={ROUTES.NGO_TREES} element={<NgoTreesPage />} />
          <Route path={ROUTES.NGO_TREE_NEW} element={<NgoTreeCreatePage />} />
          <Route path={ROUTES.NGO_ZONES} element={<ZoneManagementView />} />
          <Route path={ROUTES.NGO_ZONE_DETAIL} element={<NgoZoneDetailPage />} />
          <Route path={ROUTES.NGO_DEVICES} element={<ZoneManagementView />} />
        </Route>
        <Route element={<RoleRoute roles={['GOVERNMENT']} />}>
          <Route path={ROUTES.GOVERNMENT_DASHBOARD} element={<Suspense fallback={<Loading variant="pulse-tree" size="lg" text="Loading government operations..." className="py-24" />}><GovernmentOperationsPage view="dashboard" /></Suspense>} />
          <Route path={ROUTES.GOVERNMENT_TREES} element={<Suspense fallback={<Loading variant="pulse-tree" size="lg" text="Loading tree registry..." className="py-24" />}><GovernmentOperationsPage view="trees" /></Suspense>} />
          <Route path={ROUTES.GOVERNMENT_ORGANIZATIONS} element={<Suspense fallback={<Loading variant="pulse-tree" size="lg" text="Loading organizations..." className="py-24" />}><GovernmentOperationsPage view="organizations" /></Suspense>} />
          <Route path={ROUTES.GOVERNMENT_ZONES} element={<Suspense fallback={<Loading variant="pulse-tree" size="lg" text="Loading monitoring zones..." className="py-24" />}><GovernmentOperationsPage view="zones" /></Suspense>} />
          <Route path={ROUTES.GOVERNMENT_DEVICES} element={<Suspense fallback={<Loading variant="pulse-tree" size="lg" text="Loading devices..." className="py-24" />}><GovernmentOperationsPage view="devices" /></Suspense>} />
          <Route path={ROUTES.GOVERNMENT_MONITORING} element={<Suspense fallback={<Loading variant="pulse-tree" size="lg" text="Loading telemetry..." className="py-24" />}><GovernmentOperationsPage view="monitoring" /></Suspense>} />
        </Route>
        <Route path={ROUTES.ADOPTER_DASHBOARD} element={<AdopterDashboardPage />} />
        <Route path={ROUTES.ADOPTER_MY_TREES} element={<MyTreesPage />} />
        <Route path={ROUTES.ADOPTER_MONITORING} element={<AdopterMonitoringPage />} />
        <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />

        <Route path={ROUTES.IMPACT} element={<ImpactPage />} />

        <Route path={ROUTES.CARBON} element={<CarbonPage />} />

        <Route path={ROUTES.CARBON_CREDITS} element={<CarbonCreditsPage />} />

        <Route path={ROUTES.MY_TREES} element={<MyTreesPage />} />

        <Route path="/my-trees/:id" element={<MyTreeDetailPage />} />

        <Route path={ROUTES.TREE_DETAIL} element={<TreeDetailPage />} />

        <Route path={ROUTES.ESG_PORTFOLIO} element={<EsgPortfolioPage />} />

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
          element={<LeaderboardPage />}
        />

        <Route
          path={ROUTES.PROFILE}
          element={<ProfilePage />}
        />

        <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsPage />} />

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

        <Route path={ROUTES.FIELD_OPS} element={<FieldOpsPage />} />

        <Route element={<RoleRoute roles={['NGO', 'GOVERNMENT']} />}>
          <Route path="/monitoring-zones" element={<ZoneManagementView />} />
        </Route>
      </Route>

      {/* 3. Platform Admin Routes Layout */}
      <Route element={<RoleRoute roles={['ADMIN']} loginPath={ROUTES.ADMIN_LOGIN} />}>
        <Route element={<AdminLayout />}>
          <Route path={ROUTES.ADMIN} element={<Navigate to={ROUTES.ADMIN_DASHBOARD} replace />} />
          <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
          <Route path={ROUTES.ADMIN_USERS} element={<AdminUsersPage />} />
          <Route path={ROUTES.ADMIN_TREES} element={<AdminTreesPage />} />
          <Route path={ROUTES.ADMIN_ADOPTIONS} element={<AdminAdoptionsPage />} />
          <Route path={ROUTES.ADMIN_NGOS} element={<AdminOrganizationsPage type="NGO" />} />
          <Route path={ROUTES.ADMIN_GOVERNMENT} element={<AdminOrganizationsPage type="GOVERNMENT" />} />
          <Route path={ROUTES.ADMIN_MONITORING_ZONES} element={<AdminMonitoringZonesPage />} />
          <Route path={ROUTES.ADMIN_SENSORS} element={<AdminSensorsPage />} />
          <Route path={ROUTES.ADMIN_ENVIRONMENTAL_IMPACT} element={<AdminEnvironmentalImpactPage />} />
          <Route path={ROUTES.ADMIN_REPORTS} element={<AdminReportsPage />} />
          <Route path={ROUTES.ADMIN_SETTINGS} element={<AdminSettingsPage />} />

          {/* Legacy admin paths kept as redirects to their replacements */}
          <Route path={ROUTES.ADMIN_ZONES} element={<Navigate to={ROUTES.ADMIN_MONITORING_ZONES} replace />} />
          <Route path={ROUTES.ADMIN_DEVICES} element={<Navigate to={ROUTES.ADMIN_SENSORS} replace />} />
          <Route path={ROUTES.ADMIN_PROJECTS} element={<Navigate to={ROUTES.ADMIN_TREES} replace />} />
          <Route path={ROUTES.ADMIN_SPECIES} element={<Navigate to={ROUTES.ADMIN_TREES} replace />} />
          <Route path={ROUTES.ADMIN_AUDIT} element={<Navigate to={ROUTES.ADMIN_DASHBOARD} replace />} />
          <Route path={ROUTES.ADMIN_MRV} element={<Navigate to={ROUTES.ADMIN_ENVIRONMENTAL_IMPACT} replace />} />
          <Route path={ROUTES.ADMIN_CARBON} element={<Navigate to={ROUTES.ADMIN_ENVIRONMENTAL_IMPACT} replace />} />
        </Route>
      </Route>

      {/* Catch-all fallback */}
      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
};
