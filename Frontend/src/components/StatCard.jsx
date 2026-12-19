import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/**
 * One KPI tile. `share` (0–100) draws a thin bar under the number.
 * With `to`, the whole tile is a link (e.g. to the History page with a filter).
 * `shortLabel` replaces the label on small screens, where the tile is half width.
 */
export default function StatCard({ label, value, suffix, hint, icon: Icon, accent = 'bg-brand-50 text-brand-600', bar = 'bg-brand-500', share, loading, to, linkLabel, shortLabel }) {
  const Wrapper = to ? Link : 'div';
  const linkProps = to
    ? {
        to,
        'aria-label': linkLabel ?? label,
        className:
          'card group block h-full p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 active:translate-y-0',
      }
    : { className: 'card h-full p-5' };

  return (
    <Wrapper {...linkProps}>
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-1 text-sm font-medium text-slate-500">
          {shortLabel ? (
            <>
              <span className="sm:hidden">{shortLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </>
          ) : (
            label
          )}
          {to && <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100" />}
        </p>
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
    </Wrapper>
  );
}
