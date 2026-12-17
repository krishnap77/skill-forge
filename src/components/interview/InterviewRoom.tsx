'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { useVapiAgent } from '@/hooks/useVapiAgent';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Panel } from '@/components/ui/Panel';
import { Waveform } from '@/components/ui/Waveform';
import { NoticePanel, SkeletonBlock } from '@/components/ui/States';
import {
  CallStatus,
  InterviewLanguage,
  InterviewerVoice,
  ProctoringMetrics,
  TranscriptEvaluationResult,
  VideoBehaviorMetrics,
} from '@/types/interview';
import toast from 'react-hot-toast';

type InterviewMode = 'video' | 'voice';
type CameraState = 'off' | 'requesting' | 'active' | 'denied' | 'error';

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
}

const SESSION_DURATION_SECONDS = 15 * 60;
const MAX_VIOLATION_STRIKES = 3;

const ROLE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Full-Stack SDE-1 (MERN / Next.js)', label: 'Full-stack engineer' },
  { value: 'AI / Machine Learning Engineer', label: 'AI / ML engineer' },
  { value: 'Backend Engineer (Node.js / Express / Microservices)', label: 'Backend engineer' },
  { value: 'Frontend Engineer (React / Next.js / TypeScript)', label: 'Frontend engineer' },
  { value: 'DSA & Problem Solving Specialist', label: 'DSA & problem solving' },
  { value: 'Data Scientist & Data Analytics', label: 'Data scientist' },
  { value: 'DevOps & Cloud Engineer (AWS / Docker / CI-CD)', label: 'DevOps & cloud' },
  { value: 'Mobile App Developer (React Native / Flutter)', label: 'Mobile developer' },
  { value: 'Cybersecurity & Network Security Engineer', label: 'Cybersecurity engineer' },
  { value: 'Core CS Fundamentals (OS, DBMS, CN, OOPs)', label: 'Core CS fundamentals' },
  { value: 'Java Enterprise Developer (Java / Spring Boot)', label: 'Java / Spring Boot' },
  { value: 'Python Developer (Django / FastAPI)', label: 'Python / FastAPI' },
];

const TOPIC_CHIPS = [
  'OS',
  'DBMS',
  'Computer networks',
  'System design',
  'OOP',
  'SQL',
  'REST APIs',
];

const formatTimer = (seconds: number): string => {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const checkIsDocumentFullscreen = (): boolean => {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(
    doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement
  );
};

export const InterviewRoom = () => {
  const { user } = useAuthStore();
  const router = useRouter();
  const parsedResume = user?.parsedResume;

  const {
    callStatus,
    isSpeaking,
    isMuted,
    transcripts,
    questionCount,
    metrics,
    startInterview,
    stopInterview,
    toggleMute,
    sendQuickAction,
    sendUserTextMessage,
  } = useVapiAgent(parsedResume);

  // Setup state
  const [mode, setMode] = useState<InterviewMode>('video');
  const [role, setRole] = useState<string>(ROLE_OPTIONS[0].value);
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [language, setLanguage] = useState<InterviewLanguage>('English');
  const [voiceGender, setVoiceGender] = useState<InterviewerVoice>('male');
  const [customTopics, setCustomTopics] = useState<string>('');
  const [selectedChips, setSelectedChips] = useState<string[]>([]);

  // Live session UI state
  const [remainingSeconds, setRemainingSeconds] = useState<number>(SESSION_DURATION_SECONDS);
  const [answerDraft, setAnswerDraft] = useState<string>('');
  const [showTranscript, setShowTranscript] = useState<boolean>(false);

  // Camera & telemetry state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>('off');
  const [cameraErrorCopy, setCameraErrorCopy] = useState<string | null>(null);

  const [videoMetrics, setVideoMetrics] = useState<VideoBehaviorMetrics>({
    eyeContactScore: 0,
    postureScore: 0,
    lightingStatus: 'Camera Off',
    faceCenteredPercent: 0,
    overallBodyLanguageScore: 0,
    behaviorFeedback: 'Camera has not been activated yet.',
  });

  const frameSamplesRef = useRef<{
    total: number;
    eyeSum: number;
    postureSum: number;
    centeredCount: number;
    lastLighting: VideoBehaviorMetrics['lightingStatus'];
    cameraOutStreak: number;
  }>({
    total: 0,
    eyeSum: 0,
    postureSum: 0,
    centeredCount: 0,
    lastLighting: 'Camera Off',
    cameraOutStreak: 0,
  });

  // Strict proctoring & fullscreen tab-locking state
  const [proctoring, setProctoring] = useState<ProctoringMetrics>({
    tabSwitchCount: 0,
    windowBlurCount: 0,
    cameraOutCount: 0,
    proctoringScore: 100,
    alerts: [],
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [needsInitialFullscreen, setNeedsInitialFullscreen] = useState<boolean>(false);
  const [isProctorLocked, setIsProctorLocked] = useState<boolean>(false);
  const [lockReason, setLockReason] = useState<string>('');
  const [strikeCount, setStrikeCount] = useState<number>(0);

  // Synchronous refs eliminate stale closures and race conditions between DOM events
  const strikeCountRef = useRef<number>(0);
  const remainingSecondsRef = useRef<number>(SESSION_DURATION_SECONDS);
  const lastViolationTsRef = useRef<number>(0);
  const isProctorLockedRef = useRef<boolean>(false);
  const hasEnteredFullscreenWhileLiveRef = useRef<boolean>(false);
  const isEndingRef = useRef<boolean>(false);
  const prevCallStatusRef = useRef<CallStatus>('INACTIVE');

  // Post-interview evaluation state
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<TranscriptEvaluationResult | null>(null);
  const evaluatedForSessionRef = useRef<boolean>(false);

  const isLive = callStatus === 'ACTIVE';
  const isConnecting = callStatus === 'CONNECTING';
  const isFinished = callStatus === 'FINISHED';

  useEffect(() => {
    remainingSecondsRef.current = remainingSeconds;
  }, [remainingSeconds]);

  const activeRoleLabel = useMemo(() => {
    return ROLE_OPTIONS.find((r) => r.value === role)?.label ?? role;
  }, [role]);

  const userInitial = useMemo(() => {
    const raw =
      parsedResume?.candidateName ||
      user?.displayName ||
      user?.email ||
      'Y';
    return raw.trim().charAt(0).toUpperCase() || 'Y';
  }, [parsedResume?.candidateName, user?.displayName, user?.email]);

  const combinedTopics = useMemo(() => {
    const manual = customTopics
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...selectedChips, ...manual]));
    return merged.join(', ');
  }, [customTopics, selectedChips]);

  const latestAssistantQuestion = useMemo(() => {
    for (let i = transcripts.length - 1; i >= 0; i--) {
      if (transcripts[i].role === 'assistant' && transcripts[i].text.trim()) {
        return transcripts[i].text;
      }
    }
    return null;
  }, [transcripts]);

  // Cross-browser fullscreen helpers
  const enterFullscreen = useCallback(async (): Promise<boolean> => {
    if (typeof document === 'undefined') return false;
    if (checkIsDocumentFullscreen()) {
      setIsFullscreen(true);
      setNeedsInitialFullscreen(false);
      return true;
    }

    const docEl = document.documentElement as FullscreenElement;
    try {
      if (typeof docEl.requestFullscreen === 'function') {
        await docEl
          .requestFullscreen({ navigationUI: 'hide' })
          .catch(() => docEl.requestFullscreen());
      } else if (typeof docEl.webkitRequestFullscreen === 'function') {
        await docEl.webkitRequestFullscreen();
      } else if (typeof docEl.mozRequestFullScreen === 'function') {
        await docEl.mozRequestFullScreen();
      } else if (typeof docEl.msRequestFullscreen === 'function') {
        await docEl.msRequestFullscreen();
      } else {
        setIsFullscreen(false);
        return false;
      }

      const entered = checkIsDocumentFullscreen();
      setIsFullscreen(entered);
      if (entered) setNeedsInitialFullscreen(false);
      return entered;
    } catch {
      setIsFullscreen(false);
      return false;
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    if (!checkIsDocumentFullscreen()) {
      setIsFullscreen(false);
      return;
    }

    const doc = document as FullscreenDocument;
    try {
      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
      } else if (typeof doc.mozCancelFullScreen === 'function') {
        await doc.mozCancelFullScreen();
      } else if (typeof doc.msExitFullscreen === 'function') {
        await doc.msExitFullscreen();
      }
    } catch {
      // Ignore fullscreen exit errors
    } finally {
      setIsFullscreen(false);
    }
  }, []);

  // Keep isFullscreen synced with the browser at all times
  useEffect(() => {
    const syncFullscreen = () => {
      const active = checkIsDocumentFullscreen();
      setIsFullscreen((prev) => (prev === active ? prev : active));
      if (active) {
        setNeedsInitialFullscreen(false);
      }
    };

    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    document.addEventListener('mozfullscreenchange', syncFullscreen);
    document.addEventListener('MSFullscreenChange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      document.removeEventListener('mozfullscreenchange', syncFullscreen);
      document.removeEventListener('MSFullscreenChange', syncFullscreen);
    };
  }, []);

  // Camera stop helper (always releases hardware indicator)
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraState('off');
  }, []);

  // Camera start helper with permission-denied handling
  const startCameraStream = useCallback(async (): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('error');
      setCameraErrorCopy(
        'This browser does not support webcam access. Switch to Voice only to continue.'
      );
      return false;
    }

    setCameraState('requesting');
    setCameraErrorCopy(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
          // Autoplay handled by muted + playsInline
        });
      }
      setCameraState('active');
      return true;
    } catch (err) {
      const domError = err as { name?: string };
      if (
        domError?.name === 'NotAllowedError' ||
        domError?.name === 'PermissionDeniedError'
      ) {
        setCameraState('denied');
        setCameraErrorCopy(
          'Camera permission was denied. Allow camera access in your browser address bar, or switch to Voice only.'
        );
      } else {
        setCameraState('error');
        setCameraErrorCopy(
          'Could not connect to a camera. Check that no other app is using it, or switch to Voice only.'
        );
      }
      return false;
    }
  }, []);

  // Sync proctoring snapshot to localStorage outside of state updaters
  useEffect(() => {
    if (!isLive && !isFinished) return;
    try {
      localStorage.setItem('skillforge_last_proctoring', JSON.stringify(proctoring));
    } catch {
      // Ignore storage errors
    }
  }, [isFinished, isLive, proctoring]);

  // Deterministic violation handler: zero blind-spot grace timer, 1 strike per exit episode
  const recordProctorViolation = useCallback(
    (type: 'tab' | 'blur' | 'fullscreen', reason: string, penalty: number) => {
      if (isEndingRef.current) return;

      // If already locked on this exit episode, update reason if it escalated to fullscreen exit
      // without double-counting strikes for the same action.
      if (isProctorLockedRef.current) {
        if (type === 'fullscreen') {
          setLockReason(reason);
        }
        return;
      }

      const now = Date.now();
      // Tiny 400ms deduplication window only for simultaneous blur + visibilitychange + fullscreenchange
      if (now - lastViolationTsRef.current < 400) return;
      lastViolationTsRef.current = now;

      const timeTag = formatTimer(remainingSecondsRef.current);

      setProctoring((prev) => ({
        ...prev,
        tabSwitchCount:
          type === 'tab' || type === 'fullscreen'
            ? prev.tabSwitchCount + 1
            : prev.tabSwitchCount,
        windowBlurCount:
          type === 'blur' ? prev.windowBlurCount + 1 : prev.windowBlurCount,
        proctoringScore: Math.max(10, prev.proctoringScore - penalty),
        alerts: [...prev.alerts.slice(-9), `${reason} (${timeTag} left)`],
      }));

      const nextStrikes = strikeCountRef.current + 1;
      strikeCountRef.current = nextStrikes;
      setStrikeCount(nextStrikes);

      if (nextStrikes >= MAX_VIOLATION_STRIKES) {
        isEndingRef.current = true;
        isProctorLockedRef.current = false;
        hasEnteredFullscreenWhileLiveRef.current = false;
        setIsProctorLocked(false);
        setNeedsInitialFullscreen(false);
        toast.error(
          `Interview ended: ${MAX_VIOLATION_STRIKES} proctoring violations reached.`
        );
        stopInterview();
        stopCameraStream();
        void exitFullscreen();
      } else {
        isProctorLockedRef.current = true;
        setLockReason(reason);
        setIsProctorLocked(true);
        setNeedsInitialFullscreen(false);
        toast.error(
          `Proctoring lock (${nextStrikes}/${MAX_VIOLATION_STRIKES}): ${reason}`
        );
      }
    },
    [exitFullscreen, stopCameraStream, stopInterview]
  );

  // Confirm fullscreen state once the call becomes ACTIVE
  useEffect(() => {
    if (!isLive) {
      hasEnteredFullscreenWhileLiveRef.current = false;
      setNeedsInitialFullscreen(false);
      return;
    }

    if (isEndingRef.current) return;

    const currentlyFull = checkIsDocumentFullscreen();
    setIsFullscreen(currentlyFull);

    if (currentlyFull) {
      hasEnteredFullscreenWhileLiveRef.current = true;
      setNeedsInitialFullscreen(false);
      return;
    }

    // Wait briefly in case browser fullscreen transition is finishing
    hasEnteredFullscreenWhileLiveRef.current = false;
    const timer = setTimeout(() => {
      if (isEndingRef.current) return;
      const nowFull = checkIsDocumentFullscreen();
      setIsFullscreen(nowFull);
      if (nowFull) {
        hasEnteredFullscreenWhileLiveRef.current = true;
        setNeedsInitialFullscreen(false);
      } else if (!isProctorLockedRef.current) {
        setNeedsInitialFullscreen(true);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [isLive]);

  // Continuous 500ms fullscreen watchdog — guarantees exiting fullscreen can NEVER be missed
  useEffect(() => {
    if (!isLive) return;

    const watchdog = setInterval(() => {
      if (isEndingRef.current) return;

      const currentlyFull = checkIsDocumentFullscreen();
      setIsFullscreen((prev) => (prev === currentlyFull ? prev : currentlyFull));

      if (currentlyFull) {
        hasEnteredFullscreenWhileLiveRef.current = true;
        setNeedsInitialFullscreen(false);
        return;
      }

      if (isProctorLockedRef.current) return;

      if (hasEnteredFullscreenWhileLiveRef.current) {
        recordProctorViolation(
          'fullscreen',
          'Exited fullscreen mode during interview',
          15
        );
      } else {
        setNeedsInitialFullscreen(true);
      }
    }, 500);

    return () => clearInterval(watchdog);
  }, [isLive, recordProctorViolation]);

  // End-of-interview cleanup strictly on transition INTO 'FINISHED'
  useEffect(() => {
    const prevStatus = prevCallStatusRef.current;
    prevCallStatusRef.current = callStatus;

    if (callStatus === 'FINISHED' && prevStatus !== 'FINISHED') {
      isEndingRef.current = true;
      isProctorLockedRef.current = false;
      hasEnteredFullscreenWhileLiveRef.current = false;
      setIsProctorLocked(false);
      setNeedsInitialFullscreen(false);
      stopCameraStream();
      void exitFullscreen();
    }
  }, [callStatus, exitFullscreen, stopCameraStream]);

  // Re-attach stream if video element mounts while stream is active
  useEffect(() => {
    if (cameraState === 'active' && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        void videoRef.current.play().catch(() => {});
      }
    }
  }, [cameraState, mode]);

  // Auto-stop camera when switching to voice-only or on unmount
  useEffect(() => {
    if (mode === 'voice' && cameraState === 'active') {
      stopCameraStream();
    }
  }, [mode, cameraState, stopCameraStream]);

  useEffect(() => {
    return () => {
      isEndingRef.current = true;
      stopCameraStream();
      void exitFullscreen();
    };
  }, [exitFullscreen, stopCameraStream]);

  // Pure countdown timer during ACTIVE call
  useEffect(() => {
    if (!isLive) return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isLive]);

  // Stop interview cleanly when countdown hits zero
  useEffect(() => {
    if (isLive && remainingSeconds === 0) {
      isEndingRef.current = true;
      stopInterview();
    }
  }, [isLive, remainingSeconds, stopInterview]);

  // YCbCr skin/face centering, gaze & lighting telemetry loop
  useEffect(() => {
    if (!isLive || mode !== 'video' || cameraState !== 'active') return;

    const interval = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
        return;
      }

      const w = 160;
      const h = 120;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);

      let lumaSum = 0;
      let skinCount = 0;
      let skinXSum = 0;
      let skinYSum = 0;
      let leftSkin = 0;
      let rightSkin = 0;

      const totalPixels = w * h;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          lumaSum += luma;

          const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
          const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

          if (cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 && luma > 40) {
            skinCount++;
            skinXSum += x;
            skinYSum += y;
            if (x < w * 0.28) leftSkin++;
            if (x > w * 0.72) rightSkin++;
          }
        }
      }

      const avgLuma = lumaSum / totalPixels;
      const lighting: VideoBehaviorMetrics['lightingStatus'] =
        avgLuma < 52 ? 'Low Light' : avgLuma > 215 ? 'Overexposed' : 'Optimal';

      const skinRatio = skinCount / totalPixels;
      const faceDetected = skinRatio > 0.025;

      let eyeScore = 30;
      let postureScore = 40;
      let isCentered = false;

      if (faceDetected) {
        const cx = skinXSum / skinCount / w;
        const cy = skinYSum / skinCount / h;
        const dx = Math.abs(cx - 0.5);
        const dy = Math.abs(cy - 0.44);

        isCentered = dx < 0.18 && dy < 0.22;
        const lookingDown = cy > 0.66;
        const sideIntrusion = leftSkin > skinCount * 0.24 && rightSkin > skinCount * 0.24;

        eyeScore = Math.round(
          Math.max(
            25,
            Math.min(100, 98 - dx * 155 - dy * 120 - (lookingDown ? 28 : 0))
          )
        );
        postureScore = Math.round(
          Math.max(35, Math.min(100, 98 - dx * 110 - Math.abs(cy - 0.42) * 115))
        );

        frameSamplesRef.current.cameraOutStreak = 0;

        if (sideIntrusion) {
          const timeTag = formatTimer(remainingSecondsRef.current);
          setProctoring((prev) => ({
            ...prev,
            cameraOutCount: prev.cameraOutCount + 1,
            proctoringScore: Math.max(10, prev.proctoringScore - 5),
            alerts: [
              ...prev.alerts.slice(-9),
              `Extra movement detected at ${timeTag}`,
            ],
          }));
        }
      } else {
        frameSamplesRef.current.cameraOutStreak += 1;
        if (frameSamplesRef.current.cameraOutStreak === 2) {
          setProctoring((prev) => ({
            ...prev,
            cameraOutCount: prev.cameraOutCount + 1,
            proctoringScore: Math.max(10, prev.proctoringScore - 8),
            alerts: [
              ...prev.alerts.slice(-9),
              'Candidate stepped out of camera frame',
            ],
          }));
          toast.error('Face not detected in camera frame');
        }
      }

      const samples = frameSamplesRef.current;
      samples.total += 1;
      samples.eyeSum += eyeScore;
      samples.postureSum += postureScore;
      if (isCentered) samples.centeredCount += 1;
      samples.lastLighting = lighting;

      const avgEye = Math.round(samples.eyeSum / samples.total);
      const avgPosture = Math.round(samples.postureSum / samples.total);
      const centeredPct = Math.round((samples.centeredCount / samples.total) * 100);
      const overallBody = Math.round((avgEye + avgPosture + centeredPct) / 3);

      const feedback =
        lighting === 'Low Light'
          ? 'Lighting is dim — sit facing a light source for clearer framing.'
          : lighting === 'Overexposed'
          ? 'Background light is bright — reduce glare behind you.'
          : avgEye >= 75 && avgPosture >= 80
          ? 'Steady eye contact and well-centered posture throughout the session.'
          : 'Try keeping your eyes closer to the camera lens while answering.';

      const nextVideo: VideoBehaviorMetrics = {
        eyeContactScore: avgEye,
        postureScore: avgPosture,
        lightingStatus: lighting,
        faceCenteredPercent: centeredPct,
        overallBodyLanguageScore: overallBody,
        behaviorFeedback: feedback,
      };

      setVideoMetrics(nextVideo);
      try {
        localStorage.setItem('skillforge_last_video', JSON.stringify(nextVideo));
      } catch {
        // Ignore storage errors
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [cameraState, isLive, mode]);

  // Strict Proctoring Guards: Fullscreen Exit, Tab Switch, Window Blur, Copy/Paste, Right-Click, DevTools & Leave Guard
  useEffect(() => {
    if (!isLive) return;

    const handleVisibility = () => {
      if (document.hidden && !isEndingRef.current) {
        recordProctorViolation(
          'tab',
          'Switched browser tab during interview',
          15
        );
      }
    };

    const handleBlur = () => {
      if (isEndingRef.current || !hasEnteredFullscreenWhileLiveRef.current) return;
      recordProctorViolation(
        'blur',
        'Interview window lost focus (Alt+Tab or external app)',
        10
      );
    };

    const handleFullscreenChange = () => {
      if (isEndingRef.current) return;

      const currentlyFull = checkIsDocumentFullscreen();
      setIsFullscreen((prev) => (prev === currentlyFull ? prev : currentlyFull));

      if (currentlyFull) {
        hasEnteredFullscreenWhileLiveRef.current = true;
        setNeedsInitialFullscreen(false);
        return;
      }

      if (hasEnteredFullscreenWhileLiveRef.current) {
        recordProctorViolation(
          'fullscreen',
          'Exited fullscreen mode during interview',
          15
        );
      } else if (!isProctorLockedRef.current) {
        setNeedsInitialFullscreen(true);
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      toast.error('Right-click is disabled during a proctored interview');
    };

    const handleClipboardBlock = (e: ClipboardEvent) => {
      e.preventDefault();
      toast.error('Copy and paste are disabled during a proctored interview');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isDevTools =
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        ((e.ctrlKey || e.metaKey) && key === 'u');
      const isClipboardShortcut =
        (e.ctrlKey || e.metaKey) && ['c', 'v', 'x'].includes(key);

      if (isDevTools) {
        e.preventDefault();
        toast.error('Developer tools are blocked during the interview');
      } else if (isClipboardShortcut) {
        e.preventDefault();
        toast.error('Copy/paste shortcuts are disabled during the interview');
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleClipboardBlock);
    document.addEventListener('cut', handleClipboardBlock);
    document.addEventListener('paste', handleClipboardBlock);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleClipboardBlock);
      document.removeEventListener('cut', handleClipboardBlock);
      document.removeEventListener('paste', handleClipboardBlock);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isLive, recordProctorViolation]);

  // Persist snapshot whenever session finishes, and evaluate transcript
  useEffect(() => {
    if (!isFinished || evaluatedForSessionRef.current) return;
    evaluatedForSessionRef.current = true;

    try {
      localStorage.setItem('skillforge_last_proctoring', JSON.stringify(proctoring));
      localStorage.setItem('skillforge_last_confidence', JSON.stringify(metrics));
      localStorage.setItem(
        'skillforge_last_interview_meta',
        JSON.stringify({
          role: activeRoleLabel,
          fullRole: role,
          difficulty,
          language,
          customTopics: combinedTopics,
          mode,
          endedAt: Date.now(),
        })
      );
      if (mode === 'video' && frameSamplesRef.current.total > 0) {
        localStorage.setItem('skillforge_last_video', JSON.stringify(videoMetrics));
      } else {
        localStorage.removeItem('skillforge_last_video');
      }
    } catch {
      // Ignore storage errors
    }

    if (transcripts.length === 0) return;

    const runEvaluation = async () => {
      setIsEvaluating(true);
      setEvalError(null);

      try {
        const response = await fetch('/api/interview/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role,
            customTopics: combinedTopics,
            language,
            transcripts,
          }),
        });

        const result = (await response.json()) as {
          data?: TranscriptEvaluationResult;
          error?: string;
        };

        if (!response.ok || !result.data) {
          throw new Error(result.error || 'Could not evaluate the session transcript.');
        }

        setEvaluation(result.data);
        try {
          localStorage.setItem(
            'skillforge_last_transcript_eval',
            JSON.stringify(result.data)
          );
        } catch {
          // Ignore storage error
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to score interview transcript.';
        setEvalError(message);
      } finally {
        setIsEvaluating(false);
      }
    };

    void runEvaluation();
  }, [
    activeRoleLabel,
    combinedTopics,
    difficulty,
    isFinished,
    language,
    metrics,
    mode,
    proctoring,
    role,
    transcripts,
    videoMetrics,
  ]);

  const handleToggleChip = (topic: string) => {
    setSelectedChips((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic]
    );
  };

  const handleTestCamera = async () => {
    if (cameraState === 'active') {
      stopCameraStream();
      toast('Camera preview turned off');
      return;
    }
    const ok = await startCameraStream();
    if (ok) {
      toast.success('Camera ready — check your framing and lighting');
    }
  };

  const handleResumeFromLock = async () => {
    const ok = await enterFullscreen();
    // Only unlock once the browser is confirmed back in fullscreen.
    // Do NOT reset lastViolationTsRef so an immediate repeat Esc still triggers a strike!
    if (ok && checkIsDocumentFullscreen()) {
      hasEnteredFullscreenWhileLiveRef.current = true;
      isProctorLockedRef.current = false;
      setIsFullscreen(true);
      setIsProctorLocked(false);
      setNeedsInitialFullscreen(false);
      setLockReason('');
    } else {
      toast.error('Please allow fullscreen mode in your browser to resume.');
    }
  };

  const handleStartOrEnd = async () => {
    if (isLive || isConnecting) {
      isEndingRef.current = true;
      isProctorLockedRef.current = false;
      hasEnteredFullscreenWhileLiveRef.current = false;
      setIsProctorLocked(false);
      setNeedsInitialFullscreen(false);
      stopInterview();
      stopCameraStream();
      await exitFullscreen();
      return;
    }

    // 1. Trigger fullscreen synchronously inside click gesture
    const fsPromise = enterFullscreen();

    // 2. Reset all proctoring & session trackers cleanly
    isEndingRef.current = false;
    isProctorLockedRef.current = false;
    hasEnteredFullscreenWhileLiveRef.current = false;
    lastViolationTsRef.current = 0;
    evaluatedForSessionRef.current = false;
    setEvaluation(null);
    setEvalError(null);
    setRemainingSeconds(SESSION_DURATION_SECONDS);
    remainingSecondsRef.current = SESSION_DURATION_SECONDS;
    strikeCountRef.current = 0;
    setStrikeCount(0);
    setIsProctorLocked(false);
    setNeedsInitialFullscreen(false);
    setLockReason('');

    frameSamplesRef.current = {
      total: 0,
      eyeSum: 0,
      postureSum: 0,
      centeredCount: 0,
      lastLighting: 'Camera Off',
      cameraOutStreak: 0,
    };

    setProctoring({
      tabSwitchCount: 0,
      windowBlurCount: 0,
      cameraOutCount: 0,
      proctoringScore: 100,
      alerts: [],
    });

    await fsPromise;

    if (mode === 'video' && cameraState !== 'active') {
      await startCameraStream();
    }

    await startInterview({
      role,
      difficulty,
      language,
      customTopics: combinedTopics,
      voiceGender,
    });
  };

  const handleSendAnswer = () => {
    const trimmed = answerDraft.trim();
    if (!trimmed) {
      toast('Type an answer, SQL query, or code snippet first');
      return;
    }
    sendUserTextMessage(trimmed);
    setAnswerDraft('');
  };

  const handleAnswerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSendAnswer();
    }
  };

  const integrityColor =
    proctoring.proctoringScore >= 80
      ? 'text-[var(--gd)]'
      : proctoring.proctoringScore >= 60
      ? 'text-[var(--wn)]'
      : 'text-[var(--er)]';

  const questionBoxText = isConnecting
    ? 'Connecting to the Skill-Forge interviewer...'
    : latestAssistantQuestion
    ? latestAssistantQuestion
    : isLive
    ? 'Interviewer is preparing your first question...'
    : isFinished
    ? 'Interview ended. Review your summary below or open Reports for full charts.'
    : 'Start the interview to hear your first question.';

  return (
    <div className="w-full">
      {/* Initial Fullscreen Gate (shown without strike if browser permission prompt exited fullscreen) */}
      {isLive && needsInitialFullscreen && !isProctorLocked && !isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fs-gate-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"
        >
          <Panel
            tone="default"
            radius="xl"
            className="w-full max-w-[460px] px-8 py-8 text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--acs)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--ac)]">
              Proctoring lock
            </span>

            <h2
              id="fs-gate-title"
              className="font-display mt-5 mb-2 text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)]"
            >
              Enter fullscreen to begin
            </h2>

            <p className="mb-7 text-[14.5px] leading-[1.6] text-[var(--mu)]">
              Your browser paused fullscreen while checking microphone or camera permissions. Lock fullscreen now to continue your interview.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={() => void handleResumeFromLock()}
              >
                Enter fullscreen &amp; continue
              </Button>
              <Button
                variant="danger"
                size="lg"
                onClick={() => void handleStartOrEnd()}
              >
                End interview
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* Proctoring Security Lock Overlay (after violation strike) */}
      {isLive && isProctorLocked && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="proctor-lock-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"
        >
          <Panel
            tone="default"
            radius="xl"
            className="w-full max-w-[480px] px-8 py-8 text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--ers)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--er)]">
              Strike {strikeCount} of {MAX_VIOLATION_STRIKES}
            </span>

            <h2
              id="proctor-lock-title"
              className="font-display mt-5 mb-2 text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)]"
            >
              Interview paused by proctoring
            </h2>

            <p className="mb-3 text-[15px] leading-[1.6] text-[var(--ink)]">
              {lockReason || 'You left the active interview screen.'}
            </p>

            <p className="mb-7 text-[14px] leading-[1.6] text-[var(--mu)]">
              {strikeCount === MAX_VIOLATION_STRIKES - 1
                ? 'Final warning: one more tab switch, focus loss, or fullscreen exit will automatically end your interview.'
                : 'Stay in fullscreen mode and keep this tab focused. Copy, paste, and right-click are locked during the session.'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={() => void handleResumeFromLock()}
              >
                Return to fullscreen &amp; resume
              </Button>
              <Button
                variant="danger"
                size="lg"
                onClick={() => void handleStartOrEnd()}
              >
                End interview
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* Header */}
      <h1 className="font-display mb-2.5 text-[clamp(34px,4.4vw,52px)] font-bold leading-[1.06] tracking-[-0.05em] text-[var(--ink)]">
        Mock interview
      </h1>
      <p className="mb-8 max-w-[52ch] text-[17px] leading-[1.6] text-[var(--mu)]">
        Pick a role and language. The interviewer asks about your resume and core CS topics, and you answer by voice or text.
      </p>

      {/* Video & Voice / Voice Only Segmented Control */}
      <div
        role="tablist"
        aria-label="Interview mode"
        className="mb-7 inline-flex gap-0.5 rounded-[10px] bg-[var(--fl)] p-1"
      >
        <button
          type="button"
          role="tab"
          disabled={isLive || isConnecting}
          aria-selected={mode === 'video'}
          onClick={() => setMode('video')}
          className={`sf-btn rounded-[7px] border-0 px-3.5 py-[7px] text-[14px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
            mode === 'video'
              ? 'bg-[var(--hv)] text-[var(--ink)]'
              : 'bg-transparent text-[var(--mu)] hover:text-[var(--ink)]'
          }`}
        >
          Video and voice
        </button>
        <button
          type="button"
          role="tab"
          disabled={isLive || isConnecting}
          aria-selected={mode === 'voice'}
          onClick={() => setMode('voice')}
          className={`sf-btn rounded-[7px] border-0 px-3.5 py-[7px] text-[14px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
            mode === 'voice'
              ? 'bg-[var(--hv)] text-[var(--ink)]'
              : 'bg-transparent text-[var(--mu)] hover:text-[var(--ink)]'
          }`}
        >
          Voice only
        </button>
      </div>

      {/* 4-Column Configuration Form */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-[13.5px] font-medium text-[var(--mu)]">
          Role
          <select
            value={role}
            disabled={isLive || isConnecting}
            onChange={(e) => setRole(e.target.value)}
            className="mt-[7px] w-full rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] disabled:opacity-55"
          >
            {ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-[13.5px] font-medium text-[var(--mu)]">
          Difficulty
          <select
            value={difficulty}
            disabled={isLive || isConnecting}
            onChange={(e) =>
              setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')
            }
            className="mt-[7px] w-full rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] disabled:opacity-55"
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </label>

        <label className="block text-[13.5px] font-medium text-[var(--mu)]">
          Language
          <select
            value={language}
            disabled={isLive || isConnecting}
            onChange={(e) => setLanguage(e.target.value as InterviewLanguage)}
            className="mt-[7px] w-full rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] disabled:opacity-55"
          >
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
            <option value="Hinglish">Hinglish</option>
          </select>
        </label>

        <label className="block text-[13.5px] font-medium text-[var(--mu)]">
          Interviewer voice
          <select
            value={voiceGender}
            disabled={isLive || isConnecting}
            onChange={(e) => setVoiceGender(e.target.value as InterviewerVoice)}
            className="mt-[7px] w-full rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] disabled:opacity-55"
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
      </div>

      {/* Custom Topics Input + Chips */}
      <label className="mt-6 block text-[13.5px] font-medium text-[var(--mu)]">
        Topics
        <input
          type="text"
          value={customTopics}
          disabled={isLive || isConnecting}
          onChange={(e) => setCustomTopics(e.target.value)}
          placeholder="Type a topic, for example Operating systems"
          className="mt-[7px] w-full rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-3 text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)] disabled:opacity-55"
        />
      </label>

      <div className="mt-3.5 flex flex-wrap gap-2">
        {TOPIC_CHIPS.map((topic) => (
          <Chip
            key={topic}
            pressed={selectedChips.includes(topic)}
            disabled={isLive || isConnecting}
            onClick={() => handleToggleChip(topic)}
          >
            {topic}
          </Chip>
        ))}
      </div>

      {/* Camera Permission Denied / Error Notice */}
      {(cameraState === 'denied' || cameraState === 'error') &&
        cameraErrorCopy && (
          <div className="mt-6">
            <NoticePanel
              tone="warning"
              title={
                cameraState === 'denied'
                  ? 'Camera permission denied'
                  : 'Camera unavailable'
              }
              description={cameraErrorCopy}
              actionLabel="Switch to voice only"
              onAction={() => {
                setMode('voice');
                setCameraState('off');
                setCameraErrorCopy(null);
              }}
            />
          </div>
        )}

      {/* Two Stage Tiles */}
      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Left Tile: Skill-Forge Interviewer */}
        <div
          className={`grid h-[280px] place-items-center rounded-[24px] p-5 text-center transition-colors duration-200 ${
            isLive ? 'bg-[var(--hv)]' : 'bg-[var(--fl)]'
          }`}
        >
          <div>
            <div
              className={`mx-auto mb-4 grid h-[68px] w-[68px] place-items-center rounded-full bg-[var(--ac)] font-display text-[24px] font-bold text-[var(--bg)] ${
                isLive && isSpeaking ? 'sf-pulse-ring' : ''
              }`}
            >
              S
            </div>
            <strong className="block font-display text-[17px] font-semibold text-[var(--ink)]">
              Skill-Forge interviewer
            </strong>
            <span className="mt-0.5 block text-[14.5px] text-[var(--mu)]">
              {activeRoleLabel}, {difficulty.toLowerCase()}
            </span>
            <Waveform variant="live" active={isLive && isSpeaking} />
          </div>
        </div>

        {/* Right Tile: Candidate / Webcam Feed */}
        <div className="relative grid h-[280px] place-items-center overflow-hidden rounded-[24px] bg-[var(--fl)] p-5 text-center">
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

          <video
            ref={videoRef}
            muted
            playsInline
            aria-label="Your camera preview"
            className={`absolute inset-0 h-full w-full object-cover [transform:scaleX(-1)] transition-opacity duration-200 ${
              mode === 'video' && cameraState === 'active'
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          />

          {mode === 'video' && cameraState === 'active' ? (
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--bg)]/80 px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--ink)] backdrop-blur-sm">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: 'var(--gd)' }}
                />
                You{isMuted ? ' · Muted' : ''}
              </span>

              {isLive && frameSamplesRef.current.total > 0 && (
                <span className="sf-tabular rounded-full bg-[var(--bg)]/80 px-3.5 py-1.5 font-mono text-[12px] text-[var(--ink)] backdrop-blur-sm">
                  Eye {videoMetrics.eyeContactScore}% · Posture {videoMetrics.postureScore}% · {videoMetrics.lightingStatus}
                </span>
              )}
            </div>
          ) : (
            <div className="relative z-10">
              <div className="mx-auto mb-4 grid h-[68px] w-[68px] place-items-center rounded-full bg-[var(--hv)] font-display text-[24px] font-bold text-[var(--ink)]">
                {userInitial}
              </div>
              <strong className="block font-display text-[17px] font-semibold text-[var(--ink)]">
                You
              </strong>
              <span className="mt-0.5 block max-w-[30ch] text-[14.5px] text-[var(--mu)]">
                {mode === 'voice'
                  ? isLive
                    ? isMuted
                      ? 'Microphone is muted'
                      : 'Voice-only session active'
                    : 'Voice-only mode selected'
                  : cameraState === 'requesting'
                  ? 'Requesting camera access...'
                  : cameraState === 'denied'
                  ? 'Camera access was blocked by your browser'
                  : 'Camera turns on when the interview starts'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Primary Action Controls */}
      <div className="mt-6 flex flex-wrap items-center gap-3.5">
        {mode === 'video' && !isLive && !isConnecting && (
          <Button
            variant="secondary"
            disabled={cameraState === 'requesting'}
            onClick={() => void handleTestCamera()}
          >
            {cameraState === 'active'
              ? 'Stop camera'
              : cameraState === 'requesting'
              ? 'Opening camera...'
              : 'Test camera'}
          </Button>
        )}

        <Button
          variant={isLive ? 'danger' : 'primary'}
          disabled={isConnecting}
          onClick={() => void handleStartOrEnd()}
        >
          {isConnecting
            ? 'Connecting...'
            : isLive
            ? 'End interview'
            : 'Start interview'}
        </Button>

        {isLive && (
          <Button variant="secondary" onClick={toggleMute}>
            {isMuted ? 'Unmute mic' : 'Mute mic'}
          </Button>
        )}

        {isLive && !isFullscreen && (
          <Button
            variant="secondary"
            onClick={() => void enterFullscreen()}
          >
            Enter fullscreen
          </Button>
        )}

        <span className="text-[14px] text-[var(--mu)]">
          Fullscreen lock, tab switches, and copy/paste are enforced once you start ({MAX_VIOLATION_STRIKES}-strike limit).
        </span>
      </div>

      {/* Question Box, Status Bar, Answer Input */}
      <section className="mt-[60px] lg:mt-[80px]">
        <div
          aria-live="polite"
          className="mb-[18px] min-h-[96px] rounded-[16px] bg-[var(--fl)] px-[26px] py-[22px] text-[18px] leading-[1.5] tracking-[-0.01em] text-[var(--ink)]"
        >
          {questionBoxText}
        </div>

        <div className="mb-[18px] flex flex-wrap items-center gap-x-[18px] gap-y-3 text-[14.5px]">
          <span className="sf-tabular font-mono text-[var(--ink)]">
            {formatTimer(remainingSeconds)}
          </span>
          <span className="sf-tabular text-[var(--ink)]">
            Question {Math.max(1, questionCount)}
          </span>
          <span className={`sf-tabular font-medium ${integrityColor}`}>
            Integrity {proctoring.proctoringScore}%
          </span>

          {isLive && (
            <Chip tone={isFullscreen ? 'success' : 'warning'}>
              {isFullscreen ? 'Tab locked · Fullscreen' : 'Fullscreen off'}
            </Chip>
          )}

          {strikeCount > 0 && (
            <Chip tone="error">
              Violations {strikeCount}/{MAX_VIOLATION_STRIKES}
            </Chip>
          )}

          <span className="hidden flex-1 sm:block" />

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={!isLive}
              onClick={() => sendQuickAction('REPEAT')}
            >
              Repeat
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!isLive}
              onClick={() => sendQuickAction('HINT')}
            >
              Hint
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!isLive}
              onClick={() => sendQuickAction('NEXT')}
            >
              Skip
            </Button>
            <Button
              variant={showTranscript ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setShowTranscript((prev) => !prev)}
            >
              Transcript{transcripts.length > 0 ? ` (${transcripts.length})` : ''}
            </Button>
          </div>
        </div>

        <textarea
          rows={5}
          aria-label="Your answer"
          value={answerDraft}
          onChange={(e) => setAnswerDraft(e.target.value)}
          onKeyDown={handleAnswerKeyDown}
          placeholder="Speak, or type your answer, SQL query or code here. Ctrl+Enter sends it."
          className="w-full resize-y rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-3 text-[15px] font-medium leading-[1.6] text-[var(--ink)] placeholder:text-[var(--mu)]"
        />

        <div className="mt-3.5 flex justify-end">
          <Button variant="primary" onClick={handleSendAnswer}>
            Send answer
          </Button>
        </div>

        {/* Toggleable Fullscreen-Safe Transcript Panel */}
        {showTranscript && (
          <Panel radius="lg" className="mt-6 px-6 py-5 sm:px-7 sm:py-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-[18px] font-semibold text-[var(--ink)]">
                Session transcript
              </h2>
              <span className="sf-tabular text-[13px] text-[var(--mu)]">
                {transcripts.length}{' '}
                {transcripts.length === 1 ? 'message' : 'messages'}
              </span>
            </div>

            {transcripts.length === 0 ? (
              <p className="m-0 text-[14.5px] text-[var(--mu)]">
                No conversation recorded yet. Start the interview or send a written reply to see the transcript here.
              </p>
            ) : (
              <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
                {transcripts.map((entry, idx) => (
                  <div
                    key={`${entry.timestamp}-${idx}`}
                    className={`rounded-[14px] px-4 py-3 ${
                      entry.role === 'assistant'
                        ? 'bg-[var(--bg)]'
                        : 'bg-[var(--acs)]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2 text-[12.5px] text-[var(--mu)]">
                      <strong
                        className="font-semibold"
                        style={{
                          color:
                            entry.role === 'assistant'
                              ? 'var(--ink)'
                              : 'var(--ac)',
                        }}
                      >
                        {entry.role === 'assistant' ? 'Interviewer' : 'You'}
                        {entry.isTextFallback ? ' (typed)' : ''}
                      </strong>
                      <span className="sf-tabular font-mono">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="m-0 whitespace-pre-wrap text-[14.5px] leading-[1.55] text-[var(--ink)]">
                      {entry.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        )}
      </section>

      {/* Post-Interview Evaluation Summary */}
      {isFinished && (
        <section className="mt-[60px] lg:mt-[80px]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
              Session evaluation
            </h2>
            <Button variant="primary" onClick={() => router.push('/analytics')}>
              Open full report
            </Button>
          </div>

          {isEvaluating && (
            <div aria-label="Scoring interview transcript" className="space-y-4">
              <SkeletonBlock className="h-[120px] rounded-[20px]" />
              <SkeletonBlock className="h-[160px] rounded-[20px]" />
            </div>
          )}

          {evalError && !isEvaluating && (
            <NoticePanel
              tone="error"
              title="Could not score this session"
              description={evalError}
            />
          )}

          {!isEvaluating && !evalError && evaluation && (
            <Panel radius="xl" className="px-7 py-7 sm:px-10 sm:py-9">
              <div className="mb-6 flex flex-wrap gap-8">
                <div>
                  <span className="block text-[13px] text-[var(--mu)]">
                    Overall
                  </span>
                  <strong className="font-display sf-tabular text-[34px] font-bold text-[var(--ink)]">
                    {evaluation.overallScore}%
                  </strong>
                </div>
                <div>
                  <span className="block text-[13px] text-[var(--mu)]">
                    Technical depth
                  </span>
                  <strong className="font-display sf-tabular text-[34px] font-bold text-[var(--ink)]">
                    {evaluation.technicalScore}%
                  </strong>
                </div>
                <div>
                  <span className="block text-[13px] text-[var(--mu)]">
                    Communication
                  </span>
                  <strong className="font-display sf-tabular text-[34px] font-bold text-[var(--ink)]">
                    {evaluation.communicationScore}%
                  </strong>
                </div>
              </div>

              <p className="mb-4 text-[15px] leading-[1.65] text-[var(--ink)]">
                {evaluation.detailedFeedback}
              </p>

              {evaluation.strengths.length > 0 && (
                <p className="mb-2 text-[14.5px] text-[var(--gd)]">
                  Worked well: {evaluation.strengths.join(' · ')}
                </p>
              )}

              {evaluation.weaknesses.length > 0 && (
                <p className="m-0 text-[14.5px] text-[var(--wn)]">
                  Focus next: {evaluation.weaknesses.join(' · ')}
                </p>
              )}
            </Panel>
          )}
        </section>
      )}
    </div>
  );
};