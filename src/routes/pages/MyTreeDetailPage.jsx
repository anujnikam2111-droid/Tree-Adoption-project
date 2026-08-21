import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  CheckCircle2,
  Droplets,
  Leaf,
  MapPin,
  ShieldCheck,
  Sprout,
  Trees,
  Upload,
  Wrench,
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
import { mockTrees, mockSpecies } from '@/mock';
import { loadPrototypeAdoptions } from '@/utils/adoptionStorage';
import { addTreeGrowthUpdate, getTreeGrowthUpdatesByTreeId } from '@/utils/treeUpdateStorage';

const speciesById = Object.fromEntries(mockSpecies.map((species) => [species.id, species]));

const formatDate = (dateValue) =>
  new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

const formatDayLabel = (dateValue) =>
  new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

const healthOptions = ['healthy', 'moderate_stress', 'monitoring', 'diseased'];

export const MyTreeDetailPage = () => {
  const { id } = useParams();
  const { showToast } = useToast();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    height: '',
    dbh: '',
    healthStatus: 'healthy',
    notes: '',
    photo: '',
  });
  const [errors, setErrors] = useState({});

  const adoptedTreeIds = new Set(loadPrototypeAdoptions().map((entry) => entry.treeId));
  const baseTree = mockTrees.find((tree) => tree.id === id) || null;

  if (!baseTree || !adoptedTreeIds.has(baseTree.id)) {
    return (
      <div className="py-10">
        <Card variant="warm" className="mx-auto max-w-xl p-8 text-center">
          <Trees className="mx-auto h-12 w-12 text-forest-700" />
          <h1 className="mt-4 text-2xl font-extrabold text-charcoal-900">Tree not found in your portfolio</h1>
          <p className="mt-2 text-sm text-charcoal-600">
            This tree is not currently part of your adopted trees list.
          </p>
          <Link to="/my-trees" className="mt-6 inline-block">
            <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to My Trees
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const tree = useMemo(() => {
    const updates = getTreeGrowthUpdatesByTreeId(baseTree.id);
    const latestUpdate = updates[0];

    if (!latestUpdate) {
      return {
        ...baseTree,
        currentMetrics: {
          ...baseTree.currentMetrics,
          heightMeters: Number(baseTree.currentMetrics?.heightMeters || 0),
          dbhCm: Number(baseTree.currentMetrics?.dbhCm || 0),
        },
      };
    }

    return {
      ...baseTree,
      health: latestUpdate.healthStatus || baseTree.health,
      currentMetrics: {
        ...baseTree.currentMetrics,
        heightMeters: Number(latestUpdate.height || baseTree.currentMetrics?.heightMeters || 0),
        dbhCm: Number(latestUpdate.dbh || baseTree.currentMetrics?.dbhCm || 0),
      },
      latestUpdate,
    };
  }, [baseTree, refreshKey]);

  const species = speciesById[tree.speciesId];
  const growthUpdates = getTreeGrowthUpdatesByTreeId(tree.id);

  const timelineEntries = useMemo(() => {
    const entries = [
      ...(tree.telemetryLogs || []).map((log) => ({
        id: log.id || `${tree.id}-log-${log.timestamp}`,
        date: log.timestamp,
        height: Number(log.heightMeters || 0),
        dbh: Number(log.dbhCm || 0),
        healthStatus: log.status || tree.health,
        notes: log.notes || 'Field verification snapshot',
        type: 'Field log',
      })),
      ...growthUpdates.map((update) => ({
        id: update.id,
        date: update.date,
        height: Number(update.height || 0),
        dbh: Number(update.dbh || 0),
        healthStatus: update.healthStatus,
        notes: update.notes || 'Growth update uploaded',
        type: 'Growth update',
        photo: update.photo,
      })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    return entries;
  }, [tree, growthUpdates]);

  const chartData = useMemo(() => {
    const entries = [...timelineEntries].sort((a, b) => new Date(a.date) - new Date(b.date));
    return entries.map((entry) => ({
      date: formatDayLabel(entry.date),
      height: Number(entry.height || 0),
      dbh: Number(entry.dbh || 0),
    }));
  }, [timelineEntries]);

  const estimatedBiomass = tree.currentMetrics?.estimatedBiomassKg || 0;
  const estimatedCarbon = tree.currentMetrics?.carbonSequesteredKg || 0;
  const maintenanceTasks = [
    { title: 'Watering check', status: tree.health === 'healthy' ? 'On track' : 'Needs review', detail: '2.1 L irrigation cycle for the next 3 days' },
    { title: 'Mulch replenishment', status: 'Scheduled', detail: 'Prepare organic mulch around root zone before week end' },
    { title: 'Canopy inspection', status: 'Pending', detail: 'Review foliage density and pest activity' },
  ];

  const photos = [
    species.imageUrl,
    ...(growthUpdates.filter((update) => update.photo).slice(0, 2).map((update) => update.photo)),
  ].filter(Boolean);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const handlePhotoUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, photo: String(reader.result) }));
    };
    reader.readAsDataURL(file);
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!form.date) nextErrors.date = 'Date is required';
    if (!form.height || Number(form.height) <= 0) nextErrors.height = 'Height must be greater than 0';
    if (!form.dbh || Number(form.dbh) <= 0) nextErrors.dbh = 'DBH must be greater than 0';
    if (!form.healthStatus) nextErrors.healthStatus = 'Health status is required';
    if (!form.notes || form.notes.trim().length < 10) nextErrors.notes = 'Notes should be at least 10 characters';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 700));

    const saved = addTreeGrowthUpdate(tree.id, {
      date: form.date,
      height: form.height,
      dbh: form.dbh,
      healthStatus: form.healthStatus,
      notes: form.notes,
      photo: form.photo,
    });

    setRefreshKey((value) => value + 1);
    setForm({
      date: new Date().toISOString().slice(0, 10),
      height: '',
      dbh: '',
      healthStatus: 'healthy',
      notes: '',
      photo: '',
    });
    setIsSubmitting(false);
    setIsUploadOpen(false);
    showToast({
      type: 'success',
      title: 'Growth update saved',
      message: `Your update for ${species.commonName} was stored locally and added to the timeline.`,
      duration: 4200,
    });

    if (saved) {
      const currentMetrics = tree.currentMetrics || {};
      const latestHeight = Number(form.height);
      const latestDbh = Number(form.dbh);
      tree.currentMetrics = {
        ...currentMetrics,
        heightMeters: latestHeight,
        dbhCm: latestDbh,
        carbonSequesteredKg: Math.max(currentMetrics.carbonSequesteredKg || 0, latestHeight * 18),
      };
    }
  };

  return (
    <div className="space-y-8 py-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/my-trees" className="inline-flex items-center gap-2 text-sm font-semibold text-forest-700">
          <ArrowLeft className="h-4 w-4" />
          Back to My Trees
        </Link>
        <Button variant="primary" leftIcon={<Upload className="h-4 w-4" />} onClick={() => setIsUploadOpen(true)}>
          Upload Growth Update
        </Button>
      </div>

      <Card variant="elevated" className="overflow-hidden">
        <div className="bg-gradient-to-r from-forest-700 to-emerald-600 px-6 py-6 text-white">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-100">My tree</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{species.commonName}</h1>
              <p className="mt-1 text-emerald-50">{species.scientificName}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <StatusBadge status={tree.health} label={tree.health === 'healthy' ? 'Healthy' : 'Monitoring'} />
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-5 md:p-6 xl:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-sm text-charcoal-600">
              <MapPin className="h-4 w-4 text-forest-700" />
              {tree.location}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Height</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{tree.currentMetrics?.heightMeters || 0} m</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">DBH</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{tree.currentMetrics?.dbhCm || 0} cm</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Planted</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{formatDate(tree.plantedDate)}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Updated</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{timelineEntries[0] ? formatDate(timelineEntries[0].date) : formatDate(tree.adoptionDate)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-forest-200 bg-forest-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">
              <ShieldCheck className="h-4 w-4" />
              Environmental impact
            </div>
            <div className="mt-4 space-y-3 text-sm text-charcoal-700">
              <p><span className="font-semibold text-charcoal-900">Carbon stored:</span> {estimatedCarbon.toFixed(1)} kg CO₂e</p>
              <p><span className="font-semibold text-charcoal-900">Biomass:</span> {estimatedBiomass.toFixed(1)} kg</p>
              <p><span className="font-semibold text-charcoal-900">Project:</span> {tree.projectName}</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Trees className="h-4 w-4 text-forest-700" />
            Tree overview
          </div>
          <p className="text-base leading-7 text-charcoal-700">
            {species.description} This tree is part of your active stewardship portfolio and is monitored through periodic growth updates and site assessments.
          </p>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Leaf className="h-4 w-4 text-forest-700" />
            Maintenance
          </div>
          <div className="space-y-3">
            {maintenanceTasks.map((task) => (
              <div key={task.title} className="rounded-2xl border border-warm-200 bg-warm-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-charcoal-900">{task.title}</p>
                  <StatusBadge status={task.status === 'On track' ? 'healthy' : task.status === 'Needs review' ? 'monitoring' : 'pending'} size="sm" label={task.status} />
                </div>
                <p className="mt-2 text-sm text-charcoal-600">{task.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card variant="elevated" className="p-5 md:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Growth timeline</p>
            <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Height progression</h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Live</span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#e7e0d6" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#5f6b5e', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#5f6b5e', fontSize: 12 }} axisLine={false} tickLine={false} unit="m" />
              <Tooltip
                formatter={(value) => [`${value} m`, 'Height']}
                contentStyle={{ borderRadius: 14, border: '1px solid #d8d0c4', background: '#fff' }}
              />
              <Line type="monotone" dataKey="height" stroke="#1b5e4b" strokeWidth={3} dot={{ r: 4, fill: '#1b5e4b' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Sprout className="h-4 w-4 text-forest-700" />
            Health monitoring
          </div>
          <div className="space-y-3">
            {timelineEntries.slice(0, 4).map((entry) => (
              <div key={entry.id} className="rounded-2xl border border-warm-200 bg-warm-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-charcoal-900">{entry.type}</p>
                  <StatusBadge status={entry.healthStatus} size="sm" label={entry.healthStatus} />
                </div>
                <p className="mt-2 text-sm text-charcoal-600">{entry.notes}</p>
                <p className="mt-2 text-xs text-charcoal-500">{formatDate(entry.date)}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Camera className="h-4 w-4 text-forest-700" />
            Photos
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {photos.map((photo, index) => (
              <img
                key={`${photo}-${index}`}
                src={photo}
                alt={`${species.commonName} photo ${index + 1}`}
                className="h-36 w-full rounded-2xl object-cover border border-warm-200"
              />
            ))}
          </div>
        </Card>
      </div>

      <Card variant="elevated" className="p-5 md:p-6">
        <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
          <Wrench className="h-4 w-4 text-forest-700" />
          Environmental impact
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-warm-200 bg-warm-50 p-4">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Biomass</p>
            <p className="mt-2 text-2xl font-extrabold text-charcoal-900">{estimatedBiomass.toFixed(1)} kg</p>
          </div>
          <div className="rounded-2xl border border-warm-200 bg-warm-50 p-4">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Stored carbon</p>
            <p className="mt-2 text-2xl font-extrabold text-charcoal-900">{estimatedCarbon.toFixed(1)} kg</p>
          </div>
          <div className="rounded-2xl border border-warm-200 bg-warm-50 p-4">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Watering cycle</p>
            <p className="mt-2 text-2xl font-extrabold text-charcoal-900">3.2 L</p>
          </div>
        </div>
      </Card>

      <Modal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload growth update" description="Prototype uploader: local only, no backend storage." maxWidth="2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-charcoal-700">Date</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleInputChange}
                className="w-full rounded-xl border border-warm-300 bg-white px-3 py-2.5 text-sm text-charcoal-900 outline-none ring-0 focus:border-forest-500"
              />
              {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-charcoal-700">Health status</label>
              <select
                name="healthStatus"
                value={form.healthStatus}
                onChange={handleInputChange}
                className="w-full rounded-xl border border-warm-300 bg-white px-3 py-2.5 text-sm text-charcoal-900 outline-none focus:border-forest-500"
              >
                {healthOptions.map((status) => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
              {errors.healthStatus && <p className="mt-1 text-xs text-red-600">{errors.healthStatus}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-charcoal-700">Height (m)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                name="height"
                value={form.height}
                onChange={handleInputChange}
                className="w-full rounded-xl border border-warm-300 bg-white px-3 py-2.5 text-sm text-charcoal-900 outline-none focus:border-forest-500"
                placeholder="2.6"
              />
              {errors.height && <p className="mt-1 text-xs text-red-600">{errors.height}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-charcoal-700">DBH (cm)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                name="dbh"
                value={form.dbh}
                onChange={handleInputChange}
                className="w-full rounded-xl border border-warm-300 bg-white px-3 py-2.5 text-sm text-charcoal-900 outline-none focus:border-forest-500"
                placeholder="8.4"
              />
              {errors.dbh && <p className="mt-1 text-xs text-red-600">{errors.dbh}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-charcoal-700">Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleInputChange}
              rows={4}
              className="w-full rounded-xl border border-warm-300 bg-white px-3 py-2.5 text-sm text-charcoal-900 outline-none focus:border-forest-500"
              placeholder="Describe the latest growth observation, foliage health, and site conditions."
            />
            {errors.notes && <p className="mt-1 text-xs text-red-600">{errors.notes}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-charcoal-700">Photo</label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="w-full cursor-pointer rounded-xl border border-dashed border-warm-300 bg-warm-50 px-3 py-3 text-sm text-charcoal-700 file:mr-3 file:rounded-lg file:border-0 file:bg-forest-700 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white"
            />
            {form.photo && (
              <img src={form.photo} alt="Preview" className="mt-3 h-32 w-full rounded-xl object-cover border border-warm-200" />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Save update
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MyTreeDetailPage;
