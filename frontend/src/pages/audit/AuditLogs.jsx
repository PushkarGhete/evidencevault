import { Fragment, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { fetchAuditLogs, fetchChainIntegrity } from '../../services/auditLogsApi';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { inputClasses } from '../../components/FormField';
import { ALL_AUDIT_ACTIONS, AUDIT_RESULT, AUDIT_RESULT_BADGE_CLASSES } from '../../utils/rbacConstants';

const RESOURCE_TYPES = ['User', 'Case', 'Evidence', 'Role'];

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ action: '', resourceType: '', result: '', dateFrom: '', dateTo: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const [chainStatus, setChainStatus] = useState(null);
  const [isCheckingChain, setIsCheckingChain] = useState(false);
  const [chainError, setChainError] = useState(null);

  const loadLogs = async (page = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = { page, limit: pagination.limit };
      if (filters.action) params.action = filters.action;
      if (filters.resourceType) params.resourceType = filters.resourceType;
      if (filters.result) params.result = filters.result;
      if (filters.dateFrom) params.dateFrom = filters.dateFrom;
      if (filters.dateTo) params.dateTo = filters.dateTo;
      const res = await fetchAuditLogs(params);
      setLogs(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load audit logs.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => loadLogs(1), 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const handleVerifyChain = async () => {
    setIsCheckingChain(true);
    setChainError(null);
    try {
      const result = await fetchChainIntegrity();
      setChainStatus(result);
    } catch (err) {
      setChainError(getErrorMessage(err, 'Could not verify the audit chain.'));
    } finally {
      setIsCheckingChain(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ScrollText className="h-7 w-7 text-cyan-400" />
          <div>
            <h1 className="text-xl font-semibold text-text-primary">Audit Logs</h1>
            <p className="text-sm text-text-secondary">
              Hash-linked, tamper-evident system activity trail. {pagination.total} entries recorded.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleVerifyChain}
          disabled={isCheckingChain}
          className="inline-flex items-center gap-2 rounded-md border border-surface-border px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-cyan-400/60 hover:text-cyan-400 disabled:opacity-60"
        >
          {isCheckingChain ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          Verify Chain Integrity
        </button>
      </div>

      {chainError && (
        <div className="mb-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
          {chainError}
        </div>
      )}

      {chainStatus && (
        <div
          className={`mb-4 flex items-start gap-3 rounded-md border px-4 py-3 text-sm ${
            chainStatus.intact
              ? 'border-success-500/40 bg-success-500/10 text-success-400'
              : 'border-danger-500/40 bg-danger-500/10 text-danger-400'
          }`}
        >
          {chainStatus.intact ? <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />}
          <div>
            <p className="font-medium">
              {chainStatus.intact
                ? `Chain verified intact across all ${chainStatus.totalEntries} entries.`
                : `TAMPERING DETECTED — ${chainStatus.brokenAt.length} broken link(s) out of ${chainStatus.totalEntries} entries.`}
            </p>
            {!chainStatus.intact && (
              <ul className="mt-2 list-inside list-disc font-hash text-xs">
                {chainStatus.brokenAt.map((b, i) => (
                  <li key={i}>
                    {b.id}: {b.reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <select
          value={filters.action}
          onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value }))}
          className={`${inputClasses} w-auto`}
        >
          <option value="">All actions</option>
          {ALL_AUDIT_ACTIONS.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>
        <select
          value={filters.resourceType}
          onChange={(e) => setFilters((f) => ({ ...f, resourceType: e.target.value }))}
          className={`${inputClasses} w-auto`}
        >
          <option value="">All resource types</option>
          {RESOURCE_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <select
          value={filters.result}
          onChange={(e) => setFilters((f) => ({ ...f, result: e.target.value }))}
          className={`${inputClasses} w-auto`}
        >
          <option value="">All results</option>
          <option value={AUDIT_RESULT.SUCCESS}>Success</option>
          <option value={AUDIT_RESULT.FAILURE}>Failure</option>
        </select>
        <input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
          className={`${inputClasses} w-auto`}
          title="From date"
        />
        <input
          type="date"
          value={filters.dateTo}
          onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
          className={`${inputClasses} w-auto`}
          title="To date"
        />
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
              <th className="px-4 py-3 font-medium">Timestamp</th>
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Resource</th>
              <th className="px-4 py-3 font-medium">Result</th>
              <th className="px-4 py-3 font-medium">IP Address</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-cyan-400" />
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                  No audit log entries match the current filters.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <Fragment key={log.id}>
                  <tr
                    onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                    className="cursor-pointer border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40"
                  >
                    <td className="px-4 py-3 text-text-secondary">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      {log.user ? (
                        <>
                          <p className="text-text-primary">{log.user.name}</p>
                          <p className="text-xs text-text-muted">{log.user.email}</p>
                        </>
                      ) : (
                        <span className="text-text-muted">System / Unauthenticated</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-hash text-xs text-text-secondary">{log.action}</td>
                    <td className="px-4 py-3 text-text-secondary">
                      {log.resourceType ? (
                        <span>
                          {log.resourceType}
                          <span className="ml-1 font-hash text-xs text-text-muted">
                            {log.resourceId?.slice(0, 8)}…
                          </span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-medium ${AUDIT_RESULT_BADGE_CLASSES[log.result] ?? ''}`}
                      >
                        {log.result}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-hash text-xs text-text-muted">{log.ipAddress ?? '—'}</td>
                    <td className="px-4 py-3 text-text-muted">
                      {expandedId === log.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </td>
                  </tr>
                  {expandedId === log.id && (
                    <tr className="border-b border-surface-border/60 bg-surface-800/30">
                      <td colSpan={7} className="px-4 py-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-muted">Metadata</p>
                            <pre className="overflow-x-auto rounded-md bg-surface-950 p-3 font-hash text-xs text-text-secondary">
{JSON.stringify(log.metadata, null, 2) || 'null'}
                            </pre>
                          </div>
                          <div>
                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
                              Hash Chain Link
                            </p>
                            <p className="font-hash text-xs text-text-muted">
                              previous: <span className="text-text-secondary">{log.previousHash}</span>
                            </p>
                            <p className="mt-1 font-hash text-xs text-text-muted">
                              current: <span className="text-text-secondary">{log.currentHash}</span>
                            </p>
                            <p className="mt-2 font-hash text-xs text-text-muted">
                              user agent: <span className="text-text-secondary">{log.userAgent ?? '—'}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-text-secondary">
          <p>
            Page {pagination.page} of {pagination.totalPages} — {pagination.total} total entries
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadLogs(pagination.page - 1)}
              className="rounded-md border border-surface-border px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadLogs(pagination.page + 1)}
              className="rounded-md border border-surface-border px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
