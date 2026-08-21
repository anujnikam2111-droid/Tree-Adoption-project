import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
import { mockProjects, mockSpecies, mockTrees } from '@/mock';
import { addPrototypeAdoption, getPrototypeAdoptionByTreeId } from '@/utils/adoptionStorage';

const speciesById = Object.fromEntries(mockSpecies.map((species) => [species.id, species]));
const projectById = Object.fromEntries(mockProjects.map((project) => [project.id, project]));

const healthLabels = {
  healthy: 'Healthy',
  moderate_stress: 'Moderate stress',
  monitoring: 'Monitoring',
  diseased: 'Attention needed',
};

const adoptionLabels = {
  available: 'Available',
  adopted: 'Adopted',
  reserved: 'Reserved',
};

const tabOptions = ['overview', 'growth', 'health', 'carbon', 'updates'];

const toShortDate = (dateValue) =>
  new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

const buildGrowthData = (tree) => {
  const logs = [...(tree.telemetryLogs || [])].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  );

  const points = [];

  if (logs.length > 0) {
    logs.forEach((entry) => {
      points.push({
        date: toShortDate(entry.timestamp),
        height: Number(entry.heightMeters || 0),
        label: entry.notes || 'Field inspection',
      });
    });
  }

  const baseDate = new Date(tree.plantedDate);
  const plantedHeight = Math.max(0.5, (tree.currentMetrics?.heightMeters || 1) * 0.25);

  points.unshift({
    date: toShortDate(baseDate),
    height: Number(plantedHeight.toFixed(2)),
    label: 'Planted',
  });

  const currentPoint = {
    date: toShortDate(new Date()),
    height: Number((tree.currentMetrics?.heightMeters || 0).toFixed(2)),
    label: 'Current monitoring snapshot',
  };

  const lastPoint = points[points.length - 1];
  if (!lastPoint || lastPoint.height !== currentPoint.height) {
    points.push(currentPoint);
  }

  return points.slice(-6);
};

export const TreeDetailPage = () => {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [isAdoptModalOpen, setIsAdoptModalOpen] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [localTreeState, setLocalTreeState] = useState(null);
  const { showToast } = useToast();

  const tree = useMemo(() => {
    const baseTree = mockTrees.find((item) => item.id === id) || null;
    if (!baseTree) return null;

    const adoptedEntry = getPrototypeAdoptionByTreeId(baseTree.id);
    if (adoptedEntry) {
      return {
        ...baseTree,
        adoptionStatus: 'adopted',
        adopterName: 'Prototype adopter',
      };
    }

    return baseTree;
  }, [id, isConfirmed]);

  useEffect(() => {
    setLocalTreeState(tree);
  }, [tree]);

  const species = tree ? speciesById[tree.speciesId] : null;
  const project = tree ? projectById[tree.projectId] : null;

  if (!tree || !species || !project) {
    return (
      <div className="py-10">
        <Card variant="warm" className="mx-auto max-w-xl p-8 text-center">
          <Trees className="mx-auto h-12 w-12 text-forest-700" />
          <h1 className="mt-4 text-2xl font-extrabold text-charcoal-900">Tree not found</h1>
          <p className="mt-2 text-sm text-charcoal-600">
            This tree profile could not be found in the mock inventory.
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

  const growthData = buildGrowthData(tree);
  const latestLog = [...(tree.telemetryLogs || [])].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  )[0];

  const adoptionRecord = getPrototypeAdoptionByTreeId(tree.id);
  const isAdopted = tree.adoptionStatus === 'adopted' || Boolean(adoptionRecord);

  const estimatedBiomass = tree.currentMetrics?.estimatedBiomassKg || 0;
  const estimatedStoredCarbon = Math.round((estimatedBiomass / 2.3) * 10) / 10;
  const estimatedCo2e = tree.currentMetrics?.carbonSequesteredKg || 0;
  const potentialContribution = Math.round((estimatedCo2e * 1.35) * 10) / 10;
  const verificationStatus = latestLog?.isVerified ? 'Field verification complete' : 'Pending field review';

  const handleAdoptConfirmation = () => {
    const adoption = addPrototypeAdoption(tree, species);
    setIsConfirmed(true);
    setLocalTreeState((current) => ({
      ...current,
      adoptionStatus: 'adopted',
      adopterName: 'Prototype adopter',
    }));
    setIsAdoptModalOpen(false);
    showToast({
      type: 'success',
      title: 'Prototype adoption confirmed',
      message: `${species.commonName} was added to My Trees. Demo-only flow: payment was not processed and no carbon credit was issued.`,
      duration: 5000,
    });

    if (adoption?.certificateId) {
      window.location.href = `/certificates/${adoption.certificateId}`;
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
                  {project.name}
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm text-charcoal-600">
                  <MapPin className="h-4 w-4 text-forest-700" />
                  {tree.location}
                </p>
              </div>
              <Button
                variant={isAdopted ? 'outline' : 'primary'}
                size="md"
                rightIcon={<Leaf className="h-4 w-4" />}
                onClick={() => setIsAdoptModalOpen(true)}
                disabled={isAdopted}
              >
                {isAdopted ? 'Adopted' : 'Adopt this tree'}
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
                  {tree.currentMetrics?.heightMeters || 0} m
                </p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">DBH</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">
                  {tree.currentMetrics?.dbhCm || 0} cm
                </p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Estimated CO₂e</p>
                <p className="mt-2 text-lg font-extrabold text-forest-800">
                  {estimatedCo2e} kg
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
                <span className="font-semibold text-charcoal-900">Adopter:</span> {tree.adopterName}
              </p>
              <p>
                <span className="font-semibold text-charcoal-900">Status:</span>{' '}
                {adoptionLabels[tree.adoptionStatus] || tree.adoptionStatus}
              </p>
              <p>
                <span className="font-semibold text-charcoal-900">Project:</span> {project.name}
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
        title="Prototype adoption confirmation"
        description="This is a front-end demo flow. No payment or credit issuance is processed."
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
                <p className="text-sm text-charcoal-700">{tree.location}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-warm-200 p-3.5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Project</p>
              <p className="mt-2 font-bold text-charcoal-900">{project.name}</p>
            </div>
            <div className="rounded-2xl border border-warm-200 p-3.5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Tree status</p>
              <p className="mt-2 font-bold text-charcoal-900">{adoptionLabels[tree.adoptionStatus] || tree.adoptionStatus}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
            This prototype confirms the adoption experience in the interface only. The app does not process real payment, issue a registry-backed carbon credit, or finalize any legal transaction.
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsAdoptModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAdoptConfirmation}>
              Confirm adoption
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
                'rounded-xl px-4 py-2 text-sm font-semibold capitalize transition-colors',
                activeTab === tab
                  ? 'bg-forest-700 text-white'
                  : 'bg-warm-100 text-charcoal-700 hover:bg-warm-200',
              ].join(' ')}
            >
              {tab}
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
              {species.description} This profile follows a field-monitored restoration tree from planting to current growth conditions. The record reflects observed measurements and modeled estimates, not a registry-issued carbon credit.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Species type</p>
                <p className="mt-2 font-bold text-charcoal-900">{species.growthRate} growth</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Project region</p>
                <p className="mt-2 font-bold text-charcoal-900">{project.region}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Monitoring</p>
                <p className="mt-2 font-bold text-charcoal-900">{verificationStatus}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Adoption date</p>
                <p className="mt-2 font-bold text-charcoal-900">{toShortDate(tree.adoptionDate)}</p>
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
                <p className="mt-2 text-2xl font-extrabold text-charcoal-900">{estimatedBiomass.toFixed(1)} kg</p>
              </div>
              <div className="rounded-2xl border border-forest-200 bg-forest-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-forest-700">Estimated CO₂e</p>
                <p className="mt-2 text-2xl font-extrabold text-forest-800">{estimatedCo2e.toFixed(1)} kg</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'growth' && (
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <TrendingUp className="h-4 w-4 text-forest-700" />
            Growth history
          </div>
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
            Height over time reflects the field telemetry record and current allometric estimate for this tree.
          </p>
        </Card>
      )}

      {activeTab === 'health' && (
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <ShieldCheck className="h-4 w-4 text-forest-700" />
            Health timeline
          </div>
          <div className="space-y-4">
            {[(tree.telemetryLogs || []).length > 0 ? tree.telemetryLogs : [{
              timestamp: tree.plantedDate,
              notes: 'Tree planted and baseline health assessment captured.',
              healthStatus: tree.health,
              foresterName: 'Field team',
            }]].map((log, index) => (
              <div key={`${log.timestamp}-${index}`} className="relative pl-8">
                <div className="absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full bg-forest-600" />
                <div className="border-l border-warm-200 pl-5 pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-charcoal-900">{toShortDate(log.timestamp)}</p>
                    <StatusBadge status={log.healthStatus || tree.health} label={healthLabels[log.healthStatus || tree.health] || (log.healthStatus || tree.health)} size="sm" />
                  </div>
                  <p className="mt-2 text-sm text-charcoal-700">{log.notes}</p>
                  <p className="mt-2 flex items-center gap-2 text-xs text-charcoal-500">
                    <User className="h-3.5 w-3.5" />
                    {log.foresterName || 'Field monitoring team'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === 'carbon' && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Card variant="elevated" className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Above-ground biomass</p>
            <p className="mt-3 text-2xl font-extrabold text-charcoal-900">{estimatedBiomass.toFixed(1)} kg</p>
            <p className="mt-2 text-sm text-charcoal-600">Estimated above-ground biomass based on observed measurements.</p>
          </Card>
          <Card variant="elevated" className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Estimated carbon stored</p>
            <p className="mt-3 text-2xl font-extrabold text-charcoal-900">{estimatedStoredCarbon.toFixed(1)} kg C</p>
            <p className="mt-2 text-sm text-charcoal-600">Model-based estimate using current biomass assumptions.</p>
          </Card>
          <Card variant="elevated" className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Estimated CO₂e</p>
            <p className="mt-3 text-2xl font-extrabold text-forest-800">{estimatedCo2e.toFixed(1)} kg</p>
            <p className="mt-2 text-sm text-charcoal-600">Estimated climate impact value for this tree profile.</p>
          </Card>
          <Card variant="elevated" className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Potential carbon contribution</p>
            <p className="mt-3 text-2xl font-extrabold text-charcoal-900">{potentialContribution.toFixed(1)} kg</p>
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
        <div className="space-y-4">
          {(tree.telemetryLogs || []).length > 0 ? (
            tree.telemetryLogs
              .slice()
              .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
              .map((log, index) => (
                <Card key={`${log.id || log.timestamp}-${index}`} variant="elevated" className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest-700">Update</p>
                      <p className="mt-1 text-lg font-extrabold text-charcoal-900">{toShortDate(log.timestamp)}</p>
                    </div>
                    <StatusBadge status={log.healthStatus || tree.health} label={healthLabels[log.healthStatus || tree.health] || (log.healthStatus || tree.health)} size="sm" />
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-[1fr_0.7fr]">
                    <div>
                      <p className="text-sm leading-7 text-charcoal-700">{log.notes}</p>
                      <p className="mt-4 flex items-center gap-2 text-xs text-charcoal-500">
                        <Clock3 className="h-3.5 w-3.5" />
                        {log.weatherCondition || 'Field monitoring update'}
                      </p>
                    </div>
                    <div className="overflow-hidden rounded-2xl border border-warm-200">
                      <img src={log.photoUrl || species.imageUrl} alt="Tree monitoring update" className="h-36 w-full object-cover" />
                    </div>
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
              <span className="font-semibold text-charcoal-900">Project:</span> {project.name}
            </p>
            <p>
              <span className="font-semibold text-charcoal-900">Region:</span> {project.region}
            </p>
            <p>
              <span className="font-semibold text-charcoal-900">Coordinates:</span> {tree.coordinates?.[0]}, {tree.coordinates?.[1]}
            </p>
            <p>
              <span className="font-semibold text-charcoal-900">Location:</span> {tree.location}
            </p>
          </div>

          <div className="relative h-64 overflow-hidden rounded-3xl border border-warm-200 bg-[radial-gradient(circle_at_top,_rgba(63,138,90,0.22),_rgba(228,237,226,1)_50%,_rgba(225,220,210,1)_100%)]">
            <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(50,69,51,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(50,69,51,0.15)_1px,transparent_1px)] [background-size:28px_28px]" />
            <div className="absolute left-[42%] top-[38%] flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-forest-700 shadow-lg shadow-forest-700/30 ring-8 ring-forest-200">
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
            </div>
            <div className="absolute bottom-4 left-4 rounded-2xl border border-white/60 bg-white/70 px-3 py-2 shadow-sm backdrop-blur-sm">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Site marker</p>
              <p className="mt-1 text-sm font-bold text-charcoal-900">{tree.location}</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default TreeDetailPage;
