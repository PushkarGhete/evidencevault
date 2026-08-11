import { useCallback, useEffect, useState } from 'react';
import { Loader2, Search, ShieldCheck, Trash2, UserPlus, Users as UsersIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchUsers, updateUserRole, updateUserStatus, deleteUser } from '../../services/usersApi';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { ALL_ROLES, ALL_USER_STATUSES, ROLE_BADGE_CLASSES, STATUS_BADGE_CLASSES } from '../../utils/rbacConstants';
import { inputClasses } from '../../components/FormField';
import ConfirmDialog from '../../components/ConfirmDialog';
import CreateUserModal from './components/CreateUserModal';
import UserPermissionsModal from './components/UserPermissionsModal';

export default function Users() {
  const { user: currentUser, hasPermission } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', role: '', status: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [permissionsTarget, setPermissionsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [pendingRowAction, setPendingRowAction] = useState(null);

  const canCreate = hasPermission('USER_CREATE');
  const canEdit = hasPermission('USER_EDIT');
  const canDelete = hasPermission('USER_DELETE');

  const loadUsers = useCallback(
    async (page = pagination.page) => {
      setIsLoading(true);
      setError(null);
      try {
        const params = { page, limit: pagination.limit };
        if (filters.search) params.search = filters.search;
        if (filters.role) params.role = filters.role;
        if (filters.status) params.status = filters.status;
        const res = await fetchUsers(params);
        setUsers(res.data);
        setPagination(res.pagination);
      } catch (err) {
        setError(getErrorMessage(err, 'Could not load users.'));
      } finally {
        setIsLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters, pagination.limit]
  );

  useEffect(() => {
    const timeout = setTimeout(() => loadUsers(1), 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const handleRoleChange = async (targetUser, role) => {
    setPendingRowAction(targetUser.id);
    try {
      const updated = await updateUserRole(targetUser.id, role);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(`Role updated to ${role} for ${updated.email}.`, { type: 'success' });
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update role.'), { type: 'error' });
    } finally {
      setPendingRowAction(null);
    }
  };

  const handleStatusChange = async (targetUser, status) => {
    setPendingRowAction(targetUser.id);
    try {
      const updated = await updateUserStatus(targetUser.id, status);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(`Status updated to ${status} for ${updated.email}.`, { type: 'success' });
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update status.'), { type: 'error' });
    } finally {
      setPendingRowAction(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteUser(deleteTarget.id);
      showToast(`Deleted account ${deleteTarget.email}.`, { type: 'success' });
      setDeleteTarget(null);
      loadUsers(users.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete user.'), { type: 'error' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <UsersIcon className="h-7 w-7 text-cyan-400" />
          <div>
            <h1 className="text-xl font-semibold text-text-primary">Users</h1>
            <p className="text-sm text-text-secondary">Manage accounts, roles, and per-user permission overrides.</p>
          </div>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-400"
          >
            <UserPlus className="h-4 w-4" /> Create User
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            className={`${inputClasses} pl-9`}
          />
        </div>
        <select
          value={filters.role}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}
          className={`${inputClasses} w-auto`}
        >
          <option value="">All roles</option>
          {ALL_ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className={`${inputClasses} w-auto`}
        >
          <option value="">All statuses</option>
          {ALL_USER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-border text-left text-xs uppercase tracking-wide text-text-muted">
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Organization</th>
              <th className="px-4 py-3 font-medium">Last Login</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-cyan-400" />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-text-muted">
                  No users match the current filters.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const rowBusy = pendingRowAction === u.id;
                return (
                  <tr key={u.id} className="border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-text-primary">
                        {u.name} {isSelf && <span className="text-xs text-text-muted">(you)</span>}
                      </p>
                      <p className="text-xs text-text-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      {canEdit && !isSelf ? (
                        <select
                          value={u.role}
                          disabled={rowBusy}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                          className={`rounded-md border px-2 py-1 text-xs font-medium ${ROLE_BADGE_CLASSES[u.role] ?? 'border-surface-border bg-surface-800 text-text-secondary'}`}
                        >
                          {ALL_ROLES.map((role) => (
                            <option key={role} value={role} className="bg-surface-900 text-text-primary">
                              {role}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${ROLE_BADGE_CLASSES[u.role] ?? 'border-surface-border text-text-secondary'}`}
                        >
                          {u.role}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canEdit && !isSelf ? (
                        <select
                          value={u.status}
                          disabled={rowBusy}
                          onChange={(e) => handleStatusChange(u, e.target.value)}
                          className={`rounded-md border px-2 py-1 text-xs font-medium ${STATUS_BADGE_CLASSES[u.status] ?? 'border-surface-border bg-surface-800 text-text-secondary'}`}
                        >
                          {ALL_USER_STATUSES.map((status) => (
                            <option key={status} value={status} className="bg-surface-900 text-text-primary">
                              {status}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[u.status] ?? 'border-surface-border text-text-secondary'}`}
                        >
                          {u.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{u.organization || '—'}</td>
                    <td className="px-4 py-3 text-text-secondary">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {canEdit && !isSelf && (
                          <button
                            type="button"
                            onClick={() => setPermissionsTarget(u)}
                            title="Edit permission overrides"
                            className="rounded-md border border-surface-border p-1.5 text-text-secondary hover:border-cyan-400/60 hover:text-cyan-400"
                          >
                            <ShieldCheck className="h-4 w-4" />
                          </button>
                        )}
                        {canDelete && !isSelf && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            title="Delete user"
                            className="rounded-md border border-surface-border p-1.5 text-text-secondary hover:border-danger-400/60 hover:text-danger-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-text-secondary">
          <p>
            Page {pagination.page} of {pagination.totalPages} — {pagination.total} total users
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadUsers(pagination.page - 1)}
              className="rounded-md border border-surface-border px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadUsers(pagination.page + 1)}
              className="rounded-md border border-surface-border px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showCreateModal && (
        <CreateUserModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            loadUsers(1);
          }}
        />
      )}

      {permissionsTarget && (
        <UserPermissionsModal
          user={permissionsTarget}
          onClose={() => setPermissionsTarget(null)}
          onUpdated={(updated) => {
            setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
            setPermissionsTarget(null);
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete user account"
          description={`This permanently deletes ${deleteTarget.name} (${deleteTarget.email}). This action cannot be undone.`}
          confirmLabel="Delete"
          isLoading={isDeleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
