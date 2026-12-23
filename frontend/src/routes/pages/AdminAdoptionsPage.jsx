import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Eye, Heart, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { adminService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Loading } from '@/components/feedback/Loading';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataErrorState } from '@/components/feedback/DataState';
import { useToast } from '@/components/ui/Toast';
import { AdminPageHeader, AdminNotice, AdminScopeBadge } from '@/features/admin/AdminPageHeader';
import { AdminPagination } from '@/features/admin/AdminPagination';
import { downloadCsv, formatDateTime, titleCase } from '@/utils/format';

const PAGE_SIZE = 25;
const EXPORT_LIMIT = 200;

const STATUS_OPTIONS = [
  { value: '', label: 'Any status' },
  { value: 'ACTIVE', label: 'Active' },
];

export const AdminAdoptionsPage = () => {
  const { showToast } = useToast();
  const [searchDraft, setSearchDraft] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [page, setPage] = useState(1);
  const [details, setDetails] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const organizationsQuery = useQuery({
    queryKey: ['admin', 'organizations'],
    queryFn: adminService.getOrganizations,
    staleTime: 60000,
  });
  const organizationNames = useMemo(
    () => new Map((organizationsQuery.data || []).map((organization) => [organization.id, organization.name])),
    [organizationsQuery.data],
  );

  const params = useMemo(() => ({
    page,
    limit: PAGE_SIZE,
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.status ? { status: filters.status } : {}),
  }), [filters, page]);

  const adoptionsQuery = useQuery({
    queryKey: ['admin', 'adoptions', params],
    queryFn: () => adminService.getAdoptions(params),
    placeholderData: (previous) => previous,
    staleTime: 15000,
  });

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setFilters((current) => ({ ...current, search: searchDraft.trim() }));
  };

  const exportRows = async () => {
    setIsExporting(true);
    try {
      const result = await adminService.getAdoptions({ ...params, page: 1, limit: EXPORT_LIMIT });
      downloadCsv(
        `greenroots-adoptions-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Adoption ID', 'Certificate ID', 'Status', 'Adopted at', 'Tree code', 'Species', 'Organization', 'Adopter', 'Adopter email', 'Dedication'],
        result.adoptions.map((adoption) => [
          adoption.id,
          adoption.certificateId,
          adoption.status,
          adoption.adoptedAt,
          adoption.tree?.treeCode,
          adoption.tree?.speciesName,
          organizationNames.get(adoption.tree?.organizationId) || adoption.tree?.organizationId,
          adoption.adopter?.displayName,
          adoption.adopter?.email,
          adoption.dedication,
        ]),
      );
      showToast({ type: 'success', title: 'Export ready', message: `${result.adoptions.length} adoption records exported.` });
    } catch (error) {
      showToast({ type: 'error', title: 'Export failed', message: error.message });
    } finally {
      setIsExporting(false);
    }
  };

  const adoptions = adoptionsQuery.data?.adoptions || [];
  const meta = adoptionsQuery.data?.meta || {};

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Registry"
        title="Adoption management"
        description="Review adoption records across every adopter. History is read-only so certificates and impact provenance stay intact."
        badge={<AdminScopeBadge><ShieldCheck className="h-4 w-4" />Admin control</AdminScopeBadge>}
        actions={(
          <>
            <Button variant="outline" size="sm" onClick={() => adoptionsQuery.refetch()} disabled={adoptionsQuery.isFetching} leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${adoptionsQuery.isFetching ? 'animate-spin' : ''}`} />}>
              Refresh
            </Button>
            <Button variant="primary" size="sm" onClick={exportRows} isLoading={isExporting} leftIcon={<Download className="h-4 w-4" />}>
              Export CSV
            </Button>
          </>
        )}
      />

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
          <form onSubmit={applySearch}>
            <Input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Search certificate, tree, adopter, or email"
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search adoption records"
            />
          </form>
          <Select
            value={filters.status}
            onChange={(event) => { setPage(1); setFilters((current) => ({ ...current, status: event.target.value })); }}
            options={STATUS_OPTIONS}
            aria-label="Filter by adoption status"
          />
        </div>
      </Card>

      {adoptionsQuery.isLoading ? (
        <Loading variant="pulse-tree" size="lg" text="Loading adoption records..." className="py-20" />
      ) : adoptionsQuery.isError ? (
        <DataErrorState error={adoptionsQuery.error} resource="adoption records" onRetry={() => adoptionsQuery.refetch()} />
      ) : adoptions.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No adoption records match"
          description={filters.search || filters.status ? 'Adjust the search or status filter.' : 'Adoption records appear here once adopters reserve trees.'}
          actionLabel={filters.search || filters.status ? 'Clear filters' : undefined}
          onAction={() => { setSearchDraft(''); setFilters({ search: '', status: '' }); setPage(1); }}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {['Certificate', 'Tree', 'Adopter', 'Organization', 'Adopted', 'Status', 'Actions'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal-500">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adoptions.map((adoption) => (
                  <tr key={adoption.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="max-w-[190px] truncate font-mono text-xs font-bold text-charcoal-900" title={adoption.certificateId || adoption.id}>
                        {adoption.certificateId || adoption.id}
                      </p>
                      <p className="mt-0.5 text-[11px] text-charcoal-500">{adoption.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-charcoal-800">{adoption.tree?.treeCode || 'Tree unavailable'}</p>
                      <p className="text-xs text-charcoal-500">{adoption.tree?.speciesName || '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-charcoal-800">{adoption.adopter?.displayName || 'Unnamed adopter'}</p>
                      <p className="text-xs text-charcoal-500">{adoption.adopter?.email || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-charcoal-600">
                      {organizationNames.get(adoption.tree?.organizationId) || adoption.tree?.organizationId || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-charcoal-600">{formatDateTime(adoption.adoptedAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={String(adoption.status || '').toLowerCase()} label={adoption.status} size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <Button size="xs" variant="ghost" onClick={() => setDetails(adoption)} leftIcon={<Eye className="h-3.5 w-3.5" />}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <AdminPagination page={meta.page || page} pages={meta.pages || 1} total={meta.total || 0} label="adoptions" onChange={setPage} />
            <p className="mt-2 text-xs text-charcoal-500">
              The server reviews up to 500 adoption records per query; CSV export is capped at {EXPORT_LIMIT} rows.
            </p>
          </div>
        </Card>
      )}

      <AdminNotice tone="neutral">
        Adoption records are immutable through the admin console. Status changes and reversals are deliberately not exposed because they would invalidate certificates and impact history.
      </AdminNotice>

      <Modal isOpen={Boolean(details)} onClose={() => setDetails(null)} title="Adoption record" description={details?.certificateId || details?.id} maxWidth="2xl">
        {details && (
          <div className="space-y-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                ['Status', titleCase(details.status)],
                ['Adopted at', formatDateTime(details.adoptedAt)],
                ['Certificate ID', details.certificateId || '—'],
                ['Adoption ID', details.id],
                ['Tree code', details.tree?.treeCode || 'Unavailable'],
                ['Species', details.tree?.speciesName || '—'],
                ['Tree registry status', titleCase(details.tree?.status)],
                ['Organization', organizationNames.get(details.tree?.organizationId) || details.tree?.organizationId || '—'],
                ['Adopter', details.adopter?.displayName || 'Unnamed adopter'],
                ['Adopter email', details.adopter?.email || '—'],
                ['Adopter account status', titleCase(details.adopter?.status)],
                ['Last updated', formatDateTime(details.updatedAt)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">{label}</dt>
                  <dd className="mt-1 break-words font-medium text-charcoal-900">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Dedication</p>
              <p className="mt-1 whitespace-pre-line text-sm text-charcoal-800">{details.dedication || 'No dedication was provided.'}</p>
            </div>
          </div>
        )}
        <div className="mt-5 flex justify-end border-t border-slate-200 pt-4">
          <Button variant="outline" onClick={() => setDetails(null)}>Close</Button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminAdoptionsPage;
