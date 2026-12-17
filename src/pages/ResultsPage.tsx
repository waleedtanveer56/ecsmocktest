import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Info,
  Lock,
  Printer,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { ObjectiveItemResult, QuestionBankItem, SectionKey } from '../../shared/types';
import { formatDurationMs } from '../../shared/utils';
import { TopicAccuracyBars } from '../components/Charts';
import { getMockBundleById } from '../data/mockCatalog';
import {
  analyzeWritingPerformance,
  findWeakestReadingPart,
  generateDeterministicRecommendations,
  generateSevenDayRevisionPlan,
  getTopicQuestionNumbers,
} from '../lib/diagnostics';
import {
  calculateSelfAssessmentProgress,
  calculateTotalActiveTimeMs,
  clearSubmittedAttempt,
  getSubmittedAttemptById,
  isSolutionsUnlocked,
} from '../lib/localExamStore';
import {
  applyPresentationOrder,
  getVisibleHeadingLabel,
  getVisibleOptionLabel,
} from '../lib/randomisation';

interface ResultsPageProps {
  attemptId: string;
  onNavigate: (path: string) => void;
}

type ReviewFilter =
  | 'all'
  | 'incorrect'
  | 'unanswered'
  | 'grammar'
  | 'vocabulary'
  | 'reading_p1'
  | 'reading_p2'
  | 'reading_p3'
  | 'reading_p4';

export function ResultsPage({ attemptId, onNavigate }: ResultsPageProps) {
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('incorrect');
  const [showRevisionPlan, setShowRevisionPlan] = useState(false);

  const attempt = getSubmittedAttemptById(attemptId);
  const bundle = attempt ? getMockBundleById(attempt.mockTestId) : null;

  const orderedQuestionMap = useMemo(() => {
    const map = new Map<string, QuestionBankItem>();
    if (bundle && attempt) {
      for (const q of bundle.questions) {
        map.set(q.questionId, applyPresentationOrder(q, attempt.presentationOrder));
      }
    }
    return map;
  }, [bundle, attempt]);

  if (!attempt || !isSolutionsUnlocked(attempt) || !attempt.objectiveSummary || !bundle) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-[#B45309] mx-auto" />
          <h1 className="text-lg font-bold text-[#172033]">Results Available After Submission</h1>
          <p className="text-sm text-[#64748B]">
            This attempt has not been submitted yet or is no longer saved in this browser. Finish and submit an examination to unlock your diagnostic report and complete solutions.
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
  const writingProgress = calculateSelfAssessmentProgress(
    bundle.writingSolutions,
    attempt.selfAssessmentChecks,
    attempt.writingRubric
  );
  const totalTimeUsedMs = calculateTotalActiveTimeMs(attempt);
  const totalAllocatedMs =
    (bundle.meta.coreDuration + bundle.meta.readingDuration + bundle.meta.writingDuration) * 60 * 1000;
  const unusedTotalMs = Math.max(0, totalAllocatedMs - totalTimeUsedMs);

  const weakestReading = findWeakestReadingPart(summary);
  const writingDiagnostics = analyzeWritingPerformance(attempt, bundle.writingSolutions);
  const recommendations = generateDeterministicRecommendations(attempt, bundle.writingSolutions);
  const sevenDayPlan = generateSevenDayRevisionPlan(attempt, bundle.writingSolutions);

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

  const allObjectiveResults = attempt.objectiveResults;
  const filteredReviewItems = allObjectiveResults.filter((r) => {
    if (reviewFilter === 'incorrect') return r.status === 'incorrect' || r.status === 'partial';
    if (reviewFilter === 'unanswered') return r.status === 'unanswered' || r.unansweredCount > 0;
    if (reviewFilter === 'grammar') return r.section === 'core' && r.part === 'part1';
    if (reviewFilter === 'vocabulary') return r.section === 'core' && r.part === 'part2';
    if (reviewFilter === 'reading_p1') return r.section === 'reading' && r.part === 'part1';
    if (reviewFilter === 'reading_p2') return r.section === 'reading' && r.part === 'part2';
    if (reviewFilter === 'reading_p3') return r.section === 'reading' && r.part === 'part3';
    if (reviewFilter === 'reading_p4') return r.section === 'reading' && r.part === 'part4';
    return true;
  });

  const handleClearAttempt = () => {
    clearSubmittedAttempt(attempt.attemptId);
    onNavigate('/');
  };

  const formatMcqOptionDisplay = (item: ObjectiveItemResult, optId: string): string => {
    if (!optId) return 'Unanswered';
    const q = orderedQuestionMap.get(item.questionId);
    const label = getVisibleOptionLabel(q, optId, attempt.presentationOrder);
    const text = q?.answerOptions?.find((o) => o.id === optId)?.text;
    return text ? `${label}. ${text}` : label;
  };

  const sectionTimingRows: { key: SectionKey; label: string; allocatedMin: number }[] = [
    { key: 'core', label: 'Section A: Core (Grammar & Vocabulary)', allocatedMin: bundle.meta.coreDuration },
    { key: 'reading', label: 'Section B: Reading Comprehension', allocatedMin: bundle.meta.readingDuration },
    { key: 'writing', label: 'Section C: Writing Tasks', allocatedMin: bundle.meta.writingDuration },
  ];

  const corePercent = summary.coreTotalMax ? Math.round((summary.coreTotalScore / summary.coreTotalMax) * 100) : 0;
  const readingPercent = summary.readingTotalMax ? Math.round((summary.readingTotalScore / summary.readingTotalMax) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Independent Study Notice */}
      <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex items-start gap-3 text-xs text-[#B45309]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Practice Self-Assessment Notice:</strong> Raw scores out of {summary.totalObjectiveItems} objective items (50 Core + 29 Reading) and section percentages are this practice platform&apos;s internal diagnostic figures—they are <strong>not</strong> official ICAP or British Council Aptis scaled scores, CEFR bands, or pass/fail percentages. Writing tasks require your own structured comparison and 4-level rubric review.
        </span>
      </div>

      {/* A. Examination Overview */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-[#E2E8F0]">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">Section A · Examination Overview</p>
            <h1 className="mt-1 text-2xl font-bold text-[#172033]">{attempt.mockTestTitle}</h1>
            <p className="mt-1.5 text-sm text-[#64748B] flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-4 h-4 text-[#2563EB]" />
                Active Time Taken: <strong className="text-[#172033]">{formatDurationMs(totalTimeUsedMs)}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Submitted: {attempt.submissionTime ? new Date(attempt.submissionTime).toLocaleString() : '—'}
              </span>
              <span aria-hidden="true">·</span>
              <span className={attempt.status === 'expired_submitted' ? 'text-[#B45309] font-medium' : 'text-[#15803D] font-medium'}>
                {attempt.status === 'expired_submitted' ? 'Auto-submitted on timer expiry' : 'Submitted manually'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#172033] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#CBD5E1] rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
            <button
              type="button"
              onClick={handleClearAttempt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Attempt
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`/solutions/${attempt.attemptId}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg shadow-xs cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Open Complete Solutions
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
            <p className="text-xs text-[#15803D] font-medium">Correct Objective Items</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#15803D]">
              {summary.correctObjectiveItems}
            </p>
            <p className="mt-1 text-xs text-[#15803D]/80 tabular-nums">
              Out of {summary.totalObjectiveItems} total items
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
            <p className="text-xs text-[#DC2626] font-medium">Incorrect Objective Items</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#DC2626]">
              {summary.incorrectObjectiveItems}
            </p>
            <p className="mt-1 text-xs text-[#DC2626]/80 tabular-nums">
              Review explanations below
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
            <p className="text-xs text-[#2563EB] font-medium">Practice Objective Accuracy</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#2563EB]">
              {summary.objectiveAccuracyPercent}%
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Internal practice score only
            </p>
          </div>
        </div>
      </section>

      {/* B. Core Analysis & C. Reading Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs font-semibold text-[#2563EB]">Section B · Core Analysis</p>
              <h2 className="mt-0.5 text-lg font-bold text-[#172033]">Grammar & Vocabulary Breakdown</h2>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold font-mono tabular-nums text-[#172033]">
                {summary.coreTotalScore}/{summary.coreTotalMax} ({corePercent}%)
              </p>
              <p className="text-xs text-[#64748B] tabular-nums">
                Grammar {summary.coreGrammarScore}/{summary.coreGrammarMax} · Vocab {summary.coreVocabScore}/{summary.coreVocabMax}
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#64748B] mb-3">
                Grammar Topics (Part 1)
              </h3>
              <TopicAccuracyBars items={grammarTopics} />
            </div>
            <div className="pt-4 border-t border-[#E2E8F0]">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#64748B] mb-3">
                Vocabulary Formats (Part 2)
              </h3>
              <TopicAccuracyBars items={vocabTopics} />
            </div>
          </div>
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs font-semibold text-[#2563EB]">Section C · Reading Analysis</p>
              <h2 className="mt-0.5 text-lg font-bold text-[#172033]">Progressive Reading Breakdown</h2>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold font-mono tabular-nums text-[#172033]">
                {summary.readingTotalScore}/{summary.readingTotalMax} ({readingPercent}%)
              </p>
              <p className="text-xs text-[#64748B] tabular-nums">
                P1: {summary.readingPart1Score}/5 · P2: {summary.readingPart2Score}/10 · P3: {summary.readingPart3Score}/7 · P4: {summary.readingPart4Score}/7
              </p>
            </div>
          </div>

          <TopicAccuracyBars items={readingParts} />

          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1">
            <p className="font-semibold text-[#172033]">
              Weakest Reading Part: <span className="text-[#B45309]">{weakestReading.label}</span>
            </p>
            <p className="text-[#64748B] tabular-nums">
              Recorded {weakestReading.score}/{weakestReading.max} ({weakestReading.percent}%). Focus revision on passage logic and paraphrase verification for this task type.
            </p>
          </div>
        </section>
      </div>

      {/* D. Topic-Level Diagnostics */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-4">
        <div>
          <p className="text-xs font-semibold text-[#2563EB]">Section D · Topic-Level Diagnostics</p>
          <h2 className="mt-0.5 text-lg font-bold text-[#172033]">Grammar & Vocabulary Accuracy Table</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Exact question numbers with incorrect or unanswered responses are flagged for focused review.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] text-xs">
                <th className="py-2.5 pr-4 font-semibold">Part</th>
                <th className="py-2.5 pr-4 font-semibold">Topic / Format</th>
                <th className="py-2.5 pr-4 font-semibold text-right">Score</th>
                <th className="py-2.5 pr-4 font-semibold text-right">Accuracy</th>
                <th className="py-2.5 font-semibold">Questions Needing Revision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {summary.topicBreakdown
                .filter((t) => t.section === 'core')
                .map((t) => {
                  const missedNums = getTopicQuestionNumbers(attempt.objectiveResults, 'core', t.part, t.topic);
                  return (
                    <tr key={`${t.part}-${t.topic}`}>
                      <td className="py-2.5 pr-4 text-xs text-[#64748B] whitespace-nowrap">
                        {t.part === 'part1' ? 'Grammar (P1)' : 'Vocabulary (P2)'}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[#172033]">{t.topic}</td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-[#172033]">
                        {t.correct}/{t.total}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums font-semibold">
                        <span
                          className={
                            t.accuracyPercent >= 75
                              ? 'text-[#15803D]'
                              : t.accuracyPercent >= 50
                              ? 'text-[#2563EB]'
                              : 'text-[#B45309]'
                          }
                        >
                          {t.accuracyPercent}%
                        </span>
                      </td>
                      <td className="py-2.5 text-xs text-[#64748B] tabular-nums">
                        {missedNums.length ? `Q${missedNums.join(', Q')}` : 'All correct'}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>

      {/* E. Question-Level Review (Filterable) */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">Section E · Question-Level Review</p>
            <h2 className="mt-0.5 text-lg font-bold text-[#172033]">Inspect Attempted, Incorrect & Unanswered Items</h2>
          </div>

          <div className="flex flex-wrap gap-1.5 print:hidden">
            {(
              [
                { key: 'incorrect', label: 'Incorrect / Partial' },
                { key: 'unanswered', label: 'Unanswered' },
                { key: 'all', label: `All (${allObjectiveResults.length})` },
                { key: 'grammar', label: 'Grammar' },
                { key: 'vocabulary', label: 'Vocabulary' },
                { key: 'reading_p1', label: 'Reading P1' },
                { key: 'reading_p2', label: 'Reading P2' },
                { key: 'reading_p3', label: 'Reading P3' },
                { key: 'reading_p4', label: 'Reading P4' },
              ] as { key: ReviewFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setReviewFilter(f.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  reviewFilter === f.key
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]'
                    : 'bg-white border-[#CBD5E1] text-[#64748B] hover:text-[#172033]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredReviewItems.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#64748B] text-center">
            No items match this filter. Try switching to &ldquo;All&rdquo; or open Complete Solutions for full breakdowns.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredReviewItems.map((item) => {
              const q = orderedQuestionMap.get(item.questionId);
              const isMcq =
                q?.questionType === 'grammar_mcq' ||
                q?.questionType === 'vocabulary_mcq' ||
                q?.questionType === 'reading_sentence_mcq';

              return (
                <div key={item.questionId} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#64748B]">
                      <span className="font-mono text-[#2563EB]">Q{item.orderIndex}</span> ·{' '}
                      <span className="uppercase">{item.section}</span> {item.part} · {item.topic}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded border ${
                        item.status === 'correct'
                          ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                          : item.status === 'incorrect'
                          ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                          : item.status === 'partial'
                          ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                          : 'bg-white text-[#64748B] border-[#E2E8F0]'
                      }`}
                    >
                      {item.marksAwarded}/{item.maxMarks} ({item.status})
                    </span>
                  </div>

                  <p className="text-sm font-medium text-[#172033]">{item.promptSummary}</p>

                  {isMcq && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                        <span className="font-semibold text-[#64748B] uppercase block">Your Answer</span>
                        <span className="text-[#172033]">{formatMcqOptionDisplay(item, String(item.submittedAnswer || ''))}</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0]">
                        <span className="font-semibold text-[#15803D] uppercase block">Correct Answer</span>
                        <span className="text-[#172033] font-medium">{formatMcqOptionDisplay(item, String(item.correctAnswer || ''))}</span>
                      </div>
                    </div>
                  )}

                  {q?.questionType === 'reading_long_heading' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {(item.solutionDetails?.headingAnalyses || []).map((ha) => {
                        const subMap = (item.submittedAnswer as Record<string, string>) || {};
                        const subH = subMap[ha.paragraphId] || '';
                        const subVis = subH
                          ? getVisibleHeadingLabel(q.questionId, subH, q.questionContent.headings, attempt.presentationOrder)
                          : 'Unanswered';
                        const corrVis = getVisibleHeadingLabel(
                          q.questionId,
                          ha.correctHeadingId,
                          q.questionContent.headings,
                          attempt.presentationOrder
                        );
                        return (
                          <div key={ha.paragraphId} className="p-2 rounded bg-white border border-[#E2E8F0]">
                            <strong className="text-[#172033]">{ha.label}:</strong>{' '}
                            <span className={subH === ha.correctHeadingId ? 'text-[#15803D]' : 'text-[#DC2626]'}>
                              You: {subVis}
                            </span>{' '}
                            · <span className="text-[#15803D]">Key: {corrVis}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-xs text-[#64748B]">
                    <strong className="text-[#172033]">Explanation:</strong> {item.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* F. Writing Performance & G. Time Management Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs font-semibold text-[#2563EB]">Section F · Writing Performance</p>
              <h2 className="mt-0.5 text-lg font-bold text-[#172033]">Word Counts & Rubric Self-Check</h2>
            </div>
            <span className="text-xs font-mono font-semibold text-[#2563EB] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 rounded-lg tabular-nums">
              {writingProgress.checkedCount}/{writingProgress.totalCount} ({writingProgress.percent}%)
            </span>
          </div>

          <div className="space-y-2.5">
            {writingDiagnostics.map((wd) => (
              <div key={wd.taskId} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#172033]">{wd.title}</span>
                  {wd.part === 'part1' ? (
                    <span className="font-mono tabular-nums text-[#64748B]">
                      {summary.writingPart1Attempted}/{summary.writingPart1Total} replies · {wd.ratedCount}/{wd.totalCriteria} checked
                    </span>
                  ) : (
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        wd.wordCountStatus === 'within' ? 'text-[#15803D]' : 'text-[#B45309]'
                      }`}
                    >
                      {wd.wordCount} words (target {wd.minWords}–{wd.maxWords})
                    </span>
                  )}
                </div>
                {wd.part !== 'part1' && (
                  <p className="text-[#64748B]">
                    Self-rubric: {wd.ratedCount}/{wd.totalCriteria} rated
                    {wd.averageRating !== null ? ` · Avg ${wd.averageRating}/4` : ''}
                    {wd.lowCriteria.length > 0 ? ` · Needs work: ${wd.lowCriteria.join(', ')}` : ''}
                  </p>
                )}
              </div>
            ))}
          </div>

          <p className="text-xs text-[#64748B]">
            Writing self-ratings reflect your personal evaluation against model responses and criteria—never an official examiner score or CEFR grade.
          </p>
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-4">
          <div className="pb-3 border-b border-[#E2E8F0]">
            <p className="text-xs font-semibold text-[#2563EB]">Section G · Time Management Analysis</p>
            <h2 className="mt-0.5 text-lg font-bold text-[#172033]">Section Pacing & Remaining Time</h2>
          </div>

          <div className="space-y-3">
            {sectionTimingRows.map((row) => {
              const rec = attempt.sectionTimings[row.key];
              const spentLabel = rec?.startedAt ? formatDurationMs(rec.timeSpentMs) : 'Not started';
              const remLabel = rec?.startedAt ? formatDurationMs(rec.availableRemainingMs) : `${row.allocatedMin} mins`;
              return (
                <div key={row.key} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#172033]">{row.label}</span>
                    <span className="font-mono tabular-nums text-[#2563EB] font-semibold">
                      Used: {spentLabel} / {row.allocatedMin} mins
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#64748B] tabular-nums">
                    <span>
                      Status:{' '}
                      {rec?.completionType === 'expired'
                        ? 'Time expired automatically'
                        : rec?.completionType === 'manual'
                        ? 'Finished section manually'
                        : rec?.completionType === 'submitted'
                        ? 'Submitted exam'
                        : 'Skipped / inactive'}
                    </span>
                    <span>Unused: {remLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#172033] flex items-center justify-between tabular-nums">
            <span className="font-semibold">Total Active Exam Time vs 110-Minute Budget</span>
            <span className="font-mono font-bold text-[#2563EB]">
              {formatDurationMs(totalTimeUsedMs)} used · {formatDurationMs(unusedTotalMs)} unused
            </span>
          </div>
        </section>
      </div>

      {/* H. Weakness-Based Revision Recommendations */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-4">
        <div>
          <p className="text-xs font-semibold text-[#2563EB]">Section H · Weakness-Based Revision Recommendations</p>
          <h2 className="mt-0.5 text-lg font-bold text-[#172033]">Targeted Next Study Actions</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className={`p-4 rounded-xl border space-y-1.5 ${
                rec.severity === 'priority' ? 'bg-[#FEF2F2]/60 border-[#FECACA]' : 'bg-[#F8FAFC] border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#172033]">{rec.area}</h3>
                <span
                  className={`text-[11px] font-semibold uppercase ${
                    rec.severity === 'priority' ? 'text-[#DC2626]' : 'text-[#2563EB]'
                  }`}
                >
                  {rec.severity === 'priority' ? 'Priority Focus' : 'Reinforce'}
                </span>
              </div>
              <p className="text-xs text-[#64748B]">{rec.evidence}</p>
              <p className="text-xs text-[#172033] leading-relaxed">{rec.action}</p>
            </div>
          ))}
        </div>
      </section>

      {/* I. Optional 7-Day Personal Revision Plan */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">Section I · Optional Study Schedule</p>
            <h2 className="mt-0.5 text-lg font-bold text-[#172033]">7-Day Personal Revision Plan</h2>
            <p className="text-xs text-[#64748B]">
              Tailored directly to your weakest grammar topics, vocabulary formats, reading parts, and writing goals from this attempt.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRevisionPlan((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#2563EB] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-lg cursor-pointer print:hidden"
          >
            <Calendar className="w-4 h-4" />
            {showRevisionPlan ? 'Hide 7-Day Plan' : 'Open 7-Day Revision Plan'}
            {showRevisionPlan ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {(showRevisionPlan) && (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2 pr-3 font-semibold">Day</th>
                  <th className="py-2 pr-3 font-semibold">Focus Area</th>
                  <th className="py-2 pr-3 font-semibold">Objective</th>
                  <th className="py-2 pr-3 font-semibold">Core / Reading Task</th>
                  <th className="py-2 font-semibold">Writing Drill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {sevenDayPlan.map((d) => (
                  <tr key={d.day}>
                    <td className="py-3 pr-3 font-mono font-bold text-[#2563EB] whitespace-nowrap align-top">{d.day}</td>
                    <td className="py-3 pr-3 font-semibold text-[#172033] align-top">{d.focusTopic}</td>
                    <td className="py-3 pr-3 text-[#64748B] align-top">{d.objective}</td>
                    <td className="py-3 pr-3 text-[#172033] align-top">{d.practiceTask}</td>
                    <td className="py-3 text-[#172033] align-top">{d.writingActivity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* J. Current ICAP ECS Result Requirements (Official Educational Reference Only) */}
      <section className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#172033] uppercase tracking-wide">
            <Info className="w-4 h-4 text-[#2563EB]" />
            Section J · Current ICAP ECS Result Requirements (Educational Reference)
          </div>
          <a
            href="https://icap.org.pk/view/?add=per%2Fstudents%2Fexam%2Fecs%2F&file=faqs.pdf"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            ICAP Official ECS FAQs (3 Nov 2026)
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        <div className="text-xs text-[#64748B] leading-relaxed space-y-2">
          <p>
            According to ICAP&apos;s official ECS Assessment FAQs (dated <strong>3 November 2026</strong>), candidates satisfy the English Communication Skills assessment requirement by achieving <strong>CEFR B2 in Reading and B2 in Writing</strong>, or <strong>B2 in one skill and B1 in the other</strong> provided their combined score meets ICAP&apos;s prescribed average.
          </p>
          <p>
            The FAQs list the B2 benchmarks as <strong>Reading: 38</strong> and <strong>Writing: 40</strong>. In official sittings, ICAP&apos;s result card issues a pass/fail outcome while the British Council Candidate Report supplies detailed Aptis skill scores and CEFR grades.
          </p>
          <p>
            <strong>Important:</strong> Raw practice scores out of 79 on this site cannot be converted into official Aptis skill scores or CEFR bands. Always verify current rules directly on ICAP&apos;s website in case policy is updated after 3 November 2026.
          </p>
        </div>
      </section>

      {/* Bottom Solutions & Next Steps Callout */}
      <section className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 print:hidden">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2563EB]">
            <ClipboardCheck className="w-4 h-4" />
            Complete Solutions & Writing Rubric Unlocked
          </div>
          <h2 className="text-lg font-bold text-[#172033]">Study Every Rule, Evidence Quote & Model Email</h2>
          <p className="text-sm text-[#64748B] max-w-2xl">
            Open the Complete Solutions workspace to compare your writing side-by-side with model examples and score each task on the 4-level rubric.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-4 py-2.5 text-sm font-medium text-[#172033] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg cursor-pointer"
          >
            Cross-Paper Dashboard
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
