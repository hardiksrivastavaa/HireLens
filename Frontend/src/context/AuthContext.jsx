import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth as useClerkAuth, useUser } from '@clerk/react';
import toast from 'react-hot-toast';
import { fetchMe } from '../api/authApi.js';
import { setTokenGetter, setUnauthorizedHandler } from '../api/axios.js';

const AuthContext = createContext(null);

/**
 * Sign-in is handled by Clerk. This provider keeps the same useAuth() shape the
 * pages already use ({ user, isSignedIn, checking, logout }) and loads the
 * HireLens user record from the API once Clerk says someone is signed in.
 */
export function AuthProvider({ children }) {
  const { isLoaded, isSignedIn, getToken, signOut } = useClerkAuth();
  const { user: clerkUser } = useUser();
  // undefined = not loaded yet, null = signed out
  const [user, setUser] = useState(undefined);

  // Let axios attach the session token to API requests.
  useEffect(() => {
    setTokenGetter(() => getToken());
  }, [getToken]);

  // If the API rejects the session, sign out of Clerk too.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      toast.error('Your session has expired. Please log in again.');
      signOut({ redirectUrl: '/login' });
    });
  }, [signOut]);

  useEffect(() => {
    if (!isLoaded) return undefined;
    if (!isSignedIn) {
      setUser(null);
      return undefined;
    }

    let cancelled = false;
    fetchMe()
      .then((me) => !cancelled && setUser(me))
      .catch(() => {
        // API unreachable: still show the name and email from Clerk.
        if (!cancelled) {
          setUser({ name: clerkUser?.fullName || clerkUser?.username || 'You', email: clerkUser?.primaryEmailAddress?.emailAddress });
        }
      });
    return () => {
      cancelled = true;
    };
    // clerkUser is only used for the fallback, so it is not a dependency.
  }, [isLoaded, isSignedIn]);

  const logout = useCallback(() => signOut({ redirectUrl: '/' }), [signOut]);

  const checking = !isLoaded || (isSignedIn && user === undefined);

  const value = useMemo(
    () => ({ user: isSignedIn ? user ?? null : null, isSignedIn: Boolean(isSignedIn), checking, logout }),
    [user, isSignedIn, checking, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
