import { Fragment, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchSecurityDashboard, fetchSecurityEvents, resolveSecurityEvent } from '../../services/securityEventsApi';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { inputClasses } from '../../components/FormField';
import {
  ALL_SECURITY_EVENT_TYPES,
  ALL_SECURITY_EVENT_SEVERITIES,
  SECURITY_SEVERITY_BADGE_CLASSES,
  SECURITY_SEVERITY_CHART_COLORS,
  ROLES,
} from '../../utils/rbacConstants';

function KpiCard({ icon: Icon, label, value, tone = 'default' }) {
  const toneClasses = {
    default: 'text-cyan-400',
    danger: 'text-danger-400',
    warning: 'text-warning-400',
  };
  return (
    <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
      <div className="flex items-center gap-2 text-text-muted">
        <Icon className={`h-4 w-4 ${toneClasses[tone]}`} />
        <p className="text-xs font-medium uppercase tracking-wide">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-semibold text-text-primary">{value}</p>
    </div>
  );
}

export default function SecurityDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canResolve = user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.ORG_ADMIN;

  const [dashboard, setDashboard] = useState(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState(null);

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ eventType: '', severity: '', resolved: '' });
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);

  const loadDashboard = async () => {
    setIsLoadingDashboard(true);
    setDashboardError(null);
    try {
      const data = await fetchSecurityDashboard();
      setDashboard(data);
    } catch (err) {
      setDashboardError(getErrorMessage(err, 'Could not load the security dashboard.'));
    } finally {
      setIsLoadingDashboard(false);
    }
  };

  const loadEvents = async (page = 1) => {
    setIsLoadingEvents(true);
    setEventsError(null);
    try {
      const params = { page, limit: pagination.limit };
      if (filters.eventType) params.eventType = filters.eventType;
      if (filters.severity) params.severity = filters.severity;
      if (filters.resolved) params.resolved = filters.resolved;
      const res = await fetchSecurityEvents(params);
      setEvents(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setEventsError(getErrorMessage(err, 'Could not load security events.'));
    } finally {
      setIsLoadingEvents(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => loadEvents(1), 300);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const handleResolve = async (event) => {
    setResolvingId(event.id);
    try {
      await resolveSecurityEvent(event.id, 'Reviewed via Security Dashboard');
      showToast('Security event marked as resolved.', { type: 'success' });
      loadEvents(pagination.page);
      loadDashboard();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not resolve this event.'), { type: 'error' });
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <ShieldAlert className="h-7 w-7 text-cyan-400" />
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Security Dashboard</h1>
          <p className="text-sm text-text-secondary">
            Suspicious activity, permission changes, and evidence integrity violations across the platform.
          </p>
        </div>
      </div>

      {dashboardError && (
        <div className="mb-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
          {dashboardError}
        </div>
      )}

      {isLoadingDashboard ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
        </div>
      ) : (
        dashboard && (
          <>
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard icon={ShieldAlert} label="Total Events" value={dashboard.totalEvents} />
              <KpiCard icon={AlertTriangle} label="Unresolved" value={dashboard.unresolvedEvents} tone="warning" />
              <KpiCard icon={ShieldAlert} label="Critical Unresolved" value={dashboard.criticalUnresolved} tone="danger" />
              <KpiCard icon={Lock} label="Failed Logins (24h)" value={dashboard.failedLoginsLast24h} tone="warning" />
            </div>

            <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
                <p className="mb-4 text-sm font-semibold text-text-primary">Events — Last 7 Days</p>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={dashboard.trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      tickFormatter={(d) => d.slice(5)}
                      stroke="#263049"
                    />
                    <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 11 }} stroke="#263049" />
                    <Tooltip
                      contentStyle={{ background: '#0f1524', border: '1px solid #263049', borderRadius: 8, fontSize: 12 }}
                      labelStyle={{ color: '#e6eaf2' }}
                    />
                    <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
                <p className="mb-4 text-sm font-semibold text-text-primary">Breakdown by Severity</p>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={dashboard.bySeverity.filter((s) => s.count > 0)}
                      dataKey="count"
                      nameKey="severity"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {dashboard.bySeverity
                        .filter((s) => s.count > 0)
                        .map((entry) => (
                          <Cell key={entry.severity} fill={SECURITY_SEVERITY_CHART_COLORS[entry.severity]} />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: '#0f1524', border: '1px solid #263049', borderRadius: 8, fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 flex flex-wrap justify-center gap-3">
                  {dashboard.bySeverity.map((s) => (
                    <span key={s.severity} className="flex items-center gap-1.5 text-xs text-text-secondary">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: SECURITY_SEVERITY_CHART_COLORS[s.severity] }}
                      />
                      {s.severity} ({s.count})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </>
        )
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-text-primary">All Security Events</h2>
        <div className="flex flex-wrap gap-3">
          <select
            value={filters.eventType}
            onChange={(e) => setFilters((f) => ({ ...f, eventType: e.target.value }))}
            className={`${inputClasses} w-auto`}
          >
            <option value="">All types</option>
            {ALL_SECURITY_EVENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <select
            value={filters.severity}
            onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value }))}
            className={`${inputClasses} w-auto`}
          >
            <option value="">All severities</option>
            {ALL_SECURITY_EVENT_SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {severity}
              </option>
            ))}
          </select>
          <select
            value={filters.resolved}
            onChange={(e) => setFilters((f) => ({ ...f, resolved: e.target.value }))}
            className={`${inputClasses} w-auto`}
          >
            <option value="">All statuses</option>
            <option value="false">Unresolved</option>
            <option value="true">Resolved</option>
          </select>
        </div>
      </div>

      {eventsError && (
        <div className="mb-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
          {eventsError}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-border text-left text-xs uppercase tracking-wide text-text-muted">
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Severity</th>
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoadingEvents ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-cyan-400" />
                </td>
              </tr>
            ) : events.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                  No security events match the current filters.
                </td>
              </tr>
            ) : (
              events.map((event) => (
                <Fragment key={event.id}>
                  <tr
                    onClick={() => setExpandedId(expandedId === event.id ? null : event.id)}
                    className="cursor-pointer border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40"
                  >
                    <td className="px-4 py-3 text-text-secondary">{new Date(event.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3 font-hash text-xs text-text-secondary">{event.eventType}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-medium ${SECURITY_SEVERITY_BADGE_CLASSES[event.severity] ?? ''}`}
                      >
                        {event.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{event.user?.name ?? '—'}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-text-secondary" title={event.description}>
                      {event.description}
                    </td>
                    <td className="px-4 py-3">
                      {event.resolved ? (
                        <span className="inline-flex items-center gap-1 rounded border border-success-500/40 bg-success-500/10 px-2 py-0.5 text-xs font-medium text-success-400">
                          <ShieldCheck className="h-3 w-3" /> Resolved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-warning-500/40 bg-warning-500/10 px-2 py-0.5 text-xs font-medium text-warning-400">
                          <AlertTriangle className="h-3 w-3" /> Open
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        {canResolve && !event.resolved && (
                          <button
                            type="button"
                            onClick={() => handleResolve(event)}
                            disabled={resolvingId === event.id}
                            className="rounded-md border border-surface-border px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-success-500/60 hover:text-success-400 disabled:opacity-50"
                          >
                            {resolvingId === event.id ? 'Resolving…' : 'Resolve'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedId(expandedId === event.id ? null : event.id)}
                          className="text-text-muted"
                        >
                          {expandedId === event.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedId === event.id && (
                    <tr className="border-b border-surface-border/60 bg-surface-800/30">
                      <td colSpan={7} className="px-4 py-4">
                        <p className="text-sm text-text-secondary">{event.description}</p>
                        <div className="mt-2 grid grid-cols-1 gap-2 text-xs text-text-muted sm:grid-cols-3">
                          <p>IP: <span className="text-text-secondary">{event.ipAddress ?? '—'}</span></p>
                          <p>User agent: <span className="text-text-secondary">{event.userAgent ?? '—'}</span></p>
                          {event.resolved && (
                            <p>
                              Resolved by <span className="text-text-secondary">{event.resolvedBy?.name}</span> on{' '}
                              {new Date(event.resolvedAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                        {event.metadata?.resolutionNotes && (
                          <p className="mt-2 text-xs italic text-text-muted">
                            Resolution notes: "{event.metadata.resolutionNotes}"
                          </p>
                        )}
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
            Page {pagination.page} of {pagination.totalPages} — {pagination.total} total events
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadEvents(pagination.page - 1)}
              className="rounded-md border border-surface-border px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => loadEvents(pagination.page + 1)}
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
