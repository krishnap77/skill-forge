export type CallStatus = 'INACTIVE' | 'CONNECTING' | 'ACTIVE' | 'FINISHED';

export type SupportedLanguage = 'cpp' | 'python' | 'java' | 'javascript';

export type InterviewLanguage = 'Hinglish' | 'English' | 'Hindi';

export type InterviewerVoice = 'male' | 'female';

export interface TranscriptEntry {
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  isTextFallback?: boolean;
}

export interface ConfidenceMetrics {
  responseLatencyMs: number[];
  interruptionCount: number;
  totalTurns: number;
  confidenceScore: number;
}

export interface VideoBehaviorMetrics {
  eyeContactScore: number;
  postureScore: number;
  lightingStatus: 'Optimal' | 'Low Light' | 'Overexposed' | 'Camera Off';
  faceCenteredPercent: number;
  overallBodyLanguageScore: number;
  behaviorFeedback: string;
}

export interface ProctoringMetrics {
  tabSwitchCount: number;
  windowBlurCount: number;
  cameraOutCount: number;
  proctoringScore: number;
  alerts: string[];
}

export interface QuestionReviewItem {
  question: string;
  userAnswerSummary: string;
  accuracyScore: number;
  improvementTip: string;
}

export interface TranscriptEvaluationResult {
  technicalScore: number;
  communicationScore: number;
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  detailedFeedback: string;
  questionWiseReview: QuestionReviewItem[];
}

export interface DSATestCase {
  input: string;
  expectedOutput: string;
  explanation?: string;
}

export interface DSAProblem {
  id: string;
  number: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: string;
  companyTag: string;
  description: string;
  examples: string;
  constraints?: string[];
  hints?: string[];
  optimalApproach?: string;
  optimalTimeComplexity?: string;
  optimalSpaceComplexity?: string;
  testCases?: DSATestCase[];
  starterCode: Record<SupportedLanguage, string>;
  solutionCode: Record<SupportedLanguage, string>;
}

export interface TestCaseRunResult {
  input: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
}

export interface CodeEvaluationResult {
  status?: 'Accepted' | 'Wrong Answer' | 'Compilation Error' | 'Time Limit Exceeded';
  isOptimal: boolean;
  timeComplexity: string;
  spaceComplexity: string;
  score: number;
  runtimeMs?: number;
  memoryMb?: string;
  passedCount?: number;
  totalCount?: number;
  testResults?: TestCaseRunResult[];
  customOutput?: string;
  edgeCasesMissed: string[];
  feedback: string;
}

export interface InterviewSessionRecord {
  id?: string;
  uid: string;
  problemTitle: string;
  targetRole?: string;
  customTopics?: string;
  interviewLanguage?: InterviewLanguage;
  technicalScore: number;
  communicationScore?: number;
  confidenceScore: number;
  proctoringScore?: number;
  overallScore: number;
  timeComplexity: string;
  spaceComplexity: string;
  feedback: string;
  videoMetrics?: VideoBehaviorMetrics;
  proctoringMetrics?: ProctoringMetrics;
  transcriptEvaluation?: TranscriptEvaluationResult;
  createdAt: number;
}