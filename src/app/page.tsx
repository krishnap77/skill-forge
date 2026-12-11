'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Video,
  Code2,
  FileText,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Award,
} from 'lucide-react';
import { SidebarLayout } from '@/components/layout/SidebarLayout';
import { useAuthStore } from '@/store/useAuthStore';
import { ALL_DSA_PROBLEMS } from '@/lib/dsa/problemBank';
import {
  ProctoringMetrics,
  TranscriptEvaluationResult,
} from '@/types/interview';

export default function HomePage() {
  const { user } = useAuthStore();

  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [lastTranscriptEval, setLastTranscriptEval] =
    useState<TranscriptEvaluationResult | null>(null);
  const [lastProctoring, setLastProctoring] =
    useState<ProctoringMetrics | null>(null);

  useEffect(() => {
    try {
      const savedSolved = localStorage.getItem('skillforge_solved_dsa');
      if (savedSolved) setSolvedIds(JSON.parse(savedSolved) as string[]);

      const savedTranscript = localStorage.getItem('skillforge_last_transcript_eval');
      if (savedTranscript) {
        setLastTranscriptEval(JSON.parse(savedTranscript) as TranscriptEvaluationResult);
      }

      const savedProctoring = localStorage.getItem('skillforge_last_proctoring');
      if (savedProctoring) {
        setLastProctoring(JSON.parse(savedProctoring) as ProctoringMetrics);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const parsed = user?.parsedResume;
  const candidateName =
    parsed?.candidateName ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Candidate';

  const atsScore = parsed?.atsScore ?? 0;
  const interviewScore = lastTranscriptEval?.overallScore ?? 0;
  const integrityScore = lastProctoring?.proctoringScore ?? 100;

  const nextProblems = ALL_DSA_PROBLEMS.filter(
    (p) => !solvedIds.includes(p.id)
  ).slice(0, 6);

  return (
    <SidebarLayout>
      <div className="space-y-8">
        {/* Top Hero Banner */}
        <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/60 via-slate-900 to-purple-950/50 p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-0.5 text-[11px] font-semibold text-indigo-300">
                <Sparkles className="h-3 w-3" /> Welcome back, {candidateName}
              </span>
              <h2 className="text-xl font-bold text-white">
                Skill-Forge Engineering Command Center
              </h2>
              <p className="text-xs text-slate-300">
                Track your live AI mock interviews, 210+ DSA problem mastery, and ATS resume readiness.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/interview"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-purple-500"
              >
                <Video className="h-4 w-4" /> Start Mock Interview
              </Link>
              <Link
                href="/dsa"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                <Code2 className="h-4 w-4 text-indigo-400" /> Solve DSA Problems
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">DSA Solved</span>
              <Code2 className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {solvedIds.length}{' '}
              <span className="text-xs font-normal text-slate-500">
                / {ALL_DSA_PROBLEMS.length}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Last Interview Score
              </span>
              <BarChart3 className="h-4 w-4 text-purple-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {interviewScore > 0 ? `${interviewScore}%` : '—'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Resume ATS Score</span>
              <Award className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {atsScore > 0 ? `${atsScore}%` : '—'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Proctoring Integrity
              </span>
              <ShieldCheck className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{integrityScore}%</p>
          </div>
        </div>

        {/* Two-Column Section: Recommended DSA Queue & Resume Profile */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Recommended DSA Problems
              </h3>
              <Link
                href="/dsa"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                View all 210+ <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60">
              {nextProblems.map((prob) => (
                <Link
                  key={prob.id}
                  href="/dsa"
                  className="flex items-center justify-between px-4 py-3 text-xs transition hover:bg-slate-900"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 font-mono text-slate-500">
                      #{prob.number}
                    </span>
                    <span className="font-semibold text-slate-200">
                      {prob.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                      {prob.category}
                    </span>
                    <span
                      className={`w-14 text-right font-semibold ${
                        prob.difficulty === 'Easy'
                          ? 'text-emerald-400'
                          : prob.difficulty === 'Medium'
                          ? 'text-amber-400'
                          : 'text-red-400'
                      }`}
                    >
                      {prob.difficulty}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                ATS Resume & Skills Snapshot
              </h3>
              <Link
                href="/profile"
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                {parsed ? 'Manage Resume' : 'Upload PDF'}
              </Link>
            </div>

            {parsed ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-300">
                      {parsed.targetRoleFit || 'Full-Stack Engineer'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> ATS {atsScore}/100
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400 line-clamp-2">
                    {parsed.summary}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-2">
                    Indexed Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {parsed.skills.slice(0, 10).map((sk, i) => (
                      <span
                        key={i}
                        className="rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-6 text-center space-y-3">
                <FileText className="mx-auto h-8 w-8 text-indigo-400" />
                <p className="text-xs text-slate-400">
                  Upload your PDF resume to unlock personalized interview questions and ATS scoring.
                </p>
                <Link
                  href="/profile"
                  className="inline-block rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Upload Resume PDF
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}