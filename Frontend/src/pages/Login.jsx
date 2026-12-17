import { Link } from 'react-router-dom';
import { SignIn } from '@clerk/react';
import AuthLayout from '../components/AuthLayout.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { clerkEmbeddedElements } from '../components/clerkEmbedded.js';

export default function Login() {
  useDocumentTitle('Log in');

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue screening candidates."
      footer={
        <>
          New to HireLens?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">Create an account</Link>
        </>
      }
    >
      {/* Clerk's sign-in form; path routing lets it use /login/... for extra steps */}
      <SignIn routing="path" path="/login" signUpUrl="/register" appearance={{ elements: clerkEmbeddedElements }} />
    </AuthLayout>
  );
}
