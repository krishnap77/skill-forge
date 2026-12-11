import { useEffect, useRef, useState, useCallback } from 'react';
import Vapi from '@vapi-ai/web';
import { ParsedResumeData } from '@/types/auth';
import {
  CallStatus,
  TranscriptEntry,
  ConfidenceMetrics,
  InterviewLanguage,
  InterviewerVoice,
} from '@/types/interview';
import toast from 'react-hot-toast';

export interface InterviewSetupConfig {
  role: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  language: InterviewLanguage;
  customTopics: string;
  voiceGender: InterviewerVoice;
}

const ROLE_QUESTION_GUIDES: Record<string, string> = {
  'Full-Stack Engineer':
    'Focus on React rendering lifecycle, Next.js SSR/CSR, REST API design, JWT authentication, database indexing, state management, and full-stack scalability.',
  'Frontend Engineer':
    'Focus strictly on DOM manipulation, React Hooks (useMemo, useCallback, useEffect), Virtual DOM, Hydration, Core Web Vitals, CSS layout, TypeScript generics, and state management.',
  'Backend Engineer':
    'Focus strictly on Node.js Event Loop, streams, concurrency, REST vs GraphQL, caching with Redis, SQL vs NoSQL database sharding, message queues, and rate limiting.',
  'DSA & Problem Solving Specialist':
    'Focus strictly on Arrays, Hash Maps, Two Pointers, Sliding Window, Trees, Graphs, Dynamic Programming, Recursion, and Time/Space Complexity optimization.',
  'AI / Machine Learning Engineer':
    'Focus strictly on Supervised vs Unsupervised learning, Overfitting/Regularization, Transformers, LLMs, RAG pipelines, Vector Databases, and model evaluation metrics (Precision, Recall, F1).',
  'Data Scientist & Data Analyst':
    'Focus strictly on SQL window functions, joins, Python (Pandas/NumPy), A/B testing, probability, hypothesis testing, data cleaning, and feature engineering.',
  'DevOps & Cloud Engineer':
    'Focus strictly on Docker containers, Kubernetes pods, CI/CD pipelines, Linux networking, AWS (EC2, S3, Lambda, VPC), Infrastructure as Code, and monitoring.',
  'Mobile App Developer':
    'Focus strictly on mobile app lifecycle, native bridge/channels, state management, offline storage, frame rate optimization (60fps), memory leaks, and push notifications.',
  'Cybersecurity Engineer':
    'Focus strictly on OWASP Top 10 (XSS, SQLi, CSRF), encryption (AES, RSA, TLS/SSL handshake), OAuth2/JWT security, firewalls, DDoS mitigation, and penetration testing.',
  'Core CS Fundamentals':
    'Focus strictly on Operating Systems (deadlocks, paging, scheduling), DBMS (ACID, normalization, indexing, transactions), Computer Networks (TCP/IP, HTTP/HTTPS, DNS), and OOP pillars.',
  'Java Enterprise Developer':
    'Focus strictly on JVM internals, Garbage Collection, Multithreading, Java Collections, Spring Boot Dependency Injection, Hibernate/JPA, and REST controllers.',
  'Python Backend Developer':
    'Focus strictly on Python GIL, decorators, generators, async/await in FastAPI, Django ORM optimization, middleware, and Pydantic validation.',
};

export const useVapiAgent = (parsedResume?: ParsedResumeData) => {
  const vapiRef = useRef<Vapi | null>(null);
  const [callStatus, setCallStatus] = useState<CallStatus>('INACTIVE');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(0);
  const lastAssistantSpeechEndRef = useRef<number | null>(null);

  const [metrics, setMetrics] = useState<ConfidenceMetrics>({
    responseLatencyMs: [],
    interruptionCount: 0,
    totalTurns: 0,
    confidenceScore: 85,
  });

  useEffect(() => {
    const publicKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY;
    if (!publicKey || publicKey === 'your_vapi_public_key') {
      console.warn('Vapi Public Key is missing in .env.local');
      return;
    }

    const vapi = new Vapi(publicKey);
    vapiRef.current = vapi;

    vapi.on('call-start', () => {
      setCallStatus('ACTIVE');
      setQuestionCount(1);
      toast.success('Skill-Forge Interviewer connected');
    });

    vapi.on('call-end', () => {
      setCallStatus('FINISHED');
      setIsSpeaking(false);
      setVolumeLevel(0);
    });

    vapi.on('speech-start', () => {
      setIsSpeaking(true);
    });

    vapi.on('speech-end', () => {
      setIsSpeaking(false);
      lastAssistantSpeechEndRef.current = Date.now();
    });

    vapi.on('volume-level', (level: number) => {
      setVolumeLevel(level);
    });

    vapi.on('message', (message: Record<string, unknown>) => {
      if (message.type === 'transcript' && message.transcriptType === 'final') {
        const role = message.role === 'assistant' ? 'assistant' : 'user';
        const text = String(message.transcript || '');

        setTranscripts((prev) => [
          ...prev,
          { role, text, timestamp: Date.now() },
        ]);

        if (role === 'assistant' && text.includes('?')) {
          setQuestionCount((prev) => prev + 1);
        }

        if (role === 'user') {
          setMetrics((prev) => {
            const now = Date.now();
            const latency = lastAssistantSpeechEndRef.current
              ? Math.max(300, now - lastAssistantSpeechEndRef.current)
              : 1200;

            const updatedLatencies = [...prev.responseLatencyMs, latency];
            const avgLatency =
              updatedLatencies.reduce((a, b) => a + b, 0) / updatedLatencies.length;

            const latencyPenalty = Math.min(25, Math.max(0, (avgLatency - 1500) / 200));
            const calculatedScore = Math.round(Math.max(50, 95 - latencyPenalty));

            return {
              ...prev,
              responseLatencyMs: updatedLatencies,
              totalTurns: prev.totalTurns + 1,
              confidenceScore: calculatedScore,
            };
          });
        }
      }
    });

    vapi.on('error', (err: unknown) => {
      console.error('Vapi Error:', err);
      setCallStatus('INACTIVE');
      toast.error('Voice connection interrupted. Please verify your microphone and Vapi key.');
    });

    return () => {
      vapi.stop();
    };
  }, []);

  const startInterview = useCallback(
    async (config?: InterviewSetupConfig) => {
      if (!vapiRef.current) {
        toast.error('Please configure NEXT_PUBLIC_VAPI_PUBLIC_KEY in .env.local');
        return;
      }

      const targetRole = config?.role || 'Full-Stack Engineer';
      const targetDifficulty = config?.difficulty || 'Medium';
      const targetLanguage: InterviewLanguage = config?.language || 'English';
      const customTopics = config?.customTopics?.trim() || '';
      const voiceGender: InterviewerVoice = config?.voiceGender || 'male';

      setCallStatus('CONNECTING');
      setTranscripts([]);
      setQuestionCount(0);

      const skillsList =
        parsedResume?.skills?.join(', ') ||
        'Data Structures, Algorithms, Full-Stack Web Development';
      const projectsList =
        parsedResume?.projects
          ?.map((p) => `${p.name} (${p.techStack.join(', ')})`)
          .join('; ') || 'Software Engineering Projects';

      const roleCurriculum =
        ROLE_QUESTION_GUIDES[targetRole] ||
        `Focus strictly on core technical concepts, architecture, and problem-solving required for a ${targetRole}.`;

      const languageInstruction =
        targetLanguage === 'English'
          ? 'Conduct the entire interview strictly in clear, professional English.'
          : targetLanguage === 'Hindi'
          ? 'Conduct the interview in natural conversational Hindi.'
          : 'Conduct the interview in natural Hinglish.';

      const topicFocusText = customTopics
        ? `PRIORITY CUSTOM TOPICS SELECTED BY CANDIDATE: ${customTopics}. You MUST ask dedicated technical questions covering these exact custom topics alongside the role curriculum.`
        : '';

      const greetingMessage =
        targetLanguage === 'English'
          ? `Hello! Welcome to your Skill-Forge ${targetRole} technical assessment. ${
              customTopics ? `Today we will also evaluate your depth in ${customTopics}. ` : ''
            }Let's begin with our first question—could you briefly introduce your technical background and walk me through the architecture of your primary project?`
          : targetLanguage === 'Hindi'
          ? `Namaste! Skill-Forge ke ${targetRole} technical interview mein aapka swagat hai. Chaliye pehle sawal se shuru karte hain—apne technical skills aur mukhya project ke baare mein batayein?`
          : `Namaste! Welcome to your Skill-Forge ${targetRole} technical interview. Chaliye first question se shuru karte hain—apne main project aur core tech stack ke baare mein batayein?`;

      const systemPrompt = `You are Skill-Forge Interviewer, a Senior Principal Engineer conducting a ${targetDifficulty}-level technical interview strictly tailored for the role: "${targetRole}".
${languageInstruction}

ROLE-SPECIFIC CURRICULUM (CRITICAL):
${roleCurriculum}
${topicFocusText}

Candidate Resume Context:
- Skills: ${skillsList}
- Projects: ${projectsList}

Strict Interview Rules:
1. Keep every response concise (2-3 sentences max) suitable for a live voice interview.
2. Ask ONE clear technical question at a time strictly aligned with "${targetRole}"${
        customTopics ? ` and "${customTopics}"` : ''
      }.
3. If you ask a coding, DSA, SQL, or implementation question, inform the candidate they can either explain the logic verbally or submit their code directly in the Answer & Code Submission Box.
4. Whenever the candidate submits code or a written answer via the submission box, immediately analyze its correctness, time/space complexity, and edge cases, and respond verbally in ${targetLanguage}.`;

      const selectedVoiceId =
        voiceGender === 'female' ? '21m00Tcm4TlvDq8ikWAM' : 'pNInz6obpgDQGcFmaJgB';

      try {
        await vapiRef.current.start({
          name: 'Skill-Forge Technical Interviewer',
          firstMessage: greetingMessage,
          transcriber: {
            provider: 'deepgram',
            model: 'nova-2',
            language: targetLanguage === 'Hindi' ? 'hi' : 'en-IN',
          },
          model: {
            provider: 'openai',
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: systemPrompt,
              },
            ],
          },
          voice: {
            provider: '11labs',
            voiceId: selectedVoiceId,
          },
        });
      } catch (err) {
        console.error('Failed to start Vapi call:', err);
        setCallStatus('INACTIVE');
        toast.error('Failed to start voice session');
      }
    },
    [parsedResume]
  );

  const sendQuickAction = useCallback(
    (actionType: 'REPEAT' | 'HINT' | 'NEXT') => {
      if (!vapiRef.current || callStatus !== 'ACTIVE') {
        toast.error('Please start the interview first');
        return;
      }

      const actionMap = {
        REPEAT: {
          label: 'Could you please repeat and clarify the current question?',
          instruction:
            'The candidate clicked "Repeat Question". Kindly repeat and rephrase your last question clearly.',
        },
        HINT: {
          label: 'Could you provide a brief technical hint for this question?',
          instruction:
            'The candidate clicked "Ask Hint". Give them a concise, helpful hint without revealing the full solution.',
        },
        NEXT: {
          label: 'Let us proceed to the next technical question.',
          instruction:
            'The candidate clicked "Next Question". Move immediately to a new technical question aligned with their target role and custom topics.',
        },
      };

      const chosen = actionMap[actionType];

      setTranscripts((prev) => [
        ...prev,
        { role: 'user', text: chosen.label, timestamp: Date.now(), isTextFallback: true },
      ]);

      vapiRef.current.send({
        type: 'add-message',
        message: {
          role: 'user',
          content: `${chosen.label} [System Note: ${chosen.instruction}]`,
        },
      });

      if (actionType === 'NEXT') {
        setQuestionCount((prev) => prev + 1);
      }

      toast.success(
        actionType === 'REPEAT'
          ? 'Requested question repetition'
          : actionType === 'HINT'
          ? 'Requested a hint'
          : 'Proceeding to next question'
      );
    },
    [callStatus]
  );

  const sendUserTextMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const looksLikeCode =
        /[{};()=>]|def\s+|function\s+|class\s+|#include|SELECT\s+|for\s*\(|while\s*\(|if\s*\(/i.test(
          trimmed
        ) || trimmed.includes('\n');

      setTranscripts((prev) => [
        ...prev,
        { role: 'user', text: trimmed, timestamp: Date.now(), isTextFallback: true },
      ]);

      if (vapiRef.current && callStatus === 'ACTIVE') {
        vapiRef.current.send({
          type: 'add-message',
          message: {
            role: 'user',
            content: looksLikeCode
              ? `Here is my code / technical solution:\n${trimmed}\n[System Note: Evaluate this solution for correctness, time complexity, and edge cases, then provide concise spoken feedback and a follow-up question.]`
              : trimmed,
          },
        });
        toast.success(
          looksLikeCode
            ? 'Code submitted for live evaluation'
            : 'Response sent to Interviewer'
        );
      } else {
        toast.success('Response recorded in transcript');
      }
    },
    [callStatus]
  );

  const stopInterview = useCallback(() => {
    vapiRef.current?.stop();
    setCallStatus('FINISHED');
    toast.success('Interview session completed');
  }, []);

  const toggleMute = useCallback(() => {
    if (!vapiRef.current) return;
    const nextMute = !isMuted;
    vapiRef.current.setMuted(nextMute);
    setIsMuted(nextMute);
  }, [isMuted]);

  return {
    callStatus,
    isSpeaking,
    isMuted,
    volumeLevel,
    transcripts,
    questionCount,
    metrics,
    startInterview,
    stopInterview,
    toggleMute,
    sendQuickAction,
    sendUserTextMessage,
  };
};