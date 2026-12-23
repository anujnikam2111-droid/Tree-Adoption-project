import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Eye,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Trees,
} from 'lucide-react';
import { adminService, treeService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { useToast } from '@/components/ui/Toast';
import { AdminPageHeader, AdminNotice, AdminScopeBadge } from '@/features/admin/AdminPageHeader';
import { AdminPagination } from '@/features/admin/AdminPagination';
import { formatDate, formatDateTime, titleCase } from '@/utils/format';

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: '', label: 'Any registry status' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'REMOVED', label: 'Removed' },
];

const EDITABLE_STATUS_OPTIONS = STATUS_OPTIONS.filter((option) => option.value);

const ADOPTION_OPTIONS = [
  { value: '', label: 'Any adoption status' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'RESERVED', label: 'Reserved' },
  { value: 'ADOPTED', label: 'Adopted' },
];

const adoptionTone = {
  available: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  reserved: 'border-amber-200 bg-amber-50 text-amber-900',
  adopted: 'border-sky-200 bg-sky-50 text-sky-800',
};

const statusTone = {
  available: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  adopted: 'border-sky-200 bg-sky-50 text-sky-800',
  maintenance: 'border-amber-200 bg-amber-50 text-amber-900',
  inactive: 'border-slate-200 bg-slate-100 text-charcoal-700',
  removed: 'border-red-200 bg-red-50 text-red-800',
};

const Badge = ({ value, tone }) => (
  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${tone}`}>
    {titleCase(value || 'unknown')}
  </span>
);

const emptyCreateForm = {
  treeCode: '',
  speciesId: '',
  speciesName: '',
  organizationId: '',
  plantationDate: '',
  longitude: '',
  latitude: '',
  status: 'AVAILABLE',
};

const coordinatesFrom = (longitude, latitude) => {
  if (longitude === '' && latitude === '') return null;
  const lng = Number(longitude);
  const lat = Number(latitude);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) throw new Error('Enter both longitude and latitude as numbers.');
  if (lng < -180 || lng > 180) throw new Error('Longitude must be between -180 and 180.');
  if (lat < -90 || lat > 90) throw new Error('Latitude must be between -90 and 90.');
  return [lng, lat];
};

export const AdminTreesPage = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchDraft, setSearchDraft] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '', adoptionStatus: '', organizationId: '' });
  const [page, setPage] = useState(1);
  const [detailsTree, setDetailsTree] = useState(null);
  const [editingTree, setEditingTree] = useState(null);
  const [deletingTree, setDeletingTree] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [editForm, setEditForm] = useState({ speciesId: '', speciesName: '', plantationDate: '', longitude: '', latitude: '', status: 'AVAILABLE' });

  const organizationsQuery = useQuery({
    queryKey: ['admin', 'organizations'],
    queryFn: adminService.getOrganizations,
    staleTime: 60000,
  });
  const organizations = organizationsQuery.data || [];
  const organizationNames = useMemo(
    () => new Map(organizations.map((organization) => [organization.id, organization.name])),
    [organizations],
  );

  const listParams = useMemo(() => ({
    page,
    limit: PAGE_SIZE,
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.adoptionStatus ? { adoptionStatus: filters.adoptionStatus } : {}),
    ...(filters.organizationId ? { organizationId: filters.organizationId } : {}),
  }), [filters, page]);

  const treesQuery = useQuery({
    queryKey: ['admin', 'trees', listParams],
    queryFn: () => treeService.listTrees(listParams),
    placeholderData: (previous) => previous,
    staleTime: 10000,
  });

  const invalidateTreeData = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'trees'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'adoptions'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload) => treeService.createTree(payload),
    onSuccess: (tree) => {
      invalidateTreeData();
      setIsCreateOpen(false);
      setCreateForm(emptyCreateForm);
      showToast({ type: 'success', title: 'Tree registered', message: `${tree.treeCode} is now part of the registry.` });
    },
    onError: (error) => showToast({ type: 'error', title: 'Registration failed', message: error.message }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => treeService.updateTree(id, payload),
    onSuccess: (tree) => {
      invalidateTreeData();
      setEditingTree(null);
      showToast({ type: 'success', title: 'Tree updated', message: `${tree.treeCode} was updated.` });
    },
    onError: (error) => showToast({ type: 'error', title: 'Update failed', message: error.message }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => treeService.deleteTree(id),
    onSuccess: (result) => {
      invalidateTreeData();
      setDeletingTree(null);
      showToast({ type: 'success', title: 'Tree deleted', message: `${result.treeCode || 'Tree'} was removed from the registry.` });
    },
    onError: (error) => showToast({ type: 'error', title: 'Deletion blocked', message: error.message }),
  });

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setFilters((current) => ({ ...current, search: searchDraft.trim() }));
  };

  const updateFilter = (field) => (event) => {
    const value = event.target.value;
    setPage(1);
    setFilters((current) => ({ ...current, [field]: value }));
  };

  const openCreate = () => {
    setCreateForm(emptyCreateForm);
    setIsCreateOpen(true);
  };

  const submitCreate = (event) => {
    event.preventDefault();
    let coordinates;
    try {
      coordinates = coordinatesFrom(createForm.longitude, createForm.latitude);
    } catch (error) {
      showToast({ type: 'error', title: 'Invalid coordinates', message: error.message });
      return;
    }
    createMutation.mutate({
      treeCode: createForm.treeCode.trim(),
      speciesId: createForm.speciesId.trim(),
      speciesName: createForm.speciesName.trim(),
      organizationId: createForm.organizationId,
      status: createForm.status,
      ...(createForm.plantationDate ? { plantationDate: createForm.plantationDate } : {}),
      ...(coordinates ? { location: { coordinates } } : {}),
    });
  };

  const openEdit = (tree) => {
    setEditingTree(tree);
    setEditForm({
      speciesId: tree.speciesId || '',
      speciesName: tree.speciesName || '',
      plantationDate: tree.plantationDate ? String(tree.plantationDate).slice(0, 10) : '',
      longitude: tree.coordinates?.[0] ?? '',
      latitude: tree.coordinates?.[1] ?? '',
      status: String(tree.status || 'available').toUpperCase(),
    });
  };

  const submitEdit = (event) => {
    event.preventDefault();
    if (!editingTree) return;
    let coordinates;
    try {
      coordinates = coordinatesFrom(editForm.longitude, editForm.latitude);
    } catch (error) {
      showToast({ type: 'error', title: 'Invalid coordinates', message: error.message });
      return;
    }
    updateMutation.mutate({
      id: editingTree.id,
      payload: {
        speciesId: editForm.speciesId.trim(),
        speciesName: editForm.speciesName.trim(),
        status: editForm.status,
        ...(editForm.plantationDate ? { plantationDate: editForm.plantationDate } : {}),
        ...(coordinates ? { location: { coordinates } } : {}),
      },
    });
  };

  const trees = treesQuery.data?.trees || [];
  const meta = treesQuery.data?.meta || {};
  const orgOptions = organizations.map((organization) => ({
    value: organization.id,
    label: `${organization.name} · ${organization.type}`,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Registry"
        title="Tree management"
        description="Review, register, and maintain the platform tree registry. Trees with adoption history cannot be deleted."
        badge={<AdminScopeBadge><ShieldCheck className="h-4 w-4" />Admin control</AdminScopeBadge>}
        actions={(
          <>
            <Button variant="outline" size="sm" onClick={() => treesQuery.refetch()} disabled={treesQuery.isFetching} leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${treesQuery.isFetching ? 'animate-spin' : ''}`} />}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
              Register tree
            </Button>
          </>
        )}
      />

      <AdminNotice tone="warning">
        <span className="font-semibold">Adoption protection:</span> deletion is blocked whenever any adoption record exists for a tree, regardless of status. Retire the tree with status <span className="font-mono">Removed</span> or <span className="font-mono">Inactive</span> instead.
      </AdminNotice>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <form onSubmit={applySearch} className="md:col-span-2">
            <Input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Search tree code or species"
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search trees"
            />
          </form>
          <Select value={filters.status} onChange={updateFilter('status')} options={STATUS_OPTIONS} aria-label="Filter by registry status" />
          <Select value={filters.adoptionStatus} onChange={updateFilter('adoptionStatus')} options={ADOPTION_OPTIONS} aria-label="Filter by adoption status" />
          <Select
            value={filters.organizationId}
            onChange={updateFilter('organizationId')}
            options={[{ value: '', label: 'All organizations' }, ...orgOptions]}
            aria-label="Filter by organization"
          />
        </div>
      </Card>

      {treesQuery.isLoading ? (
        <Loading variant="pulse-tree" size="lg" text="Loading tree registry..." className="py-20" />
      ) : treesQuery.isError ? (
        <DataErrorState error={treesQuery.error} resource="tree registry" onRetry={() => treesQuery.refetch()} />
      ) : trees.length === 0 ? (
        <EmptyState
          icon={Trees}
          title="No trees match these filters"
          description={filters.search || filters.status || filters.adoptionStatus || filters.organizationId
            ? 'Adjust the search or filters to see other registry records.'
            : 'Register the first tree to begin building the registry.'}
          actionLabel={filters.search || filters.status || filters.adoptionStatus || filters.organizationId ? 'Clear filters' : 'Register tree'}
          onAction={() => {
            if (filters.search || filters.status || filters.adoptionStatus || filters.organizationId) {
              setSearchDraft('');
              setFilters({ search: '', status: '', adoptionStatus: '', organizationId: '' });
              setPage(1);
            } else {
              openCreate();
            }
          }}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {['Tree', 'Species', 'Organization', 'Planted', 'Adoption', 'Registry status', 'Monitoring zone', 'Actions'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal-500">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trees.map((tree) => (
                  <tr key={tree.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-charcoal-900">{tree.treeCode}</p>
                      <p className="mt-0.5 max-w-[180px] truncate text-xs text-charcoal-500">{tree.location || 'No location recorded'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-charcoal-800">{tree.speciesName}</p>
                      <p className="text-xs text-charcoal-500">{tree.speciesId || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-charcoal-700">
                      {organizationNames.get(tree.organizationId) || (tree.organizationId ? tree.organizationId : '—')}
                    </td>
                    <td className="px-4 py-3 text-xs text-charcoal-600">{formatDate(tree.plantationDate)}</td>
                    <td className="px-4 py-3">
                      <Badge value={tree.adoptionStatus} tone={adoptionTone[tree.adoptionStatus] || 'border-slate-200 bg-slate-100 text-charcoal-700'} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge value={tree.status} tone={statusTone[tree.status] || 'border-slate-200 bg-slate-100 text-charcoal-700'} />
                    </td>
                    <td className="px-4 py-3 text-xs text-charcoal-600">
                      {tree.monitoringZoneId || <span className="text-charcoal-400">Unassigned</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button size="xs" variant="ghost" onClick={() => setDetailsTree(tree)} aria-label={`View ${tree.treeCode}`}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="xs" variant="ghost" onClick={() => openEdit(tree)} aria-label={`Edit ${tree.treeCode}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="xs" variant="ghost" onClick={() => setDeletingTree(tree)} aria-label={`Delete ${tree.treeCode}`} className="text-red-700 hover:bg-red-50">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <AdminPagination page={meta.page || page} pages={meta.pages || 1} total={meta.total || 0} label="trees" onChange={setPage} />
            {meta.scanLimited && (
              <p className="mt-2 text-xs text-amber-700">Search scans the first 500 matching records. Narrow filters for complete results.</p>
            )}
          </div>
        </Card>
      )}

      <Modal isOpen={isCreateOpen} onClose={() => !createMutation.isPending && setIsCreateOpen(false)} title="Register a tree" description="Create a registry entry owned by an NGO or government organization." maxWidth="2xl">
        <form onSubmit={submitCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Tree code" value={createForm.treeCode} onChange={(event) => setCreateForm({ ...createForm, treeCode: event.target.value })} placeholder="GR-SD-2026-001" required maxLength={80} />
            <Select label="Owning organization" value={createForm.organizationId} onChange={(event) => setCreateForm({ ...createForm, organizationId: event.target.value })} options={[{ value: '', label: 'Select an organization' }, ...orgOptions]} required helperText="The organization must own or co-manage the planting site." />
            <Input label="Species name" value={createForm.speciesName} onChange={(event) => setCreateForm({ ...createForm, speciesName: event.target.value })} placeholder="Rhizophora mucronata" required maxLength={160} />
            <Input label="Species identifier" value={createForm.speciesId} onChange={(event) => setCreateForm({ ...createForm, speciesId: event.target.value })} placeholder="rhizophora-mucronata" required maxLength={100} />
            <Input label="Plantation date" type="date" value={createForm.plantationDate} onChange={(event) => setCreateForm({ ...createForm, plantationDate: event.target.value })} helperText="Defaults to the registration time when omitted." />
            <Select label="Registry status" value={createForm.status} onChange={(event) => setCreateForm({ ...createForm, status: event.target.value })} options={EDITABLE_STATUS_OPTIONS} />
            <Input label="Longitude" type="number" step="any" value={createForm.longitude} onChange={(event) => setCreateForm({ ...createForm, longitude: event.target.value })} placeholder="89.1833" />
            <Input label="Latitude" type="number" step="any" value={createForm.latitude} onChange={(event) => setCreateForm({ ...createForm, latitude: event.target.value })} placeholder="21.9497" />
          </div>
          <AdminNotice tone="info">
            Coordinates use <span className="font-semibold">longitude, latitude</span> order. New trees start as <span className="font-semibold">Available</span> for adoption.
          </AdminNotice>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} disabled={createMutation.isPending}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={createMutation.isPending}>Register tree</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(editingTree)} onClose={() => !updateMutation.isPending && setEditingTree(null)} title="Edit tree" description={editingTree ? `${editingTree.treeCode} · ${editingTree.speciesName}` : undefined} maxWidth="2xl">
        {editingTree && (
          <form onSubmit={submitEdit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Species name" value={editForm.speciesName} onChange={(event) => setEditForm({ ...editForm, speciesName: event.target.value })} required maxLength={160} />
              <Input label="Species identifier" value={editForm.speciesId} onChange={(event) => setEditForm({ ...editForm, speciesId: event.target.value })} required maxLength={100} />
              <Input label="Plantation date" type="date" value={editForm.plantationDate} onChange={(event) => setEditForm({ ...editForm, plantationDate: event.target.value })} />
              <Select label="Registry status" value={editForm.status} onChange={(event) => setEditForm({ ...editForm, status: event.target.value })} options={EDITABLE_STATUS_OPTIONS} helperText="Adoption status is managed only by the adoption workflow." />
              <Input label="Longitude" type="number" step="any" value={editForm.longitude} onChange={(event) => setEditForm({ ...editForm, longitude: event.target.value })} />
              <Input label="Latitude" type="number" step="any" value={editForm.latitude} onChange={(event) => setEditForm({ ...editForm, latitude: event.target.value })} />
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-charcoal-600">
              Tree code and owning organization are immutable after registration. Use monitoring zone management to change zone association.
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setEditingTree(null)} disabled={updateMutation.isPending}>Cancel</Button>
              <Button type="submit" variant="primary" isLoading={updateMutation.isPending}>Save changes</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={Boolean(deletingTree)} onClose={() => !deleteMutation.isPending && setDeletingTree(null)} title="Delete tree record" description={deletingTree ? `${deletingTree.treeCode} · ${deletingTree.speciesName}` : undefined}>
        {deletingTree && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">This permanently removes the registry entry.</p>
                <p className="mt-1 leading-relaxed">Deletion is rejected by the server if the tree has any adoption history. To retire a tree without losing records, edit its registry status instead.</p>
              </div>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setDeletingTree(null)} disabled={deleteMutation.isPending}>Cancel</Button>
              <Button variant="danger" isLoading={deleteMutation.isPending} onClick={() => deleteMutation.mutate(deletingTree.id)}>Delete tree</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(detailsTree)} onClose={() => setDetailsTree(null)} title="Tree record" description={detailsTree?.treeCode} maxWidth="2xl">
        {detailsTree && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {[
              ['Tree code', detailsTree.treeCode],
              ['Species', `${detailsTree.speciesName}${detailsTree.speciesId ? ` · ${detailsTree.speciesId}` : ''}`],
              ['Organization', organizationNames.get(detailsTree.organizationId) || detailsTree.organizationId || '—'],
              ['Plantation date', formatDate(detailsTree.plantationDate)],
              ['Adoption status', titleCase(detailsTree.adoptionStatus)],
              ['Registry status', titleCase(detailsTree.status)],
              ['Monitoring zone', detailsTree.monitoringZoneId || 'Unassigned'],
              ['Coordinates', detailsTree.coordinates ? `${detailsTree.coordinates[0]}, ${detailsTree.coordinates[1]}` : 'Not recorded'],
              ['Location', detailsTree.location || 'Not recorded'],
              ['Last updated', formatDateTime(detailsTree.updatedAt)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">{label}</dt>
                <dd className="mt-1 break-words font-medium text-charcoal-900">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
          {detailsTree?.coordinates && (
            <span className="mr-auto inline-flex items-center gap-1 text-xs text-charcoal-500">
              <MapPin className="h-3.5 w-3.5" /> {detailsTree.coordinates[1]}, {detailsTree.coordinates[0]}
            </span>
          )}
          <Button variant="outline" onClick={() => setDetailsTree(null)}>Close</Button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminTreesPage;
