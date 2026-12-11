'use client';

import { useState, useEffect, useMemo, useRef, memo } from 'react';
import {
  Play,
  Pause,
  Loader2,
  CheckCircle2,
  XCircle,
  Search,
  Copy,
  RotateCcw,
  Code2,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import {
  CodeEvaluationResult,
  DSAProblem,
  SupportedLanguage,
} from '@/types/interview';
import { ALL_DSA_PROBLEMS, DSA_CATEGORIES } from '@/lib/dsa/problemBank';
import toast from 'react-hot-toast';

interface Props {
  onEvaluationComplete?: (result: CodeEvaluationResult) => void;
}

const SessionStopwatch = memo(({ resetKey }: { resetKey: string }) => {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(true);

  useEffect(() => {
    setElapsedSeconds(0);
  }, [resetKey]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const m = Math.floor(elapsedSeconds / 60)
    .toString()
    .padStart(2, '0');
  const s = (elapsedSeconds % 60).toString().padStart(2, '0');

  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs">
      <span className="font-mono font-semibold text-indigo-300">
        {m}:{s}
      </span>
      <button
        type="button"
        onClick={() => setIsRunning((prev) => !prev)}
        className="text-slate-400 hover:text-white"
      >
        {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
});
SessionStopwatch.displayName = 'SessionStopwatch';

const NativeCodeEditor = memo(
  ({
    value,
    onChange,
    fontSize,
  }: {
    value: string;
    onChange: (val: string) => void;
    fontSize: number;
  }) => {
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const gutterRef = useRef<HTMLDivElement | null>(null);

    const lineCount = useMemo(() => {
      return Math.max(1, value.split('\n').length);
    }, [value]);

    const handleScroll = () => {
      if (textareaRef.current && gutterRef.current) {
        gutterRef.current.scrollTop = textareaRef.current.scrollTop;
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const el = e.currentTarget;
        const start = el.selectionStart;
        const end = el.selectionEnd;
        const nextVal = value.substring(0, start) + '    ' + value.substring(end);
        onChange(nextVal);

        requestAnimationFrame(() => {
          if (textareaRef.current) {
            textareaRef.current.selectionStart = start + 4;
            textareaRef.current.selectionEnd = start + 4;
          }
        });
      }
    };

    return (
      <div
        className="relative flex h-[340px] w-full overflow-hidden bg-slate-950 font-mono"
        style={{ fontSize: `${fontSize}px`, lineHeight: '1.6' }}
      >
        <div
          ref={gutterRef}
          className="select-none overflow-hidden border-r border-slate-800 bg-slate-900/80 py-3 px-3 text-right text-slate-500"
          style={{ minWidth: '3.2rem' }}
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
          className="h-full w-full flex-1 resize-none overflow-y-auto bg-transparent p-3 font-mono text-slate-100 caret-indigo-400 focus:outline-none"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: '1.6',
            tabSize: 4,
          }}
        />
      </div>
    );
  }
);
NativeCodeEditor.displayName = 'NativeCodeEditor';

export const DSAArena = ({ onEvaluationComplete }: Props) => {
  const [selectedProblem, setSelectedProblem] = useState<DSAProblem>(ALL_DSA_PROBLEMS[0]);
  const [language, setLanguage] = useState<SupportedLanguage>('cpp');
  const [code, setCode] = useState<string>(ALL_DSA_PROBLEMS[0].starterCode.cpp);
  const [fontSize, setFontSize] = useState<number>(13);

  const [showProblemBrowser, setShowProblemBrowser] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [leftTab, setLeftTab] = useState<'description' | 'hints' | 'editorial' | 'solution'>('description');
  const [consoleTab, setConsoleTab] = useState<'testcases' | 'custom' | 'report'>('testcases');
  const [activeCaseIdx, setActiveCaseIdx] = useState<number>(0);
  const [customInput, setCustomInput] = useState<string>(
    ALL_DSA_PROBLEMS[0].testCases?.[0]?.input || ''
  );

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<CodeEvaluationResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedSolution, setCopiedSolution] = useState(false);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('skillforge_solved_dsa');
      if (saved) {
        setSolvedIds(JSON.parse(saved) as string[]);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const filteredProblems = useMemo(() => {
    if (!showProblemBrowser) return [];
    return ALL_DSA_PROBLEMS.filter((p) => {
      const matchesCat =
        selectedCategory === 'All' || p.category === selectedCategory;
      const matchesDiff =
        selectedDifficulty === 'All' || p.difficulty === selectedDifficulty;
      const matchesSearch =
        !searchQuery.trim() ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(p.number).includes(searchQuery.trim());
      return matchesCat && matchesDiff && matchesSearch;
    });
  }, [showProblemBrowser, selectedCategory, selectedDifficulty, searchQuery]);

  const handleSelectProblem = (problem: DSAProblem) => {
    setSelectedProblem(problem);
    setCode(problem.starterCode[language]);
    setCustomInput(problem.testCases?.[0]?.input || '');
    setActiveCaseIdx(0);
    setEvaluation(null);
    setLeftTab('description');
    setShowProblemBrowser(false);
  };

  const handleLanguageChange = (lang: SupportedLanguage) => {
    setLanguage(lang);
    setCode(selectedProblem.starterCode[lang]);
    setEvaluation(null);
  };

  const handleResetCode = () => {
    setCode(selectedProblem.starterCode[language]);
    setEvaluation(null);
    toast.success('Code reset to starter template');
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCopySolutionToEditor = () => {
    const sol = selectedProblem.solutionCode[language];
    setCode(sol);
    setCopiedSolution(true);
    toast.success('Reference solution loaded in editor');
    setTimeout(() => setCopiedSolution(false), 1800);
  };

  const handleEvaluate = async (mode: 'run' | 'submit') => {
    setIsEvaluating(true);
    try {
      const res = await fetch('/api/code/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemTitle: selectedProblem.title,
          problemDescription: selectedProblem.description,
          language,
          code,
          starterCode: selectedProblem.starterCode[language],
          solutionCode: selectedProblem.solutionCode[language],
          testCases: selectedProblem.testCases || [],
          customInput: consoleTab === 'custom' ? customInput : '',
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Evaluation failed');

      const resultData: CodeEvaluationResult = json.data;
      setEvaluation(resultData);
      setConsoleTab(mode === 'submit' ? 'report' : 'testcases');

      if (typeof window !== 'undefined') {
        localStorage.setItem('skillforge_last_eval', JSON.stringify(resultData));
      }

      const allPassed =
        (resultData.passedCount ?? 0) > 0 &&
        resultData.passedCount === resultData.totalCount &&
        resultData.score >= 80;

      if (allPassed && !solvedIds.includes(selectedProblem.id)) {
        const updatedSolved = [...solvedIds, selectedProblem.id];
        setSolvedIds(updatedSolved);
        if (typeof window !== 'undefined') {
          localStorage.setItem('skillforge_solved_dsa', JSON.stringify(updatedSolved));
        }
      }

      onEvaluationComplete?.(resultData);

      if (allPassed) {
        toast.success('Accepted! All test cases passed.');
      } else {
        toast.error(resultData.status || 'Wrong Answer');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Evaluation error');
    } finally {
      setIsEvaluating(false);
    }
  };

  const currentTestCases = selectedProblem.testCases || [];

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-5 py-3.5 shadow-lg">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <Code2 className="h-4 w-4" />
          </div>
          <span className="font-mono text-xs text-slate-400">
            #{selectedProblem.number}
          </span>
          <h2 className="text-sm font-bold text-white">
            {selectedProblem.title}
          </h2>
          <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
            {selectedProblem.category}
          </span>
          <span
            className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${
              selectedProblem.difficulty === 'Easy'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : selectedProblem.difficulty === 'Medium'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'bg-red-500/15 text-red-400 border border-red-500/30'
            }`}
          >
            {selectedProblem.difficulty}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-300">
            Solved: <strong className="text-indigo-400">{solvedIds.length}</strong> / {ALL_DSA_PROBLEMS.length}
          </span>

          <button
            type="button"
            onClick={() => setShowProblemBrowser((prev) => !prev)}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow transition hover:from-indigo-500 hover:to-purple-500"
          >
            {showProblemBrowser ? 'Close Problem Bank' : 'Browse 210+ Problems'}
          </button>

          <SessionStopwatch resetKey={selectedProblem.id} />
        </div>
      </div>

      {showProblemBrowser && (
        <div className="rounded-2xl border border-indigo-500/30 bg-slate-900/95 p-5 space-y-4 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
              <Sparkles className="h-4 w-4" /> Showing {filteredProblems.length} Problems
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search problems..."
                  className="rounded-xl border border-slate-700 bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 p-0.5">
                {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      selectedDifficulty === diff
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowProblemBrowser(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                selectedCategory === 'All'
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({ALL_DSA_PROBLEMS.length})
            </button>
            {DSA_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedCategory === cat
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 divide-y divide-slate-800/70">
            {filteredProblems.map((prob) => {
              const isSolved = solvedIds.includes(prob.id);
              const isSelected = selectedProblem.id === prob.id;
              return (
                <button
                  key={prob.id}
                  type="button"
                  onClick={() => handleSelectProblem(prob)}
                  className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-xs transition ${
                    isSelected
                      ? 'bg-indigo-600/20 text-white'
                      : 'hover:bg-slate-900 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 font-mono text-slate-500">
                      #{prob.number}
                    </span>
                    <span className="font-semibold text-slate-100">{prob.title}</span>
                    {isSolved && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] text-indigo-300">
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
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12 items-start">
        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 lg:col-span-5 overflow-hidden shadow-xl">
          <div className="flex items-center border-b border-slate-800 bg-slate-950 px-2">
            {[
              { id: 'description', label: 'Description' },
              { id: 'hints', label: 'Hints' },
              { id: 'editorial', label: 'Approach' },
              { id: 'solution', label: 'Solution' },
            ].map((tab) => {
              const isActive = leftTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeftTab(tab.id as typeof leftTab)}
                  className={`border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? 'border-indigo-500 text-indigo-400'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-5 space-y-5 max-h-[580px] overflow-y-auto">
            {leftTab === 'description' && (
              <>
                <p className="text-xs leading-relaxed text-slate-200">
                  {selectedProblem.description}
                </p>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    Examples
                  </h4>
                  {currentTestCases.map((tc, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-1 font-mono text-xs"
                    >
                      <div className="text-slate-300">
                        <span className="text-indigo-400">Input:</span> {tc.input}
                      </div>
                      <div className="text-emerald-300">
                        <span className="text-slate-400">Output:</span> {tc.expectedOutput}
                      </div>
                      {tc.explanation && (
                        <div className="font-sans text-[11px] text-slate-400 pt-1">
                          {tc.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {selectedProblem.constraints && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                      Constraints
                    </h4>
                    <ul className="space-y-1 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 font-mono text-xs text-slate-300">
                      {selectedProblem.constraints.map((c, idx) => (
                        <li key={idx}>• {c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {leftTab === 'hints' && (
              <div className="space-y-3">
                {(selectedProblem.hints || []).map((hint, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-1"
                  >
                    <p className="text-[11px] font-bold text-indigo-400">
                      Hint #{idx + 1}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-200">{hint}</p>
                  </div>
                ))}
              </div>
            )}

            {leftTab === 'editorial' && (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-1.5">
                  <h4 className="text-xs font-bold text-indigo-400">Optimal Approach</h4>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {selectedProblem.optimalApproach}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                    <span className="text-[11px] text-slate-400">Time Complexity</span>
                    <p className="mt-1 font-mono text-xs font-bold text-emerald-400">
                      {selectedProblem.optimalTimeComplexity || 'O(N)'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                    <span className="text-[11px] text-slate-400">Space Complexity</span>
                    <p className="mt-1 font-mono text-xs font-bold text-indigo-400">
                      {selectedProblem.optimalSpaceComplexity || 'O(N)'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {leftTab === 'solution' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-300">
                    {language.toUpperCase()} Reference Solution
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySolutionToEditor}
                    className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    {copiedSolution ? 'Loaded' : 'Load into Editor'}
                  </button>
                </div>

                <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
                  {selectedProblem.solutionCode[language]}
                </pre>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white focus:outline-none"
                >
                  <option value="cpp">C++ (GCC)</option>
                  <option value="python">Python 3</option>
                  <option value="java">Java</option>
                  <option value="javascript">JavaScript</option>
                </select>

                <select
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-300 focus:outline-none"
                >
                  <option value={12}>12px</option>
                  <option value={13}>13px</option>
                  <option value={15}>15px</option>
                  <option value={16}>16px</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>

                <button
                  type="button"
                  onClick={handleResetCode}
                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>
            </div>

            <NativeCodeEditor
              value={code}
              onChange={setCode}
              fontSize={fontSize}
            />

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-800 bg-slate-950 px-4 py-2.5">
              <button
                type="button"
                onClick={() => handleEvaluate('run')}
                disabled={isEvaluating}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
              >
                {isEvaluating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Run Code
              </button>

              <button
                type="button"
                onClick={() => handleEvaluate('submit')}
                disabled={isEvaluating}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-1.5 text-xs font-semibold text-white shadow hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50"
              >
                {isEvaluating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Solution
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-3">
              <div className="flex items-center">
                {[
                  { id: 'testcases', label: 'Test Cases' },
                  { id: 'custom', label: 'Custom Input' },
                  { id: 'report', label: 'Evaluation Report' },
                ].map((t) => {
                  const isActive = consoleTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setConsoleTab(t.id as typeof consoleTab)}
                      className={`border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
                        isActive
                          ? 'border-indigo-500 text-indigo-400'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {evaluation && (
                <span
                  className={`font-mono text-xs font-bold ${
                    evaluation.passedCount === evaluation.totalCount &&
                    (evaluation.passedCount ?? 0) > 0
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }`}
                >
                  {evaluation.status || 'Evaluated'} ({evaluation.passedCount ?? 0}/
                  {evaluation.totalCount ?? currentTestCases.length} Passed)
                </span>
              )}
            </div>

            <div className="p-4">
              {consoleTab === 'testcases' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {currentTestCases.map((_, idx) => {
                      const caseResult = evaluation?.testResults?.[idx];
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveCaseIdx(idx)}
                          className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                            activeCaseIdx === idx
                              ? 'border-indigo-500 bg-indigo-500/20 text-white'
                              : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {caseResult &&
                            (caseResult.passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-red-400" />
                            ))}
                          Case {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  {currentTestCases[activeCaseIdx] && (
                    <div className="grid gap-3 sm:grid-cols-3 font-mono text-xs">
                      <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                        <span className="text-[10px] text-slate-500 block mb-1">
                          Input
                        </span>
                        <span className="text-slate-200">
                          {currentTestCases[activeCaseIdx].input}
                        </span>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                        <span className="text-[10px] text-slate-500 block mb-1">
                          Expected Output
                        </span>
                        <span className="text-emerald-300">
                          {currentTestCases[activeCaseIdx].expectedOutput}
                        </span>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                        <span className="text-[10px] text-slate-500 block mb-1">
                          Your Output
                        </span>
                        <span
                          className={
                            evaluation?.testResults?.[activeCaseIdx]
                              ? evaluation.testResults[activeCaseIdx].passed
                                ? 'text-emerald-400'
                                : 'text-red-400'
                              : 'text-slate-500'
                          }
                        >
                          {evaluation?.testResults?.[activeCaseIdx]?.actualOutput || '—'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {consoleTab === 'custom' && (
                <div className="space-y-3">
                  <textarea
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    rows={2}
                    placeholder="Enter custom input..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                  {evaluation?.customOutput && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-indigo-200">
                      {evaluation.customOutput}
                    </div>
                  )}
                </div>
              )}

              {consoleTab === 'report' && (
                <div>
                  {!evaluation ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Submit your solution to view AI complexity analysis and test results.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5 text-xs">
                        <span
                          className={`font-bold ${
                            evaluation.passedCount === evaluation.totalCount &&
                            (evaluation.passedCount ?? 0) > 0
                              ? 'text-emerald-400'
                              : 'text-red-400'
                          }`}
                        >
                          {evaluation.status || 'Evaluated'}
                        </span>

                        <div className="flex items-center gap-4 font-mono text-slate-300">
                          <span>Time: <strong className="text-indigo-300">{evaluation.timeComplexity}</strong></span>
                          <span>Space: <strong className="text-purple-300">{evaluation.spaceComplexity}</strong></span>
                          <span className="text-emerald-400 font-bold">Score: {evaluation.score}/100</span>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-slate-200">
                        {evaluation.feedback}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};