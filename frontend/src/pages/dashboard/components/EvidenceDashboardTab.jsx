import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FileText, Loader2, ShieldCheck, ShieldX, UploadCloud } from 'lucide-react';
import { fetchEvidenceDashboard } from '../../../services/analyticsApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import KpiCard from '../../../components/KpiCard';
import DateRangeFilter from '../../../components/DateRangeFilter';
import { EVIDENCE_STATUS_BADGE_CLASSES } from '../../../utils/rbacConstants';

const CHART_TOOLTIP_STYLE = { background: '#0f1524', border: '1px solid #263049', borderRadius: 8, fontSize: 12 };
const AXIS_STYLE = { fill: '#64748b', fontSize: 11 };
const PIE_COLORS = ['#22d3ee', '#3b82f6', '#f59e0b', '#ef4444', '#22c55e', '#a78bfa', '#f472b6', '#64748b', '#06b6d4', '#eab308'];

function defaultRange() {
  const to = new Date();
  const from = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - 5, 1));
  return { dateFrom: from.toISOString().slice(0, 10), dateTo: to.toISOString().slice(0, 10) };
}

export default function EvidenceDashboardTab() {
  const navigate = useNavigate();
  const [range, setRange] = useState(defaultRange);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchEvidenceDashboard(range)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the evidence dashboard.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <DateRangeFilter dateFrom={range.dateFrom} dateTo={range.dateTo} onChange={setRange} />
      </div>

      {error && <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">{error}</div>}

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard icon={FileText} label="Total Evidence" value={data.total} />
              <KpiCard icon={ShieldX} label="Pending Verification" value={data.pendingVerification} tone="warning" />
              <KpiCard icon={ShieldCheck} label="Verified" value={data.verified} tone="success" />
              <KpiCard icon={ShieldX} label="Failed Verification" value={data.failed} tone="danger" />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
                <div className="mb-4 flex items-center gap-2">
                  <UploadCloud className="h-5 w-5 text-cyan-400" />
                  <p className="text-sm font-semibold text-text-primary">Uploads Over Time</p>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.uploadTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
                    <XAxis dataKey="month" tick={AXIS_STYLE} stroke="#263049" />
                    <YAxis allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
                    <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
                <p className="mb-4 text-sm font-semibold text-text-primary">Evidence by Type</p>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={data.byType} dataKey="count" nameKey="fileType" innerRadius={50} outerRadius={80} paddingAngle={2}>
                      {data.byType.map((entry, i) => (
                        <Cell key={entry.fileType} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 flex flex-wrap justify-center gap-3">
                  {data.byType.map((t, i) => (
                    <span key={t.fileType} className="flex items-center gap-1.5 text-xs text-text-secondary">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      {t.fileType} ({t.count})
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-surface-border bg-surface-900">
              <div className="border-b border-surface-border px-5 py-3">
                <p className="text-sm font-semibold text-text-primary">Recent Uploads</p>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {data.recentUploads.length === 0 ? (
                    <tr>
                      <td className="px-5 py-8 text-center text-text-muted">No evidence uploaded in this range.</td>
                    </tr>
                  ) : (
                    data.recentUploads.map((e) => (
                      <tr
                        key={e.id}
                        onClick={() => e.case && navigate(`/cases/${e.case.id}`)}
                        className="cursor-pointer border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40"
                      >
                        <td className="px-5 py-3">
                          <p className="font-medium text-text-primary">{e.originalFileName}</p>
                          <p className="font-hash text-xs text-text-muted">{e.evidenceId}</p>
                        </td>
                        <td className="px-5 py-3 text-text-secondary">{e.fileType}</td>
                        <td className="px-5 py-3">
                          <span className={`rounded border px-2 py-0.5 text-xs font-medium ${EVIDENCE_STATUS_BADGE_CLASSES[e.status] ?? ''}`}>
                            {e.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-text-secondary">{e.case ? `${e.case.caseId} — ${e.case.title}` : '—'}</td>
                        <td className="px-5 py-3 text-text-muted">{new Date(e.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )
      )}
    </div>
  );
}
