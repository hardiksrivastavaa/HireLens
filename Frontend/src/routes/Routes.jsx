import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AppLayout from '../components/AppLayout.jsx';
import { FullPageLoader } from '../components/PageLoader.jsx';

// Each page loads on demand, so charts and PDF code are only downloaded when needed.
const Home = lazy(() => import('../pages/Home.jsx'));
const Login = lazy(() => import('../pages/Login.jsx'));
const Register = lazy(() => import('../pages/Register.jsx'));
const Dashboard = lazy(() => import('../pages/Dashboard.jsx'));
const NewComparison = lazy(() => import('../pages/NewComparison.jsx'));
const ComparisonResult = lazy(() => import('../pages/ComparisonResult.jsx'));
const History = lazy(() => import('../pages/History.jsx'));
const HowScoresWork = lazy(() => import('../pages/HowScoresWork.jsx'));
const SavedDocuments = lazy(() => import('../pages/SavedDocuments.jsx'));
const NotFound = lazy(() => import('../pages/NotFound.jsx'));

/** Only for logged-in users; others go to /login. */
function ProtectedRoute() {
  const { isSignedIn, checking } = useAuth();
  if (checking) return <FullPageLoader />;
  return isSignedIn ? <Outlet /> : <Navigate to="/login" replace />;
}

/** The old tabbed /saved page was split in two: keep its links working. */
function SavedRedirect() {
  const [params] = useSearchParams();
  return <Navigate to={params.get('tab') === 'resumes' ? '/resumes' : '/job-descriptions'} replace />;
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
            {/* key: a fresh page (list, search) when moving between the two */}
            <Route path="/resumes" element={<SavedDocuments key="resume" kind="resume" />} />
            <Route path="/job-descriptions" element={<SavedDocuments key="jd" kind="jd" />} />
            <Route path="/saved" element={<SavedRedirect />} />
            <Route path="/how-scores-work" element={<HowScoresWork />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
