import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { fetchAnalyticsDashboard } from '../../../services/analyticsApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import DateRangeFilter from '../../../components/DateRangeFilter';
import { CASE_STATUS } from '../../../utils/rbacConstants';

const CHART_TOOLTIP_STYLE = { background: '#0f1524', border: '1px solid #263049', borderRadius: 8, fontSize: 12 };
const AXIS_STYLE = { fill: '#64748b', fontSize: 11 };
const PIE_COLORS = ['#22d3ee', '#3b82f6', '#f59e0b', '#ef4444', '#22c55e', '#a78bfa', '#f472b6', '#64748b', '#06b6d4', '#eab308'];

// Literal hex equivalents of CASE_STATUS_BADGE_CLASSES — Recharts needs real
// color values, not Tailwind utility classes.
const CASE_STATUS_CHART_COLORS = {
  [CASE_STATUS.OPEN]: '#22d3ee',
  [CASE_STATUS.IN_PROGRESS]: '#3b82f6',
  [CASE_STATUS.PENDING_REVIEW]: '#f59e0b',
  [CASE_STATUS.CLOSED]: '#64748b',
};

function defaultRange() {
  const to = new Date();
  const from = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - 5, 1));
  return { dateFrom: from.toISOString().slice(0, 10), dateTo: to.toISOString().slice(0, 10) };
}

function ChartCard({ title, children }) {
  return (
    <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
      <p className="mb-4 text-sm font-semibold text-text-primary">{title}</p>
      {children}
    </div>
  );
}

export default function AnalyticsTab() {
  const { hasPermission } = useAuth();
  const [range, setRange] = useState(defaultRange);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchAnalyticsDashboard(range)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the analytics dashboard.'));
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
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard title="Case Status Distribution">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.caseStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
                  <XAxis dataKey="status" tick={AXIS_STYLE} stroke="#263049" />
                  <YAxis allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {data.caseStatus.map((entry) => (
                      <Cell key={entry.status} fill={CASE_STATUS_CHART_COLORS[entry.status] ?? '#22d3ee'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Evidence Upload Trend">
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={data.evidenceUploadTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
                  <XAxis dataKey="month" tick={AXIS_STYLE} stroke="#263049" />
                  <YAxis allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
                  <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Evidence Type Distribution">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={data.evidenceTypeDistribution} dataKey="count" nameKey="fileType" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {data.evidenceTypeDistribution.map((entry, i) => (
                      <Cell key={entry.fileType} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                {data.evidenceTypeDistribution.map((t, i) => (
                  <span key={t.fileType} className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                    {t.fileType} ({t.count})
                  </span>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="Verification Trend (Verified vs Failed)">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.verificationTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
                  <XAxis dataKey="month" tick={AXIS_STYLE} stroke="#263049" />
                  <YAxis allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="verified" stackId="v" fill="#22c55e" name="Verified" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="failed" stackId="v" fill="#ef4444" name="Failed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Custody Transfers">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.custodyTransferTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
                  <XAxis dataKey="month" tick={AXIS_STYLE} stroke="#263049" />
                  <YAxis allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
                  <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {hasPermission('AUDIT_VIEW') && (
              <ChartCard title="Security Event Trend">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={data.securityEventTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#263049" />
                    <XAxis dataKey="month" tick={AXIS_STYLE} stroke="#263049" />
                    <YAxis allowDecimals={false} tick={AXIS_STYLE} stroke="#263049" />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={{ color: '#e6eaf2' }} />
                    <Line type="monotone" dataKey="count" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>
            )}
          </div>
        )
      )}
    </div>
  );
}
