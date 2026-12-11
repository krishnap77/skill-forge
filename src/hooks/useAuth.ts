import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { syncUserProfile, signInWithGoogle, signInWithEmail, registerWithEmail, signOutUser } from '@/lib/firebase/authService';
import { useAuthStore } from '@/store/useAuthStore';
import toast from 'react-hot-toast';

export const useAuth = () => {
  const { user, isLoading, error, setUser, setLoading, setError } = useAuthStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const profile = await syncUserProfile(firebaseUser);
          setUser(profile);
        } else {
          setUser(null);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to synchronize session';
        setError(message);
        toast.error(message);
      }
    });

    return () => unsubscribe();
  }, [setUser, setError]);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const profile = await signInWithGoogle();
      setUser(profile);
      toast.success('Signed in successfully');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-in failed';
      setError(message);
      toast.error(message);
    }
  };

  const handleEmailAuth = async (email: string, pass: string, isSignUp: boolean) => {
    setLoading(true);
    try {
      const profile = isSignUp
        ? await registerWithEmail(email, pass)
        : await signInWithEmail(email, pass);
      setUser(profile);
      toast.success(isSignUp ? 'Account created' : 'Signed in successfully');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      setError(message);
      toast.error(message);
    }
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
      setUser(null);
      toast.success('Logged out');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Logout failed';
      toast.error(message);
    }
  };

  return {
    user,
    isLoading,
    error,
    handleGoogleLogin,
    handleEmailAuth,
    handleLogout,
  };
};
