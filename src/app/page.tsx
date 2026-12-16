'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { StatTile } from '@/components/ui/StatTile';
import { Waveform } from '@/components/ui/Waveform';
import { EmptyPanel, SkeletonBlock } from '@/components/ui/States';
import { useAuthStore } from '@/store/useAuthStore';
import { getUserInterviews } from '@/lib/firebase/interviewService';
import { ALL_DSA_PROBLEMS } from '@/lib/dsa/problemBank';
import {
  InterviewSessionRecord,
  ProctoringMetrics,
  TranscriptEvaluationResult,
} from '@/types/interview';

interface NextStepItem {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  href: string;
  primary: boolean;
}

const getTimeGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const router = useRouter();

  const [hydrated, setHydrated] = useState(false);
  const [greeting, setGreeting] = useState('Welcome back');
  const [loadingSessions, setLoadingSessions] = useState(false);

  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);
  const [lastTranscriptEval, setLastTranscriptEval] =
    useState<TranscriptEvaluationResult | null>(null);
  const [lastProctoring, setLastProctoring] =
    useState<ProctoringMetrics | null>(null);

  useEffect(() => {
    setGreeting(getTimeGreeting());

    try {
      const savedSolved = localStorage.getItem('skillforge_solved_dsa');
      if (savedSolved) {
        const parsedSolved = JSON.parse(savedSolved) as unknown;
        if (Array.isArray(parsedSolved)) {
          setSolvedIds(
            parsedSolved.filter((item): item is string => typeof item === 'string')
          );
        }
      }

      const savedTranscript = localStorage.getItem(
        'skillforge_last_transcript_eval'
      );
      if (savedTranscript) {
        setLastTranscriptEval(
          JSON.parse(savedTranscript) as TranscriptEvaluationResult
        );
      }

      const savedProctoring = localStorage.getItem('skillforge_last_proctoring');
      if (savedProctoring) {
        setLastProctoring(JSON.parse(savedProctoring) as ProctoringMetrics);
      }
    } catch {
      // Ignore malformed local cache
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    let active = true;
    setLoadingSessions(true);

    getUserInterviews(user.uid)
      .then((records) => {
        if (active) setSessions(records);
      })
      .catch(() => {
        // Offline or rules fallback relies on cached session data without inventing numbers
      })
      .finally(() => {
        if (active) setLoadingSessions(false);
      });

    return () => {
      active = false;
    };
  }, [user?.uid]);

  const parsedResume = user?.parsedResume;

  const firstName = useMemo(() => {
    const full =
      parsedResume?.candidateName ||
      user?.displayName ||
      '';
    const trimmed = full.trim();
    if (!trimmed || trimmed.includes('@')) return 'there';
    return trimmed.split(/\s+/)[0];
  }, [parsedResume?.candidateName, user?.displayName]);

  const latestSession = sessions[0] ?? null;

  const lastInterviewScore: number | null =
    latestSession?.overallScore ??
    lastTranscriptEval?.overallScore ??
    null;

  const atsScore: number | null =
    typeof parsedResume?.atsScore === 'number' ? parsedResume.atsScore : null;

  const integrityScore: number | null =
    latestSession?.proctoringScore ??
    latestSession?.proctoringMetrics?.proctoringScore ??
    lastProctoring?.proctoringScore ??
    null;

  const totalProblems = ALL_DSA_PROBLEMS.length;
  const solvedCount = solvedIds.length;

  const heroSummary = useMemo(() => {
    const parts: string[] = [];

    if (parsedResume) {
      if (sessions.length > 0 || lastInterviewScore !== null) {
        const count = Math.max(sessions.length, 1);
        parts.push(
          `Your resume is ready and you have ${count} mock ${
            count === 1 ? 'interview' : 'interviews'
          } on record.`
        );
      } else {
        parts.push(
          'Your resume is analysed and ready to guide your first mock interview.'
        );
      }
    } else {
      parts.push(
        'Upload your resume to tailor interview questions to your projects and stack.'
      );
    }

    if (solvedCount === 0) {
      parts.push('Coding practice is the biggest gap right now.');
    } else if (lastInterviewScore === null) {
      parts.push(
        `You have solved ${solvedCount} ${
          solvedCount === 1 ? 'problem' : 'problems'
        } — start a timed mock interview next.`
      );
    } else {
      parts.push(
        `You have solved ${solvedCount} of ${totalProblems} problems so far.`
      );
    }

    return parts.join(' ');
  }, [lastInterviewScore, parsedResume, sessions.length, solvedCount, totalProblems]);

  const recommendedProblems = useMemo(() => {
    const unsolved = ALL_DSA_PROBLEMS.filter((p) => !solvedIds.includes(p.id));
    if (unsolved.length === 0) return [];

    const firstCategory = unsolved[0].category;
    const sameCategory = unsolved.filter((p) => p.category === firstCategory);
    if (sameCategory.length >= 4) {
      return sameCategory.slice(0, 4);
    }
    return unsolved.slice(0, 4);
  }, [solvedIds]);

  const recommendedCategoryNote = useMemo(() => {
    if (recommendedProblems.length === 0) return '';
    const firstCat = recommendedProblems[0].category;
    const allSame = recommendedProblems.every((p) => p.category === firstCat);
    if (allSame) return `All from ${firstCat}.`;
    return `${totalProblems - solvedCount} unsolved problems remaining.`;
  }, [recommendedProblems, solvedCount, totalProblems]);

  const nextSteps = useMemo<NextStepItem[]>(() => {
    const items: NextStepItem[] = [];
    const firstUnsolved = recommendedProblems[0];

    if (firstUnsolved) {
      items.push({
        id: 'dsa-step',
        title:
          solvedCount === 0
            ? 'Solve your first problem'
            : 'Continue coding practice',
        description:
          solvedCount === 0
            ? `Start with ${firstUnsolved.title}. About 15 minutes.`
            : `Next up: ${firstUnsolved.title} (${firstUnsolved.difficulty}). ${solvedCount} of ${totalProblems} solved.`,
        actionLabel: 'Open problem',
        href: '/dsa',
        primary: true,
      });
    }

    if (lastInterviewScore === null) {
      items.push({
        id: 'interview-step',
        title: 'Take your first mock interview',
        description:
          'Practice a 15-minute voice or video interview grounded in your target role.',
        actionLabel: 'Set up interview',
        href: '/interview',
        primary: items.length === 0,
      });
    } else {
      items.push({
        id: 'interview-step',
        title:
          lastInterviewScore < 75
            ? 'Retake the mock interview'
            : 'Run another mock interview',
        description:
          lastInterviewScore < 75
            ? `Your last session scored ${lastInterviewScore}%. Another focused round will help raise it.`
            : `Your last session scored ${lastInterviewScore}%. Try a harder level or new focus topics.`,
        actionLabel: 'Set up interview',
        href: '/interview',
        primary: false,
      });
    }

    if (!parsedResume) {
      items.push({
        id: 'resume-step',
        title: 'Upload your resume PDF',
        description:
          'Check your ATS score, missing keywords, and likely project questions.',
        actionLabel: 'Upload resume',
        href: '/profile',
        primary: false,
      });
    } else if (parsedResume.sectionScores) {
      const entries: Array<{ label: string; score: number }> = [
        {
          label: 'Technical depth',
          score: parsedResume.sectionScores.technicalDepth,
        },
        {
          label: 'Project complexity',
          score: parsedResume.sectionScores.projectComplexity,
        },
        {
          label: 'Impact and metrics',
          score: parsedResume.sectionScores.impactAndMetrics,
        },
        {
          label: 'ATS readability',
          score: parsedResume.sectionScores.atsReadability,
        },
      ];
      const lowest = entries.reduce((min, cur) =>
        cur.score < min.score ? cur : min
      );
      items.push({
        id: 'resume-step',
        title:
          lowest.label === 'Impact and metrics'
            ? 'Add metrics to your projects'
            : `Strengthen ${lowest.label.toLowerCase()}`,
        description: `${lowest.label} is your lowest resume score at ${lowest.score}%.`,
        actionLabel: 'Review resume',
        href: '/profile',
        primary: false,
      });
    } else {
      items.push({
        id: 'resume-step',
        title: 'Review your resume analysis',
        description:
          'Inspect extracted skills, missing keywords, and expected interview questions.',
        actionLabel: 'Review resume',
        href: '/profile',
        primary: false,
      });
    }

    return items;
  }, [lastInterviewScore, parsedResume, recommendedProblems, solvedCount, totalProblems]);

  const isInitialLoading = !hydrated || (loadingSessions && sessions.length === 0 && lastInterviewScore === null);

  return (
    <SidebarLayout>
      <div className="sf-stagger">
        {/* Hero Panel */}
        <Panel
          tone="accent"
          radius="hero"
          className="mb-[22px] grid grid-cols-1 items-center gap-[30px] px-7 py-9 lg:grid-cols-[1.25fr_1fr] lg:gap-12 lg:px-[60px] lg:py-[56px]"
        >
          <div>
            <h1 className="font-display mb-4 text-[clamp(34px,4.4vw,52px)] font-bold leading-[1.06] tracking-[-0.05em] text-[var(--ink)]">
              {greeting}, {firstName}
            </h1>
            <p className="mb-[30px] max-w-[46ch] text-[17px] leading-[1.6] text-[var(--mu)]">
              {heroSummary}
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Button
                variant="primary"
                onClick={() => router.push('/interview')}
              >
                Start a mock interview
              </Button>
              <Button
                variant="secondary"
                onClick={() => router.push('/dsa')}
              >
                Solve a problem
              </Button>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="flex flex-col items-center gap-[26px]"
          >
            <Waveform variant="hero" />
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--pill-bg)] px-3.5 py-[7px] text-[13px] text-[var(--mu)]">
              <span
                className="h-[7px] w-[7px] rounded-full"
                style={{ backgroundColor: 'var(--gd)' }}
              />
              Interviewer is listening
            </span>
          </div>
        </Panel>

        {/* Four Stat Tiles */}
        {isInitialLoading ? (
          <div
            aria-label="Loading dashboard metrics"
            className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-4"
          >
            <SkeletonBlock className="h-[146px] rounded-[22px]" />
            <SkeletonBlock className="h-[146px] rounded-[22px]" />
            <SkeletonBlock className="h-[146px] rounded-[22px]" />
            <SkeletonBlock className="h-[146px] rounded-[22px]" />
          </div>
        ) : (
          <div className="flex flex-wrap gap-[18px]">
            <StatTile
              label="Problems solved"
              value={solvedCount}
              subLabel={`of ${totalProblems}`}
              dotTone="violet"
            />
            <StatTile
              label="Last interview"
              value={lastInterviewScore}
              suffix="%"
              dotTone="amber"
            />
            <StatTile
              label="Resume ATS score"
              value={atsScore}
              subLabel="of 100"
              dotTone="green"
            />
            <StatTile
              label="Proctoring integrity"
              value={integrityScore}
              suffix="%"
              dotTone="accent"
            />
          </div>
        )}

        {/* Next Steps & Recommended Problems */}
        <section className="mt-[60px] grid grid-cols-1 gap-12 lg:mt-[80px] lg:grid-cols-[1.4fr_1fr] lg:gap-[72px]">
          <div>
            <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
              Next steps
            </h2>

            <ul className="m-0 list-none p-0">
              {nextSteps.map((step) => (
                <li
                  key={step.id}
                  className="sf-lift mb-3 flex flex-wrap items-center justify-between gap-[18px] rounded-[20px] bg-[var(--fl)] px-6 py-5 hover:bg-[var(--hv)] sm:flex-nowrap sm:px-7 sm:py-6"
                >
                  <div className="min-w-0 flex-1">
                    <strong className="block font-semibold text-[var(--ink)]">
                      {step.title}
                    </strong>
                    <span className="mt-0.5 block text-[14px] text-[var(--mu)]">
                      {step.description}
                    </span>
                  </div>

                  <Link
                    href={step.href}
                    className={`sf-btn inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-[10px] px-[18px] py-2.5 text-[14px] font-semibold no-underline whitespace-nowrap ${
                      step.primary
                        ? 'bg-[var(--ac)] text-[var(--bg)] hover:brightness-110'
                        : 'bg-[var(--fl)] text-[var(--ink)] hover:bg-[var(--hv)]'
                    }`}
                  >
                    {step.actionLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
              Recommended problems
            </h2>

            {recommendedProblems.length === 0 ? (
              <EmptyPanel
                title="All problems solved"
                description={`You have completed all ${totalProblems} problems in the bank. Open the arena to revisit any solution.`}
                actionLabel="Browse problems"
                onAction={() => router.push('/dsa')}
              />
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  {recommendedProblems.map((prob) => {
                    const difficultyColor =
                      prob.difficulty === 'Easy'
                        ? 'text-[var(--gd)]'
                        : prob.difficulty === 'Medium'
                        ? 'text-[var(--wn)]'
                        : 'text-[var(--er)]';

                    return (
                      <Link
                        key={prob.id}
                        href="/dsa"
                        className="sf-lift flex items-center justify-between gap-4 rounded-[14px] bg-[var(--fl)] px-[22px] py-[17px] text-[15px] text-[var(--ink)] no-underline hover:bg-[var(--hv)]"
                      >
                        <span className="truncate font-medium">
                          {prob.title}
                        </span>
                        <span className={`shrink-0 font-medium ${difficultyColor}`}>
                          {prob.difficulty}
                        </span>
                      </Link>
                    );
                  })}
                </div>

                {recommendedCategoryNote && (
                  <p className="mt-3 text-[14px] text-[var(--mu)]">
                    {recommendedCategoryNote}
                  </p>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </SidebarLayout>
  );
}