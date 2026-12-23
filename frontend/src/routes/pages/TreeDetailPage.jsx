import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Leaf,
  MapPin,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Trees,
  User,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { Loading } from '@/components/feedback/Loading';
import { authService, adoptionService, monitoringService, treeService } from '@/services';
import { TreeMonitoringSection } from '@/features/monitoring/TreeMonitoringSection';
import { mockSpecies } from '@/mock';

const speciesById = Object.fromEntries(mockSpecies.map((species) => [species.id, species]));

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85';

const healthLabels = {
  healthy: 'Healthy',
  moderate_stress: 'Moderate stress',
  monitoring: 'Monitoring',
  diseased: 'Attention needed',
  unknown: 'Not recorded',
};

const adoptionLabels = {
  available: 'Available',
  adopted: 'Adopted',
  reserved: 'Reserved',
};

const tabOptions = ['overview', 'monitoring', 'growth', 'health', 'carbon', 'updates'];

const toShortDate = (dateValue) => {
  if (!dateValue) return 'Not recorded';
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const metricValue = (value, suffix) => (value === null || value === undefined ? '—' : `${Number(value).toFixed(1)} ${suffix}`);

const buildGrowthData = (updates = []) => (
  updates
    .filter((update) => Number.isFinite(Number(update.height)))
    .slice()
    .sort((left, right) => new Date(left.date) - new Date(right.date))
    .map((update) => ({ date: toShortDate(update.date), height: Number(update.height) }))
    .slice(-6)
);

const AuthPrompt = ({ title, description }) => (
  <Card variant="warm" className="p-6 text-center">
    <ShieldCheck className="mx-auto h-9 w-9 text-forest-700" />
    <p className="mt-3 text-lg font-bold text-charcoal-900">{title}</p>
    <p className="mx-auto mt-1 max-w-md text-sm text-charcoal-600">{description}</p>
    <Link to="/login" className="mt-4 inline-block">
      <Button variant="primary">Sign in</Button>
    </Link>
  </Card>
);

export const TreeDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [isAdoptModalOpen, setIsAdoptModalOpen] = useState(false);
  const [adoptionError, setAdoptionError] = useState('');
  const [isAdopting, setIsAdopting] = useState(false);
  const [remoteTree, setRemoteTree] = useState(null);
  const [remoteAdoption, setRemoteAdoption] = useState(null);
  const [growthUpdates, setGrowthUpdates] = useState([]);
  const [isTreeLoading, setIsTreeLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    let mounted = true;
    setIsTreeLoading(true);
    treeService.getTreeById(id)
      .then((loadedTree) => {
        if (mounted) setRemoteTree(loadedTree);
      })
      .catch(() => {
        if (mounted) setRemoteTree(null);
      })
      .finally(() => {
        if (mounted) setIsTreeLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = authService.subscribe((user) => {
      if (!mounted) return;
      setCurrentUser(user);
      setAuthReady(true);
      if (!user) {
        setRemoteAdoption(null);
        return;
      }
      adoptionService.getAdoptions()
        .then((adoptions) => {
          if (!mounted) return;
          const adoption = adoptions.find((entry) => {
            const adoptedTreeId = typeof entry.treeId === 'object'
              ? entry.treeId._id || entry.treeId.treeCode
              : entry.treeId;
            return adoptedTreeId === id || entry.tree?.treeCode === id;
          });
          setRemoteAdoption(adoption || null);
        })
        .catch(() => {
          if (mounted) setRemoteAdoption(null);
        });
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [id]);

  useEffect(() => {
    if (!currentUser || !['growth', 'health', 'updates'].includes(activeTab)) return undefined;
    let mounted = true;
    monitoringService.getTreeGrowthUpdates(id)
      .then((updates) => {
        if (mounted) setGrowthUpdates(updates);
      })
      .catch(() => {
        if (mounted) setGrowthUpdates([]);
      });
    return () => {
      mounted = false;
    };
  }, [activeTab, currentUser, id]);

  const tree = remoteTree;

  if (isTreeLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading tree profile..." className="py-24" />;
  }

  if (!tree) {
    return (
      <div className="py-10">
        <Card variant="warm" className="mx-auto max-w-xl p-8 text-center">
          <Trees className="mx-auto h-12 w-12 text-forest-700" />
          <h1 className="mt-4 text-2xl font-extrabold text-charcoal-900">Tree not found</h1>
          <p className="mt-2 text-sm text-charcoal-600">
            This tree profile is not in the Firestore tree registry.
          </p>
          <Link to="/trees" className="mt-6 inline-block">
            <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to tree explorer
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const species = speciesById[tree.speciesId] || {
    id: tree.speciesId,
    commonName: tree.speciesName || 'Unidentified tree',
    scientificName: '',
    imageUrl: FALLBACK_IMAGE,
    description: '',
    growthRate: 'Unknown',
  };
  const projectLabel = tree.projectName || (tree.monitoringZoneId ? 'Shared monitoring zone' : 'Unassigned project');
  const projectRegion = tree.region || tree.location || 'Not recorded';

  const growthData = buildGrowthData(growthUpdates);
  const latestUpdate = growthUpdates[0] || null;

  const adoptionRecord = tree.adoptionRecord || remoteAdoption;
  const isAdopted = tree.adoptionStatus === 'adopted' || Boolean(adoptionRecord);

  const estimatedBiomass = tree.currentMetrics?.estimatedBiomassKg;
  const estimatedStoredCarbon = Number.isFinite(Number(estimatedBiomass))
    ? Math.round((Number(estimatedBiomass) / 2.3) * 10) / 10
    : null;
  const estimatedCo2e = tree.currentMetrics?.carbonSequesteredKg;
  const potentialContribution = Number.isFinite(Number(estimatedCo2e))
    ? Math.round(Number(estimatedCo2e) * 1.35 * 10) / 10
    : null;
  const verificationStatus = tree.verificationStatus
    ? String(tree.verificationStatus).toLowerCase() === 'verified' ? 'Verified' : String(tree.verificationStatus)
    : (latestUpdate ? 'Field monitoring recorded' : 'Not recorded');

  const openAdoptModal = () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    setIsAdoptModalOpen(true);
  };

  const handleAdoptConfirmation = async () => {
    setAdoptionError('');
    setIsAdopting(true);

    try {
      const adoption = await adoptionService.adopt(tree, species);
      setRemoteAdoption(adoption);
      setRemoteTree((current) => (current ? { ...current, adoptionStatus: 'adopted' } : current));
      setIsAdoptModalOpen(false);
      showToast({
        type: 'success',
        title: 'Adoption confirmed',
        message: `${species.commonName} was added to My Trees.`,
        duration: 5000,
      });
      navigate(`/certificates/${adoption.certificateId || adoption.id}`);
    } catch (error) {
      setAdoptionError(error.message || 'We could not complete this adoption. Please try again.');
    } finally {
      setIsAdopting(false);
    }
  };

  return (
    <div className="space-y-8 py-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/trees" className="inline-flex items-center gap-2 text-sm font-semibold text-forest-700">
          <ArrowLeft className="h-4 w-4" />
          Back to explorer
        </Link>
        <StatusBadge status={tree.health} label={healthLabels[tree.health] || tree.health} />
      </div>

      <div className="overflow-hidden rounded-[28px] border border-warm-200 bg-white shadow-card">
        <div className="relative h-80 md:h-[420px]">
          <img
            src={species.imageUrl}
            alt={species.commonName}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-black/10" />

          <div className="absolute inset-x-0 bottom-0 p-5 md:p-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-200">
                  {tree.id}
                </p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-5xl">
                  {species.commonName}
                </h1>
                <p className="mt-2 text-sm text-emerald-50 md:text-base">{species.scientificName}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <StatusBadge
                  status={tree.adoptionStatus === 'available' ? 'healthy' : 'monitoring'}
                  label={adoptionLabels[tree.adoptionStatus] || tree.adoptionStatus}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-5 md:p-7 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest-700">
                  {projectLabel}
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm text-charcoal-600">
                  <MapPin className="h-4 w-4 text-forest-700" />
                  {tree.location || 'Location not recorded'}
                </p>
              </div>
              <Button
                variant={isAdopted ? 'outline' : 'primary'}
                size="md"
                rightIcon={<Leaf className="h-4 w-4" />}
                onClick={openAdoptModal}
                disabled={isAdopted}
              >
                {isAdopted ? 'Adopted' : (currentUser ? 'Adopt this tree' : 'Sign in to adopt')}
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Planted</p>
                <p className="mt-2 flex items-center gap-2 text-sm font-bold text-charcoal-900">
                  <CalendarDays className="h-4 w-4 text-forest-700" />
                  {toShortDate(tree.plantedDate)}
                </p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Height</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">
                  {metricValue(tree.currentMetrics?.heightMeters, 'm')}
                </p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">DBH</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">
                  {metricValue(tree.currentMetrics?.dbhCm, 'cm')}
                </p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Estimated CO₂e</p>
                <p className="mt-2 text-lg font-extrabold text-forest-800">
                  {metricValue(estimatedCo2e, 'kg')}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-forest-200 bg-forest-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">
              <ShieldCheck className="h-4 w-4" />
              Adoption status
            </div>
            <div className="mt-4 space-y-3 text-sm text-charcoal-700">
              <p>
                <span className="font-semibold text-charcoal-900">Adopter:</span> {tree.adopterName || (isAdopted ? 'Adoption record on file' : 'Not adopted')}
              </p>
              <p>
                <span className="font-semibold text-charcoal-900">Status:</span>{' '}
                {adoptionLabels[tree.adoptionStatus] || tree.adoptionStatus}
              </p>
              <p>
                <span className="font-semibold text-charcoal-900">Project:</span> {projectLabel}
              </p>
              <p>
                <span className="font-semibold text-charcoal-900">Verification:</span> {verificationStatus}
              </p>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isAdoptModalOpen}
        onClose={() => setIsAdoptModalOpen(false)}
        title="Confirm adoption"
        description="This creates an adoption record in your GreenRoots account and issues an adoption certificate."
        maxWidth="lg"
      >
        <div className="space-y-5">
          <div className="rounded-2xl border border-warm-200 bg-warm-50 p-4">
            <div className="flex items-start gap-4">
              <img src={species.imageUrl} alt={species.commonName} className="h-20 w-20 rounded-xl object-cover" />
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-forest-700">{tree.id}</p>
                <h3 className="text-xl font-extrabold text-charcoal-900">{species.commonName}</h3>
                <p className="text-sm text-charcoal-600">{species.scientificName}</p>
                <p className="text-sm text-charcoal-700">{tree.location || 'Location not recorded'}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-warm-200 p-3.5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Project</p>
              <p className="mt-2 font-bold text-charcoal-900">{projectLabel}</p>
            </div>
            <div className="rounded-2xl border border-warm-200 p-3.5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Tree status</p>
              <p className="mt-2 font-bold text-charcoal-900">{adoptionLabels[tree.adoptionStatus] || tree.adoptionStatus}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
            This confirmation records your adoption in GreenRoots and issues an adoption certificate. It does not process a payment or issue a registry-backed carbon credit.
          </div>

          {adoptionError && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
              {adoptionError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsAdoptModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAdoptConfirmation} disabled={isAdopting}>
              {isAdopting ? 'Saving adoption...' : 'Confirm adoption'}
            </Button>
          </div>
        </div>
      </Modal>

      <div className="rounded-2xl border border-warm-200 bg-white p-2 shadow-subtle">
        <div className="flex flex-wrap gap-2">
          {tabOptions.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={[
                'rounded-xl px-4 py-2 text-sm font-semibold capitalize transition-colors cursor-pointer',
                activeTab === tab
                  ? 'bg-forest-700 text-white shadow-2xs'
                  : 'bg-warm-100 text-charcoal-700 hover:bg-warm-200',
              ].join(' ')}
            >
              {tab === 'monitoring' ? 'Shared Zone Monitoring' : tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <Card variant="elevated" className="p-5 md:p-6">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
              <Trees className="h-4 w-4 text-forest-700" />
              Tree overview
            </div>
            <p className="mt-4 text-base leading-7 text-charcoal-700">
              {species.description ? `${species.description} ` : ''}This profile follows a field-monitored restoration tree from planting to current growth conditions. The record reflects observed measurements and modeled estimates, not a registry-issued carbon credit.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Species type</p>
                <p className="mt-2 font-bold text-charcoal-900">{species.growthRate === 'Unknown' ? 'Not recorded' : `${species.growthRate} growth`}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Project / location</p>
                <p className="mt-2 font-bold text-charcoal-900">{projectRegion}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Monitoring</p>
                <p className="mt-2 font-bold text-charcoal-900">
                  {tree.monitoringZoneId ? 'Shared monitoring zone' : 'Not monitored'}
                </p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Adoption date</p>
                <p className="mt-2 font-bold text-charcoal-900">{toShortDate(adoptionRecord?.adoptedAt || adoptionRecord?.createdAt)}</p>
              </div>
            </div>
          </Card>

          <Card variant="elevated" className="p-5 md:p-6">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
              <TrendingUp className="h-4 w-4 text-forest-700" />
              Snapshot
            </div>
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-forest-200 bg-forest-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-forest-700">Estimated above-ground biomass</p>
                <p className="mt-2 text-2xl font-extrabold text-charcoal-900">{metricValue(estimatedBiomass, 'kg')}</p>
              </div>
              <div className="rounded-2xl border border-forest-200 bg-forest-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-forest-700">Estimated CO₂e</p>
                <p className="mt-2 text-2xl font-extrabold text-forest-800">{metricValue(estimatedCo2e, 'kg')}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'monitoring' && (
        authReady && currentUser
          ? <TreeMonitoringSection treeId={tree.id} treeCode={tree.code || tree.id} />
          : <AuthPrompt title="Sign in to view shared-zone monitoring" description="Telemetry for a monitoring zone is available to signed-in adopters, NGOs, and government users." />
      )}

      {activeTab === 'growth' && (
        !currentUser
          ? <AuthPrompt title="Sign in to view growth history" description="Field growth updates are shared with the tree's adopter and the managing organization." />
          : <Card variant="elevated" className="p-5 md:p-6">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
              <TrendingUp className="h-4 w-4 text-forest-700" />
              Growth history
            </div>
            {growthData.length > 0 ? (
              <>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={growthData} margin={{ top: 12, right: 18, left: 0, bottom: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e1d8" />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5f5a54' }} />
                      <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5f5a54' }} />
                      <Tooltip
                        formatter={(value) => [`${value} m`, 'Height']}
                        labelFormatter={(label) => `Date: ${label}`}
                      />
                      <Line type="monotone" dataKey="height" stroke="#1d6a4f" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-4 text-sm text-charcoal-600">
                  Height measurements recorded in field growth updates for this tree.
                </p>
              </>
            ) : (
              <p className="text-sm text-charcoal-600">No field growth updates have been recorded for this tree yet.</p>
            )}
          </Card>
      )}

      {activeTab === 'health' && (
        !currentUser
          ? <AuthPrompt title="Sign in to view health records" description="Field health assessments are shared with the tree's adopter and the managing organization." />
          : <Card variant="elevated" className="p-5 md:p-6">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
              <ShieldCheck className="h-4 w-4 text-forest-700" />
              Health timeline
            </div>
            <div className="space-y-4">
              {growthUpdates.length > 0 ? growthUpdates.map((update, index) => (
                <div key={`${update.id || update.date}-${index}`} className="relative pl-8">
                  <div className="absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full bg-forest-600" />
                  <div className="border-l border-warm-200 pl-5 pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-charcoal-900">{toShortDate(update.date)}</p>
                      <StatusBadge
                        status={update.healthStatus || tree.health}
                        label={healthLabels[update.healthStatus || tree.health] || (update.healthStatus || tree.health)}
                        size="sm"
                      />
                    </div>
                    <p className="mt-2 text-sm text-charcoal-700">{update.notes}</p>
                    <p className="mt-2 flex items-center gap-2 text-xs text-charcoal-500">
                      <User className="h-3.5 w-3.5" />
                      Field monitoring team
                    </p>
                  </div>
                </div>
              )) : (
                <p className="text-sm text-charcoal-600">No field health assessments have been recorded for this tree yet.</p>
              )}
            </div>
          </Card>
      )}

      {activeTab === 'carbon' && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Card variant="elevated" className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Above-ground biomass</p>
            <p className="mt-3 text-2xl font-extrabold text-charcoal-900">{metricValue(estimatedBiomass, 'kg')}</p>
            <p className="mt-2 text-sm text-charcoal-600">Estimated above-ground biomass based on observed measurements.</p>
          </Card>
          <Card variant="elevated" className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Estimated carbon stored</p>
            <p className="mt-3 text-2xl font-extrabold text-charcoal-900">{estimatedStoredCarbon === null ? '—' : `${estimatedStoredCarbon.toFixed(1)} kg C`}</p>
            <p className="mt-2 text-sm text-charcoal-600">Model-based estimate using current biomass assumptions.</p>
          </Card>
          <Card variant="elevated" className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Estimated CO₂e</p>
            <p className="mt-3 text-2xl font-extrabold text-forest-800">{metricValue(estimatedCo2e, 'kg')}</p>
            <p className="mt-2 text-sm text-charcoal-600">Estimated climate impact value for this tree profile.</p>
          </Card>
          <Card variant="elevated" className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Potential carbon contribution</p>
            <p className="mt-3 text-2xl font-extrabold text-charcoal-900">{potentialContribution === null ? '—' : `${potentialContribution.toFixed(1)} kg`}</p>
            <p className="mt-2 text-sm text-charcoal-600">Potential contribution based on modeled future growth and survival assumptions.</p>
          </Card>
          <Card variant="elevated" className="p-5 md:col-span-2 xl:col-span-2">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
              <CheckCircle2 className="h-4 w-4 text-forest-700" />
              Verification status
            </div>
            <p className="mt-3 text-xl font-extrabold text-charcoal-900">{verificationStatus}</p>
            <p className="mt-2 text-sm text-charcoal-600">
              This tree has been verified through field monitoring and modeled carbon estimates. It is not automatically issued as a carbon credit and is not a registry-backed offset certificate.
            </p>
          </Card>
        </div>
      )}

      {activeTab === 'updates' && (
        !currentUser
          ? <AuthPrompt title="Sign in to view field updates" description="Growth updates and field notes are shared with the tree's adopter and the managing organization." />
          : <div className="space-y-4">
            {growthUpdates.length > 0 ? (
              growthUpdates.map((update, index) => (
                <Card key={`${update.id || update.date}-${index}`} variant="elevated" className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest-700">Update</p>
                      <p className="mt-1 text-lg font-extrabold text-charcoal-900">{toShortDate(update.date)}</p>
                    </div>
                    <StatusBadge
                      status={update.healthStatus || tree.health}
                      label={healthLabels[update.healthStatus || tree.health] || (update.healthStatus || tree.health)}
                      size="sm"
                    />
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-[1fr_0.7fr]">
                    <div>
                      <p className="text-sm leading-7 text-charcoal-700">{update.notes}</p>
                      <p className="mt-4 flex items-center gap-2 text-xs text-charcoal-500">
                        <Clock3 className="h-3.5 w-3.5" />
                        Height {metricValue(update.height, 'm')} · DBH {metricValue(update.dbh, 'cm')}
                      </p>
                    </div>
                    {update.photo && (
                      <div className="overflow-hidden rounded-2xl border border-warm-200">
                        <img src={update.photo} alt="Tree monitoring update" className="h-36 w-full object-cover" />
                      </div>
                    )}
                  </div>
                </Card>
              ))
            ) : (
              <Card variant="warm" className="p-6 text-center">
                <Sprout className="mx-auto h-9 w-9 text-forest-700" />
                <p className="mt-3 text-lg font-bold text-charcoal-900">No updates yet</p>
                <p className="mt-1 text-sm text-charcoal-600">Field monitoring updates will appear here as they are recorded.</p>
              </Card>
            )}
          </div>
      )}

      <Card variant="elevated" className="p-5 md:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
          <MapPin className="h-4 w-4 text-forest-700" />
          Location and map
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-3 text-sm text-charcoal-700">
            <p>
              <span className="font-semibold text-charcoal-900">Project:</span> {projectLabel}
            </p>
            <p>
              <span className="font-semibold text-charcoal-900">Region:</span> {projectRegion}
            </p>
            <p>
              <span className="font-semibold text-charcoal-900">Coordinates:</span>{' '}
              {tree.coordinates ? `${tree.coordinates[0]}, ${tree.coordinates[1]}` : 'Not recorded'}
            </p>
            <p>
              <span className="font-semibold text-charcoal-900">Location:</span> {tree.location || 'Not recorded'}
            </p>
          </div>

          <div className="relative h-64 overflow-hidden rounded-3xl border border-warm-200 bg-[radial-gradient(circle_at_top,_rgba(63,138,90,0.22),_rgba(228,237,226,1)_50%,_rgba(225,220,210,1)_100%)]">
            <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(50,69,51,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(50,69,51,0.15)_1px,transparent_1px)] [background-size:28px_28px]" />
            <div className="absolute left-[42%] top-[38%] flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-forest-700 shadow-lg shadow-forest-700/30 ring-8 ring-forest-200">
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
            </div>
            <div className="absolute bottom-4 left-4 rounded-2xl border border-white/60 bg-white/70 px-3 py-2 shadow-sm backdrop-blur-sm">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Site marker</p>
              <p className="mt-1 text-sm font-bold text-charcoal-900">{tree.location || 'Location not recorded'}</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default TreeDetailPage;
