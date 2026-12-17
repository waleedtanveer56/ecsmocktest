import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  History,
  Info,
  Play,
  Trash2,
} from 'lucide-react';
import type { LocalAttemptState } from '../../shared/types';
import { formatCountdown, formatDurationMinutesSeconds } from '../../shared/utils';
import { MOCK_TEST_CATALOG } from '../data/mockCatalog';
import {
  clearActiveAttempt,
  clearAllSavedAttempts,
  getActiveAttempt,
  listSubmittedAttempts,
  startNewMockAttempt,
} from '../lib/localExamStore';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [imgError, setImgError] = useState(false);
  const [activeAttempt, setActiveAttempt] = useState<LocalAttemptState | null>(null);
  const [submittedAttempts, setSubmittedAttempts] = useState<LocalAttemptState[]>([]);
  const [confirmResetMockId, setConfirmResetMockId] = useState<string | null>(null);

  const refreshLocalState = () => {
    setActiveAttempt(getActiveAttempt());
    setSubmittedAttempts(listSubmittedAttempts());
  };

  useEffect(() => {
    refreshLocalState();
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

  const remainingTotalSec = activeAttempt
    ? Math.max(0, Math.floor((activeAttempt.totalExpiryTime - Date.now()) / 1000))
    : 0;

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#2563EB]">
                Independent Practice Platform · ICAP ECS & Aptis General Format
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#172033] text-balance leading-[1.12]">
                ICAP ECS Practice Lab
              </h1>
              <p className="mt-3 text-lg sm:text-xl font-semibold text-[#2563EB]">
                Practice. Evaluate. Improve.
              </p>
              <p className="mt-4 text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl">
                Attempt full-length English Communication Skills mock examinations, check your answers and learn through detailed explanations and model writing responses.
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

              <div className="mt-8 pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-5 gap-y-1.5 text-xs font-medium text-[#64748B]">
                <span>110-Minute Timed Simulation</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span>{MOCK_TEST_CATALOG.length} Complete Mock Papers</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span>No Registration Required</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-stretch">
              <div className="w-full rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#EFF6FF] flex items-center justify-center min-h-[260px]">
                {!imgError ? (
                  <img
                    src="/src/assets/images/hero_ecs_assessment_1797491007982.jpg"
                    alt="Clean academic study desk showing English reading passages and self-assessment materials"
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#172033]">Choose a Mock Examination</h2>
            <p className="mt-1.5 text-sm text-[#64748B] max-w-2xl">
              Select any practice paper below to begin immediately. Complete solutions, explanations, and model writing answers unlock right after submission.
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
          <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

        {/* Browser-local persistence notice */}
        <div className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-xl p-4 flex items-start gap-3 text-xs text-[#64748B]">
          <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <span>
            Your ongoing answers, active section timers, and recently submitted solutions are stored temporarily inside this browser only—nothing is uploaded to a server. Clearing browser site data removes unfinished or saved local attempts.
          </span>
        </div>

        {/* Recently Submitted Local Attempts (Revisit Results & Solutions Anytime) */}
        {submittedAttempts.length > 0 && (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#2563EB]" />
                <h3 className="text-base font-bold text-[#172033]">Recently Completed Attempts (Saved Locally)</h3>
              </div>
              <span className="text-xs text-[#64748B]">{submittedAttempts.length} saved</span>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {submittedAttempts.map((att) => (
                <div key={att.attemptId} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#172033]">{att.mockTestTitle}</p>
                    <p className="text-xs text-[#64748B] tabular-nums">
                      Objective Correct: <strong className="text-[#172033]">{att.objectiveSummary?.correctObjectiveItems ?? 0}/{att.objectiveSummary?.totalObjectiveItems ?? 79}</strong> ({att.objectiveSummary?.objectiveAccuracyPercent ?? 0}%) ·
                      Time: {formatDurationMinutesSeconds(att.startTime, att.submissionTime)} ·
                      Completed {att.submissionTime ? new Date(att.submissionTime).toLocaleString() : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/results/${att.attemptId}`)}
                      className="px-3 py-1.5 text-xs font-medium text-[#172033] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
                    >
                      View Results
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/solutions/${att.attemptId}`)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                    >
                      View Complete Solutions
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Three Feature Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#172033]">Full-Length Mock Examinations</h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Experience authentic computer-based Core, Reading, and Writing sections with reload-safe timers, local autosave, and section locking.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#172033]">Complete Answer Keys & Evidence</h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              After submitting, inspect every Core rule, full Reading sequence, supporting speaker quotes, and paragraph central ideas.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#172033]">Model Writing & Self-Assessment</h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Compare your writing side-by-side with word-count-compliant model responses, grammar notes, register guidance, and interactive checklists.
            </p>
          </div>
        </div>
      </section>

      {/* Examination Structure */}
      <section id="format" className="bg-[#F1F5F9] border-y border-[#E2E8F0] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#172033]">Examination Format & Timing</h2>
              <p className="mt-2 text-sm text-[#64748B] max-w-2xl">
                Every mock test mirrors the official 110-minute ICAP English Communication Skills structure across three timed sections.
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
                  <span>Part 4: ~750-word passage with 7 paragraphs & 8 headings (1 extra)</span>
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
                  <span>Part 4: Informal email (40–50w) & Formal email (120–150w)</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#172033]">How ECS Practice Lab Works</h2>
        <p className="mt-2 text-sm text-[#64748B] max-w-2xl">
          Start practising immediately without entering personal information, then unlock complete solutions and structured writing guides after submission.
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Open & start immediately',
              desc: 'Pick any of the three full-length mock examinations—no name, CRN, or login needed.',
            },
            {
              step: '02',
              title: 'Attempt all timed sections',
              desc: 'Complete Core, Reading, and Writing under authentic section timers with local browser autosave.',
            },
            {
              step: '03',
              title: 'Review objective summary',
              desc: 'See exact attempted, correct, incorrect, and unanswered item counts across Core and Reading.',
            },
            {
              step: '04',
              title: 'Learn from full solutions',
              desc: 'Unlock rule explanations, passage evidence, model writing responses, and self-assessment checklists.',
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
