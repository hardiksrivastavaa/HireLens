import { Link } from 'react-router-dom';

const TONES = {
  blue: 'bg-brand-50 text-brand-600 ring-brand-200/70 hover:bg-brand-600 hover:text-white hover:ring-brand-600',
  violet: 'bg-violet-50 text-violet-600 ring-violet-200/70 hover:bg-violet-600 hover:text-white hover:ring-violet-600',
  green: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70 hover:bg-emerald-600 hover:text-white hover:ring-emerald-600',
  amber: 'bg-amber-50 text-amber-600 ring-amber-200/70 hover:bg-amber-500 hover:text-white hover:ring-amber-500',
  sky: 'bg-sky-50 text-sky-600 ring-sky-200/70 hover:bg-sky-600 hover:text-white hover:ring-sky-600',
  red: 'bg-rose-50 text-rose-600 ring-rose-200/70 hover:bg-rose-600 hover:text-white hover:ring-rose-600',
};

/**
 * A square, colour-coded icon button with a tooltip.
 * Renders an in-app link when `to` is given, an external link when `href` is given
 * (opens in a new tab), otherwise a button.
 */
export default function IconAction({ icon: Icon, label, tone = 'blue', href, to, onClick }) {
  const className = `peer inline-flex size-10 items-center justify-center rounded-xl ring-1 ring-inset transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 active:translate-y-0 ${TONES[tone]}`;

  const control = to ? (
    <Link to={to} aria-label={label} className={className}>
      <Icon className="size-[18px]" />
    </Link>
  ) : href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={className}>
      <Icon className="size-[18px]" />
    </a>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} className={className}>
      <Icon className="size-[18px]" />
    </button>
  );

  return (
    <span className="relative inline-flex">
      {control}
      {/* Tooltip: shown on hover and keyboard focus */}
      <span
        role="tooltip"
        className="pointer-events-none absolute top-full left-1/2 z-20 mt-2 -translate-x-1/2 rounded-md bg-slate-900 px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity duration-150 peer-hover:opacity-100 peer-focus-visible:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}
