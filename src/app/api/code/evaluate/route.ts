import { NextRequest, NextResponse } from 'next/server';
import {
  CodeEvaluationResult,
  DSATestCase,
  TestCaseRunResult,
} from '@/types/interview';

const apiKey = process.env.GEMINI_API_KEY || '';

// Built via join so copy-paste can never turn the URL into a Markdown link
const GEMINI_API_BASE = [
  'https:',
  '',
  'generativelanguage.googleapis.com',
  'v1beta',
  'models',
].join('/');

const FALLBACK_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
];

const MODEL_CACHE_TTL_MS = 15 * 60 * 1000;
let cachedModels: { names: string[]; fetchedAt: number } | null = null;
let lastWorkingModel: string | null = null;

interface ListModelsResponse {
  models?: Array<{
    name?: string;
    supportedGenerationMethods?: string[];
  }>;
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
  };
}

interface JudgeRawTestResult {
  input?: string;
  expectedOutput?: string;
  actualOutput?: string;
  passed?: boolean;
}

interface JudgeRawResponse {
  hasSyntaxOrRuntimeError?: boolean;
  syntaxErrorDetail?: string;
  isOptimal?: boolean;
  timeComplexity?: string;
  spaceComplexity?: string;
  score?: number;
  runtimeMs?: number;
  memoryMb?: string;
  testResults?: JudgeRawTestResult[];
  customOutput?: string;
  edgeCasesMissed?: string[];
  feedback?: string;
}

const getFastModelPriority = (name: string): number => {
  const lower = name.toLowerCase();
  let score = 0;

  if (lower.includes('flash-lite')) score += 600;
  else if (lower.includes('flash')) score += 500;
  else score += 100;

  if (!lower.includes('preview') && !lower.includes('exp')) score += 80;

  const match = lower.match(/gemini-(\d+)(?:\.(\d+))?/);
  if (match) {
    score += Number(match[1]) * 20 + Number(match[2] ?? 0);
  }

  return score;
};

const discoverFastModels = async (): Promise<string[]> => {
  const now = Date.now();
  if (cachedModels && now - cachedModels.fetchedAt < MODEL_CACHE_TTL_MS) {
    return lastWorkingModel
      ? Array.from(new Set([lastWorkingModel, ...cachedModels.names])).slice(0, 3)
      : cachedModels.names.slice(0, 3);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const listUrl = `${GEMINI_API_BASE}?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(listUrl, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return FALLBACK_MODELS.slice(0, 3);
    }

    const data = (await res.json()) as ListModelsResponse;
    const discovered = (data.models ?? [])
      .filter((m) =>
        (m.supportedGenerationMethods ?? []).includes('generateContent')
      )
      .map((m) => (m.name ?? '').replace(/^models\//, ''))
      .filter((name) => {
        const lower = name.toLowerCase();
        return (
          lower.startsWith('gemini-') &&
          lower.includes('flash') &&
          !/(embedding|imagen|veo|tts|audio|live|robotics|computer-use|image|aqa|deep-research|vision|thinking)/.test(
            lower
          )
        );
      })
      .sort((a, b) => getFastModelPriority(b) - getFastModelPriority(a));

    const merged = Array.from(new Set([...discovered, ...FALLBACK_MODELS])).slice(
      0,
      4
    );

    cachedModels = { names: merged, fetchedAt: now };
    return lastWorkingModel
      ? Array.from(new Set([lastWorkingModel, ...merged])).slice(0, 3)
      : merged.slice(0, 3);
  } catch {
    return lastWorkingModel
      ? Array.from(new Set([lastWorkingModel, ...FALLBACK_MODELS])).slice(0, 3)
      : FALLBACK_MODELS.slice(0, 3);
  }
};

const stripComments = (code: string): string =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/#(?!(?:include|define|pragma|if|else|endif)\b).*$/gm, '');

const detectUnimplementedStub = (stripped: string): boolean => {
  const meaningfulLines = stripped
    .split('\n')
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length > 0 &&
        !/^#include\b/.test(l) &&
        !/^using\s+namespace\b/.test(l) &&
        !/^import\b/.test(l) &&
        !/^from\b/.test(l) &&
        !/^class\s+Solution\b/.test(l) &&
        !/^(public|private|protected)\s*:/.test(l) &&
        !/^(def|function)\s+\w+\s*\(/.test(l) &&
        !/^(public|private|static)?\s*[\w<>[\],\s]+\s+\w+\s*\([^)]*\)\s*\{?$/.test(
          l
        ) &&
        l !== '{' &&
        l !== '}' &&
        l !== '};' &&
        l !== 'pass'
    );

  if (meaningfulLines.length === 0) return true;

  if (meaningfulLines.length === 1) {
    const onlyLine = meaningfulLines[0];
    if (
      /^return\s+(0|-1|""|''|\[\]|\{\}|null|nullptr|None|true|false|True|False|new\s+int\[\]\{\}|intervals|nums|head)\s*;?$/i.test(
        onlyLine
      )
    ) {
      return true;
    }
  }

  return false;
};

const extractJsonObject = (raw: string): string => {
  const trimmed = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
};

const callGeminiRest = async (
  modelName: string,
  prompt: string,
  timeoutMs: number
): Promise<JudgeRawResponse> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `${GEMINI_API_BASE}/${encodeURIComponent(
      modelName
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0,
          maxOutputTokens: 750,
        },
      }),
    });

    const json = (await res.json()) as GeminiGenerateResponse;

    if (!res.ok) {
      const msg = json.error?.message || `HTTP ${res.status}`;
      throw new Error(`[${res.status}] ${msg}`);
    }

    const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (!text.trim()) {
      throw new Error('Empty response from model');
    }

    return JSON.parse(extractJsonObject(text)) as JudgeRawResponse;
  } finally {
    clearTimeout(timer);
  }
};

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const HARD_DEADLINE_MS = 12000;

  try {
    const body = (await req.json()) as {
      problemTitle?: string;
      language?: string;
      code?: string;
      testCases?: DSATestCase[];
      customInput?: string;
    };

    const { problemTitle, language, code, testCases, customInput } = body;

    if (!problemTitle || !language || !code) {
      return NextResponse.json(
        { error: 'Problem title, language, and code are required' },
        { status: 400 }
      );
    }

    const casesList: DSATestCase[] = Array.isArray(testCases) ? testCases : [];
    const stripped = stripComments(code);

    if (detectUnimplementedStub(stripped)) {
      const failedResults: TestCaseRunResult[] = casesList.map((tc) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        actualOutput: 'Not implemented (starter template)',
        passed: false,
      }));

      const stubResult: CodeEvaluationResult = {
        isOptimal: false,
        timeComplexity: 'O(1)',
        spaceComplexity: 'O(1)',
        score: 0,
        runtimeMs: 0,
        memoryMb: '0 MB',
        passedCount: 0,
        totalCount: failedResults.length,
        testResults: failedResults,
        customOutput: customInput
          ? 'Starter template has no solution logic yet.'
          : '',
        edgeCasesMissed: ['Solution body is empty or returns a placeholder value'],
        feedback:
          'Only the starter template was detected. Write your algorithm inside the function and run again.',
      };

      return NextResponse.json({ data: stubResult }, { status: 200 });
    }

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY is missing in .env.local. Add a valid key and restart the server.',
        },
        { status: 503 }
      );
    }

    const prompt = `Strict ${language} DSA code judge for "${problemTitle}".
Execute the EXACT code written (never fix bugs).
- Any syntax/compile/runtime error, wrong operator, wrong loop bound, or wrong logic => "passed": false with the real wrong output or error.
- If logic produces the right output (even O(N^2) brute-force), set "passed": true and "isOptimal": false if a faster complexity exists.
- Ignore trivial spacing/casing differences or order-insensitive pairs.
- Return 1 testResults entry per input test case in the same order.

Return ONLY compact JSON:
{"hasSyntaxOrRuntimeError":boolean,"syntaxErrorDetail":"string","isOptimal":boolean,"timeComplexity":"string","spaceComplexity":"string","score":number,"runtimeMs":number,"memoryMb":"string","testResults":[{"input":"string","expectedOutput":"string","actualOutput":"string","passed":boolean}],"customOutput":"string","edgeCasesMissed":["string"],"feedback":"2 concise sentences"}

TestCases: ${JSON.stringify(casesList)}${
      customInput ? `\nCustomInput: ${customInput}` : ''
    }
Code:
${code}`;

    const candidateModels = await discoverFastModels();
    let rawJudge: JudgeRawResponse | null = null;
    let lastErrorMessage = '';

    for (const modelName of candidateModels) {
      const remainingMs = HARD_DEADLINE_MS - (Date.now() - startedAt);
      if (remainingMs < 2000) break;

      const attemptTimeout = Math.min(7500, remainingMs);

      try {
        rawJudge = await callGeminiRest(modelName, prompt, attemptTimeout);
        lastWorkingModel = modelName;
        break;
      } catch (err) {
        const message =
          err instanceof Error && err.name === 'AbortError'
            ? 'Request timed out'
            : err instanceof Error
            ? err.message
            : String(err);

        lastErrorMessage = `${modelName}: ${message}`;
        console.warn(`DSA judge ${modelName} failed:`, message);

        if (
          message.includes('[401]') ||
          message.includes('[403]') ||
          /API[_ ]KEY/i.test(message)
        ) {
          return NextResponse.json(
            {
              error:
                'Your GEMINI_API_KEY was rejected (401/403). Check your key in .env.local.',
            },
            { status: 401 }
          );
        }
      }
    }

    if (!rawJudge) {
      const isQuota = /429|quota|rate limit/i.test(lastErrorMessage);
      return NextResponse.json(
        {
          error: isQuota
            ? 'Gemini API rate limit reached (429). Wait 15 seconds and try again.'
            : `Code judge timed out or could not reach Gemini (${lastErrorMessage.slice(
                0,
                140
              )}). Click Retry run.`,
        },
        { status: 503 }
      );
    }

    const hasFatalError = Boolean(rawJudge.hasSyntaxOrRuntimeError);

    const normalizedResults: TestCaseRunResult[] = casesList.map((tc, idx) => {
      const judged = rawJudge.testResults?.[idx];
      if (hasFatalError) {
        return {
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          actualOutput:
            judged?.actualOutput ||
            rawJudge.syntaxErrorDetail ||
            'Compile / Runtime Error',
          passed: false,
        };
      }

      const actual = String(judged?.actualOutput ?? 'No output produced');
      const looksLikeError =
        /\b(error|exception|undefined|nan|segfault|timeout|infinite loop)\b/i.test(
          actual
        );

      return {
        input: judged?.input || tc.input,
        expectedOutput: judged?.expectedOutput || tc.expectedOutput,
        actualOutput: actual,
        passed: !looksLikeError && Boolean(judged?.passed),
      };
    });

    const totalCount = normalizedResults.length;
    const passedCount = normalizedResults.filter((r) => r.passed).length;
    const allPassed = totalCount > 0 ? passedCount === totalCount : !hasFatalError;

    const rawScore =
      typeof rawJudge.score === 'number' && Number.isFinite(rawJudge.score)
        ? Math.min(100, Math.max(0, Math.round(rawJudge.score)))
        : allPassed
        ? 90
        : Math.round((passedCount / Math.max(1, totalCount)) * 50);

    const safeScore = hasFatalError
      ? Math.min(rawScore, 15)
      : !allPassed && totalCount > 0
      ? Math.min(rawScore, Math.round((passedCount / totalCount) * 65))
      : rawScore;

    const finalResult: CodeEvaluationResult = {
      isOptimal: !hasFatalError && allPassed && Boolean(rawJudge.isOptimal),
      timeComplexity: rawJudge.timeComplexity || 'N/A',
      spaceComplexity: rawJudge.spaceComplexity || 'N/A',
      score: safeScore,
      runtimeMs:
        typeof rawJudge.runtimeMs === 'number' ? rawJudge.runtimeMs : undefined,
      memoryMb: rawJudge.memoryMb || undefined,
      passedCount,
      totalCount,
      testResults: normalizedResults,
      customOutput: rawJudge.customOutput || '',
      edgeCasesMissed: Array.isArray(rawJudge.edgeCasesMissed)
        ? rawJudge.edgeCasesMissed
        : [],
      feedback:
        rawJudge.feedback ||
        (hasFatalError
          ? rawJudge.syntaxErrorDetail ||
            'Your code contains a syntax or runtime error.'
          : allPassed
          ? 'All test cases passed.'
          : 'One or more test cases failed. Check the actual vs expected outputs above.'),
    };

    return NextResponse.json({ data: finalResult }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to evaluate code';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}