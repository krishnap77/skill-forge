'use client';

import { useRef, useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { saveParsedResumeToProfile } from '@/lib/firebase/resumeService';
import { ParsedResumeData } from '@/types/auth';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Meter } from '@/components/ui/Meter';
import { Panel } from '@/components/ui/Panel';
import {
  EmptyPanel,
  NoticePanel,
  SkeletonBlock,
} from '@/components/ui/States';
import toast from 'react-hot-toast';

type UploadStage =
  | 'idle'
  | 'dragover'
  | 'uploading'
  | 'parsing'
  | 'over5mb'
  | 'error';

const MAX_PDF_BYTES = 5 * 1024 * 1024;
const RING_CIRCUMFERENCE = 314.2;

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
        script.src =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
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

        if (
          lastY !== null &&
          currentY !== null &&
          Math.abs(currentY - lastY) > 4.5
        ) {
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
  } catch {
    return '';
  }
};

export const ResumeUploader = () => {
  const { user, setUser } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [stage, setStage] = useState<UploadStage>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  if (!user) return null;

  const parsed = user.parsedResume;
  const isBusy = stage === 'uploading' || stage === 'parsing';

  const processFile = async (file: File) => {
    setErrorMessage(null);

    if (file.type !== 'application/pdf') {
      setStage('error');
      setErrorMessage(
        'Only PDF files are supported. Export your resume as a PDF and try again.'
      );
      toast.error('Please upload a valid PDF file');
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setStage('over5mb');
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setErrorMessage(
        `${file.name} is ${sizeMb} MB. The maximum allowed size is 5 MB.`
      );
      toast.error('File exceeds the 5 MB limit');
      return;
    }

    setFileName(file.name);
    setStage('uploading');

    try {
      const extractedText = await extractTextFromPdfInBrowser(file);

      setStage('parsing');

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

      const result = (await response.json()) as {
        data?: ParsedResumeData;
        error?: string;
      };

      if (!response.ok || !result.data) {
        throw new Error(
          result.error || 'Could not parse your PDF. Try a text-based PDF.'
        );
      }

      const parsedData = result.data;

      setUser({
        ...user,
        parsedResume: parsedData,
      });
      setStage('idle');
      toast.success('Resume analysed');

      saveParsedResumeToProfile(user.uid, file.name, parsedData).catch(() => {
        // Non-blocking Firestore persistence
      });
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'AbortError'
          ? 'The analysis request timed out. Please try uploading again.'
          : err instanceof Error
          ? err.message
          : 'Could not analyse your resume. Please try again.';
      setStage('error');
      setErrorMessage(message);
      toast.error(message);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (isBusy) return;
    setStage('idle');
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isBusy && stage !== 'dragover') {
      setStage('dragover');
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (stage === 'dragover') {
      setStage('idle');
    }
  };

  const atsScore: number | null =
    typeof parsed?.atsScore === 'number'
      ? Math.min(100, Math.max(0, Math.round(parsed.atsScore)))
      : null;

  const ringStrokeColor =
    atsScore === null
      ? 'var(--tr)'
      : atsScore >= 75
      ? 'var(--gd)'
      : atsScore >= 50
      ? 'var(--wn)'
      : 'var(--er)';

  const ringDash =
    atsScore !== null
      ? `${((atsScore / 100) * RING_CIRCUMFERENCE).toFixed(1)} ${RING_CIRCUMFERENCE}`
      : `0 ${RING_CIRCUMFERENCE}`;

  const improvements = parsed?.improvements ?? [];
  const strengths = parsed?.strengths ?? [];
  const missingKeywords = parsed?.missingKeywords ?? [];
  const skills = parsed?.skills ?? [];
  const projects = parsed?.projects ?? [];
  const experience = parsed?.experience ?? [];
  const education = parsed?.education ?? [];

  const emptySections: string[] = [];
  if (parsed) {
    if (skills.length === 0) emptySections.push('skills');
    if (projects.length === 0) emptySections.push('projects');
    if (education.length === 0) emptySections.push('education');
  }

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display mb-2.5 text-[clamp(34px,4.4vw,52px)] font-bold leading-[1.06] tracking-[-0.05em] text-[var(--ink)]">
            Resume and profile
          </h1>
          <p className="mb-8 max-w-[46ch] text-[17px] leading-[1.6] text-[var(--mu)]">
            {parsed
              ? `${
                  fileName ? `${fileName} was analysed.` : 'Your resume was analysed.'
                } Here is how an applicant tracking system reads it.`
              : 'Upload a text-based PDF resume to check your ATS score, missing keywords, and likely interview questions.'}
          </p>
        </div>

        <div className="pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            disabled={isBusy}
            aria-label="Upload resume PDF"
            className="hidden"
          />
          <Button
            variant={parsed ? 'secondary' : 'primary'}
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            {stage === 'uploading'
              ? 'Uploading PDF...'
              : stage === 'parsing'
              ? 'Analysing resume...'
              : parsed
              ? 'Upload new PDF'
              : 'Upload PDF resume'}
          </Button>
        </div>
      </div>

      {/* Drag-and-drop Upload Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        role="button"
        tabIndex={0}
        aria-label="Drop a PDF resume here or press Enter to choose a file"
        onClick={() => {
          if (!isBusy) fileInputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (!isBusy && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`mb-6 cursor-pointer rounded-[20px] px-7 py-6 transition-colors duration-200 ${
          stage === 'dragover'
            ? 'bg-[var(--acs)] text-[var(--ac)]'
            : 'bg-[var(--fl)] hover:bg-[var(--hv)]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[15px] font-semibold text-[var(--ink)]">
              {stage === 'dragover'
                ? 'Drop your PDF here to start analysis'
                : stage === 'uploading'
                ? `Reading ${fileName ?? 'your PDF'}...`
                : stage === 'parsing'
                ? 'Extracting skills, projects, and ATS scores...'
                : fileName
                ? `${fileName} — drop another PDF here to re-analyse`
                : 'Drop a PDF resume here, or click to browse'}
            </p>
            <p className="mt-1 text-[13.5px] text-[var(--mu)]">
              Text-based PDF files up to 5 MB.
            </p>
          </div>
          {isBusy && (
            <span className="font-mono text-[13px] text-[var(--ac)]">
              {stage === 'uploading' ? 'Step 1 of 2' : 'Step 2 of 2'}
            </span>
          )}
        </div>
      </div>

      {/* Over 5 MB or Parse Error Banner */}
      {(stage === 'over5mb' || stage === 'error') && errorMessage && (
        <div className="mb-8">
          <NoticePanel
            tone={stage === 'over5mb' ? 'warning' : 'error'}
            title={
              stage === 'over5mb'
                ? 'File is larger than 5 MB'
                : 'Could not analyse resume'
            }
            description={errorMessage}
            actionLabel="Choose another PDF"
            onAction={() => {
              setStage('idle');
              setErrorMessage(null);
              fileInputRef.current?.click();
            }}
          />
        </div>
      )}

      {/* Loading Skeleton State while Uploading / Parsing */}
      {isBusy && (
        <div
          aria-label="Analysing resume"
          className="mt-6 space-y-6"
        >
          <SkeletonBlock className="h-[230px] rounded-[26px]" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <SkeletonBlock className="h-[180px] rounded-[20px]" />
            <SkeletonBlock className="h-[180px] rounded-[20px]" />
          </div>
        </div>
      )}

      {/* Empty State when no resume is stored yet */}
      {!parsed && !isBusy && (
        <div className="mt-6">
          <EmptyPanel
            title="No resume analysed yet"
            description="Upload your PDF resume to see your ATS score, four section meters, missing keywords, and project interview questions."
            actionLabel="Upload PDF resume"
            onAction={() => fileInputRef.current?.click()}
          />
        </div>
      )}

      {/* Parsed Resume View */}
      {parsed && !isBusy && (
        <>
          {/* Partial-empty parse notice */}
          {emptySections.length > 0 && (
            <div className="mb-8">
              <NoticePanel
                tone="warning"
                title="Some sections returned empty"
                description={`The parser could not find ${emptySections.join(
                  ', '
                )} in this PDF. If your resume is a scanned image or uses heavy graphics, try exporting a plain text-based PDF.`}
              />
            </div>
          )}

          {/* ATS Ring & Four Section Meters */}
          <Panel
            radius="xl"
            className="flex flex-wrap items-center gap-7 px-7 py-7 sm:gap-14 sm:px-[52px] sm:py-[44px]"
          >
            <svg
              width="132"
              height="132"
              viewBox="0 0 120 120"
              role="img"
              aria-label={
                atsScore !== null
                  ? `ATS score ${atsScore} out of 100`
                  : 'ATS score not available'
              }
              className="shrink-0"
            >
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="var(--tr)"
                strokeWidth="9"
              />
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={ringStrokeColor}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={ringDash}
                transform="rotate(-90 60 60)"
                className="sf-ring-draw"
              />
              <text
                x="60"
                y="67"
                textAnchor="middle"
                fontSize="32"
                fontWeight="700"
                fill="var(--ink)"
                className="font-display sf-tabular"
              >
                {atsScore !== null ? atsScore : '—'}
              </text>
            </svg>

            <div className="min-w-[260px] max-w-[520px] flex-1 space-y-5">
              <Meter
                label="Technical depth"
                value={parsed.sectionScores?.technicalDepth ?? null}
                tone="accent"
              />
              <Meter
                label="Project complexity"
                value={parsed.sectionScores?.projectComplexity ?? null}
                tone="violet"
              />
              <Meter
                label="Impact and metrics"
                value={parsed.sectionScores?.impactAndMetrics ?? null}
                tone="amber"
              />
              <Meter
                label="ATS readability"
                value={parsed.sectionScores?.atsReadability ?? null}
                tone="green"
              />
            </div>
          </Panel>

          {/* Two Columns: What to fix + Strengths | Keywords to add + Skills found */}
          <div className="mt-[60px] grid grid-cols-1 gap-12 lg:mt-[80px] lg:grid-cols-[1.4fr_1fr] lg:gap-[72px]">
            <div>
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                What to fix
              </h2>

              {improvements.length === 0 ? (
                <p className="text-[15px] text-[var(--mu)]">
                  No specific revision items were returned for this resume.
                </p>
              ) : (
                <div className="space-y-3.5 text-[15px] leading-[1.6] text-[var(--ink)]">
                  {improvements.map((item, idx) => (
                    <p key={idx} className="m-0">
                      {item}
                    </p>
                  ))}
                </div>
              )}

              {strengths.length > 0 && (
                <div className="mt-10">
                  <h2 className="font-display mb-4 text-[22px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                    What works well
                  </h2>
                  <div className="space-y-2.5 text-[15px] leading-[1.6] text-[var(--mu)]">
                    {strengths.map((item, idx) => (
                      <p key={idx} className="m-0">
                        {item}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Keywords to add
              </h2>

              {missingKeywords.length === 0 ? (
                <p className="text-[14.5px] text-[var(--mu)]">
                  No missing keywords flagged for your target track.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {missingKeywords.map((kw, idx) => (
                    <Chip key={idx} tone="warning">
                      {kw}
                    </Chip>
                  ))}
                </div>
              )}

              <h2 className="font-display mb-[22px] mt-10 text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Skills found
              </h2>

              {skills.length === 0 ? (
                <p className="text-[14.5px] text-[var(--mu)]">
                  No technical skills were detected in this PDF.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, idx) => (
                    <Chip key={idx} tone="accent">
                      {skill}
                    </Chip>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Projects & Expected Interview Questions */}
          <section className="mt-[60px] lg:mt-[80px]">
            <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
              Your projects and the questions they will raise
            </h2>

            {projects.length === 0 ? (
              <EmptyPanel
                title="No projects extracted"
                description="We could not find a Projects section in your PDF. Make sure your resume uses a clear 'Projects' heading and re-upload."
              />
            ) : (
              <div className="space-y-4">
                {projects.map((proj, idx) => (
                  <Panel
                    key={idx}
                    radius="lg"
                    interactive
                    className="px-7 py-6 sm:px-[34px] sm:py-[30px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-display text-[17px] font-semibold text-[var(--ink)]">
                        {proj.name}
                      </h3>
                      {proj.complexity && (
                        <Chip tone="accent">{proj.complexity}</Chip>
                      )}
                    </div>

                    {proj.description && (
                      <p className="mt-2 mb-3 text-[14.5px] leading-[1.6] text-[var(--mu)]">
                        {proj.description}
                      </p>
                    )}

                    {proj.techStack && proj.techStack.length > 0 && (
                      <div className="mb-4 flex flex-wrap gap-1.5">
                        {proj.techStack.map((tech, tIdx) => (
                          <Chip key={tIdx} tone="default">
                            {tech}
                          </Chip>
                        ))}
                      </div>
                    )}

                    {proj.interviewQuestions &&
                      proj.interviewQuestions.length > 0 && (
                        <div className="space-y-1.5">
                          {proj.interviewQuestions.map((question, qIdx) => (
                            <p
                              key={qIdx}
                              className="m-0 text-[14.5px] leading-[1.55] text-[var(--ink)]"
                            >
                              <span
                                className="mr-1.5 font-semibold"
                                style={{ color: 'var(--ac)' }}
                              >
                                Q.
                              </span>
                              {question}
                            </p>
                          ))}
                        </div>
                      )}
                  </Panel>
                ))}
              </div>
            )}
          </section>

          {/* Experience & Education (Existing App Data Preserved) */}
          <section className="mt-[60px] grid grid-cols-1 gap-8 lg:mt-[80px] lg:grid-cols-2">
            <div>
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Experience
              </h2>

              {experience.length === 0 ? (
                <Panel radius="lg" className="px-7 py-6">
                  <p className="m-0 text-[14.5px] text-[var(--mu)]">
                    No internships or work experience entries were found in this
                    resume.
                  </p>
                </Panel>
              ) : (
                <div className="space-y-4">
                  {experience.map((exp, idx) => (
                    <Panel
                      key={idx}
                      radius="lg"
                      interactive
                      className="px-7 py-6"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-[16px] font-semibold text-[var(--ink)]">
                          {exp.role}
                          {exp.company ? ` · ${exp.company}` : ''}
                        </h3>
                        {exp.duration && (
                          <span className="font-mono text-[13px] text-[var(--mu)]">
                            {exp.duration}
                          </span>
                        )}
                      </div>

                      {exp.highlights && exp.highlights.length > 0 && (
                        <ul className="mt-3 space-y-1.5 pl-4 text-[14px] text-[var(--mu)]">
                          {exp.highlights.map((bullet, hIdx) => (
                            <li key={hIdx}>{bullet}</li>
                          ))}
                        </ul>
                      )}
                    </Panel>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className="font-display mb-[22px] text-[26px] font-bold tracking-[-0.015em] text-[var(--ink)]">
                Education
              </h2>

              {education.length === 0 ? (
                <Panel radius="lg" className="px-7 py-6">
                  <p className="m-0 text-[14.5px] text-[var(--mu)]">
                    No education entries were detected in this resume.
                  </p>
                </Panel>
              ) : (
                <div className="space-y-4">
                  {education.map((edu, idx) => (
                    <Panel
                      key={idx}
                      radius="lg"
                      interactive
                      className="px-7 py-6"
                    >
                      <h3 className="font-display text-[16px] font-semibold text-[var(--ink)]">
                        {edu.degree}
                      </h3>
                      <p className="mt-1 mb-0 text-[14.5px] text-[var(--mu)]">
                        {edu.institution}
                      </p>
                      {(edu.year || edu.score) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-[13px] text-[var(--mu)]">
                          {edu.year && <span>{edu.year}</span>}
                          {edu.score && (
                            <Chip tone="accent">{edu.score}</Chip>
                          )}
                        </div>
                      )}
                    </Panel>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};