import { useEffect, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import Modal from '../../../components/Modal';
import { PERMISSION_GROUPS } from '../../../utils/rbacConstants';
import { fetchRole } from '../../../services/rolesApi';
import { updateUserPermissions } from '../../../services/usersApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { useToast } from '../../../context/ToastContext';

export default function UserPermissionsModal({ user, onClose, onUpdated }) {
  const { showToast } = useToast();
  const [roleDefaults, setRoleDefaults] = useState(null);
  const [checked, setChecked] = useState(new Set(user.permissions));
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchRole(user.role)
      .then((role) => {
        if (!cancelled) setRoleDefaults(role.permissions);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load role defaults.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user.role]);

  const togglePermission = (permission) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  };

  const handleSave = async () => {
    if (!roleDefaults) return;
    setError(null);
    setIsSaving(true);
    try {
      const defaultsSet = new Set(roleDefaults);
      const additionalPermissions = [...checked].filter((p) => !defaultsSet.has(p));
      const revokedPermissions = roleDefaults.filter((p) => !checked.has(p));
      const updated = await updateUserPermissions(user.id, { additionalPermissions, revokedPermissions });
      showToast(`Permission overrides updated for ${updated.email}.`, { type: 'success' });
      onUpdated(updated);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update permissions.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title={`Permission overrides — ${user.name}`}
      description={`Base role: ${user.role}. Toggle individual permissions to grant or revoke access beyond the role's defaults.`}
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      {error && (
        <div className="mb-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {PERMISSION_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">{group.label}</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {group.permissions.map((permission) => {
                  const isDefault = roleDefaults?.includes(permission);
                  const isChecked = checked.has(permission);
                  return (
                    <label
                      key={permission}
                      className="flex items-center gap-2 rounded-md border border-surface-border bg-surface-800/60 px-3 py-2 text-sm text-text-secondary hover:border-cyan-400/40"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => togglePermission(permission)}
                        className="h-4 w-4 rounded border-surface-border bg-surface-800 accent-accent-500"
                      />
                      <span className="font-hash text-xs text-text-primary">{permission}</span>
                      {isDefault && (
                        <span className="ml-auto rounded bg-surface-700 px-1.5 py-0.5 text-[10px] text-text-muted">
                          role default
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="mt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-surface-border px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-60"
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Save Overrides
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
