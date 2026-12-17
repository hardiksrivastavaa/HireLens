import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, LogOut, Menu, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';

/** Breadcrumb label for the current route. */
function pageName(pathname) {
  if (pathname.startsWith('/dashboard')) return 'Dashboard';
  if (pathname.startsWith('/compare')) return 'New Comparison';
  if (pathname.startsWith('/history')) return 'History';
  if (pathname.startsWith('/how-scores-work')) return 'How scores work';
  if (pathname.startsWith('/comparisons/')) return 'Result';
  return '';
}

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const current = pageName(pathname);
  const onResult = pathname.startsWith('/comparisons/');

  async function handleLogout() {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <button className="btn-icon -ml-1 lg:hidden" onClick={onMenuClick} aria-label="Open menu">
        <Menu className="size-5" />
      </button>

      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
        <span className="hidden text-slate-400 sm:inline">HireLens</span>
        <ChevronRight className="hidden size-4 text-slate-300 sm:inline" />
        {onResult ? (
          <>
            <Link to="/history" className="text-slate-400 hover:text-slate-700">History</Link>
            <ChevronRight className="size-4 text-slate-300" />
          </>
        ) : null}
        <span className="truncate font-medium text-slate-900">{current}</span>
      </nav>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {!pathname.startsWith('/compare') && (
          <Link to="/compare" className="btn btn-primary hidden md:inline-flex">
            <Plus className="size-4" /> New Comparison
          </Link>
        )}
        <div className="hidden h-6 w-px bg-slate-200 md:block" />
        <div className="flex items-center gap-2.5">
          <Avatar name={user?.name} />
          <span className="hidden text-sm font-medium text-slate-700 sm:inline">{user?.name}</span>
        </div>
        <button className="btn btn-ghost px-2.5" onClick={handleLogout} title="Log out">
          <LogOut className="size-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
