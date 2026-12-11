'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Eye,
  ShieldCheck,
  ShieldAlert,
  Code2,
  Printer,
  Save,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { getUserInterviews, saveInterviewSession } from '@/lib/firebase/interviewService';
import { ALL_DSA_PROBLEMS } from '@/lib/dsa/problemBank';
import {
  CodeEvaluationResult,
  InterviewLanguage,
  InterviewSessionRecord,
  ProctoringMetrics,
  TranscriptEvaluationResult,
  VideoBehaviorMetrics,
} from '@/types/interview';
import toast from 'react-hot-toast';

interface Props {
  latestEvaluation?: CodeEvaluationResult | null;
}

interface ChartDataItem {
  name: string;
  Technical: number;
  Communication: number;
  Integrity: number;
}

const DEFAULT_VIDEO_METRICS: VideoBehaviorMetrics = {
  eyeContactScore: 88,
  postureScore: 90,
  lightingStatus: 'Optimal',
  faceCenteredPercent: 89,
  overallBodyLanguageScore: 89,
  behaviorFeedback: 'Eye contact and posture remained steady during the session.',
};

const DEFAULT_PROCTORING: ProctoringMetrics = {
  tabSwitchCount: 0,
  windowBlurCount: 0,
  cameraOutCount: 0,
  proctoringScore: 100,
  alerts: [],
};

export const AnalyticsDashboard = ({ latestEvaluation }: Props) => {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);
  const [selectedSession, setSelectedSession] = useState<InterviewSessionRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [latestVideo, setLatestVideo] = useState<VideoBehaviorMetrics>(DEFAULT_VIDEO_METRICS);
  const [latestProctoring, setLatestProctoring] = useState<ProctoringMetrics>(DEFAULT_PROCTORING);
  const [latestTranscriptEval, setLatestTranscriptEval] =
    useState<TranscriptEvaluationResult | null>(null);
  const [storedCodeEval, setStoredCodeEval] = useState<CodeEvaluationResult | null>(null);
  const [solvedDsaIds, setSolvedDsaIds] = useState<string[]>([]);
  const [latestLanguage, setLatestLanguage] = useState<InterviewLanguage>('English');
  const [latestRole, setLatestRole] = useState<string>('Full-Stack Engineer');
  const [latestTopics, setLatestTopics] = useState<string>('');

  useEffect(() => {
    try {
      const savedVideo = localStorage.getItem('skillforge_last_video_metrics');
      if (savedVideo) setLatestVideo(JSON.parse(savedVideo) as VideoBehaviorMetrics);

      const savedProctor = localStorage.getItem('skillforge_last_proctoring');
      if (savedProctor) setLatestProctoring(JSON.parse(savedProctor) as ProctoringMetrics);

      const savedTranscript = localStorage.getItem('skillforge_last_transcript_eval');
      if (savedTranscript) {
        setLatestTranscriptEval(JSON.parse(savedTranscript) as TranscriptEvaluationResult);
      }

      const savedCode = localStorage.getItem('skillforge_last_eval');
      if (savedCode) setStoredCodeEval(JSON.parse(savedCode) as CodeEvaluationResult);

      const savedDsa = localStorage.getItem('skillforge_solved_dsa');
      if (savedDsa) setSolvedDsaIds(JSON.parse(savedDsa) as string[]);

      const savedLang = localStorage.getItem('skillforge_last_language') as InterviewLanguage;
      if (savedLang) setLatestLanguage(savedLang);

      const savedRole = localStorage.getItem('skillforge_last_role');
      if (savedRole) setLatestRole(savedRole);

      const savedTopics = localStorage.getItem('skillforge_last_topics');
      if (savedTopics) setLatestTopics(savedTopics);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const activeCodeEval = latestEvaluation || storedCodeEval;

  const loadHistory = useCallback(async () => {
    if (!user) return;
    try {
      const data = await getUserInterviews(user.uid);
      setSessions(data);
    } catch (err) {
      console.warn('Could not load interview history:', err);
    }
  }, [user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const activeVideo = selectedSession?.videoMetrics || latestVideo;
  const activeProctor = selectedSession?.proctoringMetrics || latestProctoring;
  const activeTranscript = selectedSession?.transcriptEvaluation || latestTranscriptEval;
  const activeRole = selectedSession?.targetRole || selectedSession?.problemTitle || latestRole;
  const activeLang = selectedSession?.interviewLanguage || latestLanguage;

  const currentTechScore =
    selectedSession?.technicalScore ??
    activeTranscript?.technicalScore ??
    activeCodeEval?.score ??
    85;

  const currentCommScore =
    selectedSession?.communicationScore ??
    selectedSession?.confidenceScore ??
    activeTranscript?.communicationScore ??
    88;

  const currentBodyScore = activeVideo.overallBodyLanguageScore || 88;
  const currentIntegrityScore =
    selectedSession?.proctoringScore ?? activeProctor.proctoringScore ?? 100;
  const dsaMasteryScore = activeCodeEval?.score ?? Math.min(95, 70 + solvedDsaIds.length * 5);

  const overallCompositeScore = Math.round(
    currentTechScore * 0.35 +
      currentCommScore * 0.25 +
      currentBodyScore * 0.2 +
      currentIntegrityScore * 0.2
  );

  if (!user) return null;

  const handleSaveCurrentSession = async () => {
    setIsSaving(true);
    try {
      const newSession: Omit<InterviewSessionRecord, 'id'> = {
        uid: user.uid,
        problemTitle: latestRole,
        targetRole: latestRole,
        customTopics: latestTopics,
        interviewLanguage: latestLanguage,
        technicalScore: currentTechScore,
        communicationScore: currentCommScore,
        confidenceScore: currentCommScore,
        proctoringScore: latestProctoring.proctoringScore,
        overallScore: overallCompositeScore,
        timeComplexity: activeCodeEval?.timeComplexity || 'O(N)',
        spaceComplexity: activeCodeEval?.spaceComplexity || 'O(N)',
        feedback:
          latestTranscriptEval?.detailedFeedback ||
          activeCodeEval?.feedback ||
          `Completed ${latestRole} session (${overallCompositeScore}% overall).`,
        videoMetrics: latestVideo,
        proctoringMetrics: latestProctoring,
        ...(latestTranscriptEval ? { transcriptEvaluation: latestTranscriptEval } : {}),
        createdAt: Date.now(),
      };

      await saveInterviewSession(newSession);
      toast.success('Session report saved');
      await loadHistory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save session');
    } finally {
      setIsSaving(false);
    }
  };

  const radarData = [
    { subject: 'Technical', score: currentTechScore },
    { subject: 'Communication', score: currentCommScore },
    { subject: 'Problem Solving', score: dsaMasteryScore },
    { subject: 'Eye Contact', score: activeVideo.eyeContactScore || 85 },
    { subject: 'Posture', score: activeVideo.postureScore || 88 },
    { subject: 'Integrity', score: currentIntegrityScore },
  ];

  const chartData: ChartDataItem[] =
    sessions.length > 0
      ? sessions
          .slice(0, 6)
          .reverse()
          .map((s, idx) => ({
            name: `#${idx + 1}`,
            Technical: s.technicalScore,
            Communication: s.communicationScore ?? s.confidenceScore,
            Integrity: s.proctoringScore ?? 100,
          }))
      : [
          {
            name: 'Current',
            Technical: currentTechScore,
            Communication: currentCommScore,
            Integrity: currentIntegrityScore,
          },
        ];

  const solvedProblemObjects = ALL_DSA_PROBLEMS.filter((p) =>
    solvedDsaIds.includes(p.id)
  );

  return (
    <div className="w-full space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Sparkles className="h-5 w-5 text-indigo-400" />
            Executive Interview & Coding Analytics Report
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Track: <strong className="text-indigo-300">{activeRole}</strong> • Language:{' '}
            <strong className="text-purple-300">{activeLang}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {selectedSession && (
            <button
              type="button"
              onClick={() => setSelectedSession(null)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              View Current Session
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5 text-indigo-400" /> Export PDF
          </button>

          <button
            type="button"
            onClick={handleSaveCurrentSession}
            disabled={isSaving}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : 'Save Session Report'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4">
          <span className="text-xs font-medium text-indigo-300">Overall Score</span>
          <p className="mt-1 font-mono text-2xl font-extrabold text-white">
            {overallCompositeScore}%
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <span className="text-xs text-slate-400">Technical Depth</span>
          <p className="mt-1 font-mono text-xl font-bold text-indigo-400">
            {currentTechScore}%
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <span className="text-xs text-slate-400">Communication</span>
          <p className="mt-1 font-mono text-xl font-bold text-purple-400">
            {currentCommScore}%
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <span className="text-xs text-slate-400">DSA Mastery</span>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-400">
            {dsaMasteryScore}%
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <span className="text-xs text-slate-400">Proctoring Integrity</span>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-400">
            {currentIntegrityScore}%
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-5 shadow-xl">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
            6-Axis Competency Radar
          </h3>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" stroke="#94a3b8" fontSize={11} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" fontSize={10} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#6366f1"
                  fill="#6366f1"
                  fillOpacity={0.35}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-7 shadow-xl">
          <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
            Session Performance Progression
          </h3>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Technical" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Communication" fill="#a855f7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Integrity" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-bold text-white">
          Detailed Interview Transcript Evaluation
        </h3>

        {activeTranscript ? (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-300">
              {activeTranscript.detailedFeedback}
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Key Strengths
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-300">
                  {activeTranscript.strengths.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                  <AlertTriangle className="h-4 w-4" /> Areas for Improvement
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-300">
                  {activeTranscript.weaknesses.map((w, i) => (
                    <li key={i}>• {w}</li>
                  ))}
                </ul>
              </div>
            </div>

            {activeTranscript.questionWiseReview.length > 0 && (
              <div className="grid gap-3 md:grid-cols-2 pt-2">
                {activeTranscript.questionWiseReview.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-1.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-white">
                        Q{idx + 1}. {item.question}
                      </p>
                      <span className="shrink-0 rounded bg-indigo-500/20 px-2 py-0.5 font-mono font-bold text-indigo-300">
                        {item.accuracyScore}%
                      </span>
                    </div>
                    <p className="text-slate-400">{item.userAnswerSummary}</p>
                    <p className="text-amber-300">Tip: {item.improvementTip}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            No interview transcript evaluated yet. Complete a live session in the Interview Studio.
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Eye className="h-4 w-4 text-indigo-400" />
            Camera & Body Language Telemetry
          </h3>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-slate-400">Eye Contact</span>
              <p className="mt-1 font-mono text-lg font-bold text-emerald-400">
                {activeVideo.eyeContactScore}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-slate-400">Posture</span>
              <p className="mt-1 font-mono text-lg font-bold text-indigo-400">
                {activeVideo.postureScore}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-slate-400">Lighting</span>
              <p className="mt-1 text-sm font-bold text-purple-300">
                {activeVideo.lightingStatus}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-400">{activeVideo.behaviorFeedback}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            {activeProctor.proctoringScore >= 85 ? (
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-red-400" />
            )}
            Proctoring Security Audit
          </h3>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-slate-400">Tab Switches</span>
              <p className="mt-1 font-mono text-lg font-bold text-white">
                {activeProctor.tabSwitchCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-slate-400">Focus Lost</span>
              <p className="mt-1 font-mono text-lg font-bold text-white">
                {activeProctor.windowBlurCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <span className="text-slate-400">Frame Alerts</span>
              <p className="mt-1 font-mono text-lg font-bold text-white">
                {activeProctor.cameraOutCount}
              </p>
            </div>
          </div>
          {activeProctor.alerts && activeProctor.alerts.length > 0 ? (
            <ul className="space-y-1 text-xs text-red-300 max-h-20 overflow-y-auto">
              {activeProctor.alerts.map((alert, i) => (
                <li key={i}>• {alert}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-emerald-400">
              No proctoring violations recorded during the session.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Code2 className="h-4 w-4 text-indigo-400" />
            DSA Coding Progress ({solvedDsaIds.length} / {ALL_DSA_PROBLEMS.length} Solved)
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {solvedProblemObjects.length > 0 ? (
            solvedProblemObjects.map((prob) => (
              <span
                key={prob.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                #{prob.number}. {prob.title}
              </span>
            ))
          ) : (
            <p className="text-xs text-slate-500">No DSA problems solved yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};