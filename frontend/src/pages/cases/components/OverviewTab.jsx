import { useAuth } from '../../../context/AuthContext';
import { ALL_CASE_STATUSES, CASE_STATUS_BADGE_CLASSES } from '../../../utils/rbacConstants';

export default function OverviewTab({ caseItem, onStatusChange, isChangingStatus }) {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('CASE_EDIT');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 rounded-xl border border-surface-border bg-surface-900 p-5">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">Description</p>
        <p className="whitespace-pre-wrap text-sm text-text-secondary">
          {caseItem.description || 'No description provided.'}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">Status</p>
          {canEdit ? (
            <select
              value={caseItem.status}
              disabled={isChangingStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              className={`w-full rounded-md border px-2.5 py-1.5 text-sm font-medium ${CASE_STATUS_BADGE_CLASSES[caseItem.status] ?? ''}`}
            >
              {ALL_CASE_STATUSES.map((status) => (
                <option key={status} value={status} className="bg-surface-900 text-text-primary">
                  {status}
                </option>
              ))}
            </select>
          ) : (
            <span
              className={`inline-block rounded border px-2.5 py-1 text-sm font-medium ${CASE_STATUS_BADGE_CLASSES[caseItem.status] ?? ''}`}
            >
              {caseItem.status}
            </span>
          )}
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">Created By</p>
          <p className="text-sm text-text-primary">{caseItem.createdBy?.name ?? 'Unknown'}</p>
          <p className="text-xs text-text-muted">{caseItem.createdBy?.email}</p>
          <p className="mt-1 text-xs text-text-muted">{new Date(caseItem.createdAt).toLocaleString()}</p>
        </div>

        {caseItem.status === 'Closed' && caseItem.closedAt && (
          <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">Closed</p>
            <p className="text-sm text-text-primary">by {caseItem.closedBy?.name ?? 'Unknown'}</p>
            <p className="text-xs text-text-muted">{new Date(caseItem.closedAt).toLocaleString()}</p>
          </div>
        )}
      </div>
    </div>
  );
}
