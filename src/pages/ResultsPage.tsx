import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { formatDurationMinutesSeconds } from '../../shared/utils';
import { TopicAccuracyBars } from '../components/Charts';
import { getMockBundleById } from '../data/mockCatalog';
import {
  calculateSelfAssessmentProgress,
  clearSubmittedAttempt,
  getSubmittedAttemptById,
  isSolutionsUnlocked,
} from '../lib/localExamStore';

interface ResultsPageProps {
  attemptId: string;
  onNavigate: (path: string) => void;
}

export function ResultsPage({ attemptId, onNavigate }: ResultsPageProps) {
  const attempt = getSubmittedAttemptById(attemptId);
  const bundle = attempt ? getMockBundleById(attempt.mockTestId) : null;

  if (!attempt || !isSolutionsUnlocked(attempt) || !attempt.objectiveSummary) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-[#B45309] mx-auto" />
          <h1 className="text-lg font-bold text-[#172033]">Results Available After Submission</h1>
          <p className="text-sm text-[#64748B]">
            This attempt has not been submitted yet or is no longer saved in this browser. Finish and submit an examination to unlock your objective breakdown and complete solutions.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/exam')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              Resume Active Exam
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 text-sm font-medium text-[#172033] bg-[#F1F5F9] rounded-lg cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const summary = attempt.objectiveSummary;
  const writingProgress = bundle
    ? calculateSelfAssessmentProgress(bundle.writingSolutions, attempt.selfAssessmentChecks)
    : { checkedCount: 0, totalCount: 0, percent: 0 };

  const timeTaken = formatDurationMinutesSeconds(attempt.startTime, attempt.submissionTime);

  const grammarTopics = summary.topicBreakdown
    .filter((t) => t.section === 'core' && t.part === 'part1')
    .map((t) => ({ label: t.topic, accuracyPercent: t.accuracyPercent, detail: `${t.correct}/${t.total}` }));

  const vocabTopics = summary.topicBreakdown
    .filter((t) => t.section === 'core' && t.part === 'part2')
    .map((t) => ({ label: t.topic, accuracyPercent: t.accuracyPercent, detail: `${t.correct}/${t.total}` }));

  const readingParts = [
    {
      label: 'Part 1: Sentence Comprehension',
      accuracyPercent: summary.readingPart1Max ? Math.round((summary.readingPart1Score / summary.readingPart1Max) * 100) : 0,
      detail: `${summary.readingPart1Score}/${summary.readingPart1Max}`,
    },
    {
      label: 'Part 2: Text Cohesion',
      accuracyPercent: summary.readingPart2Max ? Math.round((summary.readingPart2Score / summary.readingPart2Max) * 100) : 0,
      detail: `${summary.readingPart2Score}/${summary.readingPart2Max}`,
    },
    {
      label: 'Part 3: Opinion Matching',
      accuracyPercent: summary.readingPart3Max ? Math.round((summary.readingPart3Score / summary.readingPart3Max) * 100) : 0,
      detail: `${summary.readingPart3Score}/${summary.readingPart3Max}`,
    },
    {
      label: 'Part 4: Long Text Comprehension',
      accuracyPercent: summary.readingPart4Max ? Math.round((summary.readingPart4Score / summary.readingPart4Max) * 100) : 0,
      detail: `${summary.readingPart4Score}/${summary.readingPart4Max}`,
    },
  ];

  const handleClearAttempt = () => {
    clearSubmittedAttempt(attempt.attemptId);
    onNavigate('/');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Independent Study Notice */}
      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex items-start gap-3 text-xs text-[#B45309]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Practice Self-Assessment Notice:</strong> Core and Reading scores are checked automatically against the built-in practice key. Writing tasks require your own self-assessment against model answers and checklists—no official ICAP percentage, examiner mark, or pass/fail status is assigned.
        </span>
      </div>

      {/* Main Summary Card */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-[#E2E8F0]">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">Examination Summary · Saved Locally</p>
            <h1 className="mt-1 text-2xl font-bold text-[#172033]">{attempt.mockTestTitle}</h1>
            <p className="mt-1.5 text-sm text-[#64748B] flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-4 h-4 text-[#2563EB]" />
                Time Taken: <strong className="text-[#172033]">{timeTaken}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Submitted: {attempt.submissionTime ? new Date(attempt.submissionTime).toLocaleString() : ''}
              </span>
              {attempt.status === 'expired_submitted' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#B45309] font-medium">Auto-submitted when timer expired</span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleClearAttempt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Saved Attempt
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`/solutions/${attempt.attemptId}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg shadow-xs cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              View Complete Solutions
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Primary Objective Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <p className="text-xs text-[#64748B]">Objective Items Attempted</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#172033]">
              {summary.attemptedObjectiveItems}/{summary.totalObjectiveItems}
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              Unanswered: {summary.unansweredObjectiveItems}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0]">
            <p className="text-xs text-[#15803D] font-medium">Correct Objective Answers</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#15803D]">
              {summary.correctObjectiveItems}
            </p>
            <p className="mt-1 text-xs text-[#15803D]/80 tabular-nums">
              Out of {summary.totalObjectiveItems} total items
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
            <p className="text-xs text-[#DC2626] font-medium">Incorrect Objective Answers</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#DC2626]">
              {summary.incorrectObjectiveItems}
            </p>
            <p className="mt-1 text-xs text-[#DC2626]/80 tabular-nums">
              Review explanations in Solutions
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
            <p className="text-xs text-[#2563EB] font-medium">Objective Accuracy</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#2563EB]">
              {summary.objectiveAccuracyPercent}%
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              Core + Reading deterministic check
            </p>
          </div>
        </div>

        {/* Section-Level Summary Row (Core, Reading, Writing Self-Assessment) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <p className="text-xs font-semibold text-[#64748B]">Section A · Core Results</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#172033]">
              {summary.coreTotalScore}/{summary.coreTotalMax}
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              Grammar {summary.coreGrammarScore}/{summary.coreGrammarMax} · Vocabulary {summary.coreVocabScore}/{summary.coreVocabMax}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <p className="text-xs font-semibold text-[#64748B]">Section B · Reading Results</p>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#172033]">
              {summary.readingTotalScore}/{summary.readingTotalMax}
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              P1: {summary.readingPart1Score}/5 · P2: {summary.readingPart2Score}/10 · P3: {summary.readingPart3Score}/7 · P4: {summary.readingPart4Score}/7
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A]">
            <p className="text-xs font-semibold text-[#B45309]">Section C · Writing Section Status</p>
            <p className="mt-1 text-base font-bold text-[#172033]">Self-assessment required</p>
            <p className="mt-1 text-xs text-[#64748B]">
              {writingProgress.checkedCount > 0
                ? `Self-assessment checklist: ${writingProgress.checkedCount}/${writingProgress.totalCount} (${writingProgress.percent}%)`
                : 'Open Writing Model Answers to compare your work and complete the self-assessment checklist.'}
            </p>
          </div>
        </div>
      </section>

      {/* Topic Accuracy Breakdown Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
          <p className="text-xs font-semibold text-[#2563EB]">Core Part 1</p>
          <h2 className="mt-1 text-lg font-bold text-[#172033] mb-4">Grammar Accuracy by Topic</h2>
          <TopicAccuracyBars items={grammarTopics} />
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
          <p className="text-xs font-semibold text-[#2563EB]">Core Part 2</p>
          <h2 className="mt-1 text-lg font-bold text-[#172033] mb-4">Vocabulary Accuracy by Format</h2>
          <TopicAccuracyBars items={vocabTopics} />
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs">
          <p className="text-xs font-semibold text-[#2563EB]">Reading Comprehension</p>
          <h2 className="mt-1 text-lg font-bold text-[#172033] mb-4">Reading Accuracy by Part</h2>
          <TopicAccuracyBars items={readingParts} />
        </section>
      </div>

      {/* Bottom Solutions & Next Steps Callout */}
      <section className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
            <ClipboardCheck className="w-4 h-4" />
            Solutions & Writing Self-Assessment Unlocked
          </div>
          <h2 className="text-lg font-bold text-[#172033]">Inspect Every Answer, Passage Clue & Model Email</h2>
          <p className="text-sm text-[#64748B] max-w-2xl">
            Open the Complete Solutions view to study Core grammar rules, Reading evidence quotes and central ideas, and word-count-verified Writing model answers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-4 py-2.5 text-sm font-medium text-[#172033] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg cursor-pointer"
          >
            Try Another Mock
          </button>
          <button
            type="button"
            onClick={() => onNavigate(`/solutions/${attempt.attemptId}`)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            View Complete Solutions
          </button>
        </div>
      </section>
    </div>
  );
}
