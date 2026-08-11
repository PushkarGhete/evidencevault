import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, FileText, Loader2, Search as SearchIcon } from 'lucide-react';
import { globalSearch } from '../../services/searchApi';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { inputClasses } from '../../components/FormField';
import {
  ALL_CASE_STATUSES,
  ALL_EVIDENCE_STATUSES,
  ALL_EVIDENCE_TYPES,
  CASE_PRIORITY_BADGE_CLASSES,
  CASE_STATUS_BADGE_CLASSES,
  EVIDENCE_STATUS_BADGE_CLASSES,
} from '../../utils/rbacConstants';

export default function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const q = searchParams.get('q') ?? '';

  const [queryInput, setQueryInput] = useState(q);
  const [resultType, setResultType] = useState('');
  const [status, setStatus] = useState('');
  const [fileType, setFileType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [results, setResults] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = async () => {
    // Uses `q` (the committed URL param), not `queryInput` (the live typing
    // state) — keeps the search in sync with what's actually in the URL/bar,
    // independent of React effect ordering between the two pieces of state.
    const trimmed = q.trim();
    const hasAnyFilter = trimmed || resultType || status || fileType || dateFrom || dateTo;
    if (!hasAnyFilter) {
      setResults(null);
      setHasSearched(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const params = {};
      if (trimmed) params.q = trimmed;
      if (resultType) params.resultType = resultType;
      if (status) params.status = status;
      if (fileType) params.fileType = fileType;
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      const data = await globalSearch(params);
      setResults(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Search failed.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setQueryInput(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => {
    const timeout = setTimeout(runSearch, 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, resultType, status, fileType, dateFrom, dateTo]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams(queryInput.trim() ? { q: queryInput.trim() } : {});
  };

  const totalResults = (results?.cases?.length ?? 0) + (results?.evidence?.length ?? 0);

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <SearchIcon className="h-7 w-7 text-cyan-400" />
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Global Search</h1>
          <p className="text-sm text-text-secondary">
            Search across cases and evidence by ID, filename, hash, investigator, custodian, type, and status.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mb-4">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-muted" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Evidence ID, case ID, filename, hash, investigator, custodian…"
            className={`${inputClasses} pl-9 py-2.5 text-base`}
            autoFocus
          />
        </div>
      </form>

      <div className="mb-6 flex flex-wrap gap-3">
        <select value={resultType} onChange={(e) => setResultType(e.target.value)} className={`${inputClasses} w-auto`}>
          <option value="">Cases &amp; Evidence</option>
          <option value="case">Cases only</option>
          <option value="evidence">Evidence only</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputClasses} w-auto`}>
          <option value="">All statuses</option>
          <optgroup label="Case status">
            {ALL_CASE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </optgroup>
          <optgroup label="Evidence status">
            {ALL_EVIDENCE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </optgroup>
        </select>
        <select value={fileType} onChange={(e) => setFileType(e.target.value)} className={`${inputClasses} w-auto`}>
          <option value="">All evidence types</option>
          {ALL_EVIDENCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={`${inputClasses} w-auto`} title="From date" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={`${inputClasses} w-auto`} title="To date" />
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
        </div>
      ) : !hasSearched ? (
        <div className="rounded-xl border border-surface-border bg-surface-900 p-10 text-center text-text-muted">
          Enter a search term or choose a filter to get started.
        </div>
      ) : totalResults === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface-900 p-10 text-center text-text-muted">
          No cases or evidence matched your search.
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {results.cases.length > 0 && (
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-text-primary">
                <Briefcase className="h-4 w-4 text-cyan-400" /> Cases ({results.cases.length})
              </h2>
              <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface-900">
                <table className="w-full text-sm">
                  <tbody>
                    {results.cases.map((c) => (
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
                          <span className={`rounded border px-2 py-0.5 text-xs font-medium ${CASE_PRIORITY_BADGE_CLASSES[c.priority] ?? ''}`}>
                            {c.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded border px-2 py-0.5 text-xs font-medium ${CASE_STATUS_BADGE_CLASSES[c.status] ?? ''}`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-text-secondary">{new Date(c.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {results.evidence.length > 0 && (
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-text-primary">
                <FileText className="h-4 w-4 text-cyan-400" /> Evidence ({results.evidence.length})
              </h2>
              <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface-900">
                <table className="w-full text-sm">
                  <tbody>
                    {results.evidence.map((e) => (
                      <tr
                        key={e.id}
                        onClick={() => navigate(`/cases/${e.caseId}`)}
                        className="cursor-pointer border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40"
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium text-text-primary">{e.originalFileName}</p>
                          <p className="font-hash text-xs text-text-muted">{e.evidenceId}</p>
                        </td>
                        <td className="px-4 py-3 text-text-secondary">{e.fileType}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded border px-2 py-0.5 text-xs font-medium ${EVIDENCE_STATUS_BADGE_CLASSES[e.status] ?? ''}`}>
                            {e.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-text-secondary">
                          {e.case ? `${e.case.caseId} — ${e.case.title}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-text-secondary">{e.currentCustodian?.name ?? '—'}</td>
                        <td className="px-4 py-3 font-hash text-xs text-text-muted" title={e.sha256Hash}>
                          {e.sha256Hash.slice(0, 10)}…
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
