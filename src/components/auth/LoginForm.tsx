'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/config';
import { useAuthStore } from '@/store/useAuthStore';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Waveform } from '@/components/ui/Waveform';
import { NoticePanel } from '@/components/ui/States';
import { ParsedResumeData, UserProfile } from '@/types/auth';
import toast from 'react-hot-toast';

export interface LoginFormProps {
  unverifiedEmail?: string | null;
  onVerified?: () => void;
  onCancelVerification?: () => void;
}

interface PasswordRule {
  id: string;
  label: string;
  passed: boolean;
}

const getPasswordRules = (password: string): PasswordRule[] => [
  { id: 'len', label: 'At least 8 characters', passed: password.length >= 8 },
  { id: 'upper', label: 'Uppercase letter (A–Z)', passed: /[A-Z]/.test(password) },
  { id: 'lower', label: 'Lowercase letter (a–z)', passed: /[a-z]/.test(password) },
  { id: 'num', label: 'Number (0–9)', passed: /\d/.test(password) },
  { id: 'sym', label: 'Special character (!@#$%)', passed: /[^A-Za-z0-9]/.test(password) },
];

const formatAuthError = (err: unknown): string => {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email or password does not match an account.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign in instead.';
    case 'auth/weak-password':
      return 'Use at least 8 characters with uppercase, lowercase, number, and symbol.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Allow popups and try again.';
    case 'auth/network-request-failed':
      return 'You appear to be offline. Reconnect and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a minute before trying again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
};

export const LoginForm = ({
  unverifiedEmail = null,
  onVerified,
  onCancelVerification,
}: LoginFormProps) => {
  const { setUser } = useAuthStore();

  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(
    unverifiedEmail
  );
  const [checkingVerify, setCheckingVerify] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    setPendingVerifyEmail(unverifiedEmail);
  }, [unverifiedEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const rules = useMemo(() => getPasswordRules(password), [password]);
  const passedCount = useMemo(
    () => rules.filter((r) => r.passed).length,
    [rules]
  );
  const isStrong = passedCount === rules.length;

  const strength = useMemo(() => {
    if (!password) return { label: '', color: 'var(--tr)' };
    if (passedCount <= 2) return { label: 'Weak', color: 'var(--er)' };
    if (passedCount === 3) return { label: 'Fair', color: 'var(--wn)' };
    if (passedCount === 4) return { label: 'Good', color: 'var(--ac)' };
    return { label: 'Strong', color: 'var(--gd)' };
  }, [passedCount, password]);

  const switchMode = (nextSignUp: boolean) => {
    setIsSignUp(nextSignUp);
    setAuthError(null);
    setInfoMessage(null);
    setConfirmPassword('');
  };

  const completeSignIn = async (
    uid: string,
    userEmail: string | null,
    userName: string | null,
    photoURL: string | null
  ) => {
    let parsedResume: ParsedResumeData | undefined;
    try {
      const userRef = doc(db, 'users', uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() as Partial<UserProfile>;
        parsedResume = data.parsedResume;
      } else {
        await setDoc(userRef, {
          uid,
          email: userEmail,
          displayName: userName,
          photoURL,
          createdAt: Date.now(),
        });
      }
    } catch {
      // Non-blocking Firestore sync
    }

    setPendingVerifyEmail(null);
    setUser({
      uid,
      email: userEmail,
      displayName: userName,
      photoURL,
      ...(parsedResume ? { parsedResume } : {}),
    });
    onVerified?.();
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfoMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      const msg = 'Enter both your email address and password.';
      setAuthError(msg);
      toast.error(msg);
      return;
    }

    if (isSignUp) {
      if (!fullName.trim()) {
        const msg = 'Enter your full name to create an account.';
        setAuthError(msg);
        toast.error(msg);
        return;
      }
      if (!isStrong) {
        const msg = 'Password must meet all five strength requirements below.';
        setAuthError(msg);
        toast.error('Choose a stronger password');
        return;
      }
      if (password !== confirmPassword) {
        const msg = 'Passwords do not match.';
        setAuthError(msg);
        toast.error(msg);
        return;
      }
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const res = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );
        if (fullName.trim()) {
          await updateProfile(res.user, { displayName: fullName.trim() });
        }
        await sendEmailVerification(res.user);
        setPendingVerifyEmail(res.user.email || cleanEmail);
        setCooldown(30);
        setPassword('');
        setConfirmPassword('');
        toast.success('Verification email sent — check your inbox');
      } else {
        const res = await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );
        await res.user.reload();

        if (!res.user.emailVerified) {
          setPendingVerifyEmail(res.user.email || cleanEmail);
          toast('Verify your email address to access your account');
          return;
        }

        await completeSignIn(
          res.user.uid,
          res.user.email,
          res.user.displayName,
          res.user.photoURL
        );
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

  const handleCheckVerified = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setPendingVerifyEmail(null);
      setAuthError('Session expired. Sign in again after verifying your email.');
      return;
    }

    setCheckingVerify(true);
    setAuthError(null);
    try {
      await currentUser.reload();
      if (currentUser.emailVerified) {
        await completeSignIn(
          currentUser.uid,
          currentUser.email,
          currentUser.displayName,
          currentUser.photoURL
        );
        toast.success('Email verified! Welcome to Skill-Forge.');
      } else {
        setAuthError(
          'Not verified yet. Click the link in your inbox (check Spam/Promotions too), then try again.'
        );
        toast.error('Email not verified yet');
      }
    } catch (err) {
      const message = formatAuthError(err);
      setAuthError(message);
      toast.error(message);
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleResendVerification = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || cooldown > 0) return;

    setResending(true);
    setAuthError(null);
    try {
      await sendEmailVerification(currentUser);
      setCooldown(30);
      toast.success('Verification link sent again');
    } catch (err) {
      const message = formatAuthError(err);
      setAuthError(message);
      toast.error(message);
    } finally {
      setResending(false);
    }
  };

  const handleCancelVerification = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore signout error
    }
    setUser(null);
    setPendingVerifyEmail(null);
    setAuthError(null);
    setInfoMessage(null);
    onCancelVerification?.();
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setInfoMessage(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('Enter your email address first, then click Forgot password.');
      toast.error('Enter your email address first');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfoMessage(
        `Password reset link sent to ${cleanEmail}. Check your inbox and spam folder.`
      );
      toast.success('Password reset email sent');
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
    setInfoMessage(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      await completeSignIn(
        res.user.uid,
        res.user.email,
        res.user.displayName,
        res.user.photoURL
      );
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

        <div className="hidden flex-col items-center md:flex" aria-hidden="true">
          <Waveform variant="hero" className="h-[130px]" />
        </div>
      </Panel>

      {/* Right Panel: Verification Gate OR Auth Form */}
      {pendingVerifyEmail ? (
        <Panel
          tone="default"
          radius="hero"
          className="flex flex-col justify-center px-7 py-9 sm:px-10 sm:py-11"
        >
          <span className="mb-5 inline-flex self-start rounded-full bg-[var(--acs)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--ac)]">
            Email verification
          </span>

          <h2 className="font-display mb-2 text-[28px] font-bold tracking-[-0.02em] text-[var(--ink)]">
            Check your inbox
          </h2>
          <p className="mb-6 text-[15px] leading-[1.6] text-[var(--mu)]">
            We sent a verification link to{' '}
            <strong className="font-semibold text-[var(--ink)]">
              {pendingVerifyEmail}
            </strong>
            . Click the link in that email (also check Spam), then continue below.
          </p>

          {authError && (
            <div className="mb-6">
              <NoticePanel
                tone="warning"
                title="Still waiting for verification"
                description={authError}
              />
            </div>
          )}

          <div className="space-y-3">
            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={checkingVerify}
              onClick={() => void handleCheckVerified()}
              className="w-full"
            >
              {checkingVerify
                ? 'Checking status...'
                : "I've verified my email"}
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={resending || cooldown > 0}
              onClick={() => void handleResendVerification()}
              className="w-full bg-[var(--bg)] hover:bg-[var(--hv)]"
            >
              {resending
                ? 'Sending link...'
                : cooldown > 0
                ? `Resend email in ${cooldown}s`
                : 'Resend verification email'}
            </Button>
          </div>

          <p className="mt-6 mb-0 text-center text-[14px] text-[var(--mu)]">
            Wrong email?{' '}
            <button
              type="button"
              onClick={() => void handleCancelVerification()}
              className="border-0 bg-transparent p-0 font-semibold text-[var(--ac)] hover:underline cursor-pointer"
            >
              Use a different account
            </button>
          </p>
        </Panel>
      ) : (
        <Panel
          tone="default"
          radius="hero"
          className="flex flex-col justify-center px-7 py-9 sm:px-10 sm:py-11"
        >
          {/* Mode Switch */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mb-6 inline-flex self-start gap-0.5 rounded-[10px] bg-[var(--bg)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isSignUp}
              disabled={loading}
              onClick={() => switchMode(false)}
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
              onClick={() => switchMode(true)}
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
          <p className="mb-6 text-[15px] text-[var(--mu)]">
            {isSignUp
              ? 'Set a strong password. We will verify your email before opening your workspace.'
              : 'Sign in with your verified email or Google account.'}
          </p>

          {authError && (
            <div className="mb-5">
              <NoticePanel
                tone="error"
                title={isSignUp ? 'Could not create account' : 'Could not sign in'}
                description={authError}
              />
            </div>
          )}

          {infoMessage && !authError && (
            <div
              role="status"
              aria-live="polite"
              className="mb-5 rounded-[16px] bg-[var(--gds)] px-5 py-4 text-[14px] font-medium text-[var(--gd)]"
            >
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleEmailAuth} noValidate className="space-y-4">
            {isSignUp && (
              <label className="block text-[13.5px] font-medium text-[var(--mu)]">
                Full name
                <input
                  type="text"
                  autoComplete="name"
                  required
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

            <div>
              <div className="flex items-center justify-between text-[13.5px]">
                <label
                  htmlFor="sf-password"
                  className="font-medium text-[var(--mu)]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="border-0 bg-transparent p-0 text-[13px] font-semibold text-[var(--ac)] hover:underline cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="sf-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                required
                value={password}
                disabled={loading}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  isSignUp ? 'Min 8 chars, A-z, 0-9, symbol' : 'Enter your password'
                }
                className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)] disabled:opacity-55"
              />

              {/* Live Strong Password Meter + Checklist on Registration */}
              {isSignUp && password.length > 0 && (
                <div className="mt-3 rounded-[14px] bg-[var(--bg)] px-4 py-3.5">
                  <div className="mb-2 flex items-center justify-between text-[12.5px]">
                    <span className="text-[var(--mu)]">Password strength</span>
                    <strong
                      className="font-semibold"
                      style={{ color: strength.color }}
                    >
                      {strength.label}
                    </strong>
                  </div>

                  <div className="mb-3 flex gap-1.5" aria-hidden="true">
                    {rules.map((rule, idx) => (
                      <span
                        key={rule.id}
                        className="h-1.5 flex-1 rounded-full transition-colors duration-200"
                        style={{
                          backgroundColor:
                            idx < passedCount ? strength.color : 'var(--tr)',
                        }}
                      />
                    ))}
                  </div>

                  <ul className="m-0 grid list-none grid-cols-1 gap-1 p-0 text-[12.5px] sm:grid-cols-2">
                    {rules.map((rule) => (
                      <li
                        key={rule.id}
                        className="flex items-center gap-1.5"
                        style={{
                          color: rule.passed ? 'var(--gd)' : 'var(--mu)',
                        }}
                      >
                        <span aria-hidden="true">
                          {rule.passed ? '✓' : '·'}
                        </span>
                        <span>{rule.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {isSignUp ? (
              <label className="block text-[13.5px] font-medium text-[var(--mu)]">
                Confirm password
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  disabled={loading}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)] disabled:opacity-55"
                />
                {confirmPassword.length > 0 && confirmPassword !== password && (
                  <span className="mt-1.5 block text-[12.5px] text-[var(--er)]">
                    Passwords do not match
                  </span>
                )}
              </label>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleForgotPassword()}
                  className="border-0 bg-transparent p-0 text-[13px] font-semibold text-[var(--mu)] hover:text-[var(--ac)] cursor-pointer disabled:opacity-50"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={
                  loading ||
                  (isSignUp && (!isStrong || password !== confirmPassword))
                }
                className="w-full"
              >
                {loading
                  ? isSignUp
                    ? 'Creating account...'
                    : 'Signing in...'
                  : isSignUp
                  ? 'Create account & verify email'
                  : 'Sign in'}
              </Button>
            </div>
          </form>

          <div className="mt-3.5">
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
              onClick={() => switchMode(!isSignUp)}
              className="border-0 bg-transparent p-0 font-semibold text-[var(--ac)] hover:underline cursor-pointer disabled:opacity-50"
            >
              {isSignUp ? 'Sign in' : 'Create account'}
            </button>
          </p>
        </Panel>
      )}
    </div>
  );
};