'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bar,
  BarChart,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuthStore } from '@/store/useAuthStore';
import {
  getUserInterviews,
  saveInterviewSession,
} from '@/lib/firebase/interviewService';
import {
  CodeEvaluationResult,
  ConfidenceMetrics,
  InterviewLanguage,
  InterviewSessionRecord,
  ProctoringMetrics,
  TranscriptEvaluationResult,
  VideoBehaviorMetrics,
} from '@/types/interview';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Meter, MeterTone } from '@/components/ui/Meter';
import { Panel } from '@/components/ui/Panel';
import { StatTile } from '@/components/ui/StatTile';
import {
  EmptyPanel,
  NoticePanel,
  SkeletonBlock,
} from '@/components/ui/States';
import toast from 'react-hot-toast';

interface AnalyticsDashboardProps {
  latestEvaluation?: CodeEvaluationResult | null;
}

interface StoredInterviewMeta {
  role?: string;
  fullRole?: string;
  difficulty?: string;
  language?: InterviewLanguage;
  customTopics?: string;
  mode?: 'video' | 'voice';
  endedAt?: number;
}

interface RadarDatum {
  area: string;
  score: number;
  hasValue: boolean;
  ring100: number;
  ring75: number;
  ring50: number;
  ring25: number;
}

interface BarDatum {
  name: string;
  Technical: number;
  Communication: number;
  Overall: number;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: RadarDatum;
}

const RadarTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div className="rounded-[12px] bg-[var(--bg)] px-3.5 py-2.5 text-[13px] text-[var(--ink)] shadow-lg">
      <span className="block font-medium text-[var(--mu)]">{datum.area}</span>
      <strong className="sf-tabular font-mono text-[14px] font-semibold text-[var(--ink)]">
        {datum.hasValue ? `${datum.score}%` : 'No data'}
      </strong>
    </div>
  );
};

const ProgressionTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-[12px] bg-[var(--bg)] px-3.5 py-2.5 text-[13px] text-[var(--ink)] shadow-lg">
      {label && (
        <span className="mb-1 block font-semibold text-[var(--ink)]">
          {label}
        </span>
      )}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.name ?? idx}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="text-[var(--mu)]">{entry.name}</span>
            <strong className="sf-tabular font-mono text-[var(--ink)]">
              {entry.value}%
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
};

const AREA_TONES: MeterTone[] = [
  'accent',
  'violet',
  'amber',
  'green',
  'rose',
  'accent',
];

export const AnalyticsDashboard = ({
  latestEvaluation,
}: AnalyticsDashboardProps) => {
  const { user } = useAuthStore();
  const router = useRouter();

  const [hydrated, setHydrated] = useState(false);
  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('current');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Hydrated local snapshot from the most recent live session
  const [localTranscriptEval, setLocalTranscriptEval] =
    useState<TranscriptEvaluationResult | null>(null);
  const [localVideo, setLocalVideo] = useState<VideoBehaviorMetrics | null>(
    null
  );
  const [localProctoring, setLocalProctoring] =
    useState<ProctoringMetrics | null>(null);
  const [localConfidence, setLocalConfidence] =
    useState<ConfidenceMetrics | null>(null);
  const [localMeta, setLocalMeta] = useState<StoredInterviewMeta | null>(null);
  const [localDsaProblem, setLocalDsaProblem] = useState<string | null>(null);

  useEffect(() => {
    try {
      const tRaw = localStorage.getItem('skillforge_last_transcript_eval');
      if (tRaw) {
        setLocalTranscriptEval(JSON.parse(tRaw) as TranscriptEvaluationResult);
      }

      const vRaw = localStorage.getItem('skillforge_last_video');
      if (vRaw) {
        setLocalVideo(JSON.parse(vRaw) as VideoBehaviorMetrics);
      }

      const pRaw = localStorage.getItem('skillforge_last_proctoring');
      if (pRaw) {
        setLocalProctoring(JSON.parse(pRaw) as ProctoringMetrics);
      }

      const cRaw = localStorage.getItem('skillforge_last_confidence');
      if (cRaw) {
        setLocalConfidence(JSON.parse(cRaw) as ConfidenceMetrics);
      }

      const mRaw = localStorage.getItem('skillforge_last_interview_meta');
      if (mRaw) {
        setLocalMeta(JSON.parse(mRaw) as StoredInterviewMeta);
      }

      const dRaw = localStorage.getItem('skillforge_last_dsa_problem');
      if (dRaw) {
        setLocalDsaProblem(dRaw);
      }
    } catch {
      // Ignore malformed cache
    }
    setHydrated(true);
  }, []);

  const loadHistory = useCallback(async () => {
    if (!user?.uid) return;
    setLoadingHistory(true);
    setHistoryError(null);
    try {
      const data = await getUserInterviews(user.uid);
      setSessions(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not load saved reports from Firestore.';
      setHistoryError(message);
    } finally {
      setLoadingHistory(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const hasCurrentLocalData = Boolean(
    localTranscriptEval ||
      latestEvaluation ||
      localVideo ||
      localProctoring ||
      localConfidence
  );

  // If no unsaved current session exists, default view to the latest saved Firestore session
  const activeSavedSession: InterviewSessionRecord | null = useMemo(() => {
    if (selectedSessionId !== 'current') {
      return sessions.find((s) => s.id === selectedSessionId) ?? null;
    }
    if (!hasCurrentLocalData && sessions.length > 0) {
      return sessions[0];
    }
    return null;
  }, [hasCurrentLocalData, selectedSessionId, sessions]);

  const isViewingSaved = activeSavedSession !== null;

  // Derived real metrics (null whenever absent — never fabricated)
  const technicalScore: number | null = isViewingSaved
    ? activeSavedSession.technicalScore
    : localTranscriptEval?.technicalScore ?? latestEvaluation?.score ?? null;

  const communicationScore: number | null = isViewingSaved
    ? activeSavedSession.communicationScore ??
      activeSavedSession.confidenceScore ??
      null
    : localTranscriptEval?.communicationScore ??
      (localConfidence && localConfidence.totalTurns > 0
        ? localConfidence.confidenceScore
        : null);

  const dsaMasteryScore: number | null = isViewingSaved
    ? activeSavedSession.timeComplexity &&
      activeSavedSession.timeComplexity !== 'N/A'
      ? activeSavedSession.technicalScore
      : latestEvaluation?.score ?? null
    : latestEvaluation?.score ?? null;

  const activeVideo: VideoBehaviorMetrics | null = isViewingSaved
    ? activeSavedSession.videoMetrics ?? null
    : localVideo;

  const activeProctoring: ProctoringMetrics | null = isViewingSaved
    ? activeSavedSession.proctoringMetrics ??
      (typeof activeSavedSession.proctoringScore === 'number'
        ? {
            tabSwitchCount: 0,
            windowBlurCount: 0,
            cameraOutCount: 0,
            proctoringScore: activeSavedSession.proctoringScore,
            alerts: [],
          }
        : null)
    : localProctoring;

  const activeTranscriptEval: TranscriptEvaluationResult | null = isViewingSaved
    ? activeSavedSession.transcriptEvaluation ?? null
    : localTranscriptEval;

  const overallScore: number | null = useMemo(() => {
    if (isViewingSaved) return activeSavedSession.overallScore;
    if (localTranscriptEval?.overallScore !== undefined) {
      return localTranscriptEval.overallScore;
    }
    const available = [
      technicalScore,
      communicationScore,
      dsaMasteryScore,
      activeVideo?.overallBodyLanguageScore ?? null,
    ].filter((v): v is number => typeof v === 'number');

    if (available.length === 0) return null;
    return Math.round(
      available.reduce((acc, n) => acc + n, 0) / available.length
    );
  }, [
    activeSavedSession,
    activeVideo?.overallBodyLanguageScore,
    communicationScore,
    dsaMasteryScore,
    isViewingSaved,
    localTranscriptEval?.overallScore,
    technicalScore,
  ]);

  const headerSubtitle = useMemo(() => {
    if (isViewingSaved) {
      const roleText =
        activeSavedSession.targetRole || activeSavedSession.problemTitle;
      const langText = activeSavedSession.interviewLanguage;
      const dateText = new Date(activeSavedSession.createdAt).toLocaleDateString(
        undefined,
        { month: 'short', day: 'numeric', year: 'numeric' }
      );
      return [roleText, langText, dateText].filter(Boolean).join(' · ');
    }

    const parts: string[] = [];
    if (localMeta?.role) parts.push(localMeta.role);
    else if (localDsaProblem) parts.push(localDsaProblem);
    if (localMeta?.language) parts.push(localMeta.language);
    if (parts.length > 0) return parts.join(' · ');
    return 'Latest practice and mock interview telemetry';
  }, [activeSavedSession, isViewingSaved, localDsaProblem, localMeta]);

  const areaScores: Array<{ label: string; value: number | null }> = useMemo(
    () => [
      { label: 'Technical', value: technicalScore },
      { label: 'Communication', value: communicationScore },
      { label: 'Problem solving', value: dsaMasteryScore },
      {
        label: 'Eye contact',
        value:
          activeVideo && activeVideo.lightingStatus !== 'Camera Off'
            ? activeVideo.eyeContactScore
            : null,
      },
      {
        label: 'Posture',
        value:
          activeVideo && activeVideo.lightingStatus !== 'Camera Off'
            ? activeVideo.postureScore
            : null,
      },
      {
        label: 'Integrity',
        value: activeProctoring?.proctoringScore ?? null,
      },
    ],
    [
      activeProctoring?.proctoringScore,
      activeVideo,
      communicationScore,
      dsaMasteryScore,
      technicalScore,
    ]
  );

  const radarData: RadarDatum[] = useMemo(
    () =>
      areaScores.map((item) => ({
        area: item.label,
        score: item.value ?? 0,
        hasValue: item.value !== null,
        ring100: 100,
        ring75: 75,
        ring50: 50,
        ring25: 25,
      })),
    [areaScores]
  );

  const progressionData: BarDatum[] = useMemo(() => {
    return sessions
      .slice(0, 6)
      .reverse()
      .map((s, idx) => ({
        name: `Session ${idx + 1}`,
        Technical: s.technicalScore,
        Communication: s.communicationScore ?? s.confidenceScore,
        Overall: s.overallScore,
      }));
  }, [sessions]);

  if (!user) return null;

  const hasAnyReportData = isViewingSaved || hasCurrentLocalData;

  const handleExportPdf = () => {
    toast('Preparing your PDF report...');
    window.print();
  };

  const handleSaveReport = async () => {
    if (!hasCurrentLocalData) {
      toast('Complete a mock interview or DSA evaluation first to save a new report');
      return;
    }

    setIsSaving(true);
    try {
      const resolvedTechnical = technicalScore ?? dsaMasteryScore ?? 0;
      const resolvedCommunication = communicationScore ?? resolvedTechnical;
      const resolvedOverall = overallScore ?? resolvedTechnical;

      const feedbackText =
        localTranscriptEval?.detailedFeedback ||
        latestEvaluation?.feedback ||
        activeVideo?.behaviorFeedback ||
        'Session recorded on Skill-Forge.';

      const newSession: Omit<InterviewSessionRecord, 'id'> = {
        uid: user.uid,
        problemTitle:
          localMeta?.role ||
          localDsaProblem ||
          (latestEvaluation ? 'DSA Evaluation' : 'Mock Interview'),
        targetRole: localMeta?.fullRole || localMeta?.role,
        customTopics: localMeta?.customTopics,
        interviewLanguage: localMeta?.language,
        technicalScore: resolvedTechnical,
        communicationScore: resolvedCommunication,
        confidenceScore: localConfidence?.confidenceScore ?? resolvedCommunication,
        proctoringScore: activeProctoring?.proctoringScore,
        overallScore: resolvedOverall,
        timeComplexity: latestEvaluation?.timeComplexity || 'N/A',
        spaceComplexity: latestEvaluation?.spaceComplexity || 'N/A',
        feedback: feedbackText,
        ...(activeVideo ? { videoMetrics: activeVideo } : {}),
        ...(activeProctoring ? { proctoringMetrics: activeProctoring } : {}),
        ...(localTranscriptEval
          ? { transcriptEvaluation: localTranscriptEval }
          : {}),
        createdAt: Date.now(),
      };

      const savedId = await saveInterviewSession(newSession);
      toast.success('Report saved to your history');
      await loadHistory();
      setSelectedSessionId(savedId);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save session report'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const feedbackSummary = isViewingSaved
    ? activeSavedSession.transcriptEvaluation?.detailedFeedback ||
      activeSavedSession.feedback
    : activeTranscriptEval?.detailedFeedback ||
      latestEvaluation?.feedback ||
      null;

  const feedbackStrengths = activeTranscriptEval?.strengths ?? [];
  const feedbackWeaknesses = activeTranscriptEval?.weaknesses ?? [];
  const questionReview = activeTranscriptEval?.questionWiseReview ?? [];

  const isLoadingInitial = !hydrated || (loadingHistory && !hasAnyReportData);

  return (
    <div className="w-full">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display m-0 text-[clamp(34px,4.4vw,52px)] font-bold leading-[1.06] tracking-[-0.05em] text-[var(--ink)]">
            Session report
          </h1>
          <p className="mt-2 mb-0 text-[15px] text-[var(--mu)]">
            {headerSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 print:hidden">
          <Button
            variant="secondary"
            disabled={!hasAnyReportData}
            onClick={handleExportPdf}
          >
            Export PDF
          </Button>
          <Button
            variant="primary"
            disabled={isSaving || !hasCurrentLocalData}
            onClick={() => void handleSaveReport()}
          >
            {isSaving ? 'Saving...' : 'Save report'}
          </Button>
        </div>
      </div>

      {/* Firestore Error Notice */}
      {historyError && (
        <div className="mt-8">
          <NoticePanel
            tone="error"
            title="Could not sync saved reports"
            description={historyError}
            actionLabel="Retry"
            onAction={() => void loadHistory()}
          />
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoadingInitial ? (
        <div aria-label="Loading session report" className="mt-11 space-y-8">
          <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-4">
            <SkeletonBlock className="h-[146px] rounded-[22px]" />
            <SkeletonBlock className="h-[146px] rounded-[22px]" />
            <SkeletonBlock className="h-[146px] rounded-[22px]" />
            <SkeletonBlock className="h-[146px] rounded-[22px]" />
          </div>
          <SkeletonBlock className="h-[340px] rounded-[26px]" />
        </div>
      ) : !hasAnyReportData ? (
        <div className="mt-11">
          <EmptyPanel
            title="No interview or coding report yet"
            description="Complete a mock interview or submit a DSA solution to generate your competency profile, camera telemetry, and saved report history."
            actionLabel="Start a mock interview"
            onAction={() => router.push('/interview')}
          />
        </div>
      ) : (
        <>
          {/* Session Switcher Chips (when saved sessions exist) */}
          {sessions.length > 0 && (
            <div className="mt-7 flex flex-wrap items-center gap-2 print:hidden">
              {hasCurrentLocalData && (
                <Chip
                  pressed={selectedSessionId === 'current'}
                  onClick={() => setSelectedSessionId('current')}
                >
                  Latest session
                </Chip>
              )}
              {sessions.slice(0, 5).map((s, idx) => (
                <Chip
                  key={s.id ?? idx}
                  pressed={
                    activeSavedSession?.id === s.id &&
                    (selectedSessionId === s.id || !hasCurrentLocalData)
                  }
                  onClick={() => {
                    if (s.id) setSelectedSessionId(s.id);
                  }}
                >
                  {s.targetRole || s.problemTitle} · {s.overallScore}%
                </Chip>
              ))}
            </div>
          )}

          {/* 4 Stat Tiles */}
          <div className="mt-11 flex flex-wrap gap-[18px]">
            <StatTile
              label="Overall"
              value={overallScore}
              suffix="%"
              dotTone="violet"
            />
            <StatTile
              label="Technical depth"
              value={technicalScore}
              suffix="%"
              dotTone="amber"
            />
            <StatTile
              label="Communication"
              value={communicationScore}
              suffix="%"
              dotTone="green"
            />
            <StatTile
              label="DSA mastery"
              value={dsaMasteryScore}
              suffix="%"
              dotTone="accent"
            />
          </div>

          {/* Competency Radar + Scores by Area */}
          <Panel
            radius="xl"
            className="mt-[60px] grid grid-cols-1 items-center gap-12 px-7 py-7 lg:mt-[80px] lg:grid-cols-2 lg:gap-16 lg:px-[52px] lg:py-[44px]"
          >
            <div>
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Competency profile
              </h2>

              <div className="sf-radar-pop h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    data={radarData}
                    cx="50%"
                    cy="50%"
                    outerRadius="70%"
                  >
                    <Radar
                      dataKey="ring100"
                      stroke="none"
                      fill="var(--tr)"
                      fillOpacity={0.45}
                      isAnimationActive={false}
                    />
                    <Radar
                      dataKey="ring75"
                      stroke="none"
                      fill="var(--tr)"
                      fillOpacity={0.85}
                      isAnimationActive={false}
                    />
                    <Radar
                      dataKey="ring50"
                      stroke="none"
                      fill="var(--tr)"
                      fillOpacity={0.45}
                      isAnimationActive={false}
                    />
                    <Radar
                      dataKey="ring25"
                      stroke="none"
                      fill="var(--tr)"
                      fillOpacity={0.85}
                      isAnimationActive={false}
                    />
                    <PolarAngleAxis
                      dataKey="area"
                      tick={{ fill: 'var(--mu)', fontSize: 12 }}
                    />
                    <PolarRadiusAxis
                      domain={[0, 100]}
                      tick={false}
                      axisLine={false}
                    />
                    <Tooltip content={<RadarTooltip />} />
                    <Radar
                      name="Score"
                      dataKey="score"
                      stroke="var(--ac)"
                      strokeWidth={2}
                      fill="var(--ac)"
                      fillOpacity={0.22}
                      strokeLinejoin="round"
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Scores by area
              </h2>

              <div className="space-y-5">
                {areaScores.map((area, idx) => (
                  <Meter
                    key={area.label}
                    label={area.label}
                    value={area.value}
                    tone={AREA_TONES[idx % AREA_TONES.length]}
                  />
                ))}
              </div>
            </div>
          </Panel>

          {/* Two Columns: Interview Feedback | Camera and Proctoring */}
          <section className="mt-[60px] grid grid-cols-1 gap-12 lg:mt-[80px] lg:grid-cols-[1.4fr_1fr] lg:gap-[72px]">
            <div>
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Interview feedback
              </h2>

              {feedbackSummary ? (
                <div className="space-y-4">
                  <p className="m-0 text-[15px] leading-[1.65] text-[var(--ink)]">
                    {feedbackSummary}
                  </p>

                  {feedbackStrengths.length > 0 && (
                    <p className="m-0 text-[15px] leading-[1.6] text-[var(--gd)]">
                      Worked well: {feedbackStrengths.join(' · ')}
                    </p>
                  )}

                  {feedbackWeaknesses.length > 0 && (
                    <p className="m-0 text-[15px] leading-[1.6] text-[var(--wn)]">
                      Needs work: {feedbackWeaknesses.join(' · ')}
                    </p>
                  )}
                </div>
              ) : (
                <p className="m-0 text-[15px] leading-[1.6] text-[var(--mu)]">
                  No spoken or written interview transcript was evaluated for
                  this session. Answer questions aloud or in the reply box
                  during a mock interview to unlock detailed feedback.
                </p>
              )}
            </div>

            <div>
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Camera and proctoring
              </h2>

              <div className="space-y-3.5 text-[15px] leading-[1.6]">
                {activeVideo && activeVideo.lightingStatus !== 'Camera Off' ? (
                  <>
                    <p className="sf-tabular m-0 text-[var(--ink)]">
                      Eye contact {activeVideo.eyeContactScore}% · Posture{' '}
                      {activeVideo.postureScore}% · Lighting{' '}
                      {activeVideo.lightingStatus.toLowerCase()}
                    </p>
                    <p className="m-0 text-[14.5px] text-[var(--mu)]">
                      {activeVideo.behaviorFeedback}
                    </p>
                  </>
                ) : (
                  <p className="m-0 text-[var(--mu)]">
                    Camera telemetry was not recorded for this session (camera
                    off or voice-only mode).
                  </p>
                )}

                {activeProctoring ? (
                  activeProctoring.tabSwitchCount === 0 &&
                  activeProctoring.windowBlurCount === 0 &&
                  activeProctoring.cameraOutCount === 0 ? (
                    <p className="m-0 text-[var(--gd)]">
                      No tab switches, focus losses or frame alerts.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <p className="sf-tabular m-0 text-[var(--wn)]">
                        Integrity {activeProctoring.proctoringScore}% ·{' '}
                        {activeProctoring.tabSwitchCount} tab{' '}
                        {activeProctoring.tabSwitchCount === 1
                          ? 'switch'
                          : 'switches'}{' '}
                        · {activeProctoring.windowBlurCount} focus{' '}
                        {activeProctoring.windowBlurCount === 1
                          ? 'loss'
                          : 'losses'}{' '}
                        · {activeProctoring.cameraOutCount} frame{' '}
                        {activeProctoring.cameraOutCount === 1
                          ? 'alert'
                          : 'alerts'}
                      </p>
                      {activeProctoring.alerts.length > 0 && (
                        <ul className="m-0 space-y-1 pl-4 text-[14px] text-[var(--mu)]">
                          {activeProctoring.alerts.slice(0, 5).map((alert, i) => (
                            <li key={i}>{alert}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                ) : (
                  <p className="m-0 text-[var(--mu)]">
                    No proctoring audit recorded yet.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Question-by-Question Transcript Evaluation (if present) */}
          {questionReview.length > 0 && (
            <section className="mt-[60px] lg:mt-[80px]">
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Question review
              </h2>

              <div className="space-y-4">
                {questionReview.map((item, idx) => (
                  <Panel
                    key={idx}
                    radius="lg"
                    interactive
                    className="px-7 py-6 sm:px-[34px] sm:py-[30px]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h3 className="font-display m-0 text-[16.5px] font-semibold text-[var(--ink)]">
                        <span
                          className="mr-1.5"
                          style={{ color: 'var(--ac)' }}
                        >
                          Q{idx + 1}.
                        </span>
                        {item.question}
                      </h3>
                      <Chip
                        tone={
                          item.accuracyScore >= 75
                            ? 'success'
                            : item.accuracyScore >= 50
                            ? 'warning'
                            : 'error'
                        }
                      >
                        {item.accuracyScore}%
                      </Chip>
                    </div>

                    <p className="mt-2.5 mb-2 text-[14.5px] text-[var(--mu)]">
                      {item.userAnswerSummary}
                    </p>
                    <p className="m-0 text-[14.5px] text-[var(--ink)]">
                      Tip: {item.improvementTip}
                    </p>
                  </Panel>
                ))}
              </div>
            </section>
          )}

          {/* Recharts BarChart: Session Progression History */}
          {progressionData.length > 0 && (
            <section className="mt-[60px] lg:mt-[80px]">
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Session history
              </h2>

              <Panel radius="xl" className="px-7 py-7 sm:px-[44px] sm:py-[36px]">
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={progressionData}
                      barGap={8}
                      margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                    >
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: 'var(--mu)', fontSize: 13 }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: 'var(--mu)', fontSize: 12 }}
                      />
                      <Tooltip
                        cursor={{ fill: 'var(--hv)', opacity: 0.45 }}
                        content={<ProgressionTooltip />}
                      />
                      <Bar
                        dataKey="Technical"
                        fill="var(--c1)"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={32}
                      />
                      <Bar
                        dataKey="Communication"
                        fill="var(--c3)"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={32}
                      />
                      <Bar
                        dataKey="Overall"
                        fill="var(--c2)"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={32}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-5 flex flex-wrap gap-5 text-[13px] text-[var(--mu)]">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: 'var(--c1)' }}
                    />
                    Technical
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: 'var(--c3)' }}
                    />
                    Communication
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: 'var(--c2)' }}
                    />
                    Overall
                  </span>
                </div>
              </Panel>
            </section>
          )}
        </>
      )}
    </div>
  );
};