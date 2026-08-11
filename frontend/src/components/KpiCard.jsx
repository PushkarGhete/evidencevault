const TONE_CLASSES = {
  default: 'text-cyan-400',
  success: 'text-success-400',
  warning: 'text-warning-400',
  danger: 'text-danger-400',
};

export default function KpiCard({ icon: Icon, label, value, tone = 'default' }) {
  return (
    <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
      <div className="flex items-center gap-2 text-text-muted">
        <Icon className={`h-4 w-4 ${TONE_CLASSES[tone] ?? TONE_CLASSES.default}`} />
        <p className="text-xs font-medium uppercase tracking-wide">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-semibold text-text-primary">{value ?? '—'}</p>
    </div>
  );
}
