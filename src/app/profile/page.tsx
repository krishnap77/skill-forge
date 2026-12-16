'use client';

import { useEffect, useState } from 'react';
import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { ResumeUploader } from '@/components/dashboard/ResumeUploader';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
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

const PROFILE_STORAGE_KEY = 'skillforge_dev_profile';

export default function ProfilePage() {
  const { user } = useAuthStore();
  const parsed = user?.parsedResume;

  const [identity, setIdentity] = useState<DeveloperIdentity>({
    fullName: '',
    headline: '',
    institution: '',
    graduationYear: '',
    githubUrl: '',
    linkedinUrl: '',
    bio: '',
  });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        setIdentity(JSON.parse(saved) as DeveloperIdentity);
        return;
      }
    } catch {
      // Ignore malformed cache
    }

    if (user || parsed) {
      setIdentity({
        fullName: parsed?.candidateName || user?.displayName || '',
        headline: parsed?.targetRoleFit || '',
        institution: parsed?.education?.[0]?.institution || '',
        graduationYear: parsed?.education?.[0]?.year || '',
        githubUrl: '',
        linkedinUrl: '',
        bio: parsed?.summary || '',
      });
    }
  }, [user, parsed]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(identity));
    } catch {
      // Ignore storage error
    }
    setIsEditing(false);
    toast.success('Profile details saved');
  };

  const displayName =
    identity.fullName.trim() ||
    parsed?.candidateName ||
    user?.displayName ||
    'Not set';

  const displayHeadline =
    identity.headline.trim() || parsed?.targetRoleFit || 'Not set';

  const displayInstitution =
    identity.institution.trim() ||
    parsed?.education?.[0]?.institution ||
    'Not set';

  const displayBatch =
    identity.graduationYear.trim() || parsed?.education?.[0]?.year || 'Not set';

  return (
    <SidebarLayout>
      <div className="sf-stagger">
        <ResumeUploader />

        {/* Profile details section preserved in the same borderless tonal system */}
        <section className="mt-[60px] lg:mt-[80px]">
          <div className="mb-[22px] flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
              Profile details
            </h2>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsEditing((prev) => !prev)}
            >
              {isEditing ? 'Cancel' : 'Edit details'}
            </Button>
          </div>

          <Panel radius="lg" className="px-7 py-6 sm:px-[34px] sm:py-[30px]">
            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <label className="block text-[13.5px] font-medium text-[var(--mu)]">
                    Full name
                    <input
                      type="text"
                      value={identity.fullName}
                      onChange={(e) =>
                        setIdentity({ ...identity, fullName: e.target.value })
                      }
                      placeholder="Your full name"
                      className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)]"
                    />
                  </label>

                  <label className="block text-[13.5px] font-medium text-[var(--mu)]">
                    Target role
                    <input
                      type="text"
                      value={identity.headline}
                      onChange={(e) =>
                        setIdentity({ ...identity, headline: e.target.value })
                      }
                      placeholder="e.g. Backend Engineer"
                      className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)]"
                    />
                  </label>

                  <label className="block text-[13.5px] font-medium text-[var(--mu)]">
                    Institution
                    <input
                      type="text"
                      value={identity.institution}
                      onChange={(e) =>
                        setIdentity({
                          ...identity,
                          institution: e.target.value,
                        })
                      }
                      placeholder="College or university"
                      className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)]"
                    />
                  </label>

                  <label className="block text-[13.5px] font-medium text-[var(--mu)]">
                    Graduation batch
                    <input
                      type="text"
                      value={identity.graduationYear}
                      onChange={(e) =>
                        setIdentity({
                          ...identity,
                          graduationYear: e.target.value,
                        })
                      }
                      placeholder="e.g. 2023 – 2027"
                      className="mt-2 w-full rounded-[10px] border-0 bg-[var(--bg)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)]"
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-3 pt-1">
                  <Button
                    variant="secondary"
                    onClick={() => setIsEditing(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary">
                    Save details
                  </Button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="block text-[13px] text-[var(--mu)]">
                    Name
                  </span>
                  <strong className="mt-1 block text-[15px] font-semibold text-[var(--ink)]">
                    {displayName}
                  </strong>
                </div>

                <div>
                  <span className="block text-[13px] text-[var(--mu)]">
                    Target role
                  </span>
                  <strong className="mt-1 block text-[15px] font-semibold text-[var(--ink)]">
                    {displayHeadline}
                  </strong>
                </div>

                <div>
                  <span className="block text-[13px] text-[var(--mu)]">
                    Institution
                  </span>
                  <strong className="mt-1 block text-[15px] font-semibold text-[var(--ink)]">
                    {displayInstitution}
                  </strong>
                </div>

                <div>
                  <span className="block text-[13px] text-[var(--mu)]">
                    Batch
                  </span>
                  <strong className="sf-tabular mt-1 block font-mono text-[14.5px] font-medium text-[var(--ink)]">
                    {displayBatch}
                  </strong>
                </div>
              </div>
            )}
          </Panel>
        </section>
      </div>
    </SidebarLayout>
  );
}