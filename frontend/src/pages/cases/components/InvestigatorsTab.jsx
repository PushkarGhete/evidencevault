import { useEffect, useState } from 'react';
import { Loader2, Save, UserCog } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { fetchAssignableUsers, updateCaseInvestigators } from '../../../services/casesApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { useToast } from '../../../context/ToastContext';

export default function InvestigatorsTab({ caseItem, onUpdated }) {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canEdit = hasPermission('CASE_EDIT');

  const [assignableUsers, setAssignableUsers] = useState([]);
  const [selected, setSelected] = useState(new Set(caseItem.assignedInvestigators.map((u) => u.id)));
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAssignableUsers()
      .then(setAssignableUsers)
      .catch((err) => setError(getErrorMessage(err, 'Could not load assignable users.')))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    setSelected(new Set(caseItem.assignedInvestigators.map((u) => u.id)));
  }, [caseItem]);

  const toggle = (id) => {
    if (!canEdit) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const currentIds = new Set(caseItem.assignedInvestigators.map((u) => u.id));
  const hasChanges = selected.size !== currentIds.size || [...selected].some((id) => !currentIds.has(id));

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updated = await updateCaseInvestigators(caseItem.id, [...selected]);
      showToast('Investigator assignments updated.', { type: 'success' });
      onUpdated(updated);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update investigators.'), { type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
      <div className="mb-4 flex items-center gap-2">
        <UserCog className="h-5 w-5 text-cyan-400" />
        <h3 className="text-sm font-semibold text-text-primary">Assigned Investigators</h3>
      </div>

      {error ? (
        <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">{error}</div>
      ) : assignableUsers.length === 0 ? (
        <p className="text-sm text-text-muted">No assignable users found.</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {assignableUsers.map((u) => (
            <label
              key={u.id}
              className={`flex items-center gap-2 rounded-md border border-surface-border bg-surface-800/60 px-3 py-2 text-sm ${
                canEdit ? 'cursor-pointer hover:border-cyan-400/40' : 'cursor-not-allowed opacity-70'
              }`}
            >
              <input
                type="checkbox"
                checked={selected.has(u.id)}
                disabled={!canEdit}
                onChange={() => toggle(u.id)}
                className="h-4 w-4 rounded border-surface-border bg-surface-800 accent-accent-500"
              />
              <span className="text-text-primary">{u.name}</span>
              <span className="text-xs text-text-muted">({u.role})</span>
            </label>
          ))}
        </div>
      )}

      {canEdit && (
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasChanges || isSaving}
            className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-40"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Assignments
          </button>
        </div>
      )}
    </div>
  );
}
