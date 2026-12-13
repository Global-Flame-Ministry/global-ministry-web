import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Search, Users, Mail, X, Trash2, ShieldCheck } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import type { UserDto } from '../../types';
import toast from 'react-hot-toast';
import { formatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';

const ROLES = ['Admin', 'Member', 'YouthMember'];

const roleColor = (role: string) => {
  if (role === 'Admin')       return 'bg-plum-tint text-plum border-plum';
  if (role === 'YouthMember') return 'bg-warning-tint text-warning border-warning';
  return 'bg-plum-tint text-plum border-plum';
};

const AdminUsers = () => {

  const t = {
    bg:        'bg-canvas text-ink',
    border:    'border-line',
    subtext:   'text-muted',
    mutedtext: 'text-muted',
    input: 'bg-surface border-control text-ink placeholder:text-muted focus:border-plum',
    rowActive: 'bg-plum-tint border-plum',
    rowIdle:   'border-transparent hover:bg-surface',
    card:      'bg-surface border-line',
    btnGhost:  'bg-subtle hover:bg-line',
    modal:     'bg-surface border-line text-ink',
    skeleton:  'bg-subtle',
    avatar:    'bg-plum-tint text-plum',
  };

  const [users, setUsers]               = useState<UserDto[]>([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [search, setSearch]             = useState('');
  const [selected, setSelected]         = useState<UserDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserDto | null>(null);
  const [isDeleting, setIsDeleting]     = useState(false);
  const [assigningRole, setAssigningRole] = useState(false);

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

  return (
    <div className={`min-h-screen font-sans ${t.bg}`}>

      {/* Header */}
      <div className={`px-4 sm:px-8 pt-8 pb-6 border-b ${t.border} flex items-center justify-between`}>
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm ${t.subtext}`}>{users.length} total</span>
          <button onClick={fetchUsers} className={`p-2 rounded-lg transition-colors ${t.btnGhost}`}>
            <RefreshCw className={`w-4 h-4 ${t.subtext}`} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className={`px-4 sm:px-8 py-4 border-b ${t.border}`}>
        <div className="relative max-w-sm">
          <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${t.subtext}`} />
          <input type="text" placeholder="Search by name or email..." value={search}
            onChange={e => setSearch(e.target.value)}
            className={`w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm outline-none transition-all ${t.input}`} />
        </div>
      </div>

      {/* Split view */}
      <div className="flex h-[calc(100vh-160px)] relative">

        {/* List — full width on mobile, 2/5 on sm+ when detail is open */}
        <div className={`flex flex-col border-r ${t.border} transition-all duration-300 w-full
          ${selected ? 'sm:w-2/5' : 'sm:w-full'}
          ${selected ? 'hidden sm:flex' : 'flex'}`}>
          <div className="flex-1 overflow-y-auto p-4">
            {isLoading ? (
              <div className="space-y-2">
                {[...Array(6)].map((_, i) => <div key={i} className={`animate-pulse h-16 rounded-lg ${t.skeleton}`} />)}
              </div>
            ) : users.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <Users className={`w-10 h-10 mb-4 ${t.mutedtext}`} />
                <p className={`text-sm ${t.subtext}`}>No users found</p>
              </div>
            ) : (
              <div className="space-y-2">
                {users.map(u => (
                  <button key={u.id} onClick={() => setSelected(u)}
                    className={`w-full text-left p-4 rounded-lg border transition-all duration-150 ${
                      selected?.id === u.id ? t.rowActive : t.rowIdle
                    }`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${t.avatar}`}>
                        {u.firstName?.[0]}{u.lastName?.[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-sm truncate">{u.fullName}</p>
                          {u.roles.map(r => (
                            <span key={r} className={`text-xs font-bold uppercase px-1.5 py-0.5 rounded border flex-shrink-0 ${roleColor(r)}`}>{r}</span>
                          ))}
                        </div>
                        <p className={`text-xs truncate ${t.subtext}`}>{u.email}</p>
                      </div>
                      <div
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${u.emailConfirmed ? 'bg-success' : 'bg-line-strong'}`}
                        title={u.emailConfirmed ? 'Email confirmed' : 'Email not confirmed'}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Detail panel — overlays full screen on mobile, side panel on sm+ */}
        {!!selected && (
          <div
            className="flex-1 flex flex-col overflow-hidden absolute inset-0 sm:static z-10"
            style={{ background: '#f8fafc' }}
          >
            <div className={`px-4 sm:px-8 py-5 border-b ${t.border} flex items-center justify-between`}>
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${t.avatar}`}>
                  {selected.firstName?.[0]}{selected.lastName?.[0]}
                </div>
                <div>
                  <h2 className="font-bold text-lg">{selected.fullName}</h2>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    {selected.roles.map(r => (
                      <span key={r} className={`text-xs font-bold uppercase px-2 py-0.5 rounded border ${roleColor(r)}`}>{r}</span>
                    ))}
                  </div>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className={`p-2 rounded-lg transition-colors ${t.btnGhost}`}>
                <X className={`w-4 h-4 ${t.subtext}`} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-4">
              {[
                { label: 'Email',           value: selected.email,     icon: <Mail className="w-3.5 h-3.5" /> },
                { label: 'Username',        value: selected.userName,  icon: null },
                { label: 'Module',          value: selected.module ?? '—', icon: null },
                { label: 'Email Confirmed', value: selected.emailConfirmed ? '✓ Confirmed' : '✗ Not confirmed', icon: null },
                { label: 'Member Since',    value: formatDate(selected.createdOn, 'en-US', { month: 'long', day: 'numeric', year: 'numeric' }), icon: null },
              ].map(item => (
                <div key={item.label} className={`rounded-lg p-4 border ${t.card}`}>
                  <p className={`text-xs uppercase tracking-[0.08em] mb-1 ${t.subtext}`}>{item.label}</p>
                  <p className="text-sm font-medium flex items-center gap-2">
                    {!!item.icon && <span className={t.subtext}>{item.icon}</span>}
                    {item.value}
                  </p>
                </div>
              ))}

              {/* Role assignment */}
              <div className={`rounded-lg p-4 border ${t.card}`}>
                <p className={`text-xs uppercase tracking-[0.08em] mb-3 flex items-center gap-2 ${t.subtext}`}>
                  <ShieldCheck className="w-3.5 h-3.5" /> Assign Role
                </p>
                <div className="flex gap-2 flex-wrap">
                  {ROLES.map(role => (
                    <button key={role}
                      onClick={() => handleAssignRole(selected.id, role)}
                      disabled={assigningRole || selected.roles.includes(role)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-[0.08em] transition-colors disabled:cursor-not-allowed ${
                        selected.roles.includes(role)
                          ? `${roleColor(role)} opacity-100 cursor-default`
                          : `${t.btnGhost} ${t.subtext} disabled:opacity-50`
                      }`}>
                      {assigningRole && !selected.roles.includes(role) ? '...' : role}
                    </button>
                  ))}
                </div>
                <p className={`text-xs mt-2 ${t.mutedtext}`}>Assigning a new role replaces the current role.</p>
              </div>
            </div>

            <div className={`px-4 sm:px-8 py-5 border-t ${t.border}`}>
              <button onClick={() => setDeleteTarget(selected)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold uppercase tracking-[0.08em] transition-colors hover:bg-danger-tint hover:text-danger ${t.btnGhost} ${t.subtext}`}>
                <Trash2 className="w-4 h-4" /> Delete User
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirm */}
      {!!deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-night/70" onClick={() => setDeleteTarget(null)} />
          <div className={`relative rounded-lg p-8 w-full max-w-sm text-center border ${t.modal}`}>
            <Trash2 className="w-8 h-8 text-danger mx-auto mb-4" />
            <h3 className="font-bold text-lg mb-2">Delete user?</h3>
            <p className={`text-sm mb-6 ${t.subtext}`}>
              <span className="font-bold">{deleteTarget.fullName}</span> will be permanently removed.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className={`flex-1 py-2.5 rounded-lg text-sm transition-colors ${t.btnGhost}`}>Cancel</button>
              <button onClick={handleDelete} disabled={isDeleting}
                className="flex-1 py-2.5 rounded-lg bg-danger hover:bg-danger-hover disabled:opacity-50 text-sm font-bold text-on-accent">
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;