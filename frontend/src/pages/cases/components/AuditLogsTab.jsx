import { Fragment, useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, ScrollText } from 'lucide-react';
import { fetchCaseAuditLogs } from '../../../services/auditLogsApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { AUDIT_RESULT_BADGE_CLASSES } from '../../../utils/rbacConstants';

export default function AuditLogsTab({ caseItem }) {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchCaseAuditLogs(caseItem.id, { limit: 100 })
      .then((res) => {
        if (!cancelled) setLogs(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load audit logs for this case.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [caseItem.id]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">{error}</div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <ScrollText className="h-5 w-5 text-cyan-400" />
        <h3 className="text-sm font-semibold text-text-primary">Audit Trail ({logs.length})</h3>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface-900 p-8 text-center text-text-muted">
          No audit log entries recorded for this case yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border text-left text-xs uppercase tracking-wide text-text-muted">
                <th className="px-4 py-3 font-medium">Timestamp</th>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Resource</th>
                <th className="px-4 py-3 font-medium">Result</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <Fragment key={log.id}>
                  <tr
                    onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                    className="cursor-pointer border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40"
                  >
                    <td className="px-4 py-3 text-text-secondary">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="px-4 py-3 text-text-primary">{log.user?.name ?? 'System'}</td>
                    <td className="px-4 py-3 font-hash text-xs text-text-secondary">{log.action}</td>
                    <td className="px-4 py-3 text-text-secondary">{log.resourceType ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-medium ${AUDIT_RESULT_BADGE_CLASSES[log.result] ?? ''}`}
                      >
                        {log.result}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-text-muted">
                      {expandedId === log.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </td>
                  </tr>
                  {expandedId === log.id && (
                    <tr className="border-b border-surface-border/60 bg-surface-800/30">
                      <td colSpan={6} className="px-4 py-4">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-muted">Metadata</p>
                        <pre className="overflow-x-auto rounded-md bg-surface-950 p-3 font-hash text-xs text-text-secondary">
{JSON.stringify(log.metadata, null, 2) || 'null'}
                        </pre>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
