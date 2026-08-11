import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, FileText, FolderCheck, FolderOpen, History, Loader2, ShieldAlert, ShieldQuestion, Users } from 'lucide-react';
import { fetchOperationsDashboard } from '../../../services/analyticsApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import KpiCard from '../../../components/KpiCard';
import { CUSTODY_ACTION_BADGE_CLASSES, CUSTODY_ACTION_LABELS } from '../../../utils/rbacConstants';

export default function OperationsTab() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchOperationsDashboard()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the operations dashboard.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (error || !data) {
    return <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">{error}</div>;
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={Briefcase} label="Total Cases" value={data.totalCases} />
        <KpiCard icon={FolderOpen} label="Active Cases" value={data.activeCases} tone="warning" />
        <KpiCard icon={FolderCheck} label="Closed Cases" value={data.closedCases} tone="success" />
        <KpiCard icon={FileText} label="Total Evidence" value={data.totalEvidence} />
        <KpiCard icon={ShieldQuestion} label="Pending Verification" value={data.pendingVerification} tone="warning" />
        {data.unresolvedSecurityAlerts !== null && (
          <KpiCard icon={ShieldAlert} label="Unresolved Security Alerts" value={data.unresolvedSecurityAlerts} tone="danger" />
        )}
        {data.activeUsers !== null && <KpiCard icon={Users} label="Active Users" value={data.activeUsers} />}
      </div>

      <div className="mt-6 rounded-xl border border-surface-border bg-surface-900 p-5">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-5 w-5 text-cyan-400" />
          <h3 className="text-sm font-semibold text-text-primary">Recent Activity</h3>
        </div>

        {data.recentActivity.length === 0 ? (
          <p className="text-sm text-text-muted">No recent activity to show.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-surface-border/60">
            {data.recentActivity.map((event) => (
              <li
                key={event.id}
                onClick={() => event.case && navigate(`/cases/${event.case.id}`)}
                className={`flex flex-wrap items-center justify-between gap-2 py-2.5 ${event.case ? 'cursor-pointer hover:bg-surface-800/40' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-xs font-medium ${CUSTODY_ACTION_BADGE_CLASSES[event.action] ?? ''}`}
                  >
                    {CUSTODY_ACTION_LABELS[event.action] ?? event.action}
                  </span>
                  <span className="text-sm text-text-secondary">
                    {event.evidence?.originalFileName} {event.case && <span className="text-text-muted">({event.case.caseId})</span>}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <span>{event.performedBy?.name ?? 'System'}</span>
                  <span>{new Date(event.timestamp).toLocaleString()}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
