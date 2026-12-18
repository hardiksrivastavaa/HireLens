import { LogoMark } from './Logo.jsx';

/**
 * The HireLens logo inside a spinning gradient ring.
 * Uses the loader-* animations defined in styles/index.css.
 */
function LogoSpinner({ size = 'md' }) {
  const box = size === 'sm' ? 'size-12' : 'size-16';
  const logo = size === 'sm' ? 'size-7' : 'size-9';
  return (
    <div className={`relative ${box}`}>
      {/* soft glow */}
      <span className="absolute inset-0 animate-loader-glow rounded-2xl bg-brand-400/30 blur-xl" />
      {/* spinning ring: a conic gradient masked to a thin circle */}
      <span
        className="absolute inset-0 animate-loader-spin rounded-full"
        style={{
          background: 'conic-gradient(from 0deg, transparent 0deg, #8fb5ff 90deg, #2149eb 250deg, transparent 360deg)',
          WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))',
          mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))',
        }}
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <LogoMark className={logo} />
      </span>
    </div>
  );
}

/** A thin bar whose highlight slides across, for "loading, length unknown". */
function ProgressBar({ className = '' }) {
  return (
    <div className={`relative h-1 overflow-hidden rounded-full bg-brand-100 ${className}`}>
      <span className="absolute inset-y-0 w-2/5 animate-loader-bar rounded-full bg-gradient-to-r from-brand-400 to-brand-600" />
    </div>
  );
}

/** Full-screen loader: first load and while the sign-in state is checked. */
export function FullPageLoader() {
  return (
    <div className="fixed inset-0 z-50 flex animate-loader-show flex-col items-center justify-center bg-white" role="status" aria-live="polite">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(238_244_255),transparent_60%)]" />
      <div className="relative flex flex-col items-center">
        <LogoSpinner />
        <p className="mt-6 font-display text-lg font-semibold tracking-tight text-slate-900">
          Hire<span className="text-brand-600">Lens</span>
        </p>
        <ProgressBar className="mt-3 w-36" />
        <span className="sr-only">Loading</span>
      </div>
    </div>
  );
}

/** In-app loader for page changes: the sidebar and top bar stay, only the content waits. */
export function ContentLoader() {
  return (
    <div role="status" aria-live="polite">
      {/* slim bar along the top of the content area */}
      <div className="fixed inset-x-0 top-0 z-40 h-0.5 overflow-hidden lg:left-64">
        <span className="absolute inset-y-0 w-2/5 animate-loader-bar bg-gradient-to-r from-brand-400 to-brand-600" />
      </div>
      <div className="flex min-h-[60vh] animate-loader-show flex-col items-center justify-center gap-4">
        <LogoSpinner size="sm" />
        <p className="text-sm text-slate-500">Loading…</p>
      </div>
    </div>
  );
}
