import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Camera,
  Leaf,
  MapPin,
  ShieldCheck,
  Sprout,
  Trees,
  Upload,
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
import { EmptyState } from '@/components/feedback/EmptyState';
import { Loading } from '@/components/feedback/Loading';
import { mockSpecies } from '@/mock';
import { adoptionService, authService, monitoringService, treeService } from '@/services';
import { TreeMonitoringSection } from '@/features/monitoring/TreeMonitoringSection';

const speciesById = Object.fromEntries(mockSpecies.map((species) => [species.id, species]));

const healthOptions = ['healthy', 'moderate_stress', 'monitoring', 'diseased'];

const healthLabels = {
  healthy: 'Healthy',
  moderate_stress: 'Moderate stress',
  monitoring: 'In monitoring',
  diseased: 'Needs attention',
};

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

const parseDate = (value) => {
  if (!value) return null;
  const date = typeof value === 'string' && dateOnlyPattern.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
  const date = parseDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatDayLabel = (value) => {
  const date = parseDate(value);
  if (!date) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const toPositiveMetric = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

const toMetric = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const formatMetric = (value, unit) => (
  value == null ? '—' : `${Number(value.toFixed(1)).toLocaleString()} ${unit}`
);

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(new Error('We could not read the selected image.'));
  reader.readAsDataURL(file);
});

const loadImage = (source) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('The selected file is not a valid image.'));
  image.src = source;
});

const MAX_PHOTO_LENGTH = 380000;

const compressImage = async (file) => {
  const source = await readFileAsDataUrl(file);
  const image = await loadImage(source);
  const maxDimension = 1400;
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  if (!context) return source;

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > MAX_PHOTO_LENGTH && quality > 0.4) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  if (dataUrl.length > 400000) {
    throw new Error('Please choose a smaller image (under 300 KB).');
  }
  return dataUrl;
};

export const MyTreeDetailPage = () => {
  const { id } = useParams();
  const { showToast } = useToast();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPhotoProcessing, setIsPhotoProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [adoptionRecord, setAdoptionRecord] = useState(null);
  const [growthUpdates, setGrowthUpdates] = useState([]);
  const [editingUpdateId, setEditingUpdateId] = useState(null);
  const [deletingUpdateId, setDeletingUpdateId] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    height: '',
    dbh: '',
    healthStatus: 'healthy',
    notes: '',
    photo: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let isMounted = true;

    setIsLoading(true);
    setLoadError('');
    setNotFound(false);
    setAdoptionRecord(null);
    setGrowthUpdates([]);

    (async () => {
      try {
        const adoptions = await adoptionService.getAdoptions();
        const adoption = adoptions.find((entry) => {
          const treeId = entry.tree?.id || entry.tree?._id || entry.tree?.treeCode || entry.treeId;
          return treeId === id;
        });

        if (!isMounted) return;
        if (!adoption) {
          setNotFound(true);
          return;
        }

        setAdoptionRecord(adoption);
        const updates = await monitoringService.getTreeGrowthUpdates(id);
        if (isMounted) setGrowthUpdates(updates);
      } catch (error) {
        if (isMounted) setLoadError(error.message || 'We could not load this tree. Please try again.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    let isMounted = true;
    authService.getCurrentUser()
      .then((user) => {
        if (isMounted) setCurrentUser(user);
      })
      .catch(() => {
        if (isMounted) setCurrentUser(null);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const tree = useMemo(() => {
    if (!adoptionRecord?.tree) return null;
    return treeService.toFrontendTree(adoptionRecord.tree);
  }, [adoptionRecord]);

  const latestUpdate = growthUpdates[0] || null;
  const species = tree
    ? speciesById[tree.speciesId] || {
      commonName: tree.speciesName || tree.speciesId || 'Adopted tree',
      scientificName: '',
      description: 'This tree is part of your adoption portfolio. Field growth updates recorded here build its monitoring timeline.',
      imageUrl: null,
    }
    : null;

  const healthStatus = latestUpdate?.healthStatus || null;
  const height = toPositiveMetric(latestUpdate?.height) ?? toPositiveMetric(tree?.currentMetrics?.heightMeters);
  const dbh = toPositiveMetric(latestUpdate?.dbh) ?? toPositiveMetric(tree?.currentMetrics?.dbhCm);
  const carbonStored = toMetric(tree?.currentMetrics?.carbonSequesteredKg);
  const biomass = toMetric(tree?.currentMetrics?.estimatedBiomassKg);
  const monitoringZoneId = tree?.monitoringZoneId || tree?.activeMonitoringZoneId;

  const timelineEntries = useMemo(
    () => [...growthUpdates].sort((left, right) => (
      String(right.date).localeCompare(String(left.date))
      || String(right.createdAt).localeCompare(String(left.createdAt))
    )),
    [growthUpdates],
  );

  const chartData = useMemo(
    () => [...growthUpdates]
      .sort((left, right) => new Date(left.date) - new Date(right.date))
      .map((update) => ({
        date: formatDayLabel(update.date),
        height: Number(update.height || 0),
      })),
    [growthUpdates],
  );

  const photos = useMemo(
    () => [
      species?.imageUrl,
      ...timelineEntries.filter((update) => update.photo).map((update) => update.photo),
    ].filter(Boolean),
    [species, timelineEntries],
  );

  const adoptionDate = adoptionRecord?.adoptedAt || adoptionRecord?.createdAt;
  const certificateId = adoptionRecord?.certificateId || adoptionRecord?.id;

  const canManageUpdate = (update) => Boolean(
    currentUser?.id && update.createdBy && update.createdBy === currentUser.id,
  );

  const openCreateModal = () => {
    setEditingUpdateId(null);
    setSubmitError('');
    setErrors({});
    setForm({
      date: new Date().toISOString().slice(0, 10),
      height: latestUpdate ? String(latestUpdate.height) : '',
      dbh: latestUpdate ? String(latestUpdate.dbh) : '',
      healthStatus: latestUpdate?.healthStatus || 'healthy',
      notes: '',
      photo: '',
    });
    setIsUploadOpen(true);
  };

  const openEditModal = (update) => {
    if (!update) return;
    setEditingUpdateId(update.id);
    setSubmitError('');
    setErrors({});
    setForm({
      date: update.date,
      height: String(update.height),
      dbh: String(update.dbh),
      healthStatus: update.healthStatus,
      notes: update.notes || '',
      photo: update.photo || '',
    });
    setIsUploadOpen(true);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrors((current) => ({ ...current, photo: '' }));

    if (!file.type.startsWith('image/')) {
      setErrors((current) => ({ ...current, photo: 'Choose a PNG, JPEG, or WebP image.' }));
      event.target.value = '';
      return;
    }

    setIsPhotoProcessing(true);
    try {
      const photo = await compressImage(file);
      setForm((current) => ({ ...current, photo }));
    } catch (error) {
      setErrors((current) => ({ ...current, photo: error.message }));
    } finally {
      setIsPhotoProcessing(false);
      event.target.value = '';
    }
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!form.date) nextErrors.date = 'Date is required';
    if (!form.height || Number(form.height) < 0.1 || Number(form.height) > 120) nextErrors.height = 'Height must be between 0.1 m and 120 m';
    if (!form.dbh || Number(form.dbh) < 0.5 || Number(form.dbh) > 500) nextErrors.dbh = 'DBH must be between 0.5 cm and 500 cm';
    if (!form.healthStatus) nextErrors.healthStatus = 'Health status is required';
    if (!form.notes || form.notes.trim().length < 10) nextErrors.notes = 'Notes should be at least 10 characters';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const payload = {
        date: form.date,
        height: Number(form.height),
        dbh: Number(form.dbh),
        healthStatus: form.healthStatus,
        notes: form.notes.trim(),
        photo: form.photo,
      };
      const saved = editingUpdateId
        ? await monitoringService.updateTreeGrowthUpdate(id, editingUpdateId, payload)
        : await monitoringService.createTreeGrowthUpdate(id, payload);

      setGrowthUpdates((current) => {
        const next = editingUpdateId
          ? current.map((update) => (update.id === saved.id ? saved : update))
          : [saved, ...current];
        return next.sort((left, right) => (
          String(right.date).localeCompare(String(left.date))
          || String(right.createdAt).localeCompare(String(left.createdAt))
        ));
      });
      setIsUploadOpen(false);
      showToast({
        type: 'success',
        title: editingUpdateId ? 'Growth update updated' : 'Growth update saved',
        message: `Your field update for ${species.commonName} was saved to its monitoring timeline.`,
        duration: 4200,
      });
    } catch (error) {
      setSubmitError(error.message || 'We could not save this monitoring update. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUpdate = async (updateId) => {
    if (!window.confirm('Delete this monitoring update? This cannot be undone.')) return;

    setDeletingUpdateId(updateId);
    try {
      await monitoringService.deleteTreeGrowthUpdate(id, updateId);
      setGrowthUpdates((current) => current.filter((update) => update.id !== updateId));
      showToast({
        type: 'success',
        title: 'Growth update deleted',
        message: 'The monitoring update was removed from this tree timeline.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Could not delete update',
        message: error.message || 'Please try again.',
      });
    } finally {
      setDeletingUpdateId(null);
    }
  };

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading your adopted tree..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <EmptyState
          icon={AlertTriangle}
          title="Tree unavailable"
          description={loadError}
          actionLabel="Try again"
          onAction={() => window.location.reload()}
        />
      </div>
    );
  }

  if (notFound || !tree) {
    return (
      <div className="py-10">
        <Card variant="warm" className="mx-auto max-w-xl p-8 text-center">
          <Trees className="mx-auto h-12 w-12 text-forest-700" />
          <h1 className="mt-4 text-2xl font-extrabold text-charcoal-900">Tree not found in your portfolio</h1>
          <p className="mt-2 text-sm text-charcoal-600">
            This tree is not part of your active adoptions.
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

  return (
    <div className="space-y-8 py-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/my-trees" className="inline-flex items-center gap-2 text-sm font-semibold text-forest-700">
          <ArrowLeft className="h-4 w-4" />
          Back to My Trees
        </Link>
        <Button variant="primary" leftIcon={<Upload className="h-4 w-4" />} onClick={openCreateModal}>
          Upload Growth Update
        </Button>
      </div>

      <Card variant="elevated" className="overflow-hidden">
        <div className="bg-gradient-to-r from-forest-700 to-emerald-600 px-6 py-6 text-white">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-100">My tree</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{species.commonName}</h1>
              {species.scientificName && <p className="mt-1 text-emerald-50">{species.scientificName}</p>}
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100">{tree.treeCode || tree.id}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <StatusBadge
                status={healthStatus || 'no_data'}
                label={healthStatus ? healthLabels[healthStatus] || healthStatus : 'Awaiting first field update'}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-5 md:p-6 xl:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-sm text-charcoal-600">
              <MapPin className="h-4 w-4 text-forest-700" />
              {tree.location || 'Location recorded in the project registry'}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Height</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{formatMetric(height, 'm')}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">DBH</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{formatMetric(dbh, 'cm')}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Planted</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{formatDate(tree.plantedDate)}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Adopted</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{formatDate(adoptionDate)}</p>
              </div>
              <div className="rounded-2xl border border-warm-200 bg-warm-50 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Updated</p>
                <p className="mt-2 text-lg font-extrabold text-charcoal-900">{latestUpdate ? formatDate(latestUpdate.date) : '—'}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-forest-200 bg-forest-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">
              <ShieldCheck className="h-4 w-4" />
              Environmental impact
            </div>
            <div className="mt-4 space-y-3 text-sm text-charcoal-700">
              <p><span className="font-semibold text-charcoal-900">Monitoring zone:</span> {monitoringZoneId || 'Not assigned'}</p>
              <p><span className="font-semibold text-charcoal-900">Carbon stored:</span> {carbonStored == null ? 'Pending field data' : `${carbonStored.toFixed(1)} kg CO₂e`}</p>
              <p><span className="font-semibold text-charcoal-900">Biomass:</span> {biomass == null ? 'Pending field data' : `${biomass.toFixed(1)} kg`}</p>
              <p><span className="font-semibold text-charcoal-900">Last observation:</span> {latestUpdate ? formatDate(latestUpdate.date) : 'None recorded'}</p>
            </div>
          </div>
        </div>
      </Card>

      <TreeMonitoringSection treeId={tree.id} treeCode={tree.treeCode || tree.id} />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Trees className="h-4 w-4 text-forest-700" />
            Tree overview
          </div>
          <p className="text-base leading-7 text-charcoal-700">{species.description}</p>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Leaf className="h-4 w-4 text-forest-700" />
            Latest field observation
          </div>
          {latestUpdate ? (
            <div className="rounded-2xl border border-warm-200 bg-warm-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-bold text-charcoal-900">{formatDate(latestUpdate.date)}</p>
                <StatusBadge
                  status={latestUpdate.healthStatus}
                  size="sm"
                  label={healthLabels[latestUpdate.healthStatus] || latestUpdate.healthStatus}
                />
              </div>
              <p className="mt-3 text-sm leading-6 text-charcoal-600">{latestUpdate.notes}</p>
              <p className="mt-2 text-xs text-charcoal-500">
                Height {formatMetric(Number(latestUpdate.height), 'm')} · DBH {formatMetric(Number(latestUpdate.dbh), 'cm')}
              </p>
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-warm-300 bg-warm-50 p-5 text-sm text-charcoal-600">
              No field observations have been recorded yet. Upload the first growth update to start this tree&apos;s timeline.
            </p>
          )}
        </Card>
      </div>

      <Card variant="elevated" className="p-5 md:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Growth timeline</p>
            <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Height progression</h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            {growthUpdates.length} {growthUpdates.length === 1 ? 'update' : 'updates'}
          </span>
        </div>

        {chartData.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-warm-300 bg-warm-50 p-5 text-sm text-charcoal-600">
            A height chart will appear once the first growth update is saved.
          </p>
        ) : (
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
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Sprout className="h-4 w-4 text-forest-700" />
            Health monitoring
          </div>
          <div className="space-y-3">
            {timelineEntries.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-warm-300 bg-warm-50 p-5 text-sm text-charcoal-600">
                No monitoring updates have been recorded yet.
              </p>
            ) : timelineEntries.map((entry) => (
              <div key={entry.id} className="rounded-2xl border border-warm-200 bg-warm-50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-charcoal-900">Growth update</p>
                  <StatusBadge
                    status={entry.healthStatus}
                    size="sm"
                    label={healthLabels[entry.healthStatus] || entry.healthStatus}
                  />
                </div>
                <p className="mt-2 text-sm text-charcoal-600">{entry.notes}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-charcoal-500">
                    {formatDate(entry.date)} · {formatMetric(Number(entry.height), 'm')} · {formatMetric(Number(entry.dbh), 'cm')}
                  </p>
                  {canManageUpdate(entry) && (
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="xs" onClick={() => openEditModal(entry)}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="xs"
                        isLoading={deletingUpdateId === entry.id}
                        onClick={() => handleDeleteUpdate(entry.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Camera className="h-4 w-4 text-forest-700" />
            Photos
          </div>
          {photos.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-warm-300 bg-warm-50 p-5 text-sm text-charcoal-600">
              No photos are attached to this tree record yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {photos.map((photo, index) => (
                <img
                  key={`photo-${index}`}
                  src={photo}
                  alt={`${species.commonName} field photo ${index + 1}`}
                  className="h-36 w-full rounded-2xl border border-warm-200 object-cover"
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card variant="elevated" className="p-5 md:p-6">
        <div className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
          <BadgeCheck className="h-4 w-4 text-forest-700" />
          Adoption record
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-warm-200 bg-warm-50 p-4">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Adopted on</p>
            <p className="mt-2 text-lg font-extrabold text-charcoal-900">{formatDate(adoptionDate)}</p>
          </div>
          <div className="rounded-2xl border border-warm-200 bg-warm-50 p-4 sm:col-span-2">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Certificate ID</p>
            <p className="mt-2 break-all text-lg font-extrabold text-charcoal-900">{certificateId}</p>
            {adoptionRecord?.dedication && (
              <p className="mt-2 text-sm italic text-charcoal-600">“{adoptionRecord.dedication}”</p>
            )}
          </div>
        </div>
        {certificateId && (
          <Link to={`/certificates/${certificateId}`} className="mt-4 inline-block">
            <Button variant="outline" size="sm">View certificate</Button>
          </Link>
        )}
      </Card>

      <Modal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        title={editingUpdateId ? 'Edit growth update' : 'Upload growth update'}
        description="Record height, DBH, health, and field notes for this tree."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {submitError && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
              {submitError}
            </p>
          )}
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
                step="any"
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
                step="any"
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
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoUpload}
              disabled={isPhotoProcessing}
              className="w-full cursor-pointer rounded-xl border border-dashed border-warm-300 bg-warm-50 px-3 py-3 text-sm text-charcoal-700 file:mr-3 file:rounded-lg file:border-0 file:bg-forest-700 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white"
            />
            {isPhotoProcessing && <p className="mt-1 text-xs text-charcoal-500">Preparing photo…</p>}
            {errors.photo && <p className="mt-1 text-xs text-red-600">{errors.photo}</p>}
            {form.photo && (
              <img src={form.photo} alt="Preview" className="mt-3 h-32 w-full rounded-xl border border-warm-200 object-cover" />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting} disabled={isPhotoProcessing}>
              {editingUpdateId ? 'Update monitoring record' : 'Save update'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MyTreeDetailPage;
