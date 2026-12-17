import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleSlash,
  ClipboardCheck,
  Info,
  Lock,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { LocalAttemptState, ObjectiveItemResult, QuestionBankItem, RubricLevel } from '../../shared/types';
import {
  countWords,
  getCriteriaForWritingPart,
  getWordCountStatus,
  RUBRIC_LEVEL_LABELS,
} from '../../shared/utils';
import { getMockBundleById } from '../data/mockCatalog';
import {
  calculateSelfAssessmentProgress,
  clearSubmittedAttempt,
  getSubmittedAttemptById,
  isSolutionsUnlocked,
  setWritingComparedWithModel,
  setWritingRubricRating,
  toggleSelfAssessmentCheck,
} from '../lib/localExamStore';
import {
  applyPresentationOrder,
  getVisibleHeadingLabel,
  getVisibleOptionLabel,
} from '../lib/randomisation';

interface SolutionsPageProps {
  attemptId: string;
  onNavigate: (path: string) => void;
}

type SolutionTab = 'core' | 'reading' | 'writing' | 'incorrect' | 'unanswered';
type CoreFilter = 'all' | 'incorrect' | 'unanswered' | 'part1' | 'part2';

export function SolutionsPage({ attemptId, onNavigate }: SolutionsPageProps) {
  const [attempt, setAttempt] = useState<LocalAttemptState | null>(() => getSubmittedAttemptById(attemptId));
  const [activeTab, setActiveTab] = useState<SolutionTab>('core');
  const [coreFilter, setCoreFilter] = useState<CoreFilter>('all');
  const [showPart3Profiles, setShowPart3Profiles] = useState(false);
  const [showPart4Passage, setShowPart4Passage] = useState(false);

  const bundle = attempt ? getMockBundleById(attempt.mockTestId) : null;

  const questionMap = useMemo(() => {
    const map = new Map<string, QuestionBankItem>();
    if (bundle && attempt) {
      for (const q of bundle.questions) {
        map.set(q.questionId, applyPresentationOrder(q, attempt.presentationOrder));
      }
    }
    return map;
  }, [bundle, attempt]);

  if (!attempt || !isSolutionsUnlocked(attempt) || !bundle) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-[#B45309] mx-auto" />
          <h1 className="text-lg font-bold text-[#172033]">Solutions Locked Until Submission</h1>
          <p className="text-sm text-[#64748B]">
            Correct answers, passage explanations, and writing model responses cannot be opened until your mock examination has been submitted.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/exam')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
            >
              Return to Active Exam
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

  const coreResults = attempt.objectiveResults.filter((r) => r.section === 'core');
  const filteredCore = coreResults.filter((r) => {
    if (coreFilter === 'incorrect') return r.status === 'incorrect';
    if (coreFilter === 'unanswered') return r.status === 'unanswered';
    if (coreFilter === 'part1') return r.part === 'part1';
    if (coreFilter === 'part2') return r.part === 'part2';
    return true;
  });

  const readingResults = attempt.objectiveResults.filter((r) => r.section === 'reading');
  const allIncorrectResults = attempt.objectiveResults.filter(
    (r) => r.status === 'incorrect' || r.status === 'partial'
  );
  const allUnansweredResults = attempt.objectiveResults.filter(
    (r) => r.status === 'unanswered' || r.unansweredCount > 0
  );

  const writingProgress = calculateSelfAssessmentProgress(
    bundle.writingSolutions,
    attempt.selfAssessmentChecks,
    attempt.writingRubric
  );

  const handleToggleCriterion = (taskId: string, criterionIdx: number, totalCriteria: number) => {
    const updated = toggleSelfAssessmentCheck(attempt.attemptId, taskId, criterionIdx, totalCriteria);
    if (updated) setAttempt(updated);
  };

  const handleToggleCompared = (taskId: string, nextVal: boolean) => {
    const updated = setWritingComparedWithModel(attempt.attemptId, taskId, nextVal);
    if (updated) setAttempt(updated);
  };

  const handleSetRubricRating = (taskId: string, criterionId: string, level: RubricLevel) => {
    const updated = setWritingRubricRating(attempt.attemptId, taskId, criterionId, level);
    if (updated) setAttempt(updated);
  };

  const handleClearAttempt = () => {
    clearSubmittedAttempt(attempt.attemptId);
    onNavigate('/');
  };

  const formatOptionDisplay = (q: QuestionBankItem | undefined, optId: string): string => {
    if (!optId) return 'Unanswered';
    const label = getVisibleOptionLabel(q, optId, attempt.presentationOrder);
    const found = q?.answerOptions?.find((o) => o.id === optId);
    return found ? `${label}. ${found.text}` : label;
  };

  const formatHeadingDisplay = (q: QuestionBankItem | undefined, hId: string): string => {
    if (!hId) return 'Unanswered';
    const label = getVisibleHeadingLabel(
      q?.questionId || '',
      hId,
      q?.questionContent.headings,
      attempt.presentationOrder
    );
    const text = q?.questionContent.headings?.find((h) => h.id === hId)?.text || '';
    return text ? `${label} — ${text}` : label;
  };

  const renderCoreCard = (item: ObjectiveItemResult) => {
    const q = questionMap.get(item.questionId);
    const submittedText = formatOptionDisplay(q, String(item.submittedAnswer || ''));
    const correctText = formatOptionDisplay(q, String(item.correctAnswer || ''));
    return (
      <div key={item.questionId} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
            <span className="font-mono text-[#2563EB]">Q{item.orderIndex}</span>
            <span>·</span>
            <span>{item.part === 'part1' ? 'Part 1 Grammar' : 'Part 2 Vocabulary'}</span>
            <span>·</span>
            <span>{item.topic}</span>
          </div>
          <StatusBadge status={item.status} />
        </div>

        <p className="text-base font-medium text-[#172033]">{item.promptSummary}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div
            className={`p-3 rounded-lg border ${
              item.status === 'correct'
                ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                : item.status === 'incorrect'
                ? 'bg-[#FEF2F2] border-[#FECACA]'
                : 'bg-[#F8FAFC] border-[#E2E8F0]'
            }`}
          >
            <p className="text-[11px] font-semibold text-[#64748B] uppercase">Your Answer</p>
            <p className="mt-0.5 font-medium text-[#172033]">{submittedText}</p>
          </div>
          <div className="p-3 rounded-lg border bg-[#F0FDF4] border-[#BBF7D0]">
            <p className="text-[11px] font-semibold text-[#15803D] uppercase">Correct Answer</p>
            <p className="mt-0.5 font-medium text-[#172033]">{correctText}</p>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#172033] space-y-1">
          <p>
            <span className="font-semibold text-[#2563EB]">Explanation: </span>
            {item.explanation}
          </p>
          {item.solutionDetails?.distractorNotes && (
            <p className="text-xs text-[#64748B]">
              <strong className="text-[#172033]">Why distractors fail:</strong> {item.solutionDetails.distractorNotes}
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderReadingItem = (item: ObjectiveItemResult) => {
    const q = questionMap.get(item.questionId);
    if (item.part === 'part1') {
      return (
        <div key={item.questionId} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#2563EB] font-mono">
              Q{item.orderIndex} · Reading Part 1 Sentence Comprehension
            </span>
            <StatusBadge status={item.status} />
          </div>
          <p className="text-base font-medium text-[#172033]">{item.promptSummary}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase">Your Answer</p>
              <p className="mt-0.5 font-medium text-[#172033]">
                {formatOptionDisplay(q, String(item.submittedAnswer || ''))}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0]">
              <p className="text-[11px] font-semibold text-[#15803D] uppercase">Correct Answer</p>
              <p className="mt-0.5 font-medium text-[#172033]">
                {formatOptionDisplay(q, String(item.correctAnswer || ''))}
              </p>
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-sm text-[#172033] space-y-1">
            <p>
              <strong>Explanation:</strong> {item.explanation}
            </p>
            {item.solutionDetails?.supportingEvidence && (
              <p className="text-xs text-[#64748B]">
                <strong>Sentence Clue:</strong> {item.solutionDetails.supportingEvidence}
              </p>
            )}
          </div>
        </div>
      );
    }

    if (item.part === 'part2') {
      const sentenceById = new Map((q?.questionContent.sentences || []).map((s) => [s.id, s.text]));
      const submittedOrder = Array.isArray(item.submittedAnswer) ? (item.submittedAnswer as string[]) : [];
      const expectedOrder = Array.isArray(item.correctAnswer) ? (item.correctAnswer as string[]) : [];
      const cohesionSol = item.solutionDetails?.cohesionSolution;

      return (
        <div key={item.questionId} className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div>
              <span className="text-xs font-mono font-semibold text-[#2563EB]">
                Q{item.orderIndex} · Reading Part 2 Text Cohesion
              </span>
              <h4 className="text-base font-bold text-[#172033]">{item.promptSummary}</h4>
            </div>
            <span className="text-xs font-mono font-semibold text-[#172033] bg-[#F1F5F9] px-3 py-1 rounded-lg tabular-nums">
              Slot Accuracy: {item.marksAwarded}/{item.maxMarks}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-2.5">
            <p className="text-xs font-bold text-[#15803D] uppercase">Complete Correct Sequence (Sentences 1–6)</p>
            <div className="text-sm text-[#172033] space-y-2">
              <p>
                <strong className="font-mono text-[#15803D]">1. (Fixed)</strong>{' '}
                {cohesionSol?.fixedFirstSentence || q?.questionContent.fixedFirstSentence}
              </p>
              {expectedOrder.map((sid, sIdx) => {
                const userSid = submittedOrder[sIdx];
                const slotMatched = userSid === sid;
                const linkNote = cohesionSol?.adjacentLinks?.[sIdx];
                return (
                  <div key={sid} className="pt-2 border-t border-[#BBF7D0]/60 space-y-1">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <p className="flex-1">
                        <strong className="font-mono text-[#15803D]">{sIdx + 2}.</strong>{' '}
                        {sentenceById.get(sid) || cohesionSol?.orderedSentences[sIdx]}
                      </p>
                      <span
                        className={`text-[11px] font-semibold shrink-0 px-2 py-0.5 rounded ${
                          !userSid
                            ? 'bg-white text-[#64748B] border border-[#E2E8F0]'
                            : slotMatched
                            ? 'bg-white text-[#15803D] border border-[#BBF7D0]'
                            : 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                        }`}
                      >
                        {!userSid
                          ? 'Slot unanswered'
                          : slotMatched
                          ? 'Your order matched'
                          : `You placed: "${(sentenceById.get(userSid) || '').slice(0, 38)}..."`}
                      </span>
                    </div>
                    {linkNote && (
                      <p className="text-xs text-[#64748B] pl-4">
                        <strong className="text-[#15803D]">Link cue:</strong> {linkNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-sm text-[#172033]">
            <strong>Cohesion Logic:</strong> {item.explanation}
          </div>
        </div>
      );
    }

    if (item.part === 'part3') {
      const submittedMap = (item.submittedAnswer as Record<string, string>) || {};
      const rationales = item.solutionDetails?.opinionRationales || [];

      return (
        <div key={item.questionId} className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div>
              <span className="text-xs font-mono font-semibold text-[#2563EB]">
                Q{item.orderIndex} · Reading Part 3 Opinion Matching
              </span>
              <h4 className="text-base font-bold text-[#172033]">{item.promptSummary}</h4>
            </div>
            <span className="text-xs font-mono font-semibold text-[#172033] bg-[#F1F5F9] px-3 py-1 rounded-lg tabular-nums">
              Matched: {item.marksAwarded}/{item.maxMarks}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowPart3Profiles((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            {showPart3Profiles ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {showPart3Profiles ? 'Hide Full Speaker Profiles (A–D)' : 'Show Full Speaker Profiles (A–D)'}
          </button>

          {showPart3Profiles && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(q?.questionContent.profiles || []).map((prof) => (
                <div key={prof.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1">
                  <p className="font-bold text-[#2563EB]">
                    Person {prof.id} · {prof.name} ({prof.role})
                  </p>
                  <p className="text-[#172033] leading-relaxed">{prof.text}</p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {rationales.map((rat, idx) => {
              const chosen = submittedMap[rat.statementId] || '';
              const isMatch = chosen === rat.correctProfile;
              return (
                <div key={rat.statementId} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#172033]">
                      {idx + 1}. {rat.statementText}
                    </p>
                    <StatusBadge status={!chosen ? 'unanswered' : isMatch ? 'correct' : 'incorrect'} />
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <span className="text-[#64748B]">
                      <strong>Your Match:</strong> {chosen ? `Person ${chosen}` : 'Unanswered'}
                    </span>
                    <span className="text-[#15803D] font-semibold">
                      <strong>Correct Person:</strong> Person {rat.correctProfile} — {rat.profileName}
                    </span>
                  </div>
                  <p className="text-xs text-[#172033] bg-white border border-[#E2E8F0] rounded-lg p-3 italic">
                    <strong>Supporting Passage Text:</strong> &ldquo;{rat.supportingQuote}&rdquo;
                  </p>
                  <p className="text-xs text-[#64748B]">
                    <strong>Why it fits:</strong> {rat.explanation}
                  </p>
                  {rat.paraphraseNote && (
                    <p className="text-xs text-[#2563EB]">
                      <strong>Paraphrase Clue:</strong> {rat.paraphraseNote}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Reading Part 4
    const submittedMap = (item.submittedAnswer as Record<string, string>) || {};
    const analyses = item.solutionDetails?.headingAnalyses || [];
    const unused = item.solutionDetails?.unusedHeading;

    return (
      <div key={item.questionId} className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <span className="text-xs font-mono font-semibold text-[#2563EB]">
              Q{item.orderIndex} · Reading Part 4 Long Text Comprehension
            </span>
            <h4 className="text-base font-bold text-[#172033]">{item.promptSummary}</h4>
          </div>
          <span className="text-xs font-mono font-semibold text-[#172033] bg-[#F1F5F9] px-3 py-1 rounded-lg tabular-nums">
            Matched: {item.marksAwarded}/{item.maxMarks}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowPart4Passage((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
        >
          {showPart4Passage ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          {showPart4Passage ? 'Hide Full Reading Passage' : 'Read Full Passage Text'}
        </button>

        {showPart4Passage && (
          <div className="space-y-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] max-h-96 overflow-y-auto">
            {(q?.questionContent.paragraphs || []).map((p) => (
              <div key={p.id} className="text-xs text-[#172033] space-y-1">
                <p className="font-bold text-[#2563EB]">{p.label}</p>
                <p className="leading-relaxed">{p.text}</p>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {analyses.map((pa) => {
            const chosen = submittedMap[pa.paragraphId] || '';
            const isMatch = chosen === pa.correctHeadingId;
            return (
              <div key={pa.paragraphId} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#172033]">{pa.label}</span>
                  <StatusBadge status={!chosen ? 'unanswered' : isMatch ? 'correct' : 'incorrect'} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-white border border-[#E2E8F0]">
                    <p className="font-semibold text-[#64748B] uppercase">Your Heading</p>
                    <p className="mt-0.5 text-[#172033]">{formatHeadingDisplay(q, chosen)}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0]">
                    <p className="font-semibold text-[#15803D] uppercase">Correct Heading</p>
                    <p className="mt-0.5 text-[#172033] font-medium">
                      {formatHeadingDisplay(q, pa.correctHeadingId)}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#172033]">
                  <strong>Central Idea:</strong> {pa.centralIdea}
                </p>
                <p className="text-xs text-[#64748B]">
                  <strong>Why it fits:</strong> {pa.reason}
                </p>
                {pa.competingHeadingsNote && (
                  <p className="text-xs text-[#2563EB]">
                    <strong>Distinguishing Plausible Distractors:</strong> {pa.competingHeadingsNote}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {unused && (
          <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#B45309] space-y-1">
            <p className="font-bold">
              Extra Unused Heading: {formatHeadingDisplay(q, unused.id)}
            </p>
            <p>{unused.reason}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Top Header Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => onNavigate(`/results/${attempt.attemptId}`)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Diagnostic Report
            </button>
            <h1 className="mt-2 text-2xl font-bold text-[#172033]">Complete Solutions & Writing Rubric</h1>
            <p className="mt-1 text-sm text-[#64748B]">{attempt.mockTestTitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleClearAttempt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#DC2626] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Saved Attempt
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 text-xs font-semibold text-[#172033] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
            >
              Home
            </button>
          </div>
        </div>

        {/* Section & Status Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8F0]" role="tablist" aria-label="Solution sections">
          {(
            [
              {
                key: 'core',
                label: `Core Solutions (${attempt.objectiveSummary?.coreTotalScore ?? 0}/${attempt.objectiveSummary?.coreTotalMax ?? 50})`,
              },
              {
                key: 'reading',
                label: `Reading Solutions (${attempt.objectiveSummary?.readingTotalScore ?? 0}/${attempt.objectiveSummary?.readingTotalMax ?? 29})`,
              },
              {
                key: 'writing',
                label: `Writing Model Answers (${writingProgress.percent}% Rated)`,
              },
              {
                key: 'incorrect',
                label: `All Incorrect (${allIncorrectResults.length})`,
              },
              {
                key: 'unanswered',
                label: `All Unanswered (${allUnansweredResults.length})`,
              },
            ] as { key: SolutionTab; label: string }[]
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                activeTab === t.key
                  ? 'bg-[#2563EB] border-[#2563EB] text-white'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#172033] hover:bg-[#EFF6FF]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: CORE SOLUTIONS */}
      {activeTab === 'core' && (
        <section className="space-y-5">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#172033]">Section A: Core Grammar & Vocabulary Solutions</h2>
              <p className="text-xs text-[#64748B]">
                Option letters (A–D) match the shuffled order shown during your attempt.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: `All (${coreResults.length})` },
                { key: 'incorrect', label: `Incorrect (${coreResults.filter((r) => r.status === 'incorrect').length})` },
                { key: 'unanswered', label: `Unanswered (${coreResults.filter((r) => r.status === 'unanswered').length})` },
                { key: 'part1', label: 'Grammar (P1)' },
                { key: 'part2', label: 'Vocabulary (P2)' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setCoreFilter(f.key as CoreFilter)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    coreFilter === f.key
                      ? 'bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]'
                      : 'bg-white border-[#CBD5E1] text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredCore.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-sm text-[#64748B]">
              No Core questions match the selected filter.
            </div>
          ) : (
            <div className="space-y-3">{filteredCore.map(renderCoreCard)}</div>
          )}
        </section>
      )}

      {/* TAB 2: READING SOLUTIONS */}
      {activeTab === 'reading' && (
        <section className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <h2 className="text-lg font-bold text-[#172033]">Section B: Reading Comprehension Solutions & Passage Evidence</h2>
            <p className="text-xs text-[#64748B] mt-1">
              Review correct answers, sentence-level links, verbatim speaker quotes, paraphrase notes, and why plausible distractor headings fail.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-[#172033] px-1">Part 1: Sentence Comprehension (5 Questions)</h3>
            {readingResults.filter((r) => r.part === 'part1').map(renderReadingItem)}
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#172033] px-1">Part 2: Text Cohesion Sequences (2 Tasks)</h3>
            {readingResults.filter((r) => r.part === 'part2').map(renderReadingItem)}
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#172033] px-1">Part 3: Opinion Matching (7 Statements)</h3>
            {readingResults.filter((r) => r.part === 'part3').map(renderReadingItem)}
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#172033] px-1">Part 4: Long Text Headings & Central Ideas (7 Paragraphs)</h3>
            {readingResults.filter((r) => r.part === 'part4').map(renderReadingItem)}
          </div>
        </section>
      )}

      {/* TAB 3: WRITING MODEL ANSWERS & 4-LEVEL STRUCTURED SELF-ASSESSMENT */}
      {activeTab === 'writing' && (
        <section className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#172033]">Section C: Model Writing Answers & Structured Rubric</h2>
                <p className="text-xs text-[#64748B] mt-1">
                  First compare your response side-by-side with the model example, then tick confirmation and rate each criterion on the 1–4 scale.
                </p>
              </div>
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-4 py-3 text-right shrink-0">
                <p className="text-[11px] font-semibold text-[#2563EB] uppercase">
                  Student Self-Assessment Progress (Not an Examiner&apos;s Mark)
                </p>
                <p className="text-xl font-bold font-mono tabular-nums text-[#172033]">
                  {writingProgress.checkedCount}/{writingProgress.totalCount} ({writingProgress.percent}%)
                </p>
              </div>
            </div>

            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-[#B45309]">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Model Answers Are Examples Only:</strong> Other well-written responses using different wording, examples, or structure can also satisfy these tasks effectively. Ratings represent your structured self-assessment—never an official examiner mark or CEFR grade.
              </span>
            </div>
          </div>

          {bundle.writingSolutions.map((task) => {
            const checkedList = attempt.selfAssessmentChecks?.[task.taskId] ?? [];
            const taskCheckedCount = task.selfAssessmentCriteria.filter((_, i) => Boolean(checkedList[i])).length;
            const taskPercent = task.selfAssessmentCriteria.length
              ? Math.round((taskCheckedCount / task.selfAssessmentCriteria.length) * 100)
              : 0;

            let studentText = '';
            if (task.taskId === 'write_p2') studentText = attempt.answers.writingPart2 || '';
            else if (task.taskId === 'write_p3_1') studentText = attempt.answers.writingPart3?.w3_1 || '';
            else if (task.taskId === 'write_p3_2') studentText = attempt.answers.writingPart3?.w3_2 || '';
            else if (task.taskId === 'write_p3_3') studentText = attempt.answers.writingPart3?.w3_3 || '';
            else if (task.taskId === 'write_p4_1') studentText = attempt.answers.writingPart4?.email1 || '';
            else if (task.taskId === 'write_p4_2') studentText = attempt.answers.writingPart4?.email2 || '';

            const studentWc = countWords(studentText);
            const studentWcStatus =
              task.minWords && task.maxWords ? getWordCountStatus(studentWc, task.minWords, task.maxWords) : null;
            const modelWc = task.modelResponse ? countWords(task.modelResponse) : 0;

            const rubricEntry = attempt.writingRubric?.[task.taskId] ?? { comparedWithModel: false, ratings: {} };
            const rubricCriteria = getCriteriaForWritingPart(task.part);
            const ratedVals = rubricCriteria
              .map((c) => rubricEntry.ratings?.[c.id])
              .filter((v): v is RubricLevel => Boolean(v));
            const taskAvgRating =
              ratedVals.length > 0
                ? (ratedVals.reduce((a, b) => a + b, 0) / ratedVals.length).toFixed(1)
                : null;

            return (
              <article key={task.taskId} className="bg-white border border-[#E2E8F0] rounded-xl p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                  <div>
                    <span className="text-xs font-semibold text-[#2563EB]">{task.partLabel}</span>
                    <h3 className="mt-0.5 text-lg font-bold text-[#172033]">{task.title}</h3>
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#172033] bg-[#F1F5F9] border border-[#E2E8F0] px-3 py-1.5 rounded-lg tabular-nums">
                    Required: {task.requiredWordRange}
                  </span>
                </div>

                {task.contextText && (
                  <p className="text-xs text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 rounded-lg">
                    {task.contextText}
                  </p>
                )}

                <div className="text-sm text-[#172033]">
                  <strong className="text-[#64748B]">Question Prompt:</strong> {task.prompt}
                </div>

                {/* Part 1 Word-Level Replies vs Parts 2-4 Extended Model Answers */}
                {task.part === 'part1' && task.part1Items ? (
                  <div className="space-y-3">
                    {task.part1Items.map((sub, idx) => {
                      const reply = attempt.answers.writingPart1?.[sub.id] || '';
                      return (
                        <div key={sub.id} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                          <p className="text-xs font-semibold text-[#2563EB]">
                            Message {idx + 1} · {sub.sender}
                          </p>
                          <p className="text-sm text-[#172033]">{sub.prompt}</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                            <div className="p-3 rounded-lg bg-white border border-[#E2E8F0]">
                              <p className="font-semibold text-[#64748B] uppercase">Your Reply</p>
                              <p className="mt-0.5 text-sm text-[#172033]">
                                {reply.trim() ? reply : '(No reply submitted)'}
                              </p>
                            </div>
                            <div className="p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0]">
                              <p className="font-semibold text-[#15803D] uppercase">Example Acceptable Answers</p>
                              <p className="mt-0.5 text-sm font-medium text-[#172033]">
                                {sub.acceptableExamples.join(' / ')}
                              </p>
                            </div>
                          </div>
                          <p className="text-xs text-[#64748B]">{sub.explanation}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <p className="text-xs font-semibold text-[#64748B] uppercase">Your Submitted Response</p>
                          <span
                            className={`text-xs font-mono tabular-nums font-semibold ${
                              !studentText.trim()
                                ? 'text-[#64748B]'
                                : studentWcStatus === 'within'
                                ? 'text-[#15803D]'
                                : 'text-[#B45309]'
                            }`}
                          >
                            {studentWc} words
                            {studentWcStatus && studentText.trim()
                              ? studentWcStatus === 'within'
                                ? ' (within limit)'
                                : studentWcStatus === 'under'
                                ? ' (under limit)'
                                : ' (over limit)'
                              : ''}
                          </span>
                        </div>
                        <p className="text-sm text-[#172033] whitespace-pre-wrap leading-relaxed">
                          {studentText.trim() ? studentText : '(No response submitted for this task)'}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <p className="text-xs font-semibold text-[#15803D] uppercase">Example Model Answer</p>
                          <span className="text-xs font-mono tabular-nums font-semibold text-[#15803D]">
                            {modelWc} words
                          </span>
                        </div>
                        <p className="text-sm text-[#172033] whitespace-pre-wrap leading-relaxed">
                          {task.modelResponse}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Language, Vocabulary, Grammar & Register Guidance */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-1.5">
                    <p className="font-bold text-[#172033] uppercase">Why This Model Works</p>
                    <p className="text-[#64748B] leading-relaxed">{task.whyAppropriate}</p>
                    <p className="font-bold text-[#172033] uppercase pt-2">Tone & Register</p>
                    <p className="text-[#64748B] leading-relaxed">{task.toneAndRegister}</p>
                  </div>

                  <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5">
                    <div>
                      <p className="font-bold text-[#172033] uppercase mb-1">Important Vocabulary & Expressions</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#64748B]">
                        {task.vocabularyAndExpressions.map((v, i) => (
                          <li key={i}>{v}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-bold text-[#172033] uppercase mb-1">Grammar Structures Used</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#64748B]">
                        {task.grammarStructures.map((g, i) => (
                          <li key={i}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Part 1 Checklist vs Parts 2-4 Structured 4-Level Rubric */}
                {task.part === 'part1' ? (
                  <div className="p-4 sm:p-5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ClipboardCheck className="w-4 h-4 text-[#2563EB]" />
                        <h4 className="text-sm font-bold text-[#172033]">
                          Part 1 Self-Assessment Checklist (Student Check Only)
                        </h4>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#2563EB] tabular-nums">
                        {taskCheckedCount}/{task.selfAssessmentCriteria.length} checked ({taskPercent}%)
                      </span>
                    </div>

                    <div className="space-y-2">
                      {task.selfAssessmentCriteria.map((criterion, cIdx) => {
                        const checked = Boolean(checkedList[cIdx]);
                        return (
                          <button
                            key={cIdx}
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            onClick={() =>
                              handleToggleCriterion(task.taskId, cIdx, task.selfAssessmentCriteria.length)
                            }
                            className={`w-full text-left flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-white border-[#2563EB] text-[#172033]'
                                : 'bg-white/80 border-[#CBD5E1] text-[#172033] hover:bg-white'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                                checked
                                  ? 'bg-[#2563EB] border-[#2563EB] text-white'
                                  : 'bg-white border-[#CBD5E1]'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <span className="text-sm">{criterion}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ClipboardCheck className="w-4 h-4 text-[#2563EB]" />
                        <h4 className="text-sm font-bold text-[#172033]">
                          4-Level Writing Self-Assessment Rubric (Student Evaluation Only)
                        </h4>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#2563EB] tabular-nums">
                        {ratedVals.length}/{rubricCriteria.length} rated
                        {taskAvgRating ? ` · Avg ${taskAvgRating}/4` : ''}
                      </span>
                    </div>

                    {/* Step 1: Mandatory Model Comparison Confirmation */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rubricEntry.comparedWithModel}
                      onClick={() => handleToggleCompared(task.taskId, !rubricEntry.comparedWithModel)}
                      className={`w-full text-left flex items-center gap-3 p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        rubricEntry.comparedWithModel
                          ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                          : 'bg-white border-[#CBD5E1] text-[#172033] hover:border-[#2563EB]'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                          rubricEntry.comparedWithModel
                            ? 'bg-[#15803D] border-[#15803D] text-white'
                            : 'bg-white border-[#CBD5E1]'
                        }`}
                      >
                        {rubricEntry.comparedWithModel && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold">
                        I have compared my response with the model answer, vocabulary, and register notes above.
                      </span>
                    </button>

                    {!rubricEntry.comparedWithModel && (
                      <p className="text-xs text-[#B45309] font-medium">
                        Tick the comparison confirmation box above to unlock the 1–4 criterion ratings for this task.
                      </p>
                    )}

                    {/* Step 2: 4-Level Criterion Ratings */}
                    <div className="space-y-3">
                      {rubricCriteria.map((criterion) => {
                        const selectedLevel = rubricEntry.ratings?.[criterion.id];
                        return (
                          <div
                            key={criterion.id}
                            className={`p-3.5 rounded-lg border bg-white space-y-2.5 ${
                              !rubricEntry.comparedWithModel ? 'opacity-65' : 'border-[#E2E8F0]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-bold text-[#172033]">{criterion.label}</span>
                              {selectedLevel && (
                                <span className="text-[11px] font-mono font-semibold text-[#2563EB]">
                                  {RUBRIC_LEVEL_LABELS[selectedLevel]}
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2" role="radiogroup" aria-label={`${criterion.label} self-rating`}>
                              {([1, 2, 3, 4] as RubricLevel[]).map((lvl) => {
                                const isSel = selectedLevel === lvl;
                                return (
                                  <button
                                    key={lvl}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSel}
                                    disabled={!rubricEntry.comparedWithModel}
                                    onClick={() => handleSetRubricRating(task.taskId, criterion.id, lvl)}
                                    className={`text-left p-2.5 rounded-lg border text-[11px] leading-snug transition-colors ${
                                      !rubricEntry.comparedWithModel
                                        ? 'cursor-not-allowed bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]'
                                        : isSel
                                        ? 'cursor-pointer bg-[#EFF6FF] border-[#2563EB] text-[#172033]'
                                        : 'cursor-pointer bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B] hover:border-[#CBD5E1] hover:text-[#172033]'
                                    }`}
                                  >
                                    <span className="font-mono font-bold text-[#2563EB] block mb-0.5">
                                      Level {lvl}
                                    </span>
                                    <span>{criterion.descriptions[lvl]}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* TAB 4: ALL INCORRECT ITEMS ACROSS CORE & READING */}
      {activeTab === 'incorrect' && (
        <section className="space-y-4">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <h2 className="text-lg font-bold text-[#172033]">All Incorrect & Partially Correct Objective Items</h2>
            <p className="text-xs text-[#64748B] mt-1">
              Focused error review across both Core and Reading Comprehension.
            </p>
          </div>
          {allIncorrectResults.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-sm text-[#15803D]">
              Zero incorrect objective items recorded in this attempt.
            </div>
          ) : (
            <div className="space-y-3">
              {allIncorrectResults.map((item) =>
                item.section === 'core' ? renderCoreCard(item) : renderReadingItem(item)
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: ALL UNANSWERED ITEMS ACROSS CORE & READING */}
      {activeTab === 'unanswered' && (
        <section className="space-y-4">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <h2 className="text-lg font-bold text-[#172033]">All Unanswered Objective Items</h2>
            <p className="text-xs text-[#64748B] mt-1">
              Questions or sub-slots left blank across Core and Reading Comprehension.
            </p>
          </div>
          {allUnansweredResults.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-sm text-[#15803D]">
              Every objective question and sub-item was attempted.
            </div>
          ) : (
            <div className="space-y-3">
              {allUnansweredResults.map((item) =>
                item.section === 'core' ? renderCoreCard(item) : renderReadingItem(item)
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: ObjectiveItemResult['status'] }) {
  if (status === 'correct') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Correct
      </span>
    );
  }
  if (status === 'incorrect') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
        <XCircle className="w-3.5 h-3.5" />
        Incorrect
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
        <BookOpen className="w-3.5 h-3.5" />
        Partially Correct
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]">
      <CircleSlash className="w-3.5 h-3.5" />
      Unanswered
    </span>
  );
}
