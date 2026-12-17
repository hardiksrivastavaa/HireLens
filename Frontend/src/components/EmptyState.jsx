import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';

/** A small drawing: a resume and a JD under a lens. */
function EmptyIllustration() {
  return (
    <svg viewBox="0 0 160 120" className="h-28 w-auto" aria-hidden="true">
      <ellipse cx="80" cy="108" rx="56" ry="6" fill="#e2e8f0" />
      <rect x="28" y="22" width="56" height="72" rx="8" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="38" y="34" width="22" height="4" rx="2" fill="#cbd5e1" />
      <rect x="38" y="44" width="36" height="3" rx="1.5" fill="#e2e8f0" />
      <rect x="38" y="52" width="30" height="3" rx="1.5" fill="#e2e8f0" />
      <rect x="38" y="60" width="34" height="3" rx="1.5" fill="#e2e8f0" />
      <rect x="76" y="14" width="56" height="72" rx="8" fill="#fff" stroke="#bdd3ff" strokeWidth="2" />
      <circle cx="94" cy="32" r="7" fill="#dae6ff" />
      <rect x="106" y="29" width="18" height="3" rx="1.5" fill="#bdd3ff" />
      <rect x="86" y="48" width="36" height="3" rx="1.5" fill="#dae6ff" />
      <rect x="86" y="56" width="28" height="3" rx="1.5" fill="#dae6ff" />
      <rect x="86" y="64" width="32" height="3" rx="1.5" fill="#dae6ff" />
      <circle cx="112" cy="78" r="15" fill="#eef4ff" fillOpacity="0.85" stroke="#2149eb" strokeWidth="4" />
      <path d="M123 89l10 10" stroke="#2149eb" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export default function EmptyState({ title = 'No comparisons yet', message, showAction = true }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <EmptyIllustration />
      <h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{message}</p>}
      {showAction && (
        <Link to="/compare" className="btn btn-primary mt-6">
          <Plus className="size-4" />
          New Comparison
        </Link>
      )}
    </div>
  );
}
