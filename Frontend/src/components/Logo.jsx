/** HireLens mark: a lens over a document, plus the word mark. */
export function LogoMark({ className = 'size-8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="hl-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3567f6" />
          <stop offset="1" stopColor="#1a38d0" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#hl-grad)" />
      <rect x="8" y="7.5" width="11" height="14" rx="2" fill="#fff" opacity="0.28" />
      <circle cx="15" cy="15" r="5.6" fill="none" stroke="#fff" strokeWidth="2.4" />
      <path d="M19.2 19.2l4.6 4.6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ inverted = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <span className={`font-display text-[17px] font-semibold tracking-tight ${inverted ? 'text-white' : 'text-slate-900'}`}>
        Hire<span className={inverted ? 'text-brand-200' : 'text-brand-600'}>Lens</span>
      </span>
    </div>
  );
}
