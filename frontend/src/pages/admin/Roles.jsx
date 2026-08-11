import { useEffect, useState } from 'react';
import { Loader2, Lock, Save, ShieldAlert, Users2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchRoles, updateRolePermissions } from '../../services/rolesApi';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { PERMISSION_GROUPS, ROLE_BADGE_CLASSES } from '../../utils/rbacConstants';

export default function Roles() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManage = hasPermission('ROLE_MANAGE');

  const [roles, setRoles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  const [checked, setChecked] = useState(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const loadRoles = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchRoles();
      setRoles(data);
      if (!selectedRole && data.length > 0) {
        selectRole(data[0]);
      } else if (selectedRole) {
        const refreshed = data.find((r) => r.name === selectedRole.name);
        if (refreshed) selectRole(refreshed);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load roles.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectRole = (role) => {
    setSelectedRole(role);
    setChecked(new Set(role.permissions));
  };

  const togglePermission = (permission) => {
    if (!canManage) return;
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  };

  const hasChanges =
    selectedRole &&
    (checked.size !== selectedRole.permissions.length || selectedRole.permissions.some((p) => !checked.has(p)));

  const handleSave = async () => {
    if (!selectedRole) return;
    setIsSaving(true);
    try {
      const updated = await updateRolePermissions(selectedRole.name, { permissions: [...checked] });
      showToast(`Default permissions updated for ${updated.name}.`, { type: 'success' });
      setRoles((prev) => prev.map((r) => (r.name === updated.name ? updated : r)));
      selectRole(updated);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update role permissions.'), { type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <ShieldAlert className="h-7 w-7 text-cyan-400" />
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Roles &amp; Permissions</h1>
          <p className="text-sm text-text-secondary">
            {canManage
              ? 'Edit the default permission set granted to each role.'
              : 'Read-only view — only a Super Admin can change role defaults.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <div className="flex flex-col gap-2">
          {roles.map((role) => (
            <button
              key={role.name}
              type="button"
              onClick={() => selectRole(role)}
              className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
                selectedRole?.name === role.name
                  ? 'border-cyan-400/60 bg-surface-800'
                  : 'border-surface-border bg-surface-900 hover:border-cyan-400/30'
              }`}
            >
              <div>
                <p
                  className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${ROLE_BADGE_CLASSES[role.name] ?? 'border-surface-border text-text-secondary'}`}
                >
                  {role.name}
                </p>
                <p className="mt-1.5 flex items-center gap-1 text-xs text-text-muted">
                  <Users2 className="h-3 w-3" /> {role.userCount} user{role.userCount === 1 ? '' : 's'}
                </p>
              </div>
              <span className="text-xs text-text-muted">{role.permissions.length} perms</span>
            </button>
          ))}
        </div>

        {selectedRole && (
          <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-text-primary">{selectedRole.name}</h2>
                <p className="mt-0.5 text-sm text-text-secondary">
                  {selectedRole.description || 'No description set.'}
                </p>
              </div>
              {!canManage && (
                <span className="flex items-center gap-1.5 rounded-md border border-surface-border bg-surface-800 px-2.5 py-1 text-xs text-text-muted">
                  <Lock className="h-3.5 w-3.5" /> Read-only
                </span>
              )}
            </div>

            <div className="flex flex-col gap-5">
              {PERMISSION_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">{group.label}</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {group.permissions.map((permission) => (
                      <label
                        key={permission}
                        className={`flex items-center gap-2 rounded-md border border-surface-border bg-surface-800/60 px-3 py-2 text-sm ${
                          canManage ? 'cursor-pointer hover:border-cyan-400/40' : 'cursor-not-allowed opacity-70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked.has(permission)}
                          disabled={!canManage}
                          onChange={() => togglePermission(permission)}
                          className="h-4 w-4 rounded border-surface-border bg-surface-800 accent-accent-500"
                        />
                        <span className="font-hash text-xs text-text-primary">{permission}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {canManage && (
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!hasChanges || isSaving}
                  className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-40"
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Changes
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
