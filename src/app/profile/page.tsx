'use client';

import { useState, useEffect } from 'react';
import { UserCircle, Edit3, CheckCircle2 } from 'lucide-react';
import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { ResumeUploader } from '@/components/dashboard/ResumeUploader';
import { useAuthStore } from '@/store/useAuthStore';
import toast from 'react-hot-toast';

interface DeveloperIdentity {
  fullName: string;
  headline: string;
  institution: string;
  graduationYear: string;
  githubUrl: string;
  linkedinUrl: string;
  bio: string;
}

export default function ProfilePage() {
  const { user } = useAuthStore();
  const parsed = user?.parsedResume;

  const [identity, setIdentity] = useState<DeveloperIdentity>({
    fullName: '',
    headline: 'Full-Stack Software Engineer',
    institution: '',
    graduationYear: '2023 – 2027',
    githubUrl: '',
    linkedinUrl: '',
    bio: '',
  });

  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('skillforge_dev_profile');
      if (saved) {
        setIdentity(JSON.parse(saved) as DeveloperIdentity);
        return;
      }
    } catch {
      // Ignore error
    }

    if (user || parsed) {
      setIdentity({
        fullName: parsed?.candidateName || user?.displayName || '',
        headline: parsed?.targetRoleFit || 'Full-Stack Software Engineer',
        institution: parsed?.education?.[0]?.institution || '',
        graduationYear: parsed?.education?.[0]?.year || '2023 – 2027',
        githubUrl: '',
        linkedinUrl: '',
        bio: parsed?.summary || '',
      });
    }
  }, [user, parsed]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillforge_dev_profile', JSON.stringify(identity));
    }
    setIsEditing(false);
    toast.success('Developer profile updated');
  };

  return (
    <SidebarLayout>
      <div className="space-y-8">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25">
                <UserCircle className="h-8 w-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white">
                    {identity.fullName || parsed?.candidateName || 'Candidate'}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> Active Profile
                  </span>
                </div>
                <p className="text-xs text-indigo-300 mt-0.5">
                  {identity.headline || parsed?.targetRoleFit || 'Software Engineer'}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              <Edit3 className="h-3.5 w-3.5 text-indigo-400" />
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          {isEditing ? (
            <form
              onSubmit={handleSaveProfile}
              className="mt-6 space-y-4 border-t border-slate-800 pt-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={identity.fullName}
                    onChange={(e) =>
                      setIdentity({ ...identity, fullName: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Target Track / Role
                  </label>
                  <input
                    type="text"
                    value={identity.headline}
                    onChange={(e) =>
                      setIdentity({ ...identity, headline: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Institution / University
                  </label>
                  <input
                    type="text"
                    value={identity.institution}
                    onChange={(e) =>
                      setIdentity({ ...identity, institution: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Graduation Batch
                  </label>
                  <input
                    type="text"
                    value={identity.graduationYear}
                    onChange={(e) =>
                      setIdentity({
                        ...identity,
                        graduationYear: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2 text-xs font-semibold text-white hover:from-indigo-500 hover:to-purple-500"
                >
                  Save Profile
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 sm:grid-cols-3 text-xs">
              <div>
                <span className="text-slate-500">Institution</span>
                <p className="mt-0.5 font-semibold text-slate-200">
                  {identity.institution ||
                    parsed?.education?.[0]?.institution ||
                    'Not specified'}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Batch</span>
                <p className="mt-0.5 font-mono text-slate-200">
                  {identity.graduationYear ||
                    parsed?.education?.[0]?.year ||
                    '2023 – 2027'}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Target Role</span>
                <p className="mt-0.5 font-semibold text-indigo-300">
                  {identity.headline ||
                    parsed?.targetRoleFit ||
                    'Full-Stack Engineer'}
                </p>
              </div>
            </div>
          )}
        </div>

        <ResumeUploader />
      </div>
    </SidebarLayout>
  );
}