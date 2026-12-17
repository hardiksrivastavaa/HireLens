import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import AppLayout from '../components/AppLayout.jsx';
import { LogoMark } from '../components/Logo.jsx';

// Each page loads on demand, so charts and PDF code are only downloaded when needed.
const Home = lazy(() => import('../pages/Home.jsx'));
const Login = lazy(() => import('../pages/Login.jsx'));
const Register = lazy(() => import('../pages/Register.jsx'));
const Dashboard = lazy(() => import('../pages/Dashboard.jsx'));
const NewComparison = lazy(() => import('../pages/NewComparison.jsx'));
const ComparisonResult = lazy(() => import('../pages/ComparisonResult.jsx'));
const History = lazy(() => import('../pages/History.jsx'));
const HowScoresWork = lazy(() => import('../pages/HowScoresWork.jsx'));
const NotFound = lazy(() => import('../pages/NotFound.jsx'));

function FullPageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <LogoMark className="size-10 animate-pulse" />
      <Loader2 className="size-5 animate-spin text-slate-400" aria-label="Loading" />
    </div>
  );
}

/** Only for logged-in users; others go to /login. */
function ProtectedRoute() {
  const { isSignedIn, checking } = useAuth();
  if (checking) return <FullPageLoader />;
  return isSignedIn ? <Outlet /> : <Navigate to="/login" replace />;
}

/** Only for logged-out users; others go to the dashboard. */
function GuestRoute() {
  const { isSignedIn, checking } = useAuth();
  if (checking) return <FullPageLoader />;
  return isSignedIn ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        {/* Public landing page, for visitors and logged-in users alike */}
        <Route path="/" element={<Home />} />

        <Route element={<GuestRoute />}>
          <Route path="/login/*" element={<Login />} />
          <Route path="/register/*" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/compare" element={<NewComparison />} />
            <Route path="/comparisons/:id" element={<ComparisonResult />} />
            <Route path="/history" element={<History />} />
            <Route path="/how-scores-work" element={<HowScoresWork />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
