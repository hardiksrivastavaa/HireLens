import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 text-center">
      <div className="absolute inset-0 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_65%)]" />
      <div className="relative">
        <div className="flex justify-center"><Logo /></div>
        <p className="mt-10 font-display text-8xl font-semibold tracking-tight text-brand-600">404</p>
        <h1 className="mt-4 text-2xl font-semibold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">The page you are looking for doesn’t exist or has moved.</p>
        <Link to="/dashboard" className="btn btn-primary mt-8">
          <ArrowLeft className="size-4" /> Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
