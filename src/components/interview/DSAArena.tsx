'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_DSA_PROBLEMS } from '@/lib/dsa/problemBank';
import { CodeEvaluationResult, SupportedLanguage } from '@/types/interview';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Panel } from '@/components/ui/Panel';
import {
  EmptyPanel,
  NoticePanel,
  SkeletonBlock,
} from '@/components/ui/States';
import toast from 'react-hot-toast';

type BankProblem = (typeof ALL_DSA_PROBLEMS)[number];
type ProblemTab = 'description' | 'hints' | 'approach' | 'solution';
type ConsoleTab = 'testcases' | 'custom' | 'evaluation';
type RunStatus = 'idle' | 'running' | 'passed' | 'failed' | 'error';

interface DSAArenaProps {
  onEvaluationComplete?: (result: CodeEvaluationResult) => void;
}

const SOLVED_STORAGE_KEY = 'skillforge_solved_dsa';

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  cpp: 'C++',
  python: 'Python',
  java: 'Java',
  javascript: 'JavaScript',
};

const formatStopwatch = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const getSolutionCode = (
  problem: BankProblem,
  lang: SupportedLanguage
): string | null => {
  const withSolution = problem as BankProblem & {
    solutionCode?: Partial<Record<SupportedLanguage, string>>;
  };
  return withSolution.solutionCode?.[lang] ?? null;
};

interface NativeCodeEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  language: SupportedLanguage;
  onRunShortcut: () => void;
}

const NativeCodeEditor = ({
  value,
  onChange,
  language,
  onRunShortcut,
}: NativeCodeEditorProps) => {
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const lineCount = useMemo(() => {
    const count = value.split('\n').length;
    return Math.max(count, 12);
  }, [value]);

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRunShortcut();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = `${value.slice(0, start)}    ${value.slice(end)}`;
      onChange(updated);
      requestAnimationFrame(() => {
        el.selectionStart = start + 4;
        el.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className="flex h-[360px] w-full overflow-hidden rounded-[14px] bg-[var(--cd)]">
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="sf-tabular w-[52px] shrink-0 select-none overflow-hidden py-[18px] pr-3 text-right font-mono text-[13.5px] leading-[1.75] text-[var(--mu)] opacity-60"
      >
        {Array.from({ length: lineCount }, (_, idx) => (
          <div key={idx}>{idx + 1}</div>
        ))}
      </div>

      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        aria-label={`${LANGUAGE_LABELS[language]} code editor`}
        className="h-full w-full resize-none border-0 bg-transparent py-[18px] pr-5 pl-1 font-mono text-[13.5px] leading-[1.75] text-[var(--ink)] outline-none focus-visible:outline-none"
      />
    </div>
  );
};

export const DSAArena = ({ onEvaluationComplete }: DSAArenaProps) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [language, setLanguage] = useState<SupportedLanguage>('cpp');
  const [code, setCode] = useState<string>(
    ALL_DSA_PROBLEMS[0]?.starterCode.cpp ?? ''
  );

  // Left & bottom tabs
  const [problemTab, setProblemTab] = useState<ProblemTab>('description');
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('testcases');
  const [revealedHints, setRevealedHints] = useState<number>(1);

  // Execution & evaluation state
  const [runStatus, setRunStatus] = useState<RunStatus>('idle');
  const [runMode, setRunMode] = useState<'run' | 'submit'>('run');
  const [evaluation, setEvaluation] = useState<CodeEvaluationResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [customInput, setCustomInput] = useState<string>(
    ALL_DSA_PROBLEMS[0]?.testCases?.[0]?.input ?? ''
  );

  // Timer & solved tracking (hydrated inside useEffect to prevent SSR mismatch)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  // Problem browser modal
  const [browserOpen, setBrowserOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [difficultyFilter, setDifficultyFilter] = useState<
    'All' | 'Easy' | 'Medium' | 'Hard'
  >('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedProblem = ALL_DSA_PROBLEMS[selectedIndex] ?? ALL_DSA_PROBLEMS[0];

  // Hydrate solved problem IDs on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SOLVED_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as unknown;
        if (Array.isArray(parsed)) {
          setSolvedIds(
            parsed.filter((item): item is string => typeof item === 'string')
          );
        }
      }
    } catch {
      // Ignore malformed cache
    }
  }, []);

  // Stopwatch timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Keyboard Escape handler for the problem browser
  useEffect(() => {
    if (!browserOpen) return;
    requestAnimationFrame(() => searchInputRef.current?.focus());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBrowserOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [browserOpen]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(ALL_DSA_PROBLEMS.map((p) => p.category))
    );
    return ['All', ...unique];
  }, []);

  const filteredProblems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ALL_DSA_PROBLEMS.map((problem, idx) => ({ problem, idx })).filter(
      ({ problem }) => {
        if (
          difficultyFilter !== 'All' &&
          problem.difficulty !== difficultyFilter
        ) {
          return false;
        }
        if (categoryFilter !== 'All' && problem.category !== categoryFilter) {
          return false;
        }
        if (!query) return true;
        return (
          problem.title.toLowerCase().includes(query) ||
          problem.category.toLowerCase().includes(query) ||
          problem.companyTag.toLowerCase().includes(query)
        );
      }
    );
  }, [categoryFilter, difficultyFilter, searchQuery]);

  if (!selectedProblem) {
    return (
      <EmptyPanel
        title="No problems available"
        description="The problem bank could not be loaded."
      />
    );
  }

  const isSolved = solvedIds.includes(selectedProblem.id);
  const difficultyColor =
    selectedProblem.difficulty === 'Easy'
      ? 'text-[var(--gd)]'
      : selectedProblem.difficulty === 'Medium'
      ? 'text-[var(--wn)]'
      : 'text-[var(--er)]';

  const handleSelectProblem = (index: number) => {
    const target = ALL_DSA_PROBLEMS[index];
    if (!target) return;
    setSelectedIndex(index);
    setCode(target.starterCode[language]);
    setCustomInput(target.testCases?.[0]?.input ?? '');
    setEvaluation(null);
    setRunStatus('idle');
    setRunError(null);
    setElapsedSeconds(0);
    setProblemTab('description');
    setConsoleTab('testcases');
    setRevealedHints(1);
    setBrowserOpen(false);
  };

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setCode(selectedProblem.starterCode[nextLang]);
    setEvaluation(null);
    setRunStatus('idle');
    setRunError(null);
  };

  const handleResetCode = () => {
    setCode(selectedProblem.starterCode[language]);
    setEvaluation(null);
    setRunStatus('idle');
    setRunError(null);
    toast.success('Starter code restored');
  };

  const executeCode = async (mode: 'run' | 'submit') => {
    const trimmed = code.trim();
    if (!trimmed) {
      toast.error('Write your solution in the editor first');
      return;
    }

    setRunMode(mode);
    setRunStatus('running');
    setRunError(null);

    if (mode === 'submit') {
      setConsoleTab('evaluation');
    } else if (consoleTab !== 'custom') {
      setConsoleTab('testcases');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch('/api/code/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          problemTitle: selectedProblem.title,
          language,
          code,
          testCases: selectedProblem.testCases,
          customInput:
            consoleTab === 'custom' && customInput.trim()
              ? customInput.trim()
              : undefined,
        }),
      });

      const json = (await response.json()) as {
        data?: CodeEvaluationResult;
        error?: string;
      };

      if (!response.ok || !json.data) {
        throw new Error(json.error || 'Could not evaluate your code.');
      }

      const result = json.data;
      setEvaluation(result);

      const hasTestResults =
        Array.isArray(result.testResults) && result.testResults.length > 0;
      const allTestsPassed = hasTestResults
        ? result.testResults!.every((t) => t.passed)
        : result.score >= 70;

      setRunStatus(allTestsPassed ? 'passed' : 'failed');

      if (mode === 'submit') {
        onEvaluationComplete?.(result);

        try {
          localStorage.setItem(
            'skillforge_last_dsa_problem',
            selectedProblem.title
          );
        } catch {
          // Ignore storage error
        }

        if (allTestsPassed && !solvedIds.includes(selectedProblem.id)) {
          const nextSolved = [...solvedIds, selectedProblem.id];
          setSolvedIds(nextSolved);
          try {
            localStorage.setItem(
              SOLVED_STORAGE_KEY,
              JSON.stringify(nextSolved)
            );
          } catch {
            // Ignore storage error
          }
          toast.success(`Solved ${selectedProblem.title}`);
        } else if (allTestsPassed) {
          toast.success('Submission accepted');
        } else {
          toast('Submission evaluated — review failed cases and complexity');
        }
      } else {
        toast.success(
          allTestsPassed ? 'All test cases passed' : 'Test run complete'
        );
      }
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'AbortError'
          ? 'Evaluation timed out after 15 seconds. Please click Retry run.'
          : err instanceof Error
          ? err.message
          : 'Failed to run code evaluation. Please try again.';
      setRunStatus('error');
      setRunError(message);
      toast.error(message);
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const hints = selectedProblem.hints ?? [];
  const constraints = selectedProblem.constraints ?? [];
  const testCases = selectedProblem.testCases ?? [];
  const solutionSnippet = getSolutionCode(selectedProblem, language);

  return (
    <div className="w-full">
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display m-0 text-[clamp(30px,4vw,48px)] font-bold leading-[1.08] tracking-[-0.04em] text-[var(--ink)]">
            {selectedIndex + 1}. {selectedProblem.title}
          </h1>
          <p className="mt-2 mb-0 text-[14px] text-[var(--mu)]">
            {selectedProblem.category} ·{' '}
            <span className={`font-medium ${difficultyColor}`}>
              {selectedProblem.difficulty}
            </span>
            {selectedProblem.companyTag ? ` · ${selectedProblem.companyTag}` : ''}
            {isSolved && (
              <span className="ml-2 font-medium text-[var(--gd)]">· Solved</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3.5 pt-1">
          <span
            aria-label="Elapsed practice time"
            className="sf-tabular font-mono text-[14.5px] text-[var(--ink)]"
          >
            {formatStopwatch(elapsedSeconds)}
          </span>
          <span className="sf-tabular text-[14px] text-[var(--mu)]">
            {solvedIds.length} of {ALL_DSA_PROBLEMS.length} solved
          </span>
          <Button variant="secondary" onClick={() => setBrowserOpen(true)}>
            All problems
          </Button>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="mt-9 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(280px,0.9fr)_1.3fr] lg:gap-14">
        {/* Left Column: Problem Details Tabs */}
        <div className="min-w-0">
          <div
            role="tablist"
            aria-label="Problem details"
            className="mb-5 inline-flex flex-wrap gap-0.5 rounded-[10px] bg-[var(--fl)] p-1"
          >
            {(
              [
                ['description', 'Description'],
                ['hints', 'Hints'],
                ['approach', 'Approach'],
                ['solution', 'Solution'],
              ] as Array<[ProblemTab, string]>
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={problemTab === tabId}
                onClick={() => setProblemTab(tabId)}
                className={`sf-btn rounded-[7px] border-0 px-3.5 py-[7px] text-[14px] font-semibold cursor-pointer ${
                  problemTab === tabId
                    ? 'bg-[var(--hv)] text-[var(--ink)]'
                    : 'bg-transparent text-[var(--mu)] hover:text-[var(--ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {problemTab === 'description' && (
            <div className="space-y-4">
              <p className="m-0 text-[15px] leading-[1.65] text-[var(--ink)]">
                {selectedProblem.description}
              </p>

              {testCases.length > 0 ? (
                <div className="space-y-3">
                  {testCases.slice(0, 3).map((tc, idx) => (
                    <div
                      key={idx}
                      className="rounded-[12px] bg-[var(--cd)] px-4 py-3 font-mono text-[13px] leading-[1.7] text-[var(--ink)]"
                    >
                      <div>{tc.input}</div>
                      <div className="text-[var(--mu)]">
                        Output:{' '}
                        <span className="text-[var(--ink)]">
                          {tc.expectedOutput}
                        </span>
                      </div>
                      {tc.explanation && (
                        <div className="mt-1 font-sans text-[13px] text-[var(--mu)]">
                          {tc.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-[12px] bg-[var(--cd)] px-4 py-3 font-mono text-[13px] leading-[1.7] text-[var(--ink)]">
                  {selectedProblem.examples}
                </div>
              )}

              {(constraints.length > 0 ||
                selectedProblem.optimalTimeComplexity) && (
                <div className="space-y-1.5 pt-1 text-[14px] text-[var(--mu)]">
                  {constraints.map((c, idx) => (
                    <p key={idx} className="m-0 font-mono text-[13px]">
                      {c}
                    </p>
                  ))}
                  {selectedProblem.optimalTimeComplexity && (
                    <p className="m-0 pt-1 text-[14px] text-[var(--mu)]">
                      Aim for{' '}
                      <span className="font-mono text-[var(--ink)]">
                        {selectedProblem.optimalTimeComplexity}
                      </span>{' '}
                      time
                      {selectedProblem.optimalSpaceComplexity ? (
                        <>
                          {' '}
                          and{' '}
                          <span className="font-mono text-[var(--ink)]">
                            {selectedProblem.optimalSpaceComplexity}
                          </span>{' '}
                          space
                        </>
                      ) : null}
                      .
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {problemTab === 'hints' && (
            <div className="space-y-3">
              {hints.length === 0 ? (
                <Panel radius="md" className="px-5 py-4">
                  <p className="m-0 text-[14.5px] text-[var(--mu)]">
                    No hints are listed for this problem. Try writing a brute-force solution first, then look for repeated work.
                  </p>
                </Panel>
              ) : (
                <>
                  {hints.slice(0, revealedHints).map((hint, idx) => (
                    <Panel key={idx} radius="md" className="px-5 py-4">
                      <span className="mb-1 block text-[12.5px] font-semibold text-[var(--ac)]">
                        Hint {idx + 1}
                      </span>
                      <p className="m-0 text-[14.5px] leading-[1.6] text-[var(--ink)]">
                        {hint}
                      </p>
                    </Panel>
                  ))}

                  {revealedHints < hints.length && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setRevealedHints((prev) => prev + 1)}
                    >
                      Reveal next hint ({revealedHints} of {hints.length})
                    </Button>
                  )}
                </>
              )}
            </div>
          )}

          {problemTab === 'approach' && (
            <Panel radius="md" className="space-y-4 px-6 py-5">
              <p className="m-0 text-[14.5px] leading-[1.65] text-[var(--ink)]">
                {selectedProblem.optimalApproach ||
                  'Identify the core invariant, track previously seen state with an auxiliary structure, and aim to pass through the input once.'}
              </p>

              {(selectedProblem.optimalTimeComplexity ||
                selectedProblem.optimalSpaceComplexity) && (
                <div className="flex flex-wrap gap-2">
                  {selectedProblem.optimalTimeComplexity && (
                    <Chip tone="accent">
                      Time {selectedProblem.optimalTimeComplexity}
                    </Chip>
                  )}
                  {selectedProblem.optimalSpaceComplexity && (
                    <Chip tone="success">
                      Space {selectedProblem.optimalSpaceComplexity}
                    </Chip>
                  )}
                </div>
              )}
            </Panel>
          )}

          {problemTab === 'solution' && (
            <div className="space-y-3">
              {solutionSnippet ? (
                <pre className="m-0 overflow-x-auto rounded-[14px] bg-[var(--cd)] p-5 font-mono text-[13px] leading-[1.7] text-[var(--ink)]">
                  <code>{solutionSnippet}</code>
                </pre>
              ) : (
                <Panel radius="md" className="space-y-3 px-6 py-5">
                  <p className="m-0 text-[14.5px] leading-[1.65] text-[var(--ink)]">
                    No pre-written {LANGUAGE_LABELS[language]} reference solution is stored for this problem.
                  </p>
                  {selectedProblem.optimalApproach && (
                    <p className="m-0 text-[14px] leading-[1.6] text-[var(--mu)]">
                      Optimal strategy: {selectedProblem.optimalApproach}
                    </p>
                  )}
                  <p className="m-0 text-[13.5px] text-[var(--mu)]">
                    Submit your attempt in the editor to get complexity analysis and edge-case feedback.
                  </p>
                </Panel>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Editor, Controls & Test Console */}
        <div className="min-w-0">
          {/* Language & Reset Toolbar */}
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <select
              aria-label="Programming language"
              value={language}
              onChange={(e) =>
                handleLanguageChange(e.target.value as SupportedLanguage)
              }
              className="w-auto rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-2.5 text-[15px] font-medium text-[var(--ink)]"
            >
              <option value="cpp">C++</option>
              <option value="python">Python</option>
              <option value="java">Java</option>
              <option value="javascript">JavaScript</option>
            </select>

            <Button
              variant="secondary"
              disabled={runStatus === 'running'}
              onClick={handleResetCode}
            >
              Reset
            </Button>
          </div>

          {/* Code Editor */}
          <NativeCodeEditor
            value={code}
            onChange={setCode}
            language={language}
            onRunShortcut={() => void executeCode('run')}
          />

          {/* Run & Submit Buttons */}
          <div className="mt-4 mb-7 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] text-[var(--mu)]">
              Ctrl+Enter runs test cases · Tab indents
            </span>
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                disabled={runStatus === 'running'}
                onClick={() => void executeCode('run')}
              >
                {runStatus === 'running' && runMode === 'run'
                  ? 'Running...'
                  : 'Run code'}
              </Button>
              <Button
                variant="primary"
                disabled={runStatus === 'running'}
                onClick={() => void executeCode('submit')}
              >
                {runStatus === 'running' && runMode === 'submit'
                  ? 'Submitting...'
                  : 'Submit'}
              </Button>
            </div>
          </div>

          {/* Bottom Console Tabs */}
          <div
            role="tablist"
            aria-label="Execution console"
            className="mb-4 inline-flex flex-wrap gap-0.5 rounded-[10px] bg-[var(--fl)] p-1"
          >
            {(
              [
                ['testcases', 'Test cases'],
                ['custom', 'Custom input'],
                ['evaluation', 'Evaluation'],
              ] as Array<[ConsoleTab, string]>
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={consoleTab === tabId}
                onClick={() => setConsoleTab(tabId)}
                className={`sf-btn rounded-[7px] border-0 px-3.5 py-[7px] text-[14px] font-semibold cursor-pointer ${
                  consoleTab === tabId
                    ? 'bg-[var(--hv)] text-[var(--ink)]'
                    : 'bg-transparent text-[var(--mu)] hover:text-[var(--ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Running State */}
          {runStatus === 'running' && (
            <div aria-label="Running code" className="space-y-3">
              <SkeletonBlock className="h-[88px] rounded-[12px]" />
              <SkeletonBlock className="h-[88px] rounded-[12px]" />
            </div>
          )}

          {/* Error State */}
          {runStatus === 'error' && runError && (
            <NoticePanel
              tone="error"
              title="Execution failed"
              description={runError}
              actionLabel="Retry run"
              onAction={() => void executeCode(runMode)}
            />
          )}

          {/* Console: Test Cases Tab */}
          {runStatus !== 'running' &&
            runStatus !== 'error' &&
            consoleTab === 'testcases' && (
              <div className="space-y-3">
                {evaluation?.testResults && evaluation.testResults.length > 0 ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3 text-[13.5px]">
                      <Chip
                        tone={runStatus === 'passed' ? 'success' : 'error'}
                      >
                        {runStatus === 'passed' ? 'Passed' : 'Failed'} ·{' '}
                        {evaluation.passedCount ??
                          evaluation.testResults.filter((t) => t.passed).length}{' '}
                        of{' '}
                        {evaluation.totalCount ?? evaluation.testResults.length}
                      </Chip>
                      {typeof evaluation.runtimeMs === 'number' && (
                        <span className="sf-tabular font-mono text-[var(--mu)]">
                          {evaluation.runtimeMs} ms
                        </span>
                      )}
                      {evaluation.memoryMb && (
                        <span className="sf-tabular font-mono text-[var(--mu)]">
                          {evaluation.memoryMb}
                        </span>
                      )}
                    </div>

                    {evaluation.testResults.map((tr, idx) => (
                      <div
                        key={idx}
                        className="rounded-[12px] bg-[var(--cd)] px-4 py-3 font-mono text-[13px] leading-[1.7] text-[var(--ink)]"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 font-sans text-[12.5px] font-semibold">
                          <span className="text-[var(--mu)]">
                            Case {idx + 1}
                          </span>
                          <span
                            className={
                              tr.passed
                                ? 'text-[var(--gd)]'
                                : 'text-[var(--er)]'
                            }
                          >
                            {tr.passed ? 'Passed' : 'Failed'}
                          </span>
                        </div>
                        <div>Input: {tr.input}</div>
                        <div>Expected: {tr.expectedOutput}</div>
                        <div>
                          Your output:{' '}
                          <span
                            className={
                              tr.passed
                                ? 'text-[var(--gd)]'
                                : 'text-[var(--er)]'
                            }
                          >
                            {tr.actualOutput}
                          </span>
                        </div>
                      </div>
                    ))}
                  </>
                ) : testCases.length > 0 ? (
                  testCases.map((tc, idx) => (
                    <div
                      key={idx}
                      className="rounded-[12px] bg-[var(--cd)] px-4 py-3 font-mono text-[13px] leading-[1.7] text-[var(--ink)]"
                    >
                      <div>Input: {tc.input}</div>
                      <div>Expected: {tc.expectedOutput}</div>
                      <div className="text-[var(--mu)]">
                        Your output: run your code to see it here
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[12px] bg-[var(--cd)] px-4 py-3 font-mono text-[13px] leading-[1.7] text-[var(--ink)]">
                    <div>{selectedProblem.examples}</div>
                    <div className="text-[var(--mu)]">
                      Your output: run your code to see it here
                    </div>
                  </div>
                )}
              </div>
            )}

          {/* Console: Custom Input Tab */}
          {runStatus !== 'running' &&
            runStatus !== 'error' &&
            consoleTab === 'custom' && (
              <div className="space-y-3">
                <textarea
                  rows={4}
                  aria-label="Custom test input"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Enter custom input, for example: nums = [3, 2, 4], target = 6"
                  className="w-full resize-y rounded-[12px] border-0 bg-[var(--cd)] px-4 py-3 font-mono text-[13px] leading-[1.7] text-[var(--ink)] placeholder:text-[var(--mu)]"
                />
                {evaluation?.customOutput && (
                  <div className="rounded-[12px] bg-[var(--cd)] px-4 py-3 font-mono text-[13px] leading-[1.7] text-[var(--ink)]">
                    <span className="block text-[12px] text-[var(--mu)]">
                      Output
                    </span>
                    <div>{evaluation.customOutput}</div>
                  </div>
                )}
              </div>
            )}

          {/* Console: Evaluation Tab */}
          {runStatus !== 'running' &&
            runStatus !== 'error' &&
            consoleTab === 'evaluation' && (
              <div>
                {!evaluation ? (
                  <Panel radius="md" className="px-6 py-5">
                    <p className="m-0 text-[14.5px] text-[var(--mu)]">
                      Run or submit your solution to see time complexity, space complexity, and missed edge cases.
                    </p>
                  </Panel>
                ) : (
                  <Panel radius="md" className="space-y-4 px-6 py-5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Chip tone={evaluation.isOptimal ? 'success' : 'warning'}>
                        {evaluation.isOptimal
                          ? 'Optimal approach'
                          : 'Can be optimized'}
                      </Chip>
                      <Chip tone="accent">Time {evaluation.timeComplexity}</Chip>
                      <Chip tone="default">
                        Space {evaluation.spaceComplexity}
                      </Chip>
                      <span className="sf-tabular ml-auto font-display text-[22px] font-bold text-[var(--ink)]">
                        {evaluation.score}/100
                      </span>
                    </div>

                    <p className="m-0 text-[14.5px] leading-[1.65] text-[var(--ink)]">
                      {evaluation.feedback}
                    </p>

                    {evaluation.edgeCasesMissed.length > 0 && (
                      <div className="space-y-2">
                        <span className="block text-[13px] font-medium text-[var(--mu)]">
                          Edge cases to watch
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {evaluation.edgeCasesMissed.map((edge, idx) => (
                            <Chip key={idx} tone="warning">
                              {edge}
                            </Chip>
                          ))}
                        </div>
                      </div>
                    )}
                  </Panel>
                )}
              </div>
            )}
        </div>
      </div>

      {/* Problem Bank Modal ("All problems") */}
      {browserOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Browse all DSA problems"
          onClick={() => setBrowserOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-[760px] flex-col rounded-[24px] bg-[var(--bg)] p-6 sm:p-7"
            style={{ boxShadow: 'var(--menu-shadow)' }}
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display m-0 text-[22px] font-bold text-[var(--ink)]">
                  All problems
                </h2>
                <p className="mt-0.5 mb-0 text-[13.5px] text-[var(--mu)]">
                  {solvedIds.length} of {ALL_DSA_PROBLEMS.length} solved
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setBrowserOpen(false)}
              >
                Close
              </Button>
            </div>

            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr]">
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, topic, or company"
                className="w-full rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-2.5 text-[14.5px] font-medium text-[var(--ink)] placeholder:text-[var(--mu)]"
              />
              <select
                aria-label="Filter by topic"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-[10px] border-0 bg-[var(--fl)] px-3.5 py-2.5 text-[14.5px] font-medium text-[var(--ink)]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All topics' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
                <Chip
                  key={diff}
                  pressed={difficultyFilter === diff}
                  onClick={() => setDifficultyFilter(diff)}
                >
                  {diff}
                </Chip>
              ))}
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {filteredProblems.length === 0 ? (
                <EmptyPanel
                  title="No matching problems"
                  description="Try clearing your search or selecting a different topic or difficulty."
                  actionLabel="Reset filters"
                  onAction={() => {
                    setSearchQuery('');
                    setDifficultyFilter('All');
                    setCategoryFilter('All');
                  }}
                />
              ) : (
                filteredProblems.map(({ problem, idx }) => {
                  const active = idx === selectedIndex;
                  const solved = solvedIds.includes(problem.id);
                  const diffTone =
                    problem.difficulty === 'Easy'
                      ? 'text-[var(--gd)]'
                      : problem.difficulty === 'Medium'
                      ? 'text-[var(--wn)]'
                      : 'text-[var(--er)]';

                  return (
                    <button
                      key={problem.id}
                      type="button"
                      onClick={() => handleSelectProblem(idx)}
                      className={`flex w-full items-center justify-between gap-4 rounded-[14px] border-0 px-4 py-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--acs)] text-[var(--ink)]'
                          : 'bg-[var(--fl)] text-[var(--ink)] hover:bg-[var(--hv)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block truncate text-[14.5px] font-semibold">
                          <span className="sf-tabular mr-2 font-mono text-[13px] text-[var(--mu)]">
                            {idx + 1}.
                          </span>
                          {problem.title}
                        </span>
                        <span className="block truncate text-[12.5px] text-[var(--mu)]">
                          {problem.category}
                          {solved ? ' · Solved' : ''}
                        </span>
                      </div>

                      <span
                        className={`shrink-0 text-[13.5px] font-medium ${diffTone}`}
                      >
                        {problem.difficulty}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};