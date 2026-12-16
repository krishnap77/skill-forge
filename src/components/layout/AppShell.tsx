'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/config';
import { useAuthStore, AUTH_STORAGE_KEY } from '@/store/useAuthStore';
import { LoginForm } from '@/components/auth/LoginForm';
import { TopBar } from '@/components/layout/TopBar';
import { NoticePanel } from '@/components/ui/States';
import { ParsedResumeData, UserProfile } from '@/types/auth';
import toast from 'react-hot-toast';

const ShellMountedContext = createContext<boolean>(false);
const SKIN_STORAGE_KEY = 'skillforge_skin';

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const isAlreadyMounted = useContext(ShellMountedContext);
  const pathname = usePathname();
  const { user, setUser, setLoading } = useAuthStore();

  const [hydrated, setHydrated] = useState(false);
  const [skin, setSkin] = useState<'dark' | 'light'>('dark');
  const [isOffline, setIsOffline] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  useEffect(() => {
    // Hydrate theme preference (dark stays default)
    try {
      const savedSkin = localStorage.getItem(SKIN_STORAGE_KEY);
      if (savedSkin === 'light' || savedSkin === 'dark') {
        setSkin(savedSkin);
        document.documentElement.setAttribute('data-skin', savedSkin);
      } else {
        document.documentElement.setAttribute('data-skin', 'dark');
      }
    } catch {
      document.documentElement.setAttribute('data-skin', 'dark');
    }

    // Hydrate cached verified user on client mount so refresh preserves session
    try {
      const cached = localStorage.getItem(AUTH_STORAGE_KEY);
      if (cached) {
        setUser(JSON.parse(cached) as UserProfile);
      }
    } catch {
      // Ignore storage parse error
    }
    setHydrated(true);

    // Offline / online network status
    setIsOffline(!navigator.onLine);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // Sync with Firebase Auth state & enforce email verification for password accounts
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const isPasswordAccount = fbUser.providerData.some(
          (provider) => provider.providerId === 'password'
        );

        if (isPasswordAccount && !fbUser.emailVerified) {
          setUnverifiedEmail(fbUser.email || 'your email address');
          setUser(null);
          setLoading(false);
          return;
        }

        setUnverifiedEmail(null);

        const currentStored = useAuthStore.getState().user;
        let parsedResume: ParsedResumeData | undefined =
          currentStored?.parsedResume;

        if (!parsedResume) {
          try {
            const snap = await getDoc(doc(db, 'users', fbUser.uid));
            if (snap.exists() && snap.data()?.parsedResume) {
              parsedResume = snap.data().parsedResume as ParsedResumeData;
            }
          } catch {
            // Ignore offline/permission warning
          }
        }

        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName || currentStored?.displayName || null,
          photoURL: fbUser.photoURL,
          ...(parsedResume ? { parsedResume } : {}),
        });
      } else {
        setUnverifiedEmail(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      unsubscribe();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setLoading, setUser]);

  if (isAlreadyMounted) {
    return <>{children}</>;
  }

  const handleToggleSkin = () => {
    const next: 'dark' | 'light' = skin === 'light' ? 'dark' : 'light';
    setSkin(next);
    document.documentElement.setAttribute('data-skin', next);
    try {
      localStorage.setItem(SKIN_STORAGE_KEY, next);
    } catch {
      // Ignore storage error
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUnverifiedEmail(null);
      setUser(null);
      toast.success('Signed out');
    } catch {
      toast.error('Failed to sign out');
    }
  };

  const isAuthenticated = hydrated && Boolean(user) && !unverifiedEmail;

  const displayUserName = hydrated
    ? user?.parsedResume?.candidateName ||
      user?.displayName ||
      user?.email?.split('@')[0] ||
      'Candidate'
    : 'Candidate';

  const displayTargetRole = hydrated
    ? user?.parsedResume?.targetRoleFit || 'Software Engineer'
    : 'Software Engineer';

  return (
    <ShellMountedContext.Provider value={true}>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
        {/* Unauthenticated or Unverified Auth Screen */}
        <div
          className={
            isAuthenticated
              ? 'hidden'
              : 'flex min-h-screen items-center justify-center px-5 py-10'
          }
        >
          <LoginForm
            unverifiedEmail={unverifiedEmail}
            onVerified={() => setUnverifiedEmail(null)}
            onCancelVerification={() => setUnverifiedEmail(null)}
          />
        </div>

        {/* Authenticated Borderless TopBar Shell */}
        <div className={isAuthenticated ? 'min-h-screen' : 'hidden'}>
          <TopBar
            pathname={pathname}
            userName={displayUserName}
            targetRole={displayTargetRole}
            skin={skin}
            onToggleSkin={handleToggleSkin}
            onLogout={handleLogout}
          />

          <main className="sf-container pb-[130px] pt-9 sm:pt-12">
            {isOffline && (
              <div className="mb-8">
                <NoticePanel
                  tone="warning"
                  title="You are offline"
                  description="Your local progress is still visible, but live interviews, code evaluation, and resume parsing require an internet connection."
                />
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </ShellMountedContext.Provider>
  );
};