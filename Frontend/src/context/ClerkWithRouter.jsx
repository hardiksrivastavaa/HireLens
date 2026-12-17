import { ClerkProvider } from '@clerk/react';
import { useNavigate } from 'react-router-dom';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Clerk's look, matched to the HireLens design (brand blue, Inter, rounded corners).
export const clerkAppearance = {
  variables: {
    colorPrimary: '#2149eb',
    colorText: '#0f172a',
    colorTextSecondary: '#64748b',
    colorBackground: '#ffffff',
    colorInputBackground: '#ffffff',
    colorDanger: '#e11d48',
    fontFamily: "'Inter Variable', Inter, system-ui, sans-serif",
    borderRadius: '0.625rem',
  },
};

/**
 * ClerkProvider wired to React Router, so Clerk's own redirects (after sign-in,
 * between sign-in steps, after sign-out) use client-side navigation.
 */
export default function ClerkWithRouter({ children }) {
  const navigate = useNavigate();

  if (!PUBLISHABLE_KEY) {
    throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY. Add it to Frontend/.env (see .env.example).');
  }

  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/login"
      signUpUrl="/register"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      afterSignOutUrl="/"
      appearance={clerkAppearance}
    >
      {children}
    </ClerkProvider>
  );
}
