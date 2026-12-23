import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Search, ShieldCheck, UserCog, Users } from 'lucide-react';
import { adminService, authService } from '@/services';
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

const ROLE_OPTIONS = [
  { value: 'ADOPTER', label: 'Adopter' },
  { value: 'NGO', label: 'NGO' },
  { value: 'GOVERNMENT', label: 'Government' },
  { value: 'ADMIN', label: 'Platform Admin' },
];

const roleStyle = {
  ADOPTER: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  NGO: 'border-teal-200 bg-teal-50 text-teal-800',
  GOVERNMENT: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  ADMIN: 'border-red-200 bg-red-50 text-red-800',
};

const roleLabel = (role) => ROLE_OPTIONS.find((option) => option.value === role)?.label || role || '—';
const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '—');

const RoleBadge = ({ role }) => (
  <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${roleStyle[role] || 'border-warm-200 bg-warm-50 text-charcoal-700'}`}>
    {roleLabel(role)}
  </span>
);

export const AdminUsersPage = () => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsUser, setDetailsUser] = useState(null);
  const [draftRole, setDraftRole] = useState('ADOPTER');
  const [draftOrganizationId, setDraftOrganizationId] = useState('');

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => adminService.getUsers({ limit: 200 }),
    staleTime: 15000,
  });
  const organizationsQuery = useQuery({
    queryKey: ['admin', 'organizations'],
    queryFn: adminService.getOrganizations,
    staleTime: 60000,
  });
  const currentUserQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getCurrentUser,
    retry: false,
    staleTime: 60000,
  });

  const users = usersQuery.data?.users || [];
  const organizations = organizationsQuery.data || [];
  const currentUserId = currentUserQuery.data?.id;
  const organizationNames = useMemo(
    () => new Map(organizations.map((organization) => [organization.id, organization.name])),
    [organizations],
  );
  const visibleUsers = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return users;
    return users.filter((user) => (
      String(user.displayName || '').toLowerCase().includes(needle)
      || String(user.email || '').toLowerCase().includes(needle)
      || String(user.role || '').toLowerCase().includes(needle)
      || String(organizationNames.get(user.organizationId) || '').toLowerCase().includes(needle)
    ));
  }, [organizationNames, search, users]);

  const organizationOptions = useMemo(() => {
    const expectedType = draftRole === 'NGO' ? 'NGO' : draftRole === 'GOVERNMENT' ? 'GOVERNMENT' : null;
    if (!expectedType) return [];
    return organizations
      .filter((organization) => organization.type === expectedType)
      .map((organization) => ({ value: organization.id, label: organization.name }));
  }, [draftRole, organizations]);

  const roleMutation = useMutation({
    mutationFn: ({ userId, role, organizationId }) => adminService.updateUserRole(userId, { role, organizationId }),
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      showToast({
        type: 'success',
        title: 'Access updated',
        message: `${updatedUser.displayName || updatedUser.email} is now ${roleLabel(updatedUser.role)}.`,
      });
      setSelectedUser(null);
    },
    onError: (error) => {
      showToast({ type: 'error', title: 'Role update failed', message: error.message });
    },
  });

  const openRoleModal = (user) => {
    setSelectedUser(user);
    setDraftRole(user.role || 'ADOPTER');
    setDraftOrganizationId(user.organizationId || '');
  };

  const closeRoleModal = () => {
    if (!roleMutation.isPending) setSelectedUser(null);
  };

  const saveRole = () => {
    if (!selectedUser) return;
    const organizationId = ['NGO', 'GOVERNMENT'].includes(draftRole) && draftOrganizationId
      ? draftOrganizationId
      : null;
    roleMutation.mutate({ userId: selectedUser.id, role: draftRole, organizationId });
  };

  if (usersQuery.isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading platform users..." className="py-24" />;
  }
  if (usersQuery.isError) {
    return <DataErrorState error={usersQuery.error} resource="platform users" onRetry={() => usersQuery.refetch()} />;
  }

  const organizationRequired = draftRole === 'NGO' && !draftOrganizationId;
  const adminCount = users.filter((user) => user.role === 'ADMIN').length;
  const linkedCount = users.filter((user) => user.organizationId).length;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-red-700">Admin governance</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">User &amp; access control</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">Assign adopter, NGO, government, and administrator roles to registered accounts.</p>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-full border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-red-800 md:self-auto">
          <ShieldCheck className="h-4 w-4" />Admin only
        </span>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card variant="warm" className="p-5">
          <div className="flex items-start justify-between"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Registered users</p><Users className="h-4 w-4 text-charcoal-400" /></div>
          <p className="mt-3 text-3xl font-extrabold text-charcoal-900">{users.length}</p>
          <p className="mt-2 text-sm text-charcoal-600">Firebase-linked profiles</p>
        </Card>
        <Card variant="warm" className="p-5">
          <div className="flex items-start justify-between"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Administrators</p><UserCog className="h-4 w-4 text-red-700" /></div>
          <p className="mt-3 text-3xl font-extrabold text-charcoal-900">{adminCount}</p>
          <p className="mt-2 text-sm text-charcoal-600">Full platform access</p>
        </Card>
        <Card variant="warm" className="p-5">
          <div className="flex items-start justify-between"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Organization linked</p><Building2 className="h-4 w-4 text-charcoal-400" /></div>
          <p className="mt-3 text-3xl font-extrabold text-charcoal-900">{linkedCount}</p>
          <p className="mt-2 text-sm text-charcoal-600">NGO and government accounts</p>
        </Card>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, role, or organization"
            className="pl-9"
            aria-label="Search users"
          />
        </div>
        <p className="text-xs font-semibold text-charcoal-500">{visibleUsers.length} of {users.length} accounts</p>
      </div>

      {visibleUsers.length === 0 ? (
        <EmptyState
          icon={Users}
          title={users.length === 0 ? 'No user profiles yet' : 'No accounts match this search'}
          description={users.length === 0 ? 'Profiles are created automatically the first time a user signs in with Firebase.' : 'Try a different name, email, role, or organization.'}
        />
      ) : (
        <Card padding="none" className="overflow-hidden border-warm-200">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-warm-200 bg-warm-50">
                <tr>
                  {['User', 'Role', 'Organization', 'Status', 'Joined', 'Manage'].map((heading) => (
                    <th key={heading} scope="col" className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-100">
                {visibleUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-warm-50/70">
                    <td className="px-5 py-4">
                      <p className="font-bold text-charcoal-900">{user.displayName || 'Unnamed user'}</p>
                      <p className="mt-0.5 text-xs text-charcoal-500">{user.email}</p>
                      {user.id === currentUserId && <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-red-700">Current account</p>}
                    </td>
                    <td className="px-5 py-4"><RoleBadge role={user.role} /></td>
                    <td className="px-5 py-4 text-sm text-charcoal-700">{organizationNames.get(user.organizationId) || (user.organizationId ? user.organizationId : '—')}</td>
                    <td className="px-5 py-4"><StatusBadge status={String(user.status || 'active').toLowerCase()} label={user.status || 'ACTIVE'} size="sm" /></td>
                    <td className="px-5 py-4 text-sm text-charcoal-600">{formatDate(user.createdAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-1">
                        <Button size="xs" variant="ghost" onClick={() => setDetailsUser(user)}>View</Button>
                        {user.id === currentUserId ? (
                          <span className="text-xs font-semibold text-charcoal-400">Self-managed</span>
                        ) : (
                          <Button size="xs" variant="ghost" onClick={() => openRoleModal(user)}>Change role</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
        <strong>Bootstrap note:</strong> The first administrator is provisioned by the server's <code className="font-mono text-xs">ADMIN_EMAILS</code> setting and must sign in with a verified Firebase email. Role changes take effect on the user's next request.
      </div>

      <Modal
        isOpen={Boolean(selectedUser)}
        onClose={closeRoleModal}
        title="Change account access"
        description={selectedUser ? `${selectedUser.displayName || selectedUser.email} · ${selectedUser.email}` : undefined}
        maxWidth="lg"
      >
        {selectedUser && (
          <div className="space-y-5">
            <Select
              label="Role"
              value={draftRole}
              onChange={(event) => {
                setDraftRole(event.target.value);
                setDraftOrganizationId('');
              }}
              options={ROLE_OPTIONS}
            />

            {(draftRole === 'NGO' || draftRole === 'GOVERNMENT') && (
              <div className="space-y-2">
                <Select
                  label="Organization"
                  value={draftOrganizationId}
                  onChange={(event) => setDraftOrganizationId(event.target.value)}
                  options={[
                    { value: '', label: draftRole === 'NGO' ? 'Select an NGO organization' : 'No organization (optional)' },
                    ...organizationOptions,
                  ]}
                  helperText={draftRole === 'NGO' ? 'NGO accounts must be linked to an NGO organization.' : 'Government accounts may operate without a specific organization.'}
                  error={organizationRequired ? 'Select an organization for this NGO account.' : undefined}
                />
                {organizationsQuery.isError && (
                  <p className="text-xs text-red-600">
                    Organizations could not be loaded.{' '}
                    <button type="button" onClick={() => organizationsQuery.refetch()} className="font-bold underline">Retry</button>
                  </p>
                )}
              </div>
            )}

            {draftRole === 'ADOPTER' || draftRole === 'ADMIN' ? (
              <div className="rounded-xl border border-warm-200 bg-warm-50 p-3 text-xs leading-relaxed text-charcoal-600">
                Organization access is cleared for {roleLabel(draftRole)} accounts.
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-2 border-t border-warm-200 pt-4 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={closeRoleModal} disabled={roleMutation.isPending}>Cancel</Button>
              <Button variant="primary" onClick={saveRole} isLoading={roleMutation.isPending} disabled={organizationRequired}>
                Save role
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(detailsUser)}
        onClose={() => setDetailsUser(null)}
        title="Account details"
        description={detailsUser ? detailsUser.email : undefined}
        maxWidth="lg"
      >
        {detailsUser && (
          <dl className="space-y-3 text-sm">
            {[
              ['Name', detailsUser.displayName || 'Unnamed user'],
              ['Email', detailsUser.email || '—'],
              ['Role', roleLabel(detailsUser.role)],
              ['Organization', organizationNames.get(detailsUser.organizationId) || detailsUser.organizationId || 'Not linked'],
              ['Account status', detailsUser.status || 'ACTIVE'],
              ['Role assigned by', detailsUser.roleAssignedBy || 'Not recorded'],
              ['Joined', formatDate(detailsUser.createdAt)],
              ['User ID', detailsUser.id],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[130px_1fr] gap-3 border-b border-warm-100 pb-3 last:border-0 last:pb-0">
                <dt className="text-xs font-bold uppercase tracking-wide text-charcoal-500">{label}</dt>
                <dd className="break-words text-charcoal-800">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>
    </div>
  );
};

export default AdminUsersPage;
