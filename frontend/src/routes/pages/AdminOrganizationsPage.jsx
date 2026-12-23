import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, ExternalLink, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminService, organizationService } from '@/services';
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
import { formatDate, titleCase } from '@/utils/format';
import { ROUTES } from '@/routes/routes.config';

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

const VERIFICATION_OPTIONS = [
  { value: 'PENDING', label: 'Pending review' },
  { value: 'VERIFIED', label: 'Verified' },
  { value: 'REJECTED', label: 'Rejected' },
];

export const AdminOrganizationsPage = ({ type = 'NGO' }) => {
  const isNgo = type === 'NGO';
  const role = isNgo ? 'NGO' : 'GOVERNMENT';
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', contactEmail: '', address: '', status: 'ACTIVE', verificationStatus: 'PENDING' });

  const organizationsQuery = useQuery({
    queryKey: ['admin', 'organizations-page', type, page, search],
    queryFn: () => organizationService.listOrganizations({
      type,
      page,
      limit: PAGE_SIZE,
      ...(search ? { search } : {}),
    }),
    placeholderData: (previous) => previous,
    staleTime: 15000,
  });

  const membersQuery = useQuery({
    queryKey: ['admin', 'users', 'role', role],
    queryFn: () => adminService.getUsers({ role, limit: 200 }),
    staleTime: 30000,
  });

  const membersByOrganization = useMemo(() => {
    const map = new Map();
    (membersQuery.data?.users || []).forEach((user) => {
      if (!user.organizationId) return;
      const current = map.get(user.organizationId) || [];
      current.push(user);
      map.set(user.organizationId, current);
    });
    return map;
  }, [membersQuery.data]);

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => organizationService.updateOrganization(id, payload),
    onSuccess: (organization) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'organizations'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'organizations-page'] });
      setEditing(null);
      showToast({ type: 'success', title: 'Organization updated', message: `${organization.name} was saved.` });
    },
    onError: (error) => showToast({ type: 'error', title: 'Update failed', message: error.message }),
  });

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  };

  const openManage = (organization) => {
    setEditing(organization);
    setForm({
      name: organization.name || '',
      description: organization.description || '',
      contactEmail: organization.contactEmail || '',
      address: organization.address || '',
      status: organization.status || 'ACTIVE',
      verificationStatus: organization.verificationStatus || 'PENDING',
    });
  };

  const submitForm = (event) => {
    event.preventDefault();
    if (!editing) return;
    updateMutation.mutate({
      id: editing.id,
      payload: {
        name: form.name.trim(),
        ...(form.description.trim() ? { description: form.description.trim() } : {}),
        ...(form.contactEmail.trim() ? { contactEmail: form.contactEmail.trim() } : {}),
        ...(form.address.trim() ? { address: form.address.trim() } : {}),
        status: form.status,
        verificationStatus: form.verificationStatus,
      },
    });
  };

  const organizations = organizationsQuery.data?.organizations || [];
  const meta = organizationsQuery.data?.meta || {};
  const totalMembers = membersQuery.data?.users?.length || 0;
  const memberTotal = membersQuery.data?.meta?.total ?? totalMembers;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="People & access"
        title={isNgo ? 'NGO organizations' : 'Government organizations'}
        description={isNgo
          ? 'Review NGO partners, verify their credentials, and control whether their accounts can operate on the platform.'
          : 'Review government agencies, verify jurisdiction records, and control platform access.'}
        badge={<AdminScopeBadge><ShieldCheck className="h-4 w-4" />Admin control</AdminScopeBadge>}
        actions={<Button variant="outline" size="sm" onClick={() => organizationsQuery.refetch()} disabled={organizationsQuery.isFetching} leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${organizationsQuery.isFetching ? 'animate-spin' : ''}`} />}>Refresh</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal-500">{isNgo ? 'NGO' : 'Government'} organizations</p>
          <p className="mt-2 text-3xl font-extrabold text-charcoal-900">{meta.total ?? organizations.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal-500">Verified</p>
          <p className="mt-2 text-3xl font-extrabold text-charcoal-900">{organizations.filter((organization) => organization.verificationStatus === 'VERIFIED').length}</p>
          <p className="mt-1 text-xs text-charcoal-500">On this page</p>
        </Card>
        <Card className="p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal-500">{role === 'NGO' ? 'NGO' : 'Government'} accounts</p>
          <p className="mt-2 text-3xl font-extrabold text-charcoal-900">{memberTotal}</p>
          <p className="mt-1 text-xs text-charcoal-500">{memberTotal > totalMembers ? `First ${totalMembers} inspected for membership` : 'Linked user profiles'}</p>
        </Card>
      </div>

      <Card className="p-4">
        <form onSubmit={applySearch} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="sm:max-w-md sm:flex-1">
            <Input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              placeholder={`Search ${isNgo ? 'NGO' : 'government'} organizations`}
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search organizations"
            />
          </div>
          <Button type="submit" variant="subtle" size="sm">Search</Button>
          <Link to={ROUTES.ADMIN_USERS} className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-800 hover:underline sm:ml-auto">
            User access <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </form>
      </Card>

      {organizationsQuery.isLoading ? (
        <Loading variant="pulse-tree" size="lg" text="Loading organizations..." className="py-20" />
      ) : organizationsQuery.isError ? (
        <DataErrorState error={organizationsQuery.error} resource="organizations" onRetry={() => organizationsQuery.refetch()} />
      ) : organizations.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={`No ${isNgo ? 'NGO' : 'government'} organizations found`}
          description={search ? 'Try a different organization name.' : 'Organizations appear here after they are registered by government administrators.'}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {['Organization', 'Contact', 'Members', 'Verification', 'Account status', 'Updated', 'Actions'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal-500">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {organizations.map((organization) => {
                  const members = membersByOrganization.get(organization.id) || [];
                  return (
                    <tr key={organization.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <p className="font-bold text-charcoal-900">{organization.name}</p>
                        <p className="text-xs text-charcoal-500">{organization.address || organization.slug || organization.id}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-600">
                        <p>{organization.contactEmail || 'No contact email'}</p>
                        <p className="mt-0.5 font-mono text-[11px]">{organization.code || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-700">
                          <Users className="h-3.5 w-3.5" /> {members.length}
                        </span>
                        {members.length > 0 && (
                          <p className="mt-0.5 max-w-[170px] truncate text-[11px] text-charcoal-500">{members.map((member) => member.email).join(', ')}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={String(organization.verificationStatus || 'pending').toLowerCase()} label={titleCase(organization.verificationStatus || 'pending')} size="sm" />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={String(organization.status || 'active').toLowerCase()} label={titleCase(organization.status || 'active')} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-600">{formatDate(organization.updatedAt)}</td>
                      <td className="px-4 py-3">
                        <Button size="xs" variant="ghost" onClick={() => openManage(organization)}>Manage</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <AdminPagination page={meta.page || page} pages={meta.pages || 1} total={meta.total || 0} label="organizations" onChange={setPage} />
          </div>
        </Card>
      )}

      <AdminNotice tone="neutral">
        Suspending an organization does not delete its records. Existing trees, monitoring zones, and adoption history remain intact; access changes take effect on the member&apos;s next authenticated request.
      </AdminNotice>

      <Modal
        isOpen={Boolean(editing)}
        onClose={() => !updateMutation.isPending && setEditing(null)}
        title={`Manage ${isNgo ? 'NGO' : 'government'} organization`}
        description={editing?.name}
        maxWidth="2xl"
      >
        {editing && (
          <form onSubmit={submitForm} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Organization name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required maxLength={200} />
              <Input label="Contact email" type="email" value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} maxLength={320} />
              <Select label="Account status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={STATUS_OPTIONS} />
              <Select label="Verification" value={form.verificationStatus} onChange={(event) => setForm({ ...form, verificationStatus: event.target.value })} options={VERIFICATION_OPTIONS} />
            </div>
            <Input label="Address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} maxLength={500} />
            <div className="space-y-1.5">
              <label htmlFor="organization-description" className="block text-xs font-semibold text-charcoal-700 tracking-wide">Description</label>
              <textarea
                id="organization-description"
                rows={3}
                maxLength={2000}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                className="w-full rounded-xl border border-warm-300 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Linked member accounts</p>
              {(membersByOrganization.get(editing.id) || []).length === 0 ? (
                <p className="mt-1 text-xs text-charcoal-500">No {role.toLowerCase()} user accounts are linked to this organization yet.</p>
              ) : (
                <ul className="mt-2 space-y-1 text-xs text-charcoal-700">
                  {(membersByOrganization.get(editing.id) || []).map((member) => (
                    <li key={member.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{member.displayName || 'Unnamed user'} · {member.email}</span>
                      <StatusBadge status={String(member.status || 'active').toLowerCase()} label={member.status || 'ACTIVE'} size="sm" />
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[11px] text-charcoal-500">Role and organization assignments are managed from User &amp; access control.</p>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setEditing(null)} disabled={updateMutation.isPending}>Cancel</Button>
              <Button type="submit" variant="primary" isLoading={updateMutation.isPending}>Save organization</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default AdminOrganizationsPage;
