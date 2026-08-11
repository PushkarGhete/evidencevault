export default function FormField({ label, error, children, hint }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-text-secondary">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
      {error && <p className="text-xs text-danger-400">{error}</p>}
    </div>
  );
}

export const inputClasses =
  'w-full rounded-md border border-surface-border bg-surface-800 px-3 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/60';
