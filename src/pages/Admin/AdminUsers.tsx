import { useState, useEffect, useCallback } from 'react';
import { Users, Trash2, ShieldCheck, ShieldOff, Crown } from 'lucide-react';
import { useAuth } from '../../context/useAuthContext';
import { adminApi } from '../../api/adminApi';
import type { UserDto } from '../../types';
import toast from 'react-hot-toast';
import { formatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import {
  AdminButton, AdminDrawer, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminToolbar,
  AdminDialog, ConfirmDialog, DetailField, StatusTag,
} from '../../components/admin/AdminUI';
import { TextField } from '../../components/ui/Field';

const ROLES = ['Admin', 'Member', 'YouthMember'];

const AdminUsers = () => {

  const [users, setUsers]               = useState<UserDto[]>([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [search, setSearch]             = useState('');
  const [selected, setSelected]         = useState<UserDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserDto | null>(null);
  const [isDeleting, setIsDeleting]     = useState(false);
  const [assigningRole, setAssigningRole] = useState(false);
  const { user: me, logout } = useAuth();
  const [removeTarget, setRemoveTarget] = useState<UserDto | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [handOverTarget, setHandOverTarget] = useState<UserDto | null>(null);
  const [handOverPassword, setHandOverPassword] = useState('');
  const [isHandingOver, setIsHandingOver] = useState(false);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getUsers({ fullName: search || undefined, pageSize: 100 });
      if (res.data.isSuccess && res.data.data) setUsers(res.data.data);
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load users')); }
    finally { setIsLoading(false); }
  }, [search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleAssignRole = async (userId: string, role: string) => {
    setAssigningRole(true);
    try {
      await adminApi.assignRole(userId, role);
      toast.success(`Role updated to ${role}`);
      const res = await adminApi.getUsers({ pageSize: 100 });
      if (res.data.isSuccess && res.data.data) {
        setUsers(res.data.data);
        const updated = res.data.data.find(u => u.id === userId);
        if (updated) setSelected(updated);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to assign role')); }
    finally { setAssigningRole(false); }
  };

  const refreshAndReselect = async (userId: string) => {
    const res = await adminApi.getUsers({ pageSize: 100 });
    if (res.data.isSuccess && res.data.data) {
      setUsers(res.data.data);
      setSelected(res.data.data.find(u => u.id === userId) ?? null);
    }
  };

  const handleRemoveAdmin = async () => {
    if (!removeTarget) return;
    setIsRemoving(true);
    try {
      await adminApi.removeAdmin(removeTarget.id);
      toast.success(`${removeTarget.fullName} is no longer an admin`);
      const id = removeTarget.id;
      setRemoveTarget(null);
      await refreshAndReselect(id);
    } catch (err) { toast.error(getErrorMessage(err, 'Could not remove admin rights')); }
    finally { setIsRemoving(false); }
  };

  const handleHandOver = async () => {
    if (!handOverTarget || !handOverPassword) return;
    setIsHandingOver(true);
    try {
      await adminApi.transferMainAdmin(handOverTarget.id, handOverPassword);
      toast.success(`${handOverTarget.fullName} is now the main admin. Please sign in again.`);
      setHandOverTarget(null);
      setHandOverPassword('');
      logout();
    } catch (err) { toast.error(getErrorMessage(err, 'Could not hand over the main admin role')); }
    finally { setIsHandingOver(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteUser(deleteTarget.id);
      setUsers(prev => prev.filter(u => u.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      toast.success('User deleted');
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete user')); }
    finally { setIsDeleting(false); }
  };

  const ROLE_LABEL: Record<string, string> = { SuperAdmin: 'Main admin', Admin: 'Admin', Member: 'Member', YouthMember: 'Youth member' };
  const isMain = (u: UserDto) => u.roles.includes('SuperAdmin');
  const isAdminUser = (u: UserDto) => u.roles.includes('Admin');
  const initials = (u: UserDto) => `${u.firstName?.[0] ?? ''}${u.lastName?.[0] ?? ''}`.toUpperCase() || '?';

  return (
    <AdminPage>
      <AdminHeader
        title="Users"
        count={`${users.length} ${users.length === 1 ? 'account' : 'accounts'}`}
        onRefresh={fetchUsers}
        refreshing={isLoading}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by name or email' }} />

      {isLoading ? (
        <AdminListSkeleton />
      ) : users.length === 0 ? (
        <AdminEmpty icon={Users} title="No users found" hint={search ? 'Try a different name or email.' : undefined} />
      ) : (
        <AdminList>
          {users.map((u) => (
            <AdminListItem
              key={u.id}
              onOpen={() => setSelected(u)}
              selected={selected?.id === u.id}
              media={<span className="flex size-12 items-center justify-center rounded-full bg-plum-tint text-base font-semibold text-plum">{initials(u)}</span>}
              title={u.fullName}
              tags={
                <>
                  {u.roles.map((r) => <StatusTag key={r} tone={r === 'SuperAdmin' ? 'success' : r === 'Admin' ? 'accent' : r === 'YouthMember' ? 'warning' : 'neutral'}>{ROLE_LABEL[r] ?? r}</StatusTag>)}
                  <StatusTag tone={u.emailConfirmed ? 'success' : 'neutral'}>{u.emailConfirmed ? 'Email confirmed' : 'Email not confirmed'}</StatusTag>
                </>
              }
              meta={[<span className="break-all">{u.email}</span>]}
            />
          ))}
        </AdminList>
      )}

      <AdminDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.fullName ?? ''}
        subtitle={selected?.roles.map((r) => <StatusTag key={r} tone={r === 'SuperAdmin' ? 'success' : r === 'Admin' ? 'accent' : 'neutral'}>{ROLE_LABEL[r] ?? r}</StatusTag>)}
        footer={selected && !isMain(selected) && selected.id !== me?.id ? (
          <AdminButton variant="secondary" onClick={() => setDeleteTarget(selected)} className="text-danger hover:border-danger hover:text-danger">
            <Trash2 className="size-4" aria-hidden="true" /> Delete user
          </AdminButton>
        ) : undefined}
      >
        {!!selected && (
          <>
            <DetailField label="Email"><a href={`mailto:${selected.email}`} className="text-plum underline-offset-2 hover:underline">{selected.email}</a></DetailField>
            <DetailField label="Email confirmed">{selected.emailConfirmed ? 'Yes' : 'Not yet'}</DetailField>
            <DetailField label="Website section">{selected.module ?? 'Not set'}</DetailField>
            <DetailField label="Member since">{formatDate(selected.createdOn, 'en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</DetailField>
            <div className="rounded-lg border border-line bg-surface px-4 py-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-muted"><ShieldCheck className="size-4" aria-hidden="true" />Role</p>
              <div role="group" aria-label="Role" className="mt-3 flex flex-wrap gap-2">
                {ROLES.map((role) => {
                  const on = selected.roles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      aria-pressed={on}
                      onClick={() => handleAssignRole(selected.id, role)}
                      disabled={assigningRole || on}
                      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[0.9375rem] font-semibold transition-colors disabled:cursor-default ${on ? 'border-plum bg-plum text-on-accent' : 'border-line bg-surface text-body hover:border-plum hover:text-plum disabled:opacity-50'}`}
                    >
                      {ROLE_LABEL[role] ?? role}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-muted">Choosing a role replaces the current one.</p>
            </div>

            <div className="rounded-lg border border-line bg-surface px-4 py-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-muted"><Crown className="size-4" aria-hidden="true" />Admin rights</p>
              {isMain(selected) ? (
                <p className="mt-2 text-sm text-body">
                  {selected.id === me?.id ? 'You are the main admin.' : 'This is the main admin.'} The main admin can edit and delete
                  anything, manage users and admins, and use Recently deleted.
                </p>
              ) : isAdminUser(selected) ? (
                <>
                  <p className="mt-2 text-sm text-body">An admin can add new content and mark messages and requests, but can’t edit or delete.</p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <AdminButton variant="secondary" onClick={() => setRemoveTarget(selected)} className="text-danger hover:border-danger hover:text-danger">
                      <ShieldOff className="size-4" aria-hidden="true" />Remove admin rights
                    </AdminButton>
                    {!!selected.emailConfirmed && (
                      <AdminButton variant="secondary" onClick={() => { setHandOverPassword(''); setHandOverTarget(selected); }}>
                        <Crown className="size-4" aria-hidden="true" />Make main admin
                      </AdminButton>
                    )}
                  </div>
                </>
              ) : (
                <p className="mt-2 text-sm text-body">Not an admin. Choose “Admin” above to let them add content.</p>
              )}
            </div>
          </>
        )}
      </AdminDrawer>

      <ConfirmDialog
        open={!!removeTarget}
        title="Remove admin rights?"
        message={<><strong>{removeTarget?.fullName}</strong> will no longer be able to open the admin area. They are signed out of it straight away. Their account stays.</>}
        confirmLabel="Remove admin rights"
        busy={isRemoving}
        onConfirm={handleRemoveAdmin}
        onCancel={() => setRemoveTarget(null)}
      />

      <AdminDialog
        open={!!handOverTarget}
        onClose={() => { if (!isHandingOver) { setHandOverTarget(null); setHandOverPassword(''); } }}
        title="Make main admin"
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => { setHandOverTarget(null); setHandOverPassword(''); }} disabled={isHandingOver}>Cancel</AdminButton>
            <AdminButton onClick={handleHandOver} disabled={!handOverPassword || isHandingOver}>
              <Crown className="size-4" aria-hidden="true" />{isHandingOver ? 'Handing over…' : 'Hand over the main admin role'}
            </AdminButton>
          </>
        }
      >
        <p className="text-body">
          <strong>{handOverTarget?.fullName}</strong> will become the main admin. You stay an admin, but you will no longer be able
          to edit, delete, or manage users. Only the new main admin can hand the role back.
        </p>
        <p className="text-body">You will be signed out, so you can sign in again with your new rights.</p>
        <TextField
          label="Your password, to confirm"
          type="password"
          autoComplete="current-password"
          value={handOverPassword}
          onChange={(e) => setHandOverPassword(e.target.value)}
        />
      </AdminDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this user?"
        message={<><strong>{deleteTarget?.fullName}</strong> will be permanently removed. This cannot be undone.</>}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminUsers;
