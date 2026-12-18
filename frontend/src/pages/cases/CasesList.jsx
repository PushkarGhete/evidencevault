import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, ChevronRight, FolderPlus, Loader2, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchCases } from '../../services/casesApi';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { inputClasses } from '../../components/FormField';
import {
  ALL_CASE_PRIORITIES,
  ALL_CASE_STATUSES,
  CASE_PRIORITY_BADGE_CLASSES,
  CASE_STATUS_BADGE_CLASSES,
} from '../../utils/rbacConstants';
import CreateCaseModal from './components/CreateCaseModal';

export default function CasesList() {
  const { hasPermission } = useAuth();
  const navigate = useNavigate();
  const canCreate = hasPermission('CASE_CREATE');

  const [cases, setCases] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const loadCases = async (page = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = { page, limit: pagination.limit };
      if (filters.search) params.search = filters.search;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      const res = await fetchCases(params);
      setCases(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load cases.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => loadCases(1), 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Briefcase className="h-6 w-6 shrink-0 text-cyan-400 sm:h-7 sm:w-7" />
          <div>
            <h1 className="text-lg font-semibold text-text-primary sm:text-xl">Cases</h1>
            <p className="text-xs text-text-secondary sm:text-sm">Investigation cases you created or are assigned to.</p>
          </div>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-accent-500 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-accent-400 active:scale-[0.98] sm:w-auto"
          >
            <FolderPlus className="h-4 w-4" /> New Case
          </button>
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
        <div className="relative col-span-2 sm:min-w-[220px] sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search by title, case ID, or type…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            className={`${inputClasses} pl-9`}
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className={`${inputClasses} sm:w-auto`}
        >
          <option value="">All statuses</option>
          {ALL_CASE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
          className={`${inputClasses} sm:w-auto`}
        >
          <option value="">All priorities</option>
          {ALL_CASE_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
          {error}
        </div>
      )}

      {/* Mobile card list */}
      <div className="flex flex-col gap-3 md:hidden">
        {isLoading ? (
          <div className="flex justify-center rounded-xl border border-surface-border bg-surface-900 py-12">
            <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-xl border border-surface-border bg-surface-900 px-4 py-10 text-center text-sm text-text-muted">
            No cases match the current filters.
          </div>
        ) : (
          cases.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(`/cases/${c.id}`)}
              className="flex w-full flex-col gap-2.5 rounded-xl border border-surface-border bg-surface-900 p-4 text-left transition-all active:scale-[0.99] active:bg-surface-800/70"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-text-primary">{c.title}</p>
                  <p className="font-hash mt-0.5 text-xs text-text-muted">
                    {c.caseId} · {c.caseType}
                  </p>
                </div>
                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${CASE_PRIORITY_BADGE_CLASSES[c.priority] ?? ''}`}
                >
                  {c.priority}
                </span>
                <span
                  className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${CASE_STATUS_BADGE_CLASSES[c.status] ?? ''}`}
                >
                  {c.status}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-surface-border/60 pt-2 text-xs text-text-muted">
                <span>{c.evidenceCount} evidence item{c.evidenceCount === 1 ? '' : 's'}</span>
                <span>{new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-surface-border bg-surface-900 md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-border text-left text-xs uppercase tracking-wide text-text-muted">
              <th className="px-4 py-3 font-medium">Case</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Investigators</th>
              <th className="px-4 py-3 font-medium">Evidence</th>
              <th className="px-4 py-3 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-cyan-400" />
                </td>
              </tr>
            ) : cases.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                  No cases match the current filters.
                </td>
              </tr>
            ) : (
              cases.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/cases/${c.id}`)}
                  className="cursor-pointer border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-text-primary">{c.title}</p>
                    <p className="font-hash text-xs text-text-muted">{c.caseId}</p>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{c.caseType}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${CASE_PRIORITY_BADGE_CLASSES[c.priority] ?? ''}`}
                    >
                      {c.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${CASE_STATUS_BADGE_CLASSES[c.status] ?? ''}`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {c.assignedInvestigators.length === 0
                      ? '—'
                      : c.assignedInvestigators.map((inv) => inv.name).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{c.evidenceCount}</td>
                  <td className="px-4 py-3 text-text-secondary">{new Date(c.createdAt).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-text-secondary">
          <p>
            Page {pagination.page} of {pagination.totalPages} — {pagination.total} total cases
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadCases(pagination.page - 1)}
              className="rounded-md border border-surface-border px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadCases(pagination.page + 1)}
              className="rounded-md border border-surface-border px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showCreateModal && (
        <CreateCaseModal
          onClose={() => {
            setShowCreateModal(false);
            loadCases(1);
          }}
        />
      )}
    </div>
  );
}
