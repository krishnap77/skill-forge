'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  LayoutDashboard,
  UserCircle,
  Video,
  Code2,
  BarChart3,
  LogOut,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { auth, db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { useAuthStore, AUTH_STORAGE_KEY } from '@/store/useAuthStore';
import { LoginForm } from '@/components/auth/LoginForm';
import { ParsedResumeData, UserProfile } from '@/types/auth';
import toast from 'react-hot-toast';

const SidebarMountedContext = createContext<boolean>(false);

const NAV_ITEMS = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard, badge: 'Home' },
  { name: 'Developer Profile', href: '/profile', icon: UserCircle, badge: 'ATS' },
  { name: 'Interview Studio', href: '/interview', icon: Video, badge: 'Live' },
  { name: 'DSA Coding Arena', href: '/dsa', icon: Code2, badge: '210+' },
  { name: 'Analytics & Reports', href: '/analytics', icon: BarChart3, badge: 'PDF' },
];

export const SidebarLayout = ({ children }: { children: React.ReactNode }) => {
  const isAlreadyMounted = useContext(SidebarMountedContext);
  const pathname = usePathname();
  const { user, setUser, setLoading } = useAuthStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(AUTH_STORAGE_KEY);
      if (cached) {
        setUser(JSON.parse(cached) as UserProfile);
      }
    } catch {
      // Ignore storage error
    }
    setHydrated(true);

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const currentStored = useAuthStore.getState().user;
        let parsedResume: ParsedResumeData | undefined = currentStored?.parsedResume;

        if (!parsedResume) {
          try {
            const snap = await getDoc(doc(db, 'users', fbUser.uid));
            if (snap.exists() && snap.data()?.parsedResume) {
              parsedResume = snap.data().parsedResume as ParsedResumeData;
            }
          } catch {
            // Ignore offline state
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
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [setLoading, setUser]);

  if (isAlreadyMounted) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      toast.success('Signed out successfully');
    } catch {
      toast.error('Failed to sign out');
    }
  };

  const activeNav = NAV_ITEMS.find((i) => i.href === pathname) || NAV_ITEMS[0];
  const isAuthenticated = hydrated && Boolean(user);

  const displayUserName = hydrated
    ? user?.parsedResume?.candidateName || user?.displayName || 'Candidate'
    : 'Candidate';
  const displayUserEmail = hydrated ? user?.email || '' : '';
  const displayRoleFit = hydrated
    ? user?.parsedResume?.targetRoleFit || 'Software Engineering Track'
    : 'Software Engineering Track';

  return (
    <SidebarMountedContext.Provider value={true}>
      <div className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <div
          className={
            isAuthenticated
              ? 'hidden'
              : 'flex min-h-screen items-center justify-center p-6'
          }
        >
          <LoginForm />
        </div>

        <div className={isAuthenticated ? 'flex min-h-screen' : 'hidden'}>
          {/* Left Fixed Purple/Indigo Sidebar */}
          <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-800 bg-slate-900/95 backdrop-blur-md">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-base font-bold tracking-tight text-white">
                    Skill-Forge
                  </span>
                  <p className="text-[10px] font-medium text-indigo-400">
                    AI Interview Suite
                  </p>
                </div>
              </Link>
            </div>

            <nav className="flex-1 space-y-1.5 px-3 py-5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                      isActive
                        ? 'border border-indigo-500/40 bg-gradient-to-r from-indigo-600/25 to-purple-600/20 text-white shadow-sm'
                        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 ${
                          isActive ? 'text-indigo-400' : 'text-slate-400'
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? 'bg-indigo-500/30 text-indigo-200'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-slate-800 p-4">
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <Link href="/profile" className="overflow-hidden pr-2">
                  <p className="truncate text-xs font-bold text-white">
                    {displayUserName}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {displayUserEmail}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 pl-64">
            <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950/90 px-8 backdrop-blur-md">
              <div>
                <h1 className="text-sm font-bold text-white">{activeNav.name}</h1>
                <p className="text-[11px] text-slate-400">{displayRoleFit}</p>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
                  Proctoring Engine Ready
                </span>
              </div>
            </header>

            <main className="mx-auto max-w-6xl p-8">{children}</main>
          </div>
        </div>
      </div>
    </SidebarMountedContext.Provider>
  );
};