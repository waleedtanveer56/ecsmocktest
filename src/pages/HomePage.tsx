import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileCheck2,
  Info,
  Play,
  Printer,
  Trash2,
} from 'lucide-react';
import type { LocalAttemptState } from '../../shared/types';
import { formatCountdown, formatDurationMs } from '../../shared/utils';
import { MultiSeriesLineChart } from '../components/Charts';
import { EngiPremiumPromotionCard } from '../components/EngiPremiumPromotionCard';
import { EngiPremiumPromotionModal } from '../components/EngiPremiumPromotionModal';
import { WhatsAppChannelCard } from '../components/WhatsAppChannelCard';
import { YouTubeChannelCard } from '../components/YouTubeChannelCard';
import { ENGI_PROMO_DELAY_MS, SOCIAL_SECTION_COPY } from '../config/socialAndPromo';
import { MOCK_TEST_CATALOG } from '../data/mockCatalog';
import { buildCrossPaperProgressRows } from '../lib/diagnostics';
import {
  clearActiveAttempt,
  clearAllSavedAttempts,
  clearSubmittedAttempt,
  getActiveAttempt,
  listSubmittedAttempts,
  startNewMockAttempt,
} from '../lib/localExamStore';
import {
  markPromoDismissedForSession,
  shouldScheduleEngiPromoPopup,
} from '../lib/promoSession';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [imgError, setImgError] = useState(false);
  const [activeAttempt, setActiveAttempt] = useState<LocalAttemptState | null>(null);
  const [submittedAttempts, setSubmittedAttempts] = useState<LocalAttemptState[]>([]);
  const [confirmResetMockId, setConfirmResetMockId] = useState<string | null>(null);
  const [showEngiPromo, setShowEngiPromo] = useState(false);
  const inMemoryPromoDismissedRef = useRef(false);

  const refreshLocalState = () => {
    setActiveAttempt(getActiveAttempt());
    setSubmittedAttempts(listSubmittedAttempts());
  };

  useEffect(() => {
    const currentActive = getActiveAttempt();
    setActiveAttempt(currentActive);
    setSubmittedAttempts(listSubmittedAttempts());

    const hasInProgressExam = Boolean(currentActive && currentActive.status === 'in_progress');
    if (
      !shouldScheduleEngiPromoPopup({
        pathname: window.location.pathname,
        hasInProgressExam,
        inMemoryDismissed: inMemoryPromoDismissedRef.current,
      })
    ) {
      return;
    }

    const timerId = window.setTimeout(() => {
      const cleanPath = (window.location.pathname || '/').split('#')[0] || '/';
      const latestActive = getActiveAttempt();
      const activeNow = Boolean(latestActive && latestActive.status === 'in_progress');
      if (cleanPath !== '/' || activeNow || inMemoryPromoDismissedRef.current) {
        return;
      }
      inMemoryPromoDismissedRef.current = true;
      markPromoDismissedForSession();
      setShowEngiPromo(true);
    }, ENGI_PROMO_DELAY_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, []);

  const handleDismissEngiPromo = useCallback(() => {
    inMemoryPromoDismissedRef.current = true;
    markPromoDismissedForSession();
    setShowEngiPromo(false);
  }, []);

  const handleStartMock = (mockTestId: string) => {
    const meta = MOCK_TEST_CATALOG.find((m) => m.mockTestId === mockTestId);
    if (!meta) return;

    if (activeAttempt && activeAttempt.status === 'in_progress') {
      setConfirmResetMockId(mockTestId);
      return;
    }

    startNewMockAttempt(meta);
    onNavigate('/exam');
  };

  const confirmOverwriteAndStart = () => {
    if (!confirmResetMockId) return;
    const meta = MOCK_TEST_CATALOG.find((m) => m.mockTestId === confirmResetMockId);
    setConfirmResetMockId(null);
    if (!meta) return;
    clearActiveAttempt();
    startNewMockAttempt(meta);
    onNavigate('/exam');
  };

  const handleClearAllSaved = () => {
    clearAllSavedAttempts();
    refreshLocalState();
  };

  const handleDeleteSingleSubmitted = (attemptId: string) => {
    clearSubmittedAttempt(attemptId);
    refreshLocalState();
  };

  const remainingTotalSec = activeAttempt
    ? Math.max(0, Math.floor((activeAttempt.totalExpiryTime - Date.now()) / 1000))
    : 0;

  const progressRows = buildCrossPaperProgressRows(submittedAttempts);
  const chartLabels = progressRows.map((r) => r.shortLabel);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-[#E2E8F0] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
                Independent Practice Platform · ICAP ECS &amp; Aptis General Format
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#172033] text-balance leading-[1.12]">
                ICAP ECS Practice Lab
              </h1>
              <p className="mt-3 text-lg sm:text-xl font-semibold text-[#2563EB]">
                Practice. Evaluate. Improve.
              </p>
              <p className="mt-4 text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl">
                Attempt full-length 110-minute English Communication Skills mock examinations, inspect diagnostic topic reports, and evaluate writing with model responses and structured rubrics.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => document.getElementById('mock-papers')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                  Start Free Mock Test
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => document.getElementById('format')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#172033] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
                >
                  Explore Examination Format
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2.5 gap-y-1.5 text-xs font-medium text-[#64748B]">
                <span className="whitespace-nowrap">110-Minute Timed Simulation</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="whitespace-nowrap">{MOCK_TEST_CATALOG.length} Complete Mock Papers</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="whitespace-nowrap">No Registration or CRN</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-stretch">
              <div className="w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#EFF6FF] flex items-center justify-center min-h-[260px]">
                {!imgError ? (
                  <img
                    src="/src/assets/images/hero_ecs_assessment_1797491007982.jpg"
                    alt="Clean academic study desk showing English reading passages and self-assessment materials"
                    width={1200}
                    height={800}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-10 text-center space-y-3">
                    <BookOpen className="w-12 h-12 text-[#2563EB] mx-auto" />
                    <p className="text-sm font-semibold text-[#172033]">ECS Practice Lab Assessment Environment</p>
                    <p className="text-xs text-[#64748B]">Core 25m · Reading 35m · Writing 50m</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mock Test Selection & Saved Browser Session */}
      <section id="mock-papers" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 print:hidden">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172033]">Choose a Mock Examination</h2>
            <p className="mt-1.5 text-sm text-[#64748B] max-w-2xl">
              Every attempt shuffles MCQ option order and Reading Part 4 headings locally. Complete explanations, passage evidence, and the 4-level Writing self-assessment rubric unlock after submission.
            </p>
          </div>
          {(activeAttempt || submittedAttempts.length > 0) && (
            <button
              type="button"
              onClick={handleClearAllSaved}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#DC2626] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Saved Attempt
            </button>
          )}
        </div>

        {/* Active In-Progress Attempt Banner */}
        {activeAttempt && activeAttempt.status === 'in_progress' && (
          <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#2563EB]">Saved Active Examination in This Browser</p>
              <h3 className="text-base font-bold text-[#172033]">{activeAttempt.mockTestTitle}</h3>
              <p className="text-xs text-[#64748B] tabular-nums">
                Current section: <strong className="uppercase text-[#172033]">{activeAttempt.currentSection}</strong> ·
                Total time left: <strong className="font-mono text-[#172033]">{formatCountdown(remainingTotalSec)}</strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  clearActiveAttempt();
                  refreshLocalState();
                }}
                className="px-3.5 py-2 text-xs font-medium text-[#64748B] bg-white border border-[#CBD5E1] hover:text-[#DC2626] rounded-lg cursor-pointer"
              >
                Discard Active Attempt
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/exam')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Resume Examination
              </button>
            </div>
          </div>
        )}

        {/* 3 Mock Paper Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
          {MOCK_TEST_CATALOG.map((mock, idx) => (
            <div
              key={mock.mockTestId}
              className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs flex flex-col justify-between gap-5 hover:border-[#BFDBFE] transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
                  <span className="font-mono font-semibold text-[#2563EB]">Paper 0{idx + 1}</span>
                  <span className="font-mono tabular-nums">110 mins · {mock.totalQuestionsCount} tasks</span>
                </div>
                <h3 className="mt-2.5 text-lg font-bold text-[#172033] leading-snug">{mock.title}</h3>
                <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{mock.description}</p>
                <p className="mt-3 text-xs text-[#172033] font-medium">
                  <span className="text-[#64748B] font-normal">Difficulty &amp; Skill Focus: </span>
                  {mock.difficultyFocus}
                </p>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span>Core {mock.coreDuration}m · Reading {mock.readingDuration}m · Writing {mock.writingDuration}m</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartMock(mock.mockTestId)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                >
                  Start Mock {idx + 1}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Cross-Paper Progress Dashboard (Local Browser History) */}
        {submittedAttempts.length > 0 && (
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                  <h3 className="text-lg font-bold text-[#172033]">Cross-Paper Progress Dashboard</h3>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                  Tracking your last {submittedAttempts.length} completed mock {submittedAttempts.length === 1 ? 'attempt' : 'attempts'} in this browser.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#172033] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#CBD5E1] rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Progress
                </button>
                <button
                  type="button"
                  onClick={handleClearAllSaved}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#DC2626] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear All History
                </button>
              </div>
            </div>

            {/* Progress Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#172033]">
                  Core &amp; Reading Trend (%)
                </h4>
                <MultiSeriesLineChart
                  labels={chartLabels}
                  ariaLabel="Core and Reading percentage progression"
                  series={[
                    { name: 'Core (/50)', color: '#2563EB', values: progressRows.map((r) => r.corePercent) },
                    { name: 'Reading (/29)', color: '#15803D', values: progressRows.map((r) => r.readingPercent) },
                    {
                      name: 'Overall (/79)',
                      color: '#64748B',
                      dashed: true,
                      values: progressRows.map((r) => r.objectiveAccuracyPercent),
                    },
                  ]}
                />
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#172033]">
                  Grammar &amp; Vocabulary Trend (%)
                </h4>
                <MultiSeriesLineChart
                  labels={chartLabels}
                  ariaLabel="Grammar and Vocabulary percentage progression"
                  series={[
                    {
                      name: 'Grammar (/25)',
                      color: '#2563EB',
                      values: progressRows.map((r) => Math.round((r.grammarScore / 25) * 100)),
                    },
                    {
                      name: 'Vocabulary (/25)',
                      color: '#B45309',
                      values: progressRows.map((r) => Math.round((r.vocabScore / 25) * 100)),
                    },
                  ]}
                />
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#172033]">
                  Reading Parts 1–4 Trend (%)
                </h4>
                <MultiSeriesLineChart
                  labels={chartLabels}
                  ariaLabel="Reading Part 1 to Part 4 progression"
                  series={[
                    { name: 'Part 1', color: '#2563EB', values: progressRows.map((r) => r.readingP1Percent) },
                    { name: 'Part 2', color: '#15803D', values: progressRows.map((r) => r.readingP2Percent) },
                    { name: 'Part 3', color: '#B45309', values: progressRows.map((r) => r.readingP3Percent) },
                    { name: 'Part 4', color: '#DC2626', values: progressRows.map((r) => r.readingP4Percent) },
                  ]}
                />
              </div>
            </div>

            {/* Attempt History Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                    <th className="py-2.5 pr-3 font-semibold">Paper &amp; Date</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Core (/50)</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Reading (/29)</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Objective (/79)</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Change</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Active Time</th>
                    <th className="py-2.5 font-semibold text-right print:hidden">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {[...progressRows].reverse().map((row) => (
                    <tr key={row.attemptId}>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-[#172033]">{row.mockTestTitle}</p>
                        <p className="text-[11px] text-[#64748B] tabular-nums">
                          {new Date(row.submissionTime).toLocaleString()}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-[#172033]">
                        {row.coreScore}/{row.coreMax} ({row.corePercent}%)
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-[#172033]">
                        {row.readingScore}/{row.readingMax} ({row.readingPercent}%)
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums font-bold text-[#2563EB]">
                        {row.objectiveAccuracyPercent}%
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums font-semibold">
                        {row.deltaFromPrevious === null ? (
                          <span className="text-[#64748B]">—</span>
                        ) : row.deltaFromPrevious > 0 ? (
                          <span className="text-[#15803D]">+{row.deltaFromPrevious}%</span>
                        ) : row.deltaFromPrevious < 0 ? (
                          <span className="text-[#DC2626]">{row.deltaFromPrevious}%</span>
                        ) : (
                          <span className="text-[#64748B]">0%</span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-[#64748B]">
                        {formatDurationMs(row.totalTimeMs)}
                      </td>
                      <td className="py-3 text-right print:hidden">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onNavigate(`/results/${row.attemptId}`)}
                            className="px-2.5 py-1.5 font-medium text-[#172033] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded cursor-pointer"
                          >
                            Results
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate(`/solutions/${row.attemptId}`)}
                            className="px-2.5 py-1.5 font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded cursor-pointer"
                          >
                            Solutions
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSingleSubmitted(row.attemptId)}
                            aria-label={`Delete attempt ${row.mockTestTitle}`}
                            className="p-1.5 text-[#64748B] hover:text-[#DC2626] rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3.5 text-xs text-[#B45309] space-y-1">
              <p>
                <strong>Difficulty-Comparability Note:</strong> Each mock paper focuses on distinct business, academic, and technical themes, so fluctuations between Mock 1, Mock 2, and Mock 3 partly reflect topic differences as well as language readiness. Practice percentages do not correspond directly to official Aptis skill scores or CEFR levels.
              </p>
            </div>
          </section>
        )}

        {/* Browser-local persistence notice */}
        <div className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl p-4 flex items-start gap-3 text-xs text-[#64748B]">
          <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <span>
            <strong>Browser-Local Storage Notice:</strong> Active answers, timers, submitted reports, and Writing rubric ratings remain solely in this browser&apos;s local storage—nothing is sent to an external database or account. Clearing browser site data removes saved local attempts.
          </span>
        </div>
      </section>

      {/* How to Use Solutions & Three Feature Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#172033]">Full-Length Mock Examinations</h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Experience authentic Core, Reading, and Writing sections with reload-safe timers, per-attempt option shuffling, local autosave, and strict section locking.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#172033]">Evidence-Backed Answer Keys</h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              After submitting, inspect every Core distractor note, Reading adjacent sentence link, verbatim speaker quote, paraphrase clue, and unused heading rationale.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#172033]">Model Writing &amp; 4-Level Rubric</h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Compare your writing side-by-side with word-count-verified models, confirm your review, and rate 1–4 across Task Achievement, Register, Grammar, Coherence, and more.
            </p>
          </div>
        </div>
      </section>

      {/* Examination Structure */}
      <section id="format" className="bg-[#F1F5F9] border-y border-[#E2E8F0] py-14 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#172033]">Examination Format &amp; Official Requirements</h2>
              <p className="mt-2 text-sm text-[#64748B] max-w-2xl">
                Every mock paper follows the exact 110-minute ICAP English Communication Skills assessment structure and progressive difficulty design.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 bg-white border border-[#E2E8F0] px-4 py-2 rounded-lg text-sm font-semibold text-[#172033] tabular-nums">
              <Clock className="w-4 h-4 text-[#2563EB]" />
              Total: 110 minutes
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
              <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
                <span>Section A</span>
                <span className="font-mono tabular-nums text-[#2563EB] font-semibold">Core: 25 minutes</span>
              </div>
              <h3 className="mt-2 text-lg font-semibold text-[#172033]">Core Test</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#64748B]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 1: 25 Grammar sentence-completion questions (3 options each)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 2: 25 Vocabulary items (matching, definitions, usage, word pairs, collocations)</span>
                </li>
              </ul>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
              <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
                <span>Section B</span>
                <span className="font-mono tabular-nums text-[#2563EB] font-semibold">Reading: 35 minutes</span>
              </div>
              <h3 className="mt-2 text-lg font-semibold text-[#172033]">Reading Comprehension</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#64748B]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 1: 5 sentence comprehension MCQs (3 options each)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 2: 2 text cohesion sentence-ordering tasks (1 fixed + 5 reorderable)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 3: 4 opinions matched across 7 statements</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 4: ~750-word passage with 7 paragraphs &amp; 8 headings (1 extra)</span>
                </li>
              </ul>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
              <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
                <span>Section C</span>
                <span className="font-mono tabular-nums text-[#2563EB] font-semibold">Writing: 50 minutes</span>
              </div>
              <h3 className="mt-2 text-lg font-semibold text-[#172033]">Writing Tasks</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#64748B]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 1: 5 short chat replies (word-level communication)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 2: Short text response (20–30 words)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 3: 3 forum responses (30–40 words each)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>Part 4: Informal email (40–50w) &amp; Formal email (120–150w)</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 text-xs text-[#64748B] max-w-3xl">
              <p className="font-semibold text-[#172033]">
                Official ICAP ECS Requirement Summary (ICAP FAQs dated 3 November 2026)
              </p>
              <p>
                Under ICAP&apos;s official ECS Assessment FAQs (3 November 2026), candidates satisfy ECS with <strong>B2 in Reading (benchmark 38) and B2 in Writing (benchmark 40)</strong>, or <strong>B2 in one skill and B1 in the other</strong> meeting the prescribed average. ICAP issues pass/fail while the British Council Candidate Report supplies detailed Aptis scores and CEFR bands. Practice results on this site do not predict or convert to official scores.
              </p>
            </div>
            <a
              href="https://icap.org.pk/view/?add=per%2Fstudents%2Fexam%2Fecs%2F&file=faqs.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline shrink-0"
            >
              Read ICAP ECS FAQs
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 print:hidden">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#172033]">How Solutions &amp; Self-Assessment Work</h2>
        <p className="mt-2 text-sm text-[#64748B] max-w-2xl">
          Practice first under exam conditions without spoilers, then inspect full diagnostic reports, answer rationales, and model writing comparisons after submission.
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Start without registration',
              desc: 'Pick any of the three full-length mock examinations immediately—no name, CRN, or login required.',
            },
            {
              step: '02',
              title: 'Attempt all timed sections',
              desc: 'Complete Core, Reading, and Writing with reload-safe timers, local autosave, and non-repeating headings.',
            },
            {
              step: '03',
              title: 'Review diagnostic report',
              desc: 'Inspect Core and Reading breakdowns, topic revision lists, time-management stats, and a 7-day plan.',
            },
            {
              step: '04',
              title: 'Compare & rate Writing',
              desc: 'Solutions unlock after submission: study evidence quotes and use the 4-level Writing rubric after model comparison.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-[#E2E8F0] rounded-xl p-6">
              <span className="font-mono text-sm font-semibold text-[#2563EB]">{item.step}</span>
              <h3 className="mt-3 text-base font-semibold text-[#172033]">{item.title}</h3>
              <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Engi Premium Secondary Study Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 print:hidden">
        <EngiPremiumPromotionCard />
      </section>

      {/* Stay Connected with CA Strategic Study (YouTube & WhatsApp Channel) */}
      <section id="community" className="bg-[#F1F5F9] border-t border-[#E2E8F0] py-14 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172033]">
              {SOCIAL_SECTION_COPY.heading}
            </h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              {SOCIAL_SECTION_COPY.description}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <YouTubeChannelCard />
            <WhatsAppChannelCard />
          </div>
        </div>
      </section>

      {/* Engi Premium Promotional Popup */}
      <EngiPremiumPromotionModal isOpen={showEngiPromo} onDismiss={handleDismissEngiPromo} />

      {/* Overwrite Active Exam Modal */}
      {confirmResetMockId && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-md w-full p-6 space-y-4 shadow-lg">
            <h3 className="text-lg font-bold text-[#172033]">Replace In-Progress Examination?</h3>
            <p className="text-sm text-[#64748B]">
              You already have an unfinished examination saved in this browser ({activeAttempt?.mockTestTitle}). Starting a new paper will replace that active session.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetMockId(null)}
                className="px-4 py-2 text-sm font-medium text-[#172033] bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                Keep Current Attempt
              </button>
              <button
                type="button"
                onClick={confirmOverwriteAndStart}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                Start New Paper
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
