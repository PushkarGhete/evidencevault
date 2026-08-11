import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Loader2, Users2 } from 'lucide-react';
import { fetchInvestigationDashboard } from '../../../services/analyticsApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { CASE_PRIORITY_BADGE_CLASSES, CASE_STATUS_BADGE_CLASSES } from '../../../utils/rbacConstants';

const CHART_TOOLTIP_STYLE = { background: '#0f1524', border: '1px solid #263049', borderRadius: 8, fontSize: 12 };
const AXIS_STYLE = { fill: '#64748b', fontSize: 11 };

export default function InvestigationTab() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchInvestigationDashboard()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the investigation dashboard.'));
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
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
          <p className="mb-4 text-sm font-semibold text-text-primary">Cases by Status</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.byStatus}>
              <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
              <XAxis dataKey="status" tick={AXIS_STYLE} stroke="#263049" />
              <YAxis allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
              <Bar dataKey="count" fill="#22d3ee" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
          <p className="mb-4 text-sm font-semibold text-text-primary">Cases by Priority</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.byPriority}>
              <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
              <XAxis dataKey="priority" tick={AXIS_STYLE} stroke="#263049" />
              <YAxis allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
              <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {data.investigatorWorkload.length > 0 && (
        <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
          <div className="mb-4 flex items-center gap-2">
            <Users2 className="h-5 w-5 text-cyan-400" />
            <p className="text-sm font-semibold text-text-primary">Investigator Workload</p>
          </div>
          <ResponsiveContainer width="100%" height={Math.max(160, data.investigatorWorkload.length * 40)}>
            <BarChart data={data.investigatorWorkload} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
              <XAxis type="number" allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
              <YAxis type="category" dataKey="name" tick={AXIS_STYLE} stroke="#263049" width={120} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="rounded-xl border border-surface-border bg-surface-900">
        <div className="border-b border-surface-border px-5 py-3">
          <p className="text-sm font-semibold text-text-primary">Recently Updated Cases</p>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {data.recentCases.length === 0 ? (
              <tr>
                <td className="px-5 py-8 text-center text-text-muted">No cases to show.</td>
              </tr>
            ) : (
              data.recentCases.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/cases/${c.id}`)}
                  className="cursor-pointer border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40"
                >
                  <td className="px-5 py-3">
                    <p className="font-medium text-text-primary">{c.title}</p>
                    <p className="font-hash text-xs text-text-muted">{c.caseId}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded border px-2 py-0.5 text-xs font-medium ${CASE_PRIORITY_BADGE_CLASSES[c.priority] ?? ''}`}>
                      {c.priority}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded border px-2 py-0.5 text-xs font-medium ${CASE_STATUS_BADGE_CLASSES[c.status] ?? ''}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-text-secondary">{c.investigators.join(', ') || '—'}</td>
                  <td className="px-5 py-3 text-text-secondary">{c.evidenceCount} evidence</td>
                  <td className="px-5 py-3 text-text-muted">{new Date(c.updatedAt).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
