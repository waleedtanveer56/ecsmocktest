import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Clock,
  Flag,
  GripVertical,
  HardDrive,
  LayoutGrid,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { LocalAttemptState, PublicQuestionItem, SectionKey, SubmittedAnswers } from '../../shared/types';
import {
  countWords,
  createEmptySubmittedAnswers,
  formatCountdown,
  getWordCountStatus,
  WORD_COUNT_RULE_DESCRIPTION,
} from '../../shared/utils';
import { extractPublicQuestions } from '../data/mockBuilder';
import { getMockBundleById } from '../data/mockCatalog';
import {
  advanceActiveSection,
  clearActiveAttempt,
  getActiveAttempt,
  reconcileAttemptTimers,
  saveActiveAttemptAnswers,
  submitActiveAttempt,
} from '../lib/localExamStore';
import {
  applyPresentationOrder,
  getVisibleHeadingLabel,
  VISIBLE_OPTION_LABELS,
} from '../lib/randomisation';

interface ExamPageProps {
  onNavigate: (path: string) => void;
}

export function ExamPage({ onNavigate }: ExamPageProps) {
  const [attempt, setAttempt] = useState<LocalAttemptState | null>(null);
  const [publicQuestions, setPublicQuestions] = useState<PublicQuestionItem[]>([]);
  const [answers, setAnswers] = useState<SubmittedAnswers>(createEmptySubmittedAnswers());
  const [currentSection, setCurrentSection] = useState<SectionKey>('core');
  const [activeIndex, setActiveIndex] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [showNavDrawer, setShowNavDrawer] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const submittedRef = useRef(false);
  const autoTriggerRef = useRef(false);
  const savePulseTimerRef = useRef<number | null>(null);

  // Initialize & reconcile reload-safe timers plus persisted attempt randomisation
  useEffect(() => {
    const active = getActiveAttempt();
    if (!active) {
      setLoading(false);
      return;
    }

    const bundle = getMockBundleById(active.mockTestId);
    if (!bundle) {
      setLoading(false);
      return;
    }

    const reconciled = reconcileAttemptTimers(active, bundle.meta, bundle.questions, Date.now());
    if (reconciled.status === 'submitted' || reconciled.status === 'expired_submitted') {
      onNavigate(`/results/${reconciled.attemptId}`);
      return;
    }

    const orderedQuestions = extractPublicQuestions(bundle.questions).map((q) =>
      applyPresentationOrder(q, reconciled.presentationOrder)
    );

    setAttempt(reconciled);
    setPublicQuestions(orderedQuestions);
    setAnswers(reconciled.answers || createEmptySubmittedAnswers());
    if (reconciled.currentSection !== 'completed') {
      setCurrentSection(reconciled.currentSection);
    }
    setActiveIndex(0);
    setLoading(false);
  }, [onNavigate]);

  // Clean up pulse timer on unmount
  useEffect(() => {
    return () => {
      if (savePulseTimerRef.current) {
        window.clearTimeout(savePulseTimerRef.current);
      }
    };
  }, []);

  // Tick timer every second
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const updateAnswers = useCallback(
    (updater: (prev: SubmittedAnswers) => SubmittedAnswers) => {
      setAnswers((prev) => {
        const next = updater(prev);
        if (attempt && !submittedRef.current) {
          setSaveState('saving');
          saveActiveAttemptAnswers(attempt.attemptId, next);
          if (savePulseTimerRef.current) window.clearTimeout(savePulseTimerRef.current);
          savePulseTimerRef.current = window.setTimeout(() => {
            if (!submittedRef.current) setSaveState('saved');
          }, 250);
        }
        return next;
      });
    },
    [attempt]
  );

  const sectionQuestions = useMemo(() => {
    return publicQuestions.filter((q) => q.section === currentSection);
  }, [publicQuestions, currentSection]);

  const currentQuestion = sectionQuestions[activeIndex] ?? null;

  const isQuestionAnswered = useCallback(
    (q: PublicQuestionItem): boolean => {
      if (q.questionType === 'grammar_mcq' || q.questionType === 'vocabulary_mcq' || q.questionType === 'reading_sentence_mcq') {
        return Boolean(answers.mcq[q.questionId]);
      }
      if (q.questionType === 'reading_cohesion_order') {
        return (answers.cohesion[q.questionId]?.length ?? 0) === (q.questionContent.sentences?.length ?? 5);
      }
      if (q.questionType === 'reading_opinion_match') {
        const map = answers.opinionMatch[q.questionId] || {};
        return (q.questionContent.statements || []).every((s) => Boolean(map[s.id]));
      }
      if (q.questionType === 'reading_long_heading') {
        const map = answers.headingMatch[q.questionId] || {};
        return (q.questionContent.paragraphs || []).every((p) => Boolean(map[p.id]));
      }
      if (q.questionType === 'writing_part1_short') {
        return (q.questionContent.subPrompts || []).every((sp) => Boolean((answers.writingPart1[sp.id] || '').trim()));
      }
      if (q.questionType === 'writing_part2_short_text') {
        return Boolean(answers.writingPart2.trim());
      }
      if (q.questionType === 'writing_part3_responses') {
        return (q.questionContent.subPrompts || []).every((sp) => Boolean((answers.writingPart3[sp.id] || '').trim()));
      }
      if (q.questionType === 'writing_part4_emails') {
        return Boolean(answers.writingPart4.email1.trim() && answers.writingPart4.email2.trim());
      }
      return false;
    },
    [answers]
  );

  const totalExpiryMs = attempt?.totalExpiryTime ?? Infinity;
  const sectionExpiryMs = attempt?.sectionExpiryTimes?.[currentSection] ?? Infinity;

  const totalRemainingSec = Number.isFinite(totalExpiryMs)
    ? Math.max(0, Math.floor((totalExpiryMs - nowMs) / 1000))
    : 0;
  const sectionRemainingSec = Number.isFinite(sectionExpiryMs)
    ? Math.max(0, Math.floor((sectionExpiryMs - nowMs) / 1000))
    : 0;

  const handleAdvanceSection = useCallback(() => {
    if (!attempt || submitting) return;
    const bundle = getMockBundleById(attempt.mockTestId);
    if (!bundle) return;

    setShowAdvanceModal(false);
    setSubmitting(true);
    saveActiveAttemptAnswers(attempt.attemptId, answers);
    const updated = advanceActiveSection(attempt.attemptId, bundle.meta, Date.now());
    if (updated && updated.currentSection !== 'completed') {
      setAttempt(updated);
      setCurrentSection(updated.currentSection);
      setActiveIndex(0);
    }
    autoTriggerRef.current = false;
    setSubmitting(false);
  }, [answers, attempt, submitting]);

  const handleFinalSubmit = useCallback(
    (expired = false) => {
      if (!attempt || submitting || submittedRef.current) return;
      const bundle = getMockBundleById(attempt.mockTestId);
      if (!bundle) return;

      submittedRef.current = true;
      setSubmitting(true);
      setShowSubmitModal(false);

      saveActiveAttemptAnswers(attempt.attemptId, answers);
      const finalized = submitActiveAttempt(attempt.attemptId, bundle.questions, expired, Date.now());
      if (finalized) {
        onNavigate(`/results/${finalized.attemptId}`);
      } else {
        submittedRef.current = false;
        setSubmitting(false);
      }
    },
    [answers, attempt, onNavigate, submitting]
  );

  // Automatic section / total time expiry
  useEffect(() => {
    if (!attempt || loading || submitting || autoTriggerRef.current) return;
    if (Number.isFinite(totalExpiryMs) && nowMs >= totalExpiryMs) {
      autoTriggerRef.current = true;
      handleFinalSubmit(true);
      return;
    }
    if (Number.isFinite(sectionExpiryMs) && nowMs >= sectionExpiryMs) {
      autoTriggerRef.current = true;
      if (currentSection === 'writing') {
        handleFinalSubmit(true);
      } else {
        handleAdvanceSection();
      }
    }
  }, [
    attempt,
    currentSection,
    handleAdvanceSection,
    handleFinalSubmit,
    loading,
    nowMs,
    sectionExpiryMs,
    submitting,
    totalExpiryMs,
  ]);

  const handleConfirmClearAttempt = () => {
    clearActiveAttempt();
    setShowClearModal(false);
    onNavigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#172033]">Loading examination environment...</p>
        </div>
      </div>
    );
  }

  if (!attempt || publicQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-3">
          <h1 className="text-lg font-bold text-[#172033]">No Active Examination Selected</h1>
          <p className="text-sm text-[#64748B]">Choose a mock paper from the homepage to begin your timed practice session.</p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
          >
            Choose a Mock Paper
          </button>
        </div>
      </div>
    );
  }

  const sectionLabels: Record<SectionKey, string> = {
    core: 'Section A: Core (Grammar & Vocabulary)',
    reading: 'Section B: Reading Comprehension',
    writing: 'Section C: Writing Tasks',
  };

  const toggleFlag = (qId: string) => {
    updateAnswers((prev) => ({
      ...prev,
      flagged: prev.flagged.includes(qId)
        ? prev.flagged.filter((id) => id !== qId)
        : [...prev.flagged, qId],
    }));
  };

  const sectionAnsweredCount = sectionQuestions.filter(isQuestionAnswered).length;
  const totalUnansweredBySection = (['core', 'reading', 'writing'] as SectionKey[]).map((sec) => {
    const qs = publicQuestions.filter((q) => q.section === sec);
    const ans = qs.filter(isQuestionAnswered).length;
    return { section: sec, total: qs.length, answered: ans, unanswered: qs.length - ans };
  });

  const getCohesionOrder = (q: PublicQuestionItem): string[] => {
    const saved = answers.cohesion[q.questionId];
    const items = q.questionContent.sentences || [];
    if (saved && saved.length === items.length) return saved;
    return items.map((s) => s.id);
  };

  const moveCohesionItem = (q: PublicQuestionItem, fromIdx: number, toIdx: number) => {
    const currentOrder = [...getCohesionOrder(q)];
    if (toIdx < 0 || toIdx >= currentOrder.length) return;
    const [moved] = currentOrder.splice(fromIdx, 1);
    currentOrder.splice(toIdx, 0, moved);
    updateAnswers((prev) => ({
      ...prev,
      cohesion: { ...prev.cohesion, [q.questionId]: currentOrder },
    }));
  };

  const isCurrentSectionLocked = attempt.lockedSections.includes(currentSection);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#172033]">
      {/* Examination Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="text-sm sm:text-base font-bold text-[#172033] whitespace-nowrap">
                ECS Practice Lab
              </span>
              <span className="hidden md:inline text-xs text-[#64748B] truncate">
                {attempt.mockTestTitle}
              </span>
            </div>
            <p className="text-xs font-medium text-[#2563EB] truncate">{sectionLabels[currentSection]}</p>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1 rounded-md">
              <HardDrive className="w-3.5 h-3.5 text-[#15803D]" />
              {saveState === 'saving' ? 'Saving locally...' : 'Saved locally'}
            </span>

            <button
              type="button"
              onClick={() => setShowClearModal(true)}
              title="Clear Saved Attempt"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#DC2626] bg-white border border-[#E2E8F0] hover:border-[#FECACA] rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Clear Attempt</span>
            </button>

            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold tabular-nums ${
                sectionRemainingSec <= 120
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                  : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]'
              }`}
              aria-label="Section time remaining"
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>{formatCountdown(sectionRemainingSec)}</span>
              <span className="hidden lg:inline text-[11px] font-normal text-[#64748B]">
                (Total {formatCountdown(totalRemainingSec)})
              </span>
            </div>

            {currentSection === 'writing' ? (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Submit Exam
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAdvanceModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer whitespace-nowrap"
              >
                Finish Section
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Question Canvas */}
        <section className="lg:col-span-9 flex flex-col gap-5">
          {/* Optional Writing Pacing Guide (No extra timers) */}
          {currentSection === 'writing' && (
            <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-4 py-3 text-xs text-[#172033] flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#2563EB]">Suggested Writing Time Guide (Optional Pacing):</span>
              <span className="text-[#64748B] tabular-nums">
                Part 1: up to 3 mins · Part 2: up to 7 mins · Part 3: up to 10 mins · Part 4: ~30 mins remaining
              </span>
            </div>
          )}

          {currentQuestion ? (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-8 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
                  <span className="text-[#2563EB] font-semibold tabular-nums">
                    Question {activeIndex + 1} of {sectionQuestions.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{currentQuestion.part}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.topic}</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleFlag(currentQuestion.questionId)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    answers.flagged.includes(currentQuestion.questionId)
                      ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                      : 'bg-white border-[#CBD5E1] text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {answers.flagged.includes(currentQuestion.questionId) ? 'Flagged for review' : 'Flag for later'}
                </button>
              </div>

              <p className="mt-4 text-xs font-medium text-[#64748B]">{currentQuestion.questionInstructions}</p>

              {/* 1. Grammar / Vocabulary / Reading Part 1 MCQ */}
              {(currentQuestion.questionType === 'grammar_mcq' ||
                currentQuestion.questionType === 'vocabulary_mcq' ||
                currentQuestion.questionType === 'reading_sentence_mcq') && (
                <div className="mt-5 space-y-5">
                  <h2 className="text-lg sm:text-xl font-medium text-[#172033] leading-relaxed">
                    {currentQuestion.questionContent.prompt}
                  </h2>
                  <div className="space-y-3" role="radiogroup" aria-label="Answer choices">
                    {(currentQuestion.answerOptions || []).map((opt, optIdx) => {
                      const selected = answers.mcq[currentQuestion.questionId] === opt.id;
                      const visibleLabel = VISIBLE_OPTION_LABELS[optIdx] ?? String(optIdx + 1);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={isCurrentSectionLocked}
                          onClick={() =>
                            updateAnswers((prev) => ({
                              ...prev,
                              mcq: { ...prev.mcq, [currentQuestion.questionId]: opt.id },
                            }))
                          }
                          className={`w-full text-left flex items-center gap-4 p-4 rounded-xl border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#EFF6FF] border-[#2563EB] text-[#172033]'
                              : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] text-[#172033]'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                              selected ? 'bg-[#2563EB] text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                            }`}
                          >
                            {visibleLabel}
                          </span>
                          <span className="text-base">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2. Reading Part 2: Text Cohesion Ordering */}
              {currentQuestion.questionType === 'reading_cohesion_order' && (
                <div className="mt-5 space-y-4">
                  <h2 className="text-lg font-semibold text-[#172033]">{currentQuestion.questionContent.prompt}</h2>
                  <div className="p-4 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1]">
                    <p className="text-xs font-semibold text-[#2563EB]">Sentence 1 (Fixed Starting Sentence)</p>
                    <p className="mt-1 text-sm sm:text-base text-[#172033] leading-relaxed">
                      {currentQuestion.questionContent.fixedFirstSentence}
                    </p>
                  </div>

                  <p className="text-xs text-[#64748B]">
                    Drag sentences or use the Up / Down controls to arrange Sentences 2–6 in logical order:
                  </p>

                  <div className="space-y-2.5">
                    {getCohesionOrder(currentQuestion).map((sentenceId, idx) => {
                      const sentenceObj = (currentQuestion.questionContent.sentences || []).find(
                        (s) => s.id === sentenceId
                      );
                      if (!sentenceObj) return null;
                      return (
                        <div
                          key={sentenceId}
                          draggable={!isCurrentSectionLocked}
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (dragIndex !== null && dragIndex !== idx) {
                              moveCohesionItem(currentQuestion, dragIndex, idx);
                            }
                            setDragIndex(null);
                          }}
                          className="flex items-start gap-3 p-4 rounded-xl bg-white border border-[#CBD5E1] hover:border-[#2563EB] transition-colors"
                        >
                          <div className="flex items-center gap-2 shrink-0 pt-0.5">
                            <GripVertical className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
                            <span className="w-6 h-6 rounded-md bg-[#EFF6FF] text-[#2563EB] text-xs font-bold flex items-center justify-center tabular-nums">
                              {idx + 2}
                            </span>
                          </div>
                          <p className="flex-1 text-sm sm:text-base text-[#172033] leading-relaxed">
                            {sentenceObj.text}
                          </p>
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0 || isCurrentSectionLocked}
                              aria-label={`Move sentence ${idx + 2} up`}
                              onClick={() => moveCohesionItem(currentQuestion, idx, idx - 1)}
                              className="p-1.5 rounded border border-[#E2E8F0] hover:bg-[#F1F5F9] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === getCohesionOrder(currentQuestion).length - 1 || isCurrentSectionLocked}
                              aria-label={`Move sentence ${idx + 2} down`}
                              onClick={() => moveCohesionItem(currentQuestion, idx, idx + 1)}
                              className="p-1.5 rounded border border-[#E2E8F0] hover:bg-[#F1F5F9] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Reading Part 3: Opinion Matching */}
              {currentQuestion.questionType === 'reading_opinion_match' && (
                <div className="mt-5 space-y-6">
                  <h2 className="text-lg font-semibold text-[#172033]">{currentQuestion.questionContent.prompt}</h2>
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    <div className="xl:col-span-6 space-y-3">
                      {(currentQuestion.questionContent.profiles || []).map((prof) => (
                        <div key={prof.id} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                          <p className="text-xs font-bold text-[#2563EB]">
                            Person {prof.id} · {prof.name} ({prof.role})
                          </p>
                          <p className="mt-1.5 text-sm text-[#172033] leading-relaxed">{prof.text}</p>
                        </div>
                      ))}
                    </div>
                    <div className="xl:col-span-6 space-y-3">
                      {(currentQuestion.questionContent.statements || []).map((st, idx) => {
                        const selectedProf = answers.opinionMatch[currentQuestion.questionId]?.[st.id] || '';
                        return (
                          <div key={st.id} className="p-4 rounded-xl bg-white border border-[#E2E8F0] space-y-2.5">
                            <p className="text-sm font-medium text-[#172033]">
                              {idx + 1}. {st.text}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {['A', 'B', 'C', 'D'].map((pid) => (
                                <button
                                  key={pid}
                                  type="button"
                                  disabled={isCurrentSectionLocked}
                                  onClick={() =>
                                    updateAnswers((prev) => ({
                                      ...prev,
                                      opinionMatch: {
                                        ...prev.opinionMatch,
                                        [currentQuestion.questionId]: {
                                          ...(prev.opinionMatch[currentQuestion.questionId] || {}),
                                          [st.id]: pid,
                                        },
                                      },
                                    }))
                                  }
                                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                                    selectedProf === pid
                                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                                      : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#172033] hover:bg-[#EFF6FF]'
                                  }`}
                                >
                                  Person {pid}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. Reading Part 4: Long Text Comprehension (Strict 1-to-1 Heading Assignment) */}
              {currentQuestion.questionType === 'reading_long_heading' && (() => {
                const headingMap = answers.headingMatch[currentQuestion.questionId] || {};
                const headings = currentQuestion.questionContent.headings || [];
                const paragraphs = currentQuestion.questionContent.paragraphs || [];
                const assignedParaByHeading = new Map<string, { id: string; label: string }>();
                for (const p of paragraphs) {
                  const assignedH = headingMap[p.id];
                  if (assignedH) {
                    assignedParaByHeading.set(assignedH, { id: p.id, label: p.label });
                  }
                }

                return (
                  <div className="mt-5 space-y-5">
                    <h2 className="text-xl font-bold text-[#172033]">
                      {currentQuestion.questionContent.passageTitle}
                    </h2>
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                      <div className="xl:col-span-7 space-y-4 max-h-[65vh] overflow-y-auto pr-2">
                        {paragraphs.map((para) => (
                          <div key={para.id} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                            <p className="text-xs font-bold text-[#2563EB] mb-1">{para.label}</p>
                            <p className="text-sm sm:text-[15px] text-[#172033] leading-relaxed">{para.text}</p>
                          </div>
                        ))}
                      </div>
                      <div className="xl:col-span-5 space-y-4">
                        <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
                          <p className="text-xs font-bold text-[#172033] mb-2">
                            Available Headings (One-to-One Match · 1 Extra Unused)
                          </p>
                          <ul className="space-y-1.5 text-xs text-[#172033]">
                            {headings.map((h, hIdx) => {
                              const visibleH = getVisibleHeadingLabel(
                                currentQuestion.questionId,
                                h.id,
                                headings,
                                attempt.presentationOrder
                              ) || `H${hIdx + 1}`;
                              const usedBy = assignedParaByHeading.get(h.id);
                              return (
                                <li
                                  key={h.id}
                                  className={usedBy ? 'text-[#64748B]' : 'text-[#172033]'}
                                >
                                  <strong className="font-mono text-[#2563EB]">{visibleH}:</strong>{' '}
                                  {h.text}
                                  {usedBy && (
                                    <span className="ml-1.5 text-[11px] font-medium text-[#15803D]">
                                      (Assigned: {usedBy.label})
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                        <div className="space-y-2.5">
                          {paragraphs.map((para) => {
                            const currentVal = headingMap[para.id] || '';
                            return (
                              <div
                                key={para.id}
                                className="flex items-center justify-between gap-2.5 p-3 rounded-lg border border-[#E2E8F0] bg-white"
                              >
                                <label htmlFor={`head-${para.id}`} className="text-sm font-semibold text-[#172033] shrink-0">
                                  {para.label}
                                </label>
                                <select
                                  id={`head-${para.id}`}
                                  disabled={isCurrentSectionLocked}
                                  value={currentVal}
                                  onChange={(e) => {
                                    const nextH = e.target.value;
                                    // Prevent assigning a heading already claimed by another paragraph
                                    const claimed = assignedParaByHeading.get(nextH);
                                    if (nextH && claimed && claimed.id !== para.id) {
                                      return;
                                    }
                                    updateAnswers((prev) => {
                                      const prevMap = { ...(prev.headingMatch[currentQuestion.questionId] || {}) };
                                      if (!nextH) {
                                        delete prevMap[para.id];
                                      } else {
                                        prevMap[para.id] = nextH;
                                      }
                                      return {
                                        ...prev,
                                        headingMatch: {
                                          ...prev.headingMatch,
                                          [currentQuestion.questionId]: prevMap,
                                        },
                                      };
                                    });
                                  }}
                                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                                >
                                  <option value="">Select heading...</option>
                                  {headings.map((h, hIdx) => {
                                    const visibleH = getVisibleHeadingLabel(
                                      currentQuestion.questionId,
                                      h.id,
                                      headings,
                                      attempt.presentationOrder
                                    ) || `H${hIdx + 1}`;
                                    const claimed = assignedParaByHeading.get(h.id);
                                    const usedElsewhere = Boolean(claimed && claimed.id !== para.id);
                                    return (
                                      <option key={h.id} value={h.id} disabled={usedElsewhere}>
                                        {visibleH} — {h.text}
                                        {usedElsewhere ? ` (Assigned to ${claimed?.label})` : ''}
                                      </option>
                                    );
                                  })}
                                </select>
                                {currentVal && !isCurrentSectionLocked && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateAnswers((prev) => {
                                        const prevMap = { ...(prev.headingMatch[currentQuestion.questionId] || {}) };
                                        delete prevMap[para.id];
                                        return {
                                          ...prev,
                                          headingMatch: {
                                            ...prev.headingMatch,
                                            [currentQuestion.questionId]: prevMap,
                                          },
                                        };
                                      })
                                    }
                                    aria-label={`Clear heading for ${para.label}`}
                                    className="px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#DC2626] bg-[#F8FAFC] border border-[#E2E8F0] rounded cursor-pointer shrink-0"
                                  >
                                    Clear
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 5. Writing Part 1: Word-level chat responses */}
              {currentQuestion.questionType === 'writing_part1_short' && (
                <div className="mt-5 space-y-4">
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#172033]">
                    {currentQuestion.questionContent.prompt}
                  </div>
                  <div className="space-y-4">
                    {(currentQuestion.questionContent.subPrompts || []).map((sp, idx) => {
                      const val = answers.writingPart1[sp.id] || '';
                      return (
                        <div key={sp.id} className="p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-2">
                          <p className="text-xs font-semibold text-[#2563EB]">
                            Message {idx + 1} · {sp.label}
                          </p>
                          <p className="text-sm text-[#172033]">{sp.prompt}</p>
                          <input
                            type="text"
                            disabled={isCurrentSectionLocked}
                            value={val}
                            onChange={(e) =>
                              updateAnswers((prev) => ({
                                ...prev,
                                writingPart1: { ...prev.writingPart1, [sp.id]: e.target.value },
                              }))
                            }
                            placeholder="Write 1–5 words..."
                            className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 6. Writing Part 2: Short Text (20-30 words) */}
              {currentQuestion.questionType === 'writing_part2_short_text' && (
                <WritingEditorBlock
                  title="Part 2: Short Text Response"
                  prompt={currentQuestion.questionContent.prompt}
                  value={answers.writingPart2}
                  minWords={currentQuestion.questionContent.minWords ?? 20}
                  maxWords={currentQuestion.questionContent.maxWords ?? 30}
                  disabled={isCurrentSectionLocked}
                  onChange={(val) => updateAnswers((prev) => ({ ...prev, writingPart2: val }))}
                />
              )}

              {/* 7. Writing Part 3: Three Forum Responses (30-40 words each) */}
              {currentQuestion.questionType === 'writing_part3_responses' && (
                <div className="mt-5 space-y-6">
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#172033]">
                    {currentQuestion.questionContent.prompt}
                  </div>
                  {(currentQuestion.questionContent.subPrompts || []).map((sp) => (
                    <WritingEditorBlock
                      key={sp.id}
                      title={sp.label}
                      prompt={sp.prompt}
                      value={answers.writingPart3[sp.id] || ''}
                      minWords={sp.minWords ?? 30}
                      maxWords={sp.maxWords ?? 40}
                      disabled={isCurrentSectionLocked}
                      onChange={(val) =>
                        updateAnswers((prev) => ({
                          ...prev,
                          writingPart3: { ...prev.writingPart3, [sp.id]: val },
                        }))
                      }
                    />
                  ))}
                </div>
              )}

              {/* 8. Writing Part 4: Informal & Formal Emails */}
              {currentQuestion.questionType === 'writing_part4_emails' && (
                <div className="mt-5 space-y-6">
                  <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-sm text-[#172033]">
                    {currentQuestion.questionContent.prompt}
                  </div>
                  {(currentQuestion.questionContent.subPrompts || []).map((sp, idx) => {
                    const isFirst = idx === 0;
                    const val = isFirst ? answers.writingPart4.email1 : answers.writingPart4.email2;
                    return (
                      <WritingEditorBlock
                        key={sp.id}
                        title={sp.label}
                        prompt={sp.prompt}
                        value={val}
                        minWords={sp.minWords ?? (isFirst ? 40 : 120)}
                        maxWords={sp.maxWords ?? (isFirst ? 50 : 150)}
                        disabled={isCurrentSectionLocked}
                        rows={isFirst ? 4 : 8}
                        onChange={(nextText) =>
                          updateAnswers((prev) => ({
                            ...prev,
                            writingPart4: isFirst
                              ? { ...prev.writingPart4, email1: nextText }
                              : { ...prev.writingPart4, email2: nextText },
                          }))
                        }
                      />
                    );
                  })}
                </div>
              )}

              {/* Bottom Question Controls */}
              <div className="mt-8 pt-5 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#172033] bg-[#F1F5F9] hover:bg-[#E2E8F0] disabled:opacity-40 rounded-lg cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => setShowNavDrawer(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#2563EB] bg-[#EFF6FF] rounded-lg cursor-pointer"
                >
                  <LayoutGrid className="w-4 h-4" />
                  Questions ({sectionAnsweredCount}/{sectionQuestions.length})
                </button>

                {activeIndex < sectionQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setActiveIndex((i) => Math.min(sectionQuestions.length - 1, i + 1))}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : currentSection === 'writing' ? (
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                  >
                    Review & Submit Exam
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAdvanceModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                  >
                    Finish Section
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : null}

          {currentSection === 'writing' && (
            <p className="text-xs text-[#64748B] px-1">
              Word-count rule: {WORD_COUNT_RULE_DESCRIPTION}
            </p>
          )}
        </section>

        {/* Desktop Question Palette Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-22 bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#172033]">Section Progress</h3>
              <p className="text-xs text-[#64748B] tabular-nums mt-0.5">
                {sectionAnsweredCount} of {sectionQuestions.length} completed
              </p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {sectionQuestions.map((q, idx) => {
                const answered = isQuestionAnswered(q);
                const flagged = answers.flagged.includes(q.questionId);
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Question ${idx + 1}${answered ? ', answered' : ''}${flagged ? ', flagged' : ''}`}
                    className={`relative h-9 rounded-lg text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : answered
                        ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#B45309] border border-white" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5 text-[11px] text-[#64748B]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-[#2563EB] inline-block" /> Current
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-[#F0FDF4] border border-[#BBF7D0] inline-block" /> Answered
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-[#F8FAFC] border border-[#E2E8F0] inline-block" /> Unanswered
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B45309] inline-block" /> Flagged for review
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] text-[11px] text-[#64748B]">
              Answers and timers stay saved locally in this browser. Solutions unlock immediately after submission.
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Navigation Drawer */}
      {showNavDrawer && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#172033]">Question Navigator</h3>
              <button type="button" onClick={() => setShowNavDrawer(false)} aria-label="Close navigator" className="p-1">
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2 max-h-64 overflow-y-auto">
              {sectionQuestions.map((q, idx) => {
                const answered = isQuestionAnswered(q);
                const isCurrent = idx === activeIndex;
                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setShowNavDrawer(false);
                    }}
                    className={`h-10 rounded-lg text-xs font-semibold tabular-nums border ${
                      isCurrent
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : answered
                        ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowNavDrawer(false);
                setShowClearModal(true);
              }}
              className="w-full py-2 text-xs font-medium text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
            >
              Clear Saved Attempt
            </button>
          </div>
        </div>
      )}

      {/* Advance Section Confirmation Modal */}
      {showAdvanceModal && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-md w-full p-6 space-y-4 shadow-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-[#172033]">Move to Next Section?</h3>
                <p className="mt-1 text-sm text-[#64748B]">
                  You have answered <strong>{sectionAnsweredCount}</strong> of{' '}
                  <strong>{sectionQuestions.length}</strong> items in this section (
                  {sectionQuestions.length - sectionAnsweredCount} unanswered). Once you advance, this section will be locked and cannot be reopened, and unused time from this section is not carried forward.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAdvanceModal(false)}
                className="px-4 py-2 text-sm font-medium text-[#172033] bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                Continue Current Section
              </button>
              <button
                type="button"
                onClick={handleAdvanceSection}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                Proceed to Next Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Final Submission Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-lg w-full p-6 space-y-4 shadow-lg">
            <h3 className="text-lg font-bold text-[#172033]">Confirm Final Examination Submission</h3>
            <p className="text-sm text-[#64748B]">
              Review your completion summary before submitting. Once submitted, Core and Reading answers are checked immediately, and complete solutions plus Writing model answers will unlock.
            </p>
            <div className="space-y-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 text-sm">
              {totalUnansweredBySection.map((row) => (
                <div key={row.section} className="flex items-center justify-between">
                  <span className="capitalize font-medium text-[#172033]">{row.section} Section</span>
                  <span className="font-mono text-xs tabular-nums text-[#64748B]">
                    {row.answered}/{row.total} answered ·{' '}
                    <strong className={row.unanswered > 0 ? 'text-[#B45309]' : 'text-[#15803D]'}>
                      {row.unanswered} unanswered
                    </strong>
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 text-sm font-medium text-[#172033] bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                Return to Writing
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleFinalSubmit(false)}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Examination'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Saved Attempt Modal */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#E2E8F0] rounded-xl max-w-md w-full p-6 space-y-4 shadow-lg">
            <h3 className="text-lg font-bold text-[#172033]">Clear Saved Examination Attempt?</h3>
            <p className="text-sm text-[#64748B]">
              This will delete your ongoing answers and timer for this mock test from browser storage and return you to the homepage.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 text-sm font-medium text-[#172033] bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                Keep Working
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAttempt}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg cursor-pointer"
              >
                Clear Saved Attempt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WritingEditorBlock({
  title,
  prompt,
  value,
  minWords,
  maxWords,
  disabled,
  rows = 5,
  onChange,
}: {
  title: string;
  prompt: string;
  value: string;
  minWords: number;
  maxWords: number;
  disabled: boolean;
  rows?: number;
  onChange: (val: string) => void;
}) {
  const wc = countWords(value);
  const status = getWordCountStatus(wc, minWords, maxWords);

  return (
    <div className="mt-4 p-4 sm:p-5 rounded-xl border border-[#E2E8F0] bg-white space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#172033]">{title}</h3>
        <span className="text-xs font-mono text-[#64748B] tabular-nums">
          Target: {minWords}–{maxWords} words
        </span>
      </div>
      <p className="text-sm text-[#172033] leading-relaxed">{prompt}</p>
      <textarea
        rows={rows}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type your response here..."
        className="w-full p-3.5 text-sm sm:text-base bg-white border border-[#CBD5E1] rounded-lg text-[#172033] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono tabular-nums font-medium text-[#172033]">
          Word count: {wc}
        </span>
        <span
          className={`font-medium ${
            status === 'within'
              ? 'text-[#15803D]'
              : status === 'under'
              ? 'text-[#B45309]'
              : 'text-[#DC2626]'
          }`}
        >
          {status === 'within'
            ? `Within limit (${minWords}–${maxWords})`
            : status === 'under'
            ? `Under limit (${minWords - wc} more words needed)`
            : `Over limit (${wc - maxWords} words over maximum)`}
        </span>
      </div>
    </div>
  );
}
