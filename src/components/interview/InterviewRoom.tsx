'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Sparkles,
  User,
  Activity,
  Briefcase,
  Gauge,
  Globe,
  Eye,
  ScanFace,
  Sun,
  Clock,
  HelpCircle,
  SkipForward,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  EyeOff,
  MessageSquare,
  Volume2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Code2,
  Lock,
  Maximize2,
  Headphones,
  Users,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useVapiAgent } from '@/hooks/useVapiAgent';
import {
  InterviewLanguage,
  InterviewerVoice,
  ProctoringMetrics,
  TranscriptEvaluationResult,
  VideoBehaviorMetrics,
} from '@/types/interview';
import toast from 'react-hot-toast';

type InterviewMode = 'video' | 'voice';

const ROLES = [
  'Full-Stack Engineer',
  'Frontend Engineer',
  'Backend Engineer',
  'DSA & Problem Solving Specialist',
  'AI / Machine Learning Engineer',
  'Data Scientist & Data Analyst',
  'DevOps & Cloud Engineer',
  'Mobile App Developer',
  'Cybersecurity Engineer',
  'Core CS Fundamentals',
  'Java Enterprise Developer',
  'Python Backend Developer',
];

const QUICK_TOPICS = [
  'OS',
  'DBMS',
  'Computer Networks',
  'System Design',
  'OOPs',
  'SQL Queries',
  'React Hooks',
  'REST APIs',
];

const LANGUAGES: { value: InterviewLanguage; label: string }[] = [
  { value: 'English', label: 'English' },
  { value: 'Hinglish', label: 'Hinglish' },
  { value: 'Hindi', label: 'Hindi' },
];

const TOTAL_INTERVIEW_SECONDS = 15 * 60;
const MAX_ALLOWED_VIOLATIONS = 4;

const playProctoringAlarm = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, ctx.currentTime);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Ignore if blocked
  }
};

export const InterviewRoom = () => {
  const { user } = useAuthStore();

  const [interviewMode, setInterviewMode] = useState<InterviewMode>('video');
  const [role, setRole] = useState(ROLES[0]);
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [language, setLanguage] = useState<InterviewLanguage>('English');
  const [voiceGender, setVoiceGender] = useState<InterviewerVoice>('male');
  const [customTopics, setCustomTopics] = useState<string>('');

  const [showTranscript, setShowTranscript] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState<number>(TOTAL_INTERVIEW_SECONDS);

  const [isEvaluatingTranscript, setIsEvaluatingTranscript] = useState(false);
  const [transcriptEval, setTranscriptEval] = useState<TranscriptEvaluationResult | null>(null);

  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isFaceInFrame, setIsFaceInFrame] = useState(true);
  const [isLookingAtScreen, setIsLookingAtScreen] = useState(true);
  const [multipleFacesDetected, setMultipleFacesDetected] = useState(false);
  const [gazeStatusText, setGazeStatusText] = useState<string>('Face Centered');
  const [activeLockWarning, setActiveLockWarning] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const outOfFrameStreakRef = useRef<number>(0);
  const gazeAwayStreakRef = useRef<number>(0);
  const multiFaceStreakRef = useRef<number>(0);

  const [videoMetrics, setVideoMetrics] = useState<VideoBehaviorMetrics>({
    eyeContactScore: 0,
    postureScore: 0,
    lightingStatus: 'Camera Off',
    faceCenteredPercent: 0,
    overallBodyLanguageScore: 0,
    behaviorFeedback:
      'Enable camera in Video & Voice mode for real-time eye-contact, posture, and proctoring analysis.',
  });

  const [proctoring, setProctoring] = useState<ProctoringMetrics>({
    tabSwitchCount: 0,
    windowBlurCount: 0,
    cameraOutCount: 0,
    proctoringScore: 100,
    alerts: [],
  });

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
  } = useVapiAgent(user?.parsedResume);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
    setIsFaceInFrame(true);
    setIsLookingAtScreen(true);
    setMultipleFacesDetected(false);
  }, []);

  useEffect(() => {
    if (callStatus === 'FINISHED') {
      stopCameraStream();
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, [callStatus, stopCameraStream]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const syncSessionToStorage = useCallback(
    (
      updatedVideo: VideoBehaviorMetrics,
      selectedLang: InterviewLanguage,
      updatedProctor: ProctoringMetrics,
      evalData?: TranscriptEvaluationResult | null
    ) => {
      if (typeof window === 'undefined') return;
      localStorage.setItem('skillforge_last_video_metrics', JSON.stringify(updatedVideo));
      localStorage.setItem('skillforge_last_language', selectedLang);
      localStorage.setItem('skillforge_last_role', role);
      localStorage.setItem('skillforge_last_topics', customTopics);
      localStorage.setItem('skillforge_last_proctoring', JSON.stringify(updatedProctor));
      localStorage.setItem('skillforge_last_confidence', String(metrics.confidenceScore || 85));
      if (evalData) {
        localStorage.setItem('skillforge_last_transcript_eval', JSON.stringify(evalData));
      }
    },
    [customTopics, metrics.confidenceScore, role]
  );

  const registerViolation = useCallback(
    (
      type: 'TAB' | 'BLUR' | 'CAMERA_OUT' | 'SHORTCUT',
      message: string,
      penalty: number,
      lockScreenMessage?: string
    ) => {
      playProctoringAlarm();
      const timestamp = new Date().toLocaleTimeString();
      const fullAlert = `${message} (${timestamp})`;

      if (lockScreenMessage) {
        setActiveLockWarning(lockScreenMessage);
      }

      setProctoring((prev) => {
        const nextTabs = type === 'TAB' ? prev.tabSwitchCount + 1 : prev.tabSwitchCount;
        const nextBlur =
          type === 'BLUR' || type === 'SHORTCUT'
            ? prev.windowBlurCount + 1
            : prev.windowBlurCount;
        const nextCam = type === 'CAMERA_OUT' ? prev.cameraOutCount + 1 : prev.cameraOutCount;
        const totalViolations = nextTabs + nextBlur + nextCam;
        const nextScore = Math.max(0, prev.proctoringScore - penalty);

        const updated: ProctoringMetrics = {
          tabSwitchCount: nextTabs,
          windowBlurCount: nextBlur,
          cameraOutCount: nextCam,
          proctoringScore: nextScore,
          alerts: [fullAlert, ...prev.alerts].slice(0, 8),
        };

        syncSessionToStorage(videoMetrics, language, updated, transcriptEval);

        if (totalViolations >= MAX_ALLOWED_VIOLATIONS && callStatus === 'ACTIVE') {
          stopInterview();
          stopCameraStream();
          setActiveLockWarning(
            'INTERVIEW TERMINATED: Maximum proctoring violations exceeded.'
          );
          toast.error('Interview terminated due to repeated proctoring violations');
        }

        return updated;
      });
    },
    [
      callStatus,
      language,
      stopCameraStream,
      stopInterview,
      syncSessionToStorage,
      transcriptEval,
      videoMetrics,
    ]
  );

  const runTranscriptEvaluation = useCallback(async () => {
    if (transcripts.length === 0) return;
    setIsEvaluatingTranscript(true);
    try {
      const res = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          customTopics,
          language,
          transcripts,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Evaluation failed');

      const resultData: TranscriptEvaluationResult = json.data;
      setTranscriptEval(resultData);
      syncSessionToStorage(videoMetrics, language, proctoring, resultData);
      toast.success('Interview evaluation complete');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to evaluate transcript');
    } finally {
      setIsEvaluatingTranscript(false);
    }
  }, [customTopics, language, proctoring, role, syncSessionToStorage, transcripts, videoMetrics]);

  useEffect(() => {
    if (callStatus !== 'ACTIVE') return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          stopInterview();
          stopCameraStream();
          toast('Interview time completed');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [callStatus, stopCameraStream, stopInterview]);

  useEffect(() => {
    if (callStatus !== 'ACTIVE') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        registerViolation(
          'TAB',
          'Tab switch detected during live interview',
          20,
          'SECURITY VIOLATION: Switching browser tabs is strictly prohibited during the interview.'
        );
      }
    };

    const handleWindowBlur = () => {
      if (document.hidden) return;
      registerViolation(
        'BLUR',
        'Interview window lost focus / external application clicked',
        15,
        'SECURITY VIOLATION: You clicked outside the active interview window.'
      );
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && callStatus === 'ACTIVE') {
        registerViolation(
          'BLUR',
          'Exited fullscreen proctoring mode',
          15,
          'SECURITY VIOLATION: Fullscreen mode is mandatory during an active interview.'
        );
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isCopyPaste = (e.ctrlKey || e.metaKey) && (key === 'c' || key === 'v');
      const isDevTools =
        e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && key === 'i');
      const isAltTab = e.altKey && key === 'tab';

      if (isCopyPaste || isDevTools || isAltTab) {
        e.preventDefault();
        registerViolation('SHORTCUT', 'Restricted keyboard shortcut blocked', 10);
        toast.error('Restricted action blocked by Proctoring Engine');
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [callStatus, registerViolation]);

  useEffect(() => {
    if (!isCameraOn || interviewMode === 'voice') return;

    const interval = setInterval(async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = 128;
      const height = 96;
      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(video, 0, 0, width, height);
      const frame = ctx.getImageData(0, 0, width, height).data;

      let nativeFaceCount: number | null = null;
      const WinFaceDetector = (
        window as unknown as {
          FaceDetector?: new () => {
            detect: (el: HTMLVideoElement) => Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
          };
        }
      ).FaceDetector;

      if (WinFaceDetector) {
        try {
          const detector = new WinFaceDetector();
          const faces = await detector.detect(video);
          nativeFaceCount = faces.length;
        } catch {
          nativeFaceCount = null;
        }
      }

      let totalLum = 0;
      let skinPixels = 0;
      let centerSkinPixels = 0;
      let weightedX = 0;
      let weightedY = 0;
      let leftHalfSkin = 0;
      let rightHalfSkin = 0;
      let upperEyeZoneDarkPixels = 0;
      let upperEyeZoneTotal = 0;

      const columnSkinCounts = new Array<number>(width).fill(0);

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          const r = frame[idx];
          const g = frame[idx + 1];
          const b = frame[idx + 2];

          const Y = 0.299 * r + 0.587 * g + 0.114 * b;
          const Cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
          const Cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

          totalLum += Y;

          const isYCbCrSkin =
            Y > 40 &&
            Cb >= 77 &&
            Cb <= 135 &&
            Cr >= 133 &&
            Cr <= 178 &&
            Math.max(r, g, b) - Math.min(r, g, b) > 12;

          if (isYCbCrSkin) {
            skinPixels++;
            weightedX += x;
            weightedY += y;
            if (y >= height * 0.12 && y <= height * 0.85) {
              columnSkinCounts[x]++;
            }

            if (
              x >= width * 0.22 &&
              x <= width * 0.78 &&
              y >= height * 0.12 &&
              y <= height * 0.86
            ) {
              centerSkinPixels++;
              if (x < width * 0.5) leftHalfSkin++;
              else rightHalfSkin++;

              if (y >= height * 0.24 && y <= height * 0.48) {
                upperEyeZoneTotal++;
                if (Y < 85) upperEyeZoneDarkPixels++;
              }
            }
          }
        }
      }

      const totalPixels = width * height;
      const avgLum = totalLum / totalPixels;
      const centerAreaPixels = width * 0.56 * (height * 0.74);
      const centerFaceRatio = centerSkinPixels / centerAreaPixels;

      const lightingStatus: VideoBehaviorMetrics['lightingStatus'] =
        avgLum < 38 ? 'Low Light' : avgLum > 225 ? 'Overexposed' : 'Optimal';

      let skinClusters = 0;
      let inCluster = false;
      let gapWidth = 0;
      for (let x = 8; x < width - 8; x++) {
        if (columnSkinCounts[x] >= 7) {
          if (!inCluster && (skinClusters === 0 || gapWidth >= 14)) {
            skinClusters++;
          }
          inCluster = true;
          gapWidth = 0;
        } else if (inCluster) {
          gapWidth++;
          if (gapWidth >= 14) {
            inCluster = false;
          }
        }
      }

      const isMultiPerson =
        (nativeFaceCount !== null && nativeFaceCount > 1) ||
        (skinClusters >= 2 && skinPixels > totalPixels * 0.14);
      setMultipleFacesDetected(isMultiPerson);

      if (isMultiPerson) {
        multiFaceStreakRef.current += 1;
        setGazeStatusText('Multiple Faces Detected');
        if (callStatus === 'ACTIVE' && multiFaceStreakRef.current === 3) {
          registerViolation(
            'CAMERA_OUT',
            'Multiple persons or secondary face detected in camera frame',
            20,
            'PROCTORING VIOLATION: Multiple faces detected in the camera feed. Only the candidate is permitted in the room.'
          );
          multiFaceStreakRef.current = 0;
        }
        return;
      } else {
        multiFaceStreakRef.current = 0;
      }

      const facePresent =
        (nativeFaceCount === null || nativeFaceCount === 1) &&
        centerFaceRatio >= 0.055 &&
        avgLum >= 28;
      setIsFaceInFrame(facePresent);

      if (!facePresent) {
        outOfFrameStreakRef.current += 1;
        setIsLookingAtScreen(false);
        setGazeStatusText(avgLum < 28 ? 'Camera Obstructed / Dark' : 'Out of Frame');

        setVideoMetrics((prev) => {
          const updated: VideoBehaviorMetrics = {
            eyeContactScore: 0,
            postureScore: 0,
            lightingStatus,
            faceCenteredPercent: 0,
            overallBodyLanguageScore: Math.max(0, prev.overallBodyLanguageScore - 15),
            behaviorFeedback:
              'Candidate moved out of the camera frame or camera was obstructed. Keep your face centered throughout the interview.',
          };
          syncSessionToStorage(updated, language, proctoring, transcriptEval);
          return updated;
        });

        if (callStatus === 'ACTIVE' && outOfFrameStreakRef.current === 4) {
          registerViolation(
            'CAMERA_OUT',
            'Candidate left the camera frame or covered webcam',
            15,
            'PROCTORING ALERT: Your face is not visible in the camera frame. Please stay centered in front of the webcam.'
          );
          outOfFrameStreakRef.current = 0;
        }
        return;
      }

      outOfFrameStreakRef.current = 0;

      const normX = skinPixels > 0 ? weightedX / skinPixels / width : 0.5;
      const normY = skinPixels > 0 ? weightedY / skinPixels / height : 0.5;

      const horizontalOffset = Math.abs(normX - 0.5);
      const verticalOffset = Math.abs(normY - 0.5);

      const symmetryRatio =
        Math.min(leftHalfSkin, rightHalfSkin) /
        Math.max(1, Math.max(leftHalfSkin, rightHalfSkin));

      const eyeContrastRatio =
        upperEyeZoneTotal > 0 ? upperEyeZoneDarkPixels / upperEyeZoneTotal : 0.1;

      const isHeadTurnedSideways = symmetryRatio < 0.46 || horizontalOffset > 0.12;
      const isLookingDownOrUp = verticalOffset > 0.14 || normY > 0.62 || eyeContrastRatio < 0.02;

      const lookingDirectly = !isHeadTurnedSideways && !isLookingDownOrUp;
      setIsLookingAtScreen(lookingDirectly);

      if (!lookingDirectly) {
        gazeAwayStreakRef.current += 1;
        setGazeStatusText(
          isHeadTurnedSideways ? 'Looking Sideways' : 'Looking Down / Away'
        );

        if (callStatus === 'ACTIVE' && gazeAwayStreakRef.current === 5) {
          registerViolation(
            'CAMERA_OUT',
            isHeadTurnedSideways
              ? 'Sustained sideways head turn / looking away from screen'
              : 'Sustained downward gaze detected during active question',
            10
          );
          toast.error('Proctoring Warning: Maintain direct eye contact with the screen');
          gazeAwayStreakRef.current = 0;
        }
      } else {
        gazeAwayStreakRef.current = 0;
        setGazeStatusText('Direct Eye Contact Verified');
      }

      const rawCentering = Math.max(
        0,
        Math.min(100, Math.round(100 - (horizontalOffset * 260 + verticalOffset * 220)))
      );
      const rawEyeContact = lookingDirectly
        ? Math.min(98, Math.round(rawCentering * 0.6 + symmetryRatio * 40))
        : Math.max(12, Math.round(symmetryRatio * 45 - horizontalOffset * 130));
      const rawPosture =
        horizontalOffset < 0.1 && verticalOffset < 0.12
          ? 93
          : Math.max(28, Math.round(rawCentering * 0.85));

      const overallBody = Math.round((rawEyeContact + rawPosture + rawCentering) / 3);

      const updatedMetrics: VideoBehaviorMetrics = {
        eyeContactScore: rawEyeContact,
        postureScore: rawPosture,
        lightingStatus,
        faceCenteredPercent: rawCentering,
        overallBodyLanguageScore: overallBody,
        behaviorFeedback:
          rawEyeContact < 65
            ? `Eye contact dropped to ${rawEyeContact}% due to looking away from the screen. Keep your gaze centered.`
            : `Strong visual engagement with ${rawEyeContact}% direct eye contact and ${rawPosture}% frame stability.`,
      };

      setVideoMetrics(updatedMetrics);
      syncSessionToStorage(updatedMetrics, language, proctoring, transcriptEval);
    }, 450);

    return () => clearInterval(interval);
  }, [
    callStatus,
    interviewMode,
    isCameraOn,
    language,
    proctoring,
    registerViolation,
    syncSessionToStorage,
    transcriptEval,
  ]);

  const enableCameraStream = async (): Promise<boolean> => {
    if (isCameraOn && streamRef.current) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      streamRef.current = stream;
      setIsCameraOn(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      return true;
    } catch {
      toast.error('Camera permission is required for Video & Voice interview mode');
      return false;
    }
  };

  const toggleCamera = async () => {
    if (isCameraOn) {
      if (callStatus === 'ACTIVE' && interviewMode === 'video') {
        toast.error('Camera cannot be turned off during a live Video interview');
        return;
      }
      stopCameraStream();
    } else {
      setInterviewMode('video');
      await enableCameraStream();
    }
  };

  useEffect(() => {
    if (isCameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [isCameraOn]);

  if (!user) return null;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleToggleTopic = (topic: string) => {
    const currentList = customTopics
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (currentList.includes(topic)) {
      setCustomTopics(currentList.filter((t) => t !== topic).join(', '));
    } else {
      setCustomTopics([...currentList, topic].join(', '));
    }
  };

  const handleModeChange = (nextMode: InterviewMode) => {
    setInterviewMode(nextMode);
    if (nextMode === 'voice' && isCameraOn) {
      stopCameraStream();
    }
  };

  const handleStartCall = async () => {
    if (interviewMode === 'video') {
      const camReady = await enableCameraStream();
      if (!camReady) return;
    } else {
      stopCameraStream();
    }

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore if blocked
    }

    setRemainingSeconds(TOTAL_INTERVIEW_SECONDS);
    setTranscriptEval(null);
    setActiveLockWarning(null);

    const freshProctoring: ProctoringMetrics = {
      tabSwitchCount: 0,
      windowBlurCount: 0,
      cameraOutCount: 0,
      proctoringScore: 100,
      alerts: [],
    };
    setProctoring(freshProctoring);
    syncSessionToStorage(videoMetrics, language, freshProctoring, null);
    startInterview({ role, difficulty, language, customTopics, voiceGender });
  };

  const handleStopCall = async () => {
    stopInterview();
    stopCameraStream();

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    syncSessionToStorage(videoMetrics, language, proctoring, transcriptEval);
    if (transcripts.length > 0) {
      await runTranscriptEvaluation();
    }
  };

  const handleResumeFromLock = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore
    }
    setActiveLockWarning(null);
  };

  const handleSendTextReply = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!textInput.trim()) return;
    sendUserTextMessage(textInput);
    setTextInput('');
  };

  const totalViolations =
    proctoring.tabSwitchCount + proctoring.windowBlurCount + proctoring.cameraOutCount;

  return (
    <div className="relative w-full max-w-5xl mx-auto space-y-6 select-none">
      <canvas ref={canvasRef} className="hidden" />

      {activeLockWarning && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center backdrop-blur-md">
          <div className="max-w-md space-y-4 rounded-2xl border-2 border-red-500 bg-slate-900 p-8 shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20 text-red-400">
              <Lock className="h-8 w-8 animate-bounce" />
            </div>
            <h3 className="text-lg font-bold text-white">Proctoring Security Lock</h3>
            <p className="text-xs leading-relaxed text-red-300">{activeLockWarning}</p>
            <p className="font-mono text-xs text-slate-400">
              Violations Recorded:{' '}
              <strong className="text-red-400">
                {totalViolations} / {MAX_ALLOWED_VIOLATIONS}
              </strong>
            </p>
            <button
              type="button"
              onClick={handleResumeFromLock}
              className="mt-2 inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-red-500"
            >
              <Maximize2 className="h-4 w-4" /> Return to Fullscreen Interview
            </button>
          </div>
        </div>
      )}

      <div className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">Skill-Forge AI Interview Studio</h2>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
            <button
              type="button"
              disabled={callStatus === 'ACTIVE'}
              onClick={() => handleModeChange('video')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                interviewMode === 'video'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              } disabled:opacity-50`}
            >
              <Video className="h-3.5 w-3.5" /> Video & Voice Interview
            </button>
            <button
              type="button"
              disabled={callStatus === 'ACTIVE'}
              onClick={() => handleModeChange('voice')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                interviewMode === 'voice'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              } disabled:opacity-50`}
            >
              <Headphones className="h-3.5 w-3.5" /> Voice Only Interview
            </button>
          </div>
        </div>

        <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-400">
              <Briefcase className="h-3 w-3 text-indigo-400" /> Target Role
            </label>
            <select
              value={role}
              disabled={callStatus === 'ACTIVE'}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:outline-none disabled:opacity-50"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-400">
              <Gauge className="h-3 w-3 text-amber-400" /> Difficulty Level
            </label>
            <select
              value={difficulty}
              disabled={callStatus === 'ACTIVE'}
              onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:outline-none disabled:opacity-50"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-400">
              <Globe className="h-3 w-3 text-emerald-400" /> Interview Language
            </label>
            <select
              value={language}
              disabled={callStatus === 'ACTIVE'}
              onChange={(e) => setLanguage(e.target.value as InterviewLanguage)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-indigo-200 focus:outline-none disabled:opacity-50"
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-400">
              <Volume2 className="h-3 w-3 text-purple-400" /> Interviewer Voice
            </label>
            <select
              value={voiceGender}
              disabled={callStatus === 'ACTIVE'}
              onChange={(e) => setVoiceGender(e.target.value as InterviewerVoice)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:outline-none disabled:opacity-50"
            >
              <option value="male">Male Voice</option>
              <option value="female">Female Voice</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
              <BookOpen className="h-3.5 w-3.5 text-indigo-400" /> Custom Subjects & Topics
            </label>
            <span className="text-[11px] text-slate-500">
              Select topics below or enter custom subjects
            </span>
          </div>

          <input
            type="text"
            value={customTopics}
            disabled={callStatus === 'ACTIVE'}
            onChange={(e) => setCustomTopics(e.target.value)}
            placeholder="Select tags below or enter custom subjects (e.g., Operating Systems, DBMS, System Design)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
          />

          <div className="flex flex-wrap gap-1.5">
            {QUICK_TOPICS.map((item) => {
              const selectedList = customTopics
                .split(',')
                .map((t) => t.trim().toLowerCase())
                .filter(Boolean);
              const isSelected = selectedList.includes(item.toLowerCase());
              return (
                <button
                  key={item}
                  type="button"
                  disabled={callStatus === 'ACTIVE'}
                  onClick={() => handleToggleTopic(item)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow'
                      : 'border border-slate-700 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  } disabled:opacity-50`}
                >
                  {isSelected ? `✓ ${item}` : `+ ${item}`}
                </button>
              );
            })}
          </div>
        </div>

        {proctoring.alerts.length > 0 && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-red-400">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" /> Strict Proctoring Alert ({totalViolations}/
                {MAX_ALLOWED_VIOLATIONS} Violations)
              </span>
              <span>Integrity: {proctoring.proctoringScore}%</span>
            </div>
            <p className="text-[11px] text-red-200">{proctoring.alerts[0]}</p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div
            className={`flex h-60 flex-col items-center justify-center rounded-xl border p-4 transition ${
              isSpeaking
                ? 'border-indigo-500 bg-indigo-950/25 shadow-lg shadow-indigo-500/10'
                : 'border-slate-800 bg-slate-950/60'
            }`}
          >
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30">
              {isSpeaking && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-2xl bg-indigo-400 opacity-30" />
              )}
              <Sparkles className="h-8 w-8" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-white">
              Skill-Forge AI Interviewer
            </h3>
            <p className="mt-0.5 text-center text-[11px] text-slate-400">
              {isSpeaking
                ? 'Speaking...'
                : callStatus === 'ACTIVE'
                ? 'Listening to your response...'
                : `${role} • ${difficulty}`}
            </p>
          </div>

          <div
            className={`relative flex h-60 flex-col items-center justify-center overflow-hidden rounded-xl border-2 p-4 transition ${
              interviewMode === 'video' &&
              isCameraOn &&
              (!isFaceInFrame || !isLookingAtScreen || multipleFacesDetected)
                ? 'border-red-500 bg-red-950/20'
                : 'border-slate-800 bg-slate-950/60'
            }`}
          >
            {interviewMode === 'voice' ? (
              <div className="flex flex-col items-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
                  <Headphones className="h-8 w-8" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-white">
                  {user.displayName || user.email?.split('@')[0] || 'Candidate'}
                </h3>
                <span className="mt-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-0.5 text-[11px] text-indigo-300">
                  Voice-Only Mode Active • Camera Off
                </span>
                <p className="mt-2 max-w-xs text-[11px] text-slate-400">
                  Tab-switch and window-focus proctoring remain active during the audio session.
                </p>
              </div>
            ) : isCameraOn ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 h-full w-full object-cover"
                />

                <div
                  className={`pointer-events-none z-10 h-36 w-36 rounded-2xl border-2 border-dashed transition ${
                    !isFaceInFrame || multipleFacesDetected
                      ? 'border-red-500 bg-red-500/10'
                      : !isLookingAtScreen
                      ? 'border-amber-400'
                      : 'border-indigo-400/60'
                  }`}
                />

                {multipleFacesDetected && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-red-950/85 p-4 text-center">
                    <Users className="h-7 w-7 text-red-300 mb-1" />
                    <p className="text-xs font-bold uppercase tracking-wider text-red-200">
                      MULTIPLE FACES DETECTED — Only Candidate Permitted
                    </p>
                  </div>
                )}

                {!multipleFacesDetected && !isFaceInFrame && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center bg-red-950/80 p-4 text-center">
                    <p className="text-xs font-bold uppercase tracking-wider text-red-200">
                      OUT OF FRAME — Position Your Face in the Center Box
                    </p>
                  </div>
                )}

                {!multipleFacesDetected && isFaceInFrame && !isLookingAtScreen && (
                  <div className="absolute top-10 z-20 rounded-md bg-amber-500/95 px-2.5 py-1 text-[10px] font-bold text-slate-950 shadow">
                    GAZE WARNING: {gazeStatusText} — Look Directly at Screen
                  </div>
                )}

                <div className="absolute inset-x-2 top-2 z-20 flex flex-wrap items-center justify-between gap-1">
                  <span
                    className={`flex items-center gap-1 rounded-md bg-slate-950/85 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${
                      videoMetrics.eyeContactScore >= 70
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    <Eye className="h-3 w-3" /> Eye Contact: {videoMetrics.eyeContactScore}%
                  </span>
                  <span
                    className={`flex items-center gap-1 rounded-md bg-slate-950/85 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${
                      videoMetrics.postureScore >= 70
                        ? 'text-indigo-300'
                        : 'text-red-400'
                    }`}
                  >
                    <ScanFace className="h-3 w-3" /> Posture: {videoMetrics.postureScore}%
                  </span>
                </div>

                <div className="absolute inset-x-2 bottom-2 z-20 flex items-center justify-between">
                  <span className="rounded-md bg-slate-950/85 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                    {gazeStatusText}
                  </span>
                  <span
                    className={`flex items-center gap-1 rounded-md bg-slate-950/85 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${
                      videoMetrics.lightingStatus === 'Optimal'
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    <Sun className="h-3 w-3" /> {videoMetrics.lightingStatus}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-indigo-400">
                  <User className="h-8 w-8" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-white">
                  {user.displayName || user.email?.split('@')[0] || 'Candidate'}
                </h3>
                <p className="mt-1 text-center text-[11px] text-slate-400">
                  Camera is off • Automatically turns on when Video Interview starts
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {interviewMode === 'video' && (
            <button
              type="button"
              onClick={toggleCamera}
              className={`flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                isCameraOn
                  ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300'
                  : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {isCameraOn ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
              {isCameraOn ? 'Turn Off Camera' : 'Test Camera'}
            </button>
          )}

          {callStatus !== 'ACTIVE' ? (
            <button
              type="button"
              onClick={handleStartCall}
              disabled={callStatus === 'CONNECTING'}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50"
            >
              {callStatus === 'CONNECTING' ? 'Connecting...' : 'Start Interview'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleMute}
                className={`flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                  isMuted
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                    : 'border-slate-700 bg-slate-800 text-white hover:bg-slate-700'
                }`}
              >
                {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isMuted ? 'Unmute Mic' : 'Mute Mic'}
              </button>

              <button
                type="button"
                onClick={handleStopCall}
                className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-500"
              >
                End & Evaluate Interview
              </button>
            </>
          )}

          {callStatus !== 'ACTIVE' && transcripts.length > 0 && (
            <button
              type="button"
              onClick={runTranscriptEvaluation}
              disabled={isEvaluatingTranscript}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50"
            >
              {isEvaluatingTranscript ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Evaluating Responses...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Analyze Interview Transcript
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                remainingSeconds < 180
                  ? 'border-red-500/40 bg-red-500/10 text-red-400 animate-pulse'
                  : 'border-slate-800 bg-slate-900 text-amber-400'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs">
              <span className="text-slate-400">Question:</span>
              <span className="font-bold text-indigo-400">#{Math.max(1, questionCount)}</span>
            </div>

            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                proctoring.proctoringScore >= 85
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                  : 'border-red-500/40 bg-red-500/10 text-red-400'
              }`}
            >
              {proctoring.proctoringScore >= 85 ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              <span className="font-bold">{proctoring.proctoringScore}% Integrity</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs">
              <Activity className="h-3.5 w-3.5 text-indigo-400" />
              <span className="font-bold text-slate-200">{metrics.confidenceScore}%</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={callStatus !== 'ACTIVE'}
              onClick={() => sendQuickAction('REPEAT')}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5 text-indigo-400" /> Repeat Question
            </button>
            <button
              type="button"
              disabled={callStatus !== 'ACTIVE'}
              onClick={() => sendQuickAction('HINT')}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
            >
              <HelpCircle className="h-3.5 w-3.5 text-amber-400" /> Ask Hint
            </button>
            <button
              type="button"
              disabled={callStatus !== 'ACTIVE'}
              onClick={() => sendQuickAction('NEXT')}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40"
            >
              <SkipForward className="h-3.5 w-3.5 text-emerald-400" /> Next Question
            </button>

            <button
              type="button"
              onClick={() => setShowTranscript((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              {showTranscript ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-slate-400" /> Hide Transcript
                </>
              ) : (
                <>
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-400" /> Show Transcript
                </>
              )}
            </button>
          </div>
        </div>

        {showTranscript && (
          <div className="h-44 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-2.5">
            {transcripts.length === 0 ? (
              <p className="text-center text-xs text-slate-500 pt-14">
                Click Start Interview to begin your live session.
              </p>
            ) : (
              transcripts.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    item.role === 'assistant' ? 'items-start' : 'items-end'
                  }`}
                >
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 mb-0.5">
                    {item.role === 'assistant' ? 'Skill-Forge Interviewer' : 'You'}
                  </span>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-1.5 text-xs ${
                      item.role === 'assistant'
                        ? 'border border-slate-800 bg-slate-900 text-slate-100'
                        : 'bg-indigo-600 text-white'
                    }`}
                  >
                    {item.text}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        <form
          onSubmit={handleSendTextReply}
          className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
              <Code2 className="h-4 w-4 text-indigo-400" />
              Answer & Code Submission Box
            </label>
            <span className="text-[11px] text-slate-500">
              Press <strong className="text-slate-300">Ctrl + Enter</strong> to submit
            </span>
          </div>

          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSendTextReply();
              }
            }}
            rows={showTranscript ? 3 : 7}
            placeholder="Type your response, SQL query, or code solution here and click Submit Response..."
            className="w-full resize-y rounded-xl border border-slate-700 bg-slate-900 p-3 font-mono text-xs leading-relaxed text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none transition-all"
          />

          <div className="flex items-center justify-end gap-2">
            {textInput.trim().length > 0 && (
              <button
                type="button"
                onClick={() => setTextInput('')}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-400 hover:text-white"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-xs font-semibold text-white hover:from-indigo-500 hover:to-purple-500"
            >
              <Send className="h-3.5 w-3.5" /> Submit Response
            </button>
          </div>
        </form>

        {(isEvaluatingTranscript || transcriptEval) && (
          <div className="mt-4 space-y-4 rounded-2xl border border-indigo-500/30 bg-slate-950/90 p-5">
            {isEvaluatingTranscript ? (
              <div className="flex items-center justify-center gap-3 py-6 text-xs text-indigo-300">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                <span>
                  Analyzing interview transcript, technical accuracy, and communication clarity...
                </span>
              </div>
            ) : (
              transcriptEval && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-indigo-400" />
                      <h3 className="text-sm font-bold text-white">
                        Skill-Forge Interview Evaluation Report
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 font-semibold text-indigo-300">
                        Technical: {transcriptEval.technicalScore}%
                      </span>
                      <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-300">
                        Communication: {transcriptEval.communicationScore}%
                      </span>
                      <span className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 font-bold text-purple-300">
                        Overall: {transcriptEval.overallScore}%
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-200">
                    {transcriptEval.detailedFeedback}
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" /> Key Strengths
                      </p>
                      <ul className="mt-2 space-y-1 text-xs text-slate-300">
                        {transcriptEval.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                        <AlertTriangle className="h-4 w-4" /> Areas for Improvement
                      </p>
                      <ul className="mt-2 space-y-1 text-xs text-slate-300">
                        {transcriptEval.weaknesses.map((w, i) => (
                          <li key={i}>• {w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {transcriptEval.questionWiseReview.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                        Question-by-Question Breakdown
                      </p>
                      {transcriptEval.questionWiseReview.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-1.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-white">
                              Q{idx + 1}: {item.question}
                            </p>
                            <span className="shrink-0 rounded bg-indigo-500/20 px-2 py-0.5 font-mono font-bold text-indigo-300">
                              {item.accuracyScore}%
                            </span>
                          </div>
                          <p className="text-slate-300">
                            <strong className="text-slate-400">Your Answer:</strong>{' '}
                            {item.userAnswerSummary}
                          </p>
                          <p className="text-amber-300">
                            <strong>Recommendation:</strong> {item.improvementTip}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
};