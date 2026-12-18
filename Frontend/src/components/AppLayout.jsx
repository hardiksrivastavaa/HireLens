import { Suspense, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import { ContentLoader } from './PageLoader.jsx';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenuClick={() => setMenuOpen(true)} />
        {/* key restarts the fade-in on every page change */}
        <main key={pathname} className="mx-auto max-w-7xl animate-fade-in px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {/* Pages load on demand: while one downloads, only the content area waits */}
          <Suspense fallback={<ContentLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
