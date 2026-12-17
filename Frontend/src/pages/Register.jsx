import { Link } from 'react-router-dom';
import { SignUp } from '@clerk/react';
import AuthLayout from '../components/AuthLayout.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { clerkEmbeddedElements } from '../components/clerkEmbedded.js';

export default function Register() {
  useDocumentTitle('Create account');

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start screening resumes against job descriptions in minutes."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">Log in</Link>
        </>
      }
    >
      {/* Clerk's sign-up form; path routing lets it use /register/... for email verification */}
      <SignUp routing="path" path="/register" signInUrl="/login" appearance={{ elements: clerkEmbeddedElements }} />
    </AuthLayout>
  );
}
