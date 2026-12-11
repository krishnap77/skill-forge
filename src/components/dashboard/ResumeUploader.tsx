'use client';

import { useState } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Award,
  Briefcase,
  GraduationCap,
  HelpCircle,
  Target,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { saveParsedResumeToProfile } from '@/lib/firebase/resumeService';
import { ParsedResumeData } from '@/types/auth';
import toast from 'react-hot-toast';

const extractTextFromPdfInBrowser = async (file: File): Promise<string> => {
  try {
    const win = window as unknown as {
      pdfjsLib?: {
        GlobalWorkerOptions: { workerSrc: string };
        getDocument: (data: { data: ArrayBuffer }) => {
          promise: Promise<{
            numPages: number;
            getPage: (num: number) => Promise<{
              getTextContent: () => Promise<{
                items: Array<{
                  str?: string;
                  transform?: number[];
                  width?: number;
                  hasEOL?: boolean;
                }>;
              }>;
            }>;
          }>;
        };
      };
    };

    if (!win.pdfjsLib) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load PDF reader'));
        document.head.appendChild(script);
      });
    }

    if (!win.pdfjsLib) return '';

    win.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await win.pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let lastY: number | null = null;
      let lastEndX: number | null = null;
      let pageText = '';

      for (const item of content.items) {
        const text = item.str || '';
        if (!text) continue;

        const currentX = item.transform ? item.transform[4] : null;
        const currentY = item.transform ? item.transform[5] : null;
        const itemWidth = item.width ?? text.length * 4.5;

        if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 4.5) {
          pageText += '\n';
          lastEndX = null;
        } else if (lastEndX !== null && currentX !== null) {
          const gap = currentX - lastEndX;
          if (gap > 2.5 && !pageText.endsWith(' ') && !text.startsWith(' ')) {
            pageText += ' ';
          }
        }

        pageText += text;
        if (item.hasEOL) {
          pageText += '\n';
          lastEndX = null;
        } else if (currentX !== null) {
          lastEndX = currentX + itemWidth;
        }

        if (currentY !== null) {
          lastY = currentY;
        }
      }

      fullText += pageText + '\n';
    }

    return fullText.trim();
  } catch (err) {
    console.warn('Browser PDF text extraction warning:', err);
    return '';
  }
};

export const ResumeUploader = () => {
  const { user, setUser } = useAuthStore();
  const [isParsing, setIsParsing] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  if (!user) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a valid PDF file');
      return;
    }

    setFileName(file.name);
    setIsParsing(true);

    try {
      const extractedText = await extractTextFromPdfInBrowser(file);

      const formData = new FormData();
      formData.append('resume', file);
      formData.append('resumeText', extractedText);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 14000);

      const response = await fetch('/api/resume/parse', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to parse resume');
      }

      const parsedData: ParsedResumeData = result.data;

      setUser({
        ...user,
        parsedResume: parsedData,
      });
      setIsParsing(false);
      toast.success('Resume analyzed successfully');

      saveParsedResumeToProfile(user.uid, file.name, parsedData).catch((err) =>
        console.warn('Firestore save warning:', err)
      );
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'AbortError'
          ? 'Request timed out. Please try uploading again.'
          : err instanceof Error
          ? err.message
          : 'Error analyzing resume';
      toast.error(message);
      setIsParsing(false);
    } finally {
      e.target.value = '';
    }
  };

  const parsed = user.parsedResume;
  const atsScore = parsed?.atsScore ?? 80;

  return (
    <div className="w-full space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              AI Resume Analyzer & ATS Profiler
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Upload your PDF resume for ATS scoring, skill categorization, and personalized project questions
            </p>
          </div>
          {parsed && (
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> ATS Indexed
            </span>
          )}
        </div>

        <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/60 p-8 transition hover:border-indigo-500/60">
          {isParsing ? (
            <div className="flex flex-col items-center space-y-3 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
              <p className="text-xs font-semibold text-slate-200">
                Extracting resume sections, project architecture, and academic credentials...
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-2 text-center">
              <UploadCloud className="h-9 w-9 text-indigo-400" />
              <p className="text-xs font-semibold text-slate-200">
                {fileName ? `Uploaded: ${fileName}` : 'Click to Upload PDF Resume'}
              </p>
              <p className="text-[11px] text-slate-500">
                Supports single or multi-column PDF resumes up to 5MB
              </p>
            </div>
          )}
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            disabled={isParsing}
            className="hidden"
          />
        </label>
      </div>

      {parsed && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center lg:col-span-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Overall ATS Score
              </span>
              <div
                className={`mt-4 flex h-28 w-28 flex-col items-center justify-center rounded-full border-4 ${
                  atsScore >= 80
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                    : atsScore >= 65
                    ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                    : 'border-red-500 bg-red-500/10 text-red-400'
                }`}
              >
                <span className="text-3xl font-extrabold">{atsScore}</span>
                <span className="text-[11px] text-slate-400">/ 100</span>
              </div>

              {parsed.candidateName && (
                <h3 className="mt-4 text-base font-bold text-white">
                  {parsed.candidateName}
                </h3>
              )}
              {parsed.targetRoleFit && (
                <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                  <Target className="h-3.5 w-3.5" /> {parsed.targetRoleFit}
                </span>
              )}
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-8">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  Executive Summary
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-200">
                  {parsed.summary}
                </p>
              </div>

              {parsed.sectionScores && (
                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  {[
                    { label: 'Technical Depth', val: parsed.sectionScores.technicalDepth },
                    { label: 'Project Complexity', val: parsed.sectionScores.projectComplexity },
                    { label: 'Impact & Metrics', val: parsed.sectionScores.impactAndMetrics },
                    { label: 'ATS Readability', val: parsed.sectionScores.atsReadability },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                    >
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-300">{item.label}</span>
                        <span className="text-indigo-400">{item.val}%</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                          style={{ width: `${Math.min(100, Math.max(0, item.val))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <Award className="h-4 w-4" /> Key Strengths
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-300">
                {(parsed.strengths || []).map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-400">✓</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                <AlertTriangle className="h-4 w-4" /> Improvements
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-300">
                {(parsed.improvements || []).map((imp, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400">•</span>
                    <span>{imp}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-400">
                <Layers className="h-4 w-4" /> Missing ATS Keywords
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {(parsed.missingKeywords || []).map((kw, i) => (
                  <span
                    key={i}
                    className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-xs text-purple-300"
                  >
                    + {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <FileText className="h-4 w-4 text-indigo-400" />
              Extracted Projects & Expected Interview Questions
            </h3>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {parsed.projects.map((proj, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-5 space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-white">{proj.name}</h4>
                      {proj.complexity && (
                        <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                          {proj.complexity}
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {proj.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(proj.techStack || []).map((t, i) => (
                        <span
                          key={i}
                          className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-indigo-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {proj.interviewQuestions && proj.interviewQuestions.length > 0 && (
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-1.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-300">
                        <HelpCircle className="h-3.5 w-3.5" /> Expected Questions:
                      </p>
                      <ul className="space-y-1 text-[11px] text-slate-300">
                        {proj.interviewQuestions.map((q, qIdx) => (
                          <li key={qIdx}>• {q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <Briefcase className="h-4 w-4 text-indigo-400" />
                Work Experience & Internships
              </h3>
              <div className="mt-4 space-y-4">
                {parsed.experience.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No prior work experience listed in the resume.
                  </p>
                ) : (
                  parsed.experience.map((exp, idx) => (
                    <div key={idx} className="border-l-2 border-indigo-500 pl-3 space-y-1">
                      <p className="text-sm font-semibold text-white">
                        {exp.role}{' '}
                        <span className="text-indigo-400">@ {exp.company}</span>
                      </p>
                      <p className="text-xs text-slate-500">{exp.duration}</p>
                      <ul className="mt-1 space-y-1 text-xs text-slate-300">
                        {(exp.highlights || []).map((h, hIdx) => (
                          <li key={hIdx}>• {h}</li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <GraduationCap className="h-4 w-4 text-indigo-400" />
                Education
              </h3>
              <div className="mt-4 space-y-4">
                {(parsed.education || []).map((edu, idx) => (
                  <div key={idx} className="border-l-2 border-purple-500 pl-3 space-y-1">
                    <p className="text-sm font-semibold text-white">{edu.degree}</p>
                    <p className="text-xs text-slate-300">{edu.institution}</p>
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      {edu.year && <span>{edu.year}</span>}
                      {edu.score && (
                        <span className="rounded bg-indigo-500/10 px-2 py-0.5 text-indigo-300">
                          {edu.score}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};