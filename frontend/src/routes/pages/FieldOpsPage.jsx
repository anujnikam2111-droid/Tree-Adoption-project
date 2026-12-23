import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  LockKeyhole,
  MapPin,
  Search,
  Sprout,
  Trees,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { useToast } from '@/components/ui/Toast';
import { adoptionService, authService, monitoringService, treeService } from '@/services';

const healthOptions = [
  { value: 'healthy', label: 'Healthy' },
  { value: 'moderate_stress', label: 'Moderate stress' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'diseased', label: 'Diseased / needs attention' },
];

const healthLabels = Object.fromEntries(healthOptions.map((option) => [option.value, option.label]));

const adoptionLabels = {
  available: 'Available',
  adopted: 'Adopted',
  reserved: 'Reserved',
};

const SCOPE_LABELS = {
  adopter: 'Your adopted trees',
  ngo: 'Organization trees',
  government: 'Government tree registry',
  admin: 'Platform tree registry',
};

const SCOPE_LINKS = {
  adopter: { path: '/my-trees', label: 'My Trees' },
  ngo: { path: '/ngo/monitoring-zones', label: 'Monitoring zones' },
  government: { path: '/government/monitoring-zones', label: 'Monitoring zones' },
};

const todayInput = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const formatDate = (value) => {
  if (!value) return '—';
  const source = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value;
  const date = new Date(source);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
};

const initialForm = () => ({
  date: todayInput(),
  height: '',
  dbh: '',
  healthStatus: 'healthy',
  notes: '',
});

const loadTreesForUser = async (user) => {
  if (user.role === 'adopter') {
    const records = await adoptionService.getAdoptions();
    return records
      .map((adoption) => {
        const tree = treeService.toFrontendTree(adoption.tree || {});
        return { ...tree, id: tree.id || adoption.treeId, adoptedAt: adoption.adoptedAt || null };
      })
      .filter((tree) => tree.id);
  }
  if (user.role === 'ngo') {
    const result = await treeService.listOrganizationTrees({ limit: 100 });
    return result.trees;
  }
  return treeService.getTrees();
};

const StatCard = ({ label, value, detail, icon: Icon, tone }) => (
  <Card variant="hover" className="p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">{label}</p>
        <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{value}</p>
      </div>
      <div className={`rounded-2xl p-2 ${tone}`}><Icon className="h-5 w-5" /></div>
    </div>
    <p className="mt-4 text-sm text-charcoal-600">{detail}</p>
  </Card>
);

export const FieldOpsPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [trees, setTrees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [selectedTreeId, setSelectedTreeId] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [updatesLoading, setUpdatesLoading] = useState(false);
  const [updatesError, setUpdatesError] = useState('');
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    authService
      .getCurrentUser()
      .then(async (user) => {
        if (!active) return;
        setCurrentUser(user);
        if (!user) {
          setTrees([]);
          return;
        }
        const records = await loadTreesForUser(user);
        if (active) setTrees(records);
      })
      .catch((error) => {
        if (active) {
          setLoadError(error);
          setTrees([]);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!selectedTreeId) {
      setUpdates([]);
      setUpdatesError('');
      return undefined;
    }

    let active = true;
    setUpdatesLoading(true);
    setUpdatesError('');

    monitoringService
      .getTreeGrowthUpdates(selectedTreeId)
      .then((records) => { if (active) setUpdates(records); })
      .catch((error) => {
        if (active) {
          setUpdatesError(error.message || 'We could not load field updates for this tree.');
          setUpdates([]);
        }
      })
      .finally(() => { if (active) setUpdatesLoading(false); });

    return () => {
      active = false;
    };
  }, [selectedTreeId]);

  const visibleTrees = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return trees;
    return trees.filter((tree) => (
      String(tree.treeCode || tree.id).toLowerCase().includes(needle)
      || String(tree.speciesName || '').toLowerCase().includes(needle)
      || String(tree.monitoringZoneId || '').toLowerCase().includes(needle)
    ));
  }, [search, trees]);

  const selectedTree = trees.find((tree) => tree.id === selectedTreeId) || null;
  const zoneLinked = trees.filter((tree) => tree.monitoringZoneId).length;
  const adoptedTrees = trees.filter((tree) => tree.adoptionStatus === 'adopted').length;
  const scopeLink = currentUser ? SCOPE_LINKS[currentUser.role] : null;

  const selectTree = (treeId) => {
    setSelectedTreeId(treeId);
    setErrors({});
    setSubmitError('');
    setForm(initialForm());
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setSubmitError('');
  };

  const validateForm = () => {
    const nextErrors = {};
    const height = Number(form.height);
    const dbh = Number(form.dbh);

    if (!form.date) nextErrors.date = 'Date is required';
    else if (form.date > todayInput()) nextErrors.date = 'Date cannot be in the future';
    if (!form.height || !Number.isFinite(height) || height < 0.1 || height > 120) {
      nextErrors.height = 'Enter a height between 0.1 m and 120 m';
    }
    if (!form.dbh || !Number.isFinite(dbh) || dbh < 0.5 || dbh > 500) {
      nextErrors.dbh = 'Enter a DBH between 0.5 cm and 500 cm';
    }
    if (!form.healthStatus) nextErrors.healthStatus = 'Select a health status';
    if (form.notes.trim().length < 10) nextErrors.notes = 'Add notes of at least 10 characters';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submitUpdate = async (event) => {
    event.preventDefault();
    if (!selectedTree || !validateForm()) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const saved = await monitoringService.createTreeGrowthUpdate(selectedTree.id, {
        date: form.date,
        height: Number(form.height),
        dbh: Number(form.dbh),
        healthStatus: form.healthStatus,
        notes: form.notes.trim(),
      });

      setUpdates((current) => [saved, ...current].sort((left, right) => (
        String(right.date).localeCompare(String(left.date))
        || String(right.createdAt || '').localeCompare(String(left.createdAt || ''))
      )));
      setForm(initialForm());
      showToast({
        type: 'success',
        title: 'Field measurement saved',
        message: `The measurement for ${selectedTree.treeCode || selectedTree.id} was added to its growth history.`,
      });
    } catch (error) {
      setSubmitError(error.message || 'We could not save this measurement. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading field operations..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <DataErrorState error={loadError} resource="field operations" onRetry={() => setReloadKey((key) => key + 1)} />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="py-10">
        <EmptyState
          icon={LockKeyhole}
          title="Sign in required"
          description="Sign in to view the trees your account can monitor and record field measurements."
          actionLabel="Sign in"
          onAction={() => navigate('/login')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Field operations</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Field Ops</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">
            Record height, diameter, and health observations for the trees your account can monitor.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-2xl border border-forest-200 bg-white px-4 py-2 shadow-subtle">
            <ClipboardList className="h-4 w-4 text-forest-700" />
            <span className="text-sm font-medium text-charcoal-700">{SCOPE_LABELS[currentUser.role] || 'Trees you can monitor'}</span>
          </div>
          {scopeLink && (
            <Button variant="outline" size="sm" leftIcon={<MapPin className="h-4 w-4" />} onClick={() => navigate(scopeLink.path)}>
              {scopeLink.label}
            </Button>
          )}
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Trees in scope"
          value={trees.length}
          detail="Records your account can monitor"
          icon={Trees}
          tone="bg-emerald-100 text-emerald-700"
        />
        <StatCard
          label="In monitoring zones"
          value={zoneLinked}
          detail={zoneLinked ? 'Linked to an active monitoring zone' : 'No trees linked to a zone yet'}
          icon={MapPin}
          tone="bg-sky-100 text-sky-700"
        />
        <StatCard
          label="Awaiting zone"
          value={Math.max(trees.length - zoneLinked, 0)}
          detail="Trees without a monitoring zone link"
          icon={AlertTriangle}
          tone="bg-amber-100 text-amber-700"
        />
        <StatCard
          label="Adopted trees"
          value={adoptedTrees}
          detail="Currently held by adopters"
          icon={Sprout}
          tone="bg-leaf-100 text-leaf-700"
        />
      </section>

      {trees.length === 0 ? (
        <EmptyState
          icon={Trees}
          title="No trees available for field work"
          description={
            currentUser.role === 'adopter'
              ? 'Adopt a tree to begin recording field measurements for it.'
              : currentUser.role === 'ngo'
                ? 'Create a tree for your organization to begin the monitoring workflow.'
                : 'No trees are registered for this account scope yet.'
          }
          actionLabel={currentUser.role === 'adopter' ? 'Browse trees' : currentUser.role === 'ngo' ? 'Create tree' : undefined}
          onAction={
            currentUser.role === 'adopter'
              ? () => navigate('/trees')
              : currentUser.role === 'ngo'
                ? () => navigate('/ngo/trees/new')
                : undefined
          }
        />
      ) : (
        <>
          <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            <Card variant="elevated" padding="none" className="overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-warm-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Worklist</p>
                  <h2 className="mt-1 text-xl font-extrabold text-charcoal-900">Trees to inspect</h2>
                </div>
                <div className="w-full sm:max-w-xs">
                  <Input
                    aria-label="Search trees"
                    placeholder="Search tree, species, or zone"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    leftIcon={<Search className="h-4 w-4" />}
                  />
                </div>
              </div>

              {visibleTrees.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={Search}
                    title="No matching trees"
                    description="Try a different tree code, species, or monitoring zone."
                    actionLabel="Clear search"
                    onAction={() => setSearch('')}
                  />
                </div>
              ) : (
                <div className="max-h-[560px] overflow-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="sticky top-0 border-b border-warm-200 bg-warm-50/95 backdrop-blur">
                      <tr className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">
                        <th className="px-5 py-3">Tree</th>
                        <th className="px-5 py-3">Species</th>
                        <th className="px-5 py-3">Zone</th>
                        <th className="px-5 py-3">Adoption</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-warm-200">
                      {visibleTrees.map((tree) => {
                        const isSelected = tree.id === selectedTreeId;
                        return (
                          <tr key={tree.id} className={isSelected ? 'bg-forest-50/70' : undefined}>
                            <td className="px-5 py-3.5 font-semibold text-charcoal-900">{tree.treeCode || tree.id}</td>
                            <td className="px-5 py-3.5 text-charcoal-700">{tree.speciesName || 'Unknown species'}</td>
                            <td className="px-5 py-3.5 text-charcoal-700">
                              {tree.monitoringZoneId || <span className="text-charcoal-400">Unassigned</span>}
                            </td>
                            <td className="px-5 py-3.5">
                              <StatusBadge
                                status={tree.adoptionStatus}
                                label={adoptionLabels[tree.adoptionStatus] || 'Unrecorded'}
                                size="sm"
                              />
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <Button
                                variant={isSelected ? 'secondary' : 'outline'}
                                size="xs"
                                onClick={() => selectTree(tree.id)}
                              >
                                {isSelected ? 'Selected' : 'Measure'}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card variant="elevated" className="p-5 md:p-6">
              {!selectedTree ? (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                  <div className="rounded-2xl border border-forest-100 bg-forest-50 p-4 text-forest-700">
                    <ClipboardList className="h-8 w-8" />
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold text-charcoal-900">Select a tree to measure</h2>
                  <p className="mt-2 max-w-xs text-sm text-charcoal-600">
                    Choose a tree from the worklist to record its field measurement.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Measurement logger</p>
                    <h2 className="mt-1 text-xl font-extrabold text-charcoal-900">Record field measurement</h2>
                    <div className="mt-3 rounded-xl border border-warm-200 bg-warm-50 p-3.5 text-sm">
                      <p className="font-bold text-charcoal-900">{selectedTree.treeCode || selectedTree.id}</p>
                      <p className="mt-1 text-charcoal-600">{selectedTree.speciesName || 'Unknown species'}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal-500">
                        <MapPin className="h-3.5 w-3.5 text-forest-700" />
                        {selectedTree.monitoringZoneId || 'No monitoring zone assigned'}
                      </p>
                    </div>
                  </div>

                  <form onSubmit={submitUpdate} className="mt-5 space-y-4">
                    <Input
                      label="Measurement date"
                      name="date"
                      type="date"
                      max={todayInput()}
                      value={form.date}
                      onChange={handleChange}
                      error={errors.date}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Height (m)"
                        name="height"
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0.1"
                        max="120"
                        placeholder="e.g. 2.4"
                        value={form.height}
                        onChange={handleChange}
                        error={errors.height}
                      />
                      <Input
                        label="DBH (cm)"
                        name="dbh"
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0.5"
                        max="500"
                        placeholder="e.g. 8.5"
                        value={form.dbh}
                        onChange={handleChange}
                        error={errors.dbh}
                      />
                    </div>
                    <Select
                      label="Health status"
                      name="healthStatus"
                      options={healthOptions}
                      value={form.healthStatus}
                      onChange={handleChange}
                      error={errors.healthStatus}
                    />
                    <div className="w-full space-y-1.5">
                      <label htmlFor="field-notes" className="block text-xs font-semibold tracking-wide text-charcoal-700">
                        Field notes
                      </label>
                      <textarea
                        id="field-notes"
                        name="notes"
                        rows={4}
                        value={form.notes}
                        onChange={handleChange}
                        placeholder="Describe tree condition, pests, damage, or maintenance performed."
                        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-charcoal-900 transition-all duration-150 placeholder:text-sm placeholder:text-charcoal-400 focus:outline-none focus:ring-2 ${errors.notes ? 'border-red-400 bg-red-50/30 focus:border-red-600 focus:ring-red-500/20' : 'border-warm-300 focus:border-forest-600 focus:ring-forest-600/20'}`}
                      />
                      {errors.notes ? (
                        <p role="alert" className="flex items-center gap-1 text-xs font-medium text-red-600">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          {errors.notes}
                        </p>
                      ) : (
                        <p className="text-xs text-charcoal-500">At least 10 characters.</p>
                      )}
                    </div>

                    {submitError && (
                      <p role="alert" className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        {submitError}
                      </p>
                    )}

                    <Button
                      type="submit"
                      className="w-full justify-center"
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                      isLoading={isSubmitting}
                    >
                      Save measurement
                    </Button>
                  </form>
                </>
              )}
            </Card>
          </section>

          {selectedTree && (
            <section>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Measurement history</p>
                  <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Recent field updates</h2>
                </div>
                <p className="text-xs text-charcoal-600">
                  {selectedTree.treeCode || selectedTree.id}
                  {updates.length > 0 ? ` · ${updates.length} record${updates.length === 1 ? '' : 's'}` : ''}
                </p>
              </div>

              {updatesError ? (
                <p role="alert" className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {updatesError}
                </p>
              ) : updatesLoading ? (
                <Loading variant="pulse-tree" size="md" text="Loading field updates..." className="py-12" />
              ) : updates.length === 0 ? (
                <EmptyState
                  icon={Sprout}
                  title="No field updates yet"
                  description="Measurements recorded for this tree will appear here with date, height, diameter, and health status."
                />
              ) : (
                <div className="space-y-3">
                  {updates.map((update) => (
                    <Card key={update.id} variant="elevated" className="p-4 md:p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <p className="text-sm font-bold text-charcoal-900">{formatDate(update.date)}</p>
                            <StatusBadge
                              status={update.healthStatus}
                              label={healthLabels[update.healthStatus] || update.healthStatus}
                              size="sm"
                            />
                          </div>
                          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-charcoal-700">
                            <span><strong className="text-charcoal-900">{update.height}</strong> m height</span>
                            <span><strong className="text-charcoal-900">{update.dbh}</strong> cm DBH</span>
                            {update.createdByRole && (
                              <span className="text-xs uppercase tracking-wide text-charcoal-500">Recorded by {update.createdByRole}</span>
                            )}
                          </p>
                          {update.notes && <p className="mt-2 text-sm leading-relaxed text-charcoal-600">{update.notes}</p>}
                        </div>
                        {update.photo && (
                          <img
                            src={update.photo}
                            alt={`Field photo for ${selectedTree.treeCode || selectedTree.id}`}
                            className="h-20 w-20 shrink-0 rounded-xl border border-warm-200 object-cover"
                          />
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default FieldOpsPage;
