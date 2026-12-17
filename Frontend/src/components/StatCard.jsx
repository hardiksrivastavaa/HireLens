/**
 * One KPI tile. `share` (0–100) draws a thin bar under the number.
 */
export default function StatCard({ label, value, suffix, hint, icon: Icon, accent = 'bg-brand-50 text-brand-600', bar = 'bg-brand-500', share, loading }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${accent}`}>
          <Icon className="size-[18px]" />
        </span>
      </div>
      {loading ? (
        <div className="mt-2 space-y-2">
          <div className="skeleton h-8 w-16" />
          <div className="skeleton h-3 w-24" />
        </div>
      ) : (
        <>
          <p className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900">
            {value}
            {suffix && <span className="ml-1 text-base font-medium text-slate-400">{suffix}</span>}
          </p>
          {share !== undefined && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${bar} transition-all duration-700`} style={{ width: `${share}%` }} />
            </div>
          )}
          {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
        </>
      )}
    </div>
  );
}
