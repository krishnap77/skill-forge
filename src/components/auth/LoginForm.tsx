'use client';

import { useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
} from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { useAuthStore } from '@/store/useAuthStore';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Waveform } from '@/components/ui/Waveform';
import { NoticePanel } from '@/components/ui/States';
import toast from 'react-hot-toast';

const formatAuthError = (err: unknown): string => {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email or password does not match an account. Check both and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign in instead.';
    case 'auth/weak-password':
      return 'Choose a password with at least 6 characters.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'The Google sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
    case 'auth/network-request-failed':
      return 'You appear to be offline. Reconnect to the internet and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment before trying again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
};

export const LoginForm = () => {
  const { setUser } = useAuthStore();
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleModeSwitch = (nextIsSignUp: boolean) => {
    setIsSignUp(nextIsSignUp);
    setAuthError(null);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!email.trim() || !password) {
      const msg = 'Enter both your email address and password.';
      setAuthError(msg);
      toast.error(msg);
      return;
    }

    if (isSignUp && password.length < 6) {
      const msg = 'Password must be at least 6 characters.';
      setAuthError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const res = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        if (fullName.trim()) {
          await updateProfile(res.user, { displayName: fullName.trim() });
        }
        setUser({
          uid: res.user.uid,
          email: res.user.email,
          displayName: fullName.trim() || res.user.displayName,
          photoURL: res.user.photoURL,
        });
        toast.success('Account created');
      } else {
        const res = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        setUser({
          uid: res.user.uid,
          email: res.user.email,
          displayName: res.user.displayName,
          photoURL: res.user.photoURL,
        });
        toast.success('Signed in');
      }
    } catch (err) {
      const message = formatAuthError(err);
      setAuthError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      setUser({
        uid: res.user.uid,
        email: res.user.email,
        displayName: res.user.displayName,
        photoURL: res.user.photoURL,
      });
      toast.success('Signed in with Google');
    } catch (err) {
      const message = formatAuthError(err);
      setAuthError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sf-stagger grid w-full max-w-[940px] grid-cols-1 gap-6 md:grid-cols-[1.05fr_1fr] md:items-stretch">
      {/* Left Brand Hero Panel */}
      <Panel
        tone="accent"
        radius="hero"
        className="flex flex-col justify-between gap-8 px-7 py-9 sm:px-11 sm:py-12"
      >
        <div>
          <Logo size={36} />
          <h1 className="font-display mt-8 mb-4 text-[clamp(30px,3.8vw,44px)] font-bold leading-[1.08] tracking-[-0.045em] text-[var(--ink)]">
            Practice interviews and DSA in one calm space
          </h1>
          <p className="m-0 max-w-[38ch] text-[16px] leading-[1.6] text-[var(--mu)]">
            Run timed voice or video mock interviews from your resume, solve 210+ coding problems, and review honest session reports.
          </p>
        </div>

        <div className="hidden flex-col items-center gap-5 md:flex" aria-hidden="true">
          <Waveform variant="hero" className="h-[120px]" />
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--pill-bg)] px-3.5 py-[7px] text-[13px] text-[var(--mu)]">
            <span
              className="h-[7px] w-[7px] rounded-full"
              style={{ backgroundColor: 'var(--gd)' }}
            />
            Proctoring ready
          </span>
        </div>
      </Panel>

      {/* Right Borderless Auth Panel */}
      <Panel
        tone="default"
        radius="hero"
        className="flex flex-col justify-center px-7 py-9 sm:px-10 sm:py-11"
      >
        {/* Segmented Mode Switch */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mb-7 inline-flex self-start gap-0.5 rounded-[10px] bg-[var(--bg)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isSignUp}
            disabled={loading}
            onClick={() => handleModeSwitch(false)}
            className={`sf-btn rounded-[7px] border-0 px-4 py-2 text-[14px] font-semibold cursor-pointer disabled:opacity-50 ${
              !isSignUp
                ? 'bg-[var(--fl)] text-[var(--ink)]'
                : 'bg-transparent text-[var(--mu)] hover:text-[var(--ink)]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isSignUp}
            disabled={loading}
            onClick={() => handleModeSwitch(true)}
            className={`sf-btn rounded-[7px] border-0 px-4 py-2 text-[14px] font-semibold cursor-pointer disabled:opacity-50 ${
              isSignUp
                ? 'bg-[var(--fl)] text-[var(--ink)]'
                : 'bg-transparent text-[var(--mu)] hover:text-[var(--ink)]'
            }`}
          >
            Create account
          </button>
        </div>

        <h2 className="font-display mb-1.5 text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)]">
          {isSignUp ? 'Create your account' : 'Welcome back'}
        </h2>
        <p className="mb-7 text-[15px] text-[var(--mu)]">
          {isSignUp
            ? 'Your resume analysis, solved problems, and session reports sync across devices.'
            : 'Sign in with your email or Google account to continue.'}
        </p>

        {authError && (
          <div className="mb-6">
            <NoticePanel
              tone="error"
              title={isSignUp ? 'Could not create account' : 'Could not sign in'}
              description={authError}
            />
          </div>
        )}

        <form onSubmit={handleEmailAuth} noValidate className="space-y-4">
          {isSignUp && (
            <label className="block text-[13.5px] font-medium text-[var(--mu)]">
              Full name
              <input
                type="text"
                autoComplete="name"
                value={fullName}
                disabled={loading}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)] disabled:opacity-55"
              />
            </label>
          )}

          <label className="block text-[13.5px] font-medium text-[var(--mu)]">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              disabled={loading}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@university.edu"
              className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)] disabled:opacity-55"
            />
          </label>

          <label className="block text-[13.5px] font-medium text-[var(--mu)]">
            Password
            <input
              type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              required
              value={password}
              disabled={loading}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignUp ? 'At least 6 characters' : 'Enter your password'}
              className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)] disabled:opacity-55"
            />
          </label>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={loading}
              className="w-full"
            >
              {loading
                ? isSignUp
                  ? 'Creating account...'
                  : 'Signing in...'
                : isSignUp
                ? 'Create account'
                : 'Sign in'}
            </Button>
          </div>
        </form>

        <div className="mt-4">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={loading}
            onClick={() => void handleGoogleLogin()}
            className="w-full bg-[var(--bg)] hover:bg-[var(--hv)]"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.29a12 12 0 0 0 0 10.76l4-3.1Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
              />
            </svg>
            Continue with Google
          </Button>
        </div>

        <p className="mt-6 mb-0 text-center text-[14px] text-[var(--mu)]">
          {isSignUp ? 'Already have an account?' : 'New to Skill-Forge?'}{' '}
          <button
            type="button"
            disabled={loading}
            onClick={() => handleModeSwitch(!isSignUp)}
            className="border-0 bg-transparent p-0 font-semibold text-[var(--ac)] hover:underline cursor-pointer disabled:opacity-50"
          >
            {isSignUp ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </Panel>
    </div>
  );
};