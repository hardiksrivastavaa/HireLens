import { NavLink } from 'react-router-dom';
import { FilePlus2, History, LayoutDashboard, Scale, X } from 'lucide-react';
import Logo from './Logo.jsx';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/compare', label: 'New Comparison', icon: FilePlus2 },
  { to: '/history', label: 'History', icon: History },
];

function NavItem({ to, label, icon: Icon, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
          isActive
            ? 'bg-brand-50 text-brand-700'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand-600" />}
          <Icon className={`size-[18px] ${isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
          {label}
        </>
      )}
    </NavLink>
  );
}

/** Left navigation. On small screens it slides in as a drawer. */
export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[2px] transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200/80 bg-white transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0 shadow-[var(--shadow-raised)]' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Logo />
          <button className="btn-icon lg:hidden" onClick={onClose} aria-label="Close menu">
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="eyebrow mb-2 px-3 text-[11px] text-slate-400">Workspace</p>
          <div className="flex flex-col gap-0.5">
            {LINKS.map((link) => (
              <NavItem key={link.to} {...link} onClick={onClose} />
            ))}
          </div>
        </nav>

        <div className="space-y-3 p-3">
          <div className="rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-900">
              <Scale className="size-4 text-brand-600" /> How scores work
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Skills 60% · Experience 25% · Qualification 15%. The AI judges each skill; the score is calculated, never guessed.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <Avatar name={user?.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">{user?.name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
