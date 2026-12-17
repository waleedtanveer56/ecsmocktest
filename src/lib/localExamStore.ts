import type {
  AttemptPresentationOrder,
  LocalAttemptState,
  MockTestMeta,
  QuestionBankItem,
  RubricLevel,
  SectionKey,
  SectionTimingRecord,
  SubmittedAnswers,
  WritingRubricEntry,
  WritingTaskSolution,
} from '../../shared/types';
import { createEmptySubmittedAnswers, getCriteriaForWritingPart } from '../../shared/utils';
import { getMockBundleById } from '../data/mockCatalog';
import { generateAttemptPresentationOrder } from './randomisation';
import { evaluateExamObjective } from './scoring';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const ACTIVE_ATTEMPT_STORAGE_KEY = 'ecs_active_attempt_v2';
export const SUBMITTED_ATTEMPTS_STORAGE_KEY = 'ecs_submitted_attempts_v2';

function getDefaultStorage(): KeyValueStorage | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function generateAttemptId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `att_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function createInitialSectionTimings(
  meta: MockTestMeta,
  nowMs: number
): Record<SectionKey, SectionTimingRecord> {
  return {
    core: {
      startedAt: nowMs,
      completedAt: null,
      expiredAt: null,
      timeSpentMs: 0,
      availableRemainingMs: meta.coreDuration * 60 * 1000,
      completionType: null,
    },
    reading: {
      startedAt: null,
      completedAt: null,
      expiredAt: null,
      timeSpentMs: 0,
      availableRemainingMs: meta.readingDuration * 60 * 1000,
      completionType: null,
    },
    writing: {
      startedAt: null,
      completedAt: null,
      expiredAt: null,
      timeSpentMs: 0,
      availableRemainingMs: meta.writingDuration * 60 * 1000,
      completionType: null,
    },
  };
}

function createEmptyPresentationOrder(seed: string): AttemptPresentationOrder {
  return {
    seed,
    mcqOptionOrder: {},
    cohesionSentenceOrder: {},
    headingOrder: {},
  };
}

function normalizeAttempt(raw: LocalAttemptState): LocalAttemptState {
  const bundle = getMockBundleById(raw.mockTestId);
  const defaultTimings = bundle
    ? createInitialSectionTimings(bundle.meta, raw.startTime)
    : {
        core: { startedAt: raw.startTime, completedAt: null, expiredAt: null, timeSpentMs: 0, availableRemainingMs: 25 * 60_000, completionType: null },
        reading: { startedAt: null, completedAt: null, expiredAt: null, timeSpentMs: 0, availableRemainingMs: 35 * 60_000, completionType: null },
        writing: { startedAt: null, completedAt: null, expiredAt: null, timeSpentMs: 0, availableRemainingMs: 50 * 60_000, completionType: null },
      };

  const presentationOrder =
    raw.presentationOrder && raw.presentationOrder.mcqOptionOrder
      ? raw.presentationOrder
      : bundle
      ? generateAttemptPresentationOrder(bundle.questions, raw.attemptId)
      : createEmptyPresentationOrder(raw.attemptId);

  return {
    ...raw,
    sectionTimings: raw.sectionTimings
      ? {
          core: { ...defaultTimings.core, ...raw.sectionTimings.core },
          reading: { ...defaultTimings.reading, ...raw.sectionTimings.reading },
          writing: { ...defaultTimings.writing, ...raw.sectionTimings.writing },
        }
      : defaultTimings,
    presentationOrder,
    selfAssessmentChecks: raw.selfAssessmentChecks ?? {},
    writingRubric: raw.writingRubric ?? {},
  };
}

export function getActiveAttempt(storage: KeyValueStorage | null = getDefaultStorage()): LocalAttemptState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(ACTIVE_ATTEMPT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalAttemptState;
    if (!parsed || !parsed.attemptId || !parsed.mockTestId) return null;
    return normalizeAttempt(parsed);
  } catch {
    return null;
  }
}

export function listSubmittedAttempts(storage: KeyValueStorage | null = getDefaultStorage()): LocalAttemptState[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SUBMITTED_ATTEMPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalAttemptState[]).map(normalizeAttempt) : [];
  } catch {
    return [];
  }
}

export function getSubmittedAttemptById(
  attemptId: string,
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState | null {
  const list = listSubmittedAttempts(storage);
  return list.find((a) => a.attemptId === attemptId) ?? null;
}

export function isSolutionsUnlocked(attempt: LocalAttemptState | null | undefined): boolean {
  return Boolean(attempt && (attempt.status === 'submitted' || attempt.status === 'expired_submitted'));
}

function saveActiveAttempt(attempt: LocalAttemptState, storage: KeyValueStorage | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(ACTIVE_ATTEMPT_STORAGE_KEY, JSON.stringify(attempt));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function saveSubmittedAttempts(
  attempts: LocalAttemptState[],
  storage: KeyValueStorage | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(SUBMITTED_ATTEMPTS_STORAGE_KEY, JSON.stringify(attempts.slice(0, 10)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function startNewMockAttempt(
  meta: MockTestMeta,
  nowMs: number = Date.now(),
  storage: KeyValueStorage | null = getDefaultStorage(),
  questionsOverride?: QuestionBankItem[]
): LocalAttemptState {
  const totalDurationMs = (meta.coreDuration + meta.readingDuration + meta.writingDuration) * 60 * 1000;
  const coreDurationMs = meta.coreDuration * 60 * 1000;
  const attemptId = generateAttemptId();

  const questions = questionsOverride ?? getMockBundleById(meta.mockTestId)?.questions ?? [];
  const presentationOrder = generateAttemptPresentationOrder(questions, `${attemptId}_${nowMs}`);

  const attempt: LocalAttemptState = {
    attemptId,
    mockTestId: meta.mockTestId,
    mockTestTitle: meta.title,
    status: 'in_progress',
    currentSection: 'core',
    lockedSections: [],
    startTime: nowMs,
    submissionTime: null,
    totalExpiryTime: nowMs + totalDurationMs,
    sectionExpiryTimes: {
      core: nowMs + coreDurationMs,
    },
    sectionTimings: createInitialSectionTimings(meta, nowMs),
    presentationOrder,
    answers: createEmptySubmittedAnswers(),
    objectiveResults: [],
    objectiveSummary: null,
    selfAssessmentChecks: {},
    writingRubric: {},
  };

  saveActiveAttempt(attempt, storage);
  return attempt;
}

export function saveActiveAttemptAnswers(
  attemptId: string,
  answers: SubmittedAnswers,
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState | null {
  const current = getActiveAttempt(storage);
  if (!current || current.attemptId !== attemptId || current.status !== 'in_progress') {
    return current;
  }
  const updated: LocalAttemptState = {
    ...current,
    answers,
  };
  saveActiveAttempt(updated, storage);
  return updated;
}

export function advanceActiveSection(
  attemptId: string,
  meta: MockTestMeta,
  nowMs: number = Date.now(),
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState | null {
  const current = getActiveAttempt(storage);
  if (!current || current.attemptId !== attemptId || current.status !== 'in_progress') {
    return current;
  }

  let nextSection: SectionKey | 'completed' = current.currentSection;
  const locked = new Set<SectionKey>(current.lockedSections);
  const nextExpiryTimes = { ...current.sectionExpiryTimes };
  const nextTimings: Record<SectionKey, SectionTimingRecord> = {
    core: { ...current.sectionTimings.core },
    reading: { ...current.sectionTimings.reading },
    writing: { ...current.sectionTimings.writing },
  };

  if (current.currentSection === 'core') {
    const coreExp = nextExpiryTimes.core ?? current.startTime + meta.coreDuration * 60 * 1000;
    const effectiveEnd = Math.min(nowMs, coreExp);
    const coreStart = nextTimings.core.startedAt ?? current.startTime;
    nextTimings.core = {
      startedAt: coreStart,
      completedAt: effectiveEnd,
      expiredAt: nowMs >= coreExp ? coreExp : null,
      timeSpentMs: Math.max(0, effectiveEnd - coreStart),
      availableRemainingMs: Math.max(0, coreExp - effectiveEnd),
      completionType: nowMs >= coreExp ? 'expired' : 'manual',
    };

    locked.add('core');
    nextSection = 'reading';
    const readingStart = nowMs >= coreExp ? coreExp : nowMs;
    const readingExp = Math.min(current.totalExpiryTime, readingStart + meta.readingDuration * 60 * 1000);
    nextExpiryTimes.reading = readingExp;
    nextTimings.reading = {
      startedAt: readingStart,
      completedAt: null,
      expiredAt: null,
      timeSpentMs: 0,
      availableRemainingMs: Math.max(0, readingExp - readingStart),
      completionType: null,
    };
  } else if (current.currentSection === 'reading') {
    const readExp = nextExpiryTimes.reading ?? nowMs + meta.readingDuration * 60 * 1000;
    const effectiveEnd = Math.min(nowMs, readExp);
    const readStart = nextTimings.reading.startedAt ?? nowMs;
    nextTimings.reading = {
      startedAt: readStart,
      completedAt: effectiveEnd,
      expiredAt: nowMs >= readExp ? readExp : null,
      timeSpentMs: Math.max(0, effectiveEnd - readStart),
      availableRemainingMs: Math.max(0, readExp - effectiveEnd),
      completionType: nowMs >= readExp ? 'expired' : 'manual',
    };

    locked.add('core');
    locked.add('reading');
    nextSection = 'writing';
    const writingStart = nowMs >= readExp ? readExp : nowMs;
    const writingExp = Math.min(current.totalExpiryTime, writingStart + meta.writingDuration * 60 * 1000);
    nextExpiryTimes.writing = writingExp;
    nextTimings.writing = {
      startedAt: writingStart,
      completedAt: null,
      expiredAt: null,
      timeSpentMs: 0,
      availableRemainingMs: Math.max(0, writingExp - writingStart),
      completionType: null,
    };
  }

  const updated: LocalAttemptState = {
    ...current,
    currentSection: nextSection,
    lockedSections: Array.from(locked),
    sectionExpiryTimes: nextExpiryTimes,
    sectionTimings: nextTimings,
  };

  saveActiveAttempt(updated, storage);
  return updated;
}

export function submitActiveAttempt(
  attemptId: string,
  questions: QuestionBankItem[],
  expired: boolean = false,
  nowMs: number = Date.now(),
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState | null {
  const current = getActiveAttempt(storage);
  if (!current || current.attemptId !== attemptId) {
    return getSubmittedAttemptById(attemptId, storage);
  }

  const nextTimings: Record<SectionKey, SectionTimingRecord> = {
    core: { ...current.sectionTimings.core },
    reading: { ...current.sectionTimings.reading },
    writing: { ...current.sectionTimings.writing },
  };

  const clampedSubTime = Math.min(nowMs, current.totalExpiryTime);
  if (current.currentSection !== 'completed') {
    const activeSec = current.currentSection;
    const secExp = current.sectionExpiryTimes[activeSec] ?? current.totalExpiryTime;
    const effectiveEnd = Math.min(clampedSubTime, secExp);
    const secStart = nextTimings[activeSec].startedAt ?? current.startTime;
    nextTimings[activeSec] = {
      startedAt: secStart,
      completedAt: effectiveEnd,
      expiredAt: expired ? Math.min(secExp, current.totalExpiryTime) : null,
      timeSpentMs: Math.max(0, effectiveEnd - secStart),
      availableRemainingMs: Math.max(0, secExp - effectiveEnd),
      completionType: expired ? 'expired' : 'submitted',
    };
  }

  const { results, summary } = evaluateExamObjective(questions, current.answers);

  const finalized: LocalAttemptState = {
    ...current,
    status: expired ? 'expired_submitted' : 'submitted',
    currentSection: 'completed',
    lockedSections: ['core', 'reading', 'writing'],
    submissionTime: clampedSubTime,
    sectionTimings: nextTimings,
    objectiveResults: results,
    objectiveSummary: summary,
  };

  if (storage) {
    storage.removeItem(ACTIVE_ATTEMPT_STORAGE_KEY);
  }
  const existing = listSubmittedAttempts(storage).filter((a) => a.attemptId !== finalized.attemptId);
  saveSubmittedAttempts([finalized, ...existing], storage);
  return finalized;
}

export function reconcileAttemptTimers(
  attempt: LocalAttemptState,
  meta: MockTestMeta,
  questions: QuestionBankItem[],
  nowMs: number = Date.now(),
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState {
  const normalized = normalizeAttempt(attempt);
  if (normalized.status !== 'in_progress') return normalized;

  let updated = normalized;

  if (updated.currentSection === 'core') {
    const coreExp = updated.sectionExpiryTimes.core ?? updated.startTime + meta.coreDuration * 60 * 1000;
    if (nowMs >= coreExp) {
      const coreStart = updated.sectionTimings.core.startedAt ?? updated.startTime;
      const readingStart = coreExp;
      const readingEnd = Math.min(updated.totalExpiryTime, readingStart + meta.readingDuration * 60 * 1000);
      updated = {
        ...updated,
        currentSection: 'reading',
        lockedSections: ['core'],
        sectionExpiryTimes: {
          ...updated.sectionExpiryTimes,
          reading: readingEnd,
        },
        sectionTimings: {
          ...updated.sectionTimings,
          core: {
            startedAt: coreStart,
            completedAt: coreExp,
            expiredAt: coreExp,
            timeSpentMs: Math.max(0, coreExp - coreStart),
            availableRemainingMs: 0,
            completionType: 'expired',
          },
          reading: {
            startedAt: readingStart,
            completedAt: null,
            expiredAt: null,
            timeSpentMs: 0,
            availableRemainingMs: Math.max(0, readingEnd - readingStart),
            completionType: null,
          },
        },
      };
      saveActiveAttempt(updated, storage);
    }
  }

  if (updated.currentSection === 'reading') {
    const readExp = updated.sectionExpiryTimes.reading ?? Infinity;
    if (nowMs >= readExp) {
      const readStart = updated.sectionTimings.reading.startedAt ?? readExp - meta.readingDuration * 60 * 1000;
      const writingStart = readExp;
      const writingEnd = Math.min(updated.totalExpiryTime, writingStart + meta.writingDuration * 60 * 1000);
      updated = {
        ...updated,
        currentSection: 'writing',
        lockedSections: ['core', 'reading'],
        sectionExpiryTimes: {
          ...updated.sectionExpiryTimes,
          writing: writingEnd,
        },
        sectionTimings: {
          ...updated.sectionTimings,
          reading: {
            startedAt: readStart,
            completedAt: readExp,
            expiredAt: readExp,
            timeSpentMs: Math.max(0, readExp - readStart),
            availableRemainingMs: 0,
            completionType: 'expired',
          },
          writing: {
            startedAt: writingStart,
            completedAt: null,
            expiredAt: null,
            timeSpentMs: 0,
            availableRemainingMs: Math.max(0, writingEnd - writingStart),
            completionType: null,
          },
        },
      };
      saveActiveAttempt(updated, storage);
    }
  }

  if (nowMs >= updated.totalExpiryTime) {
    return submitActiveAttempt(updated.attemptId, questions, true, updated.totalExpiryTime, storage) ?? updated;
  }

  if (updated.currentSection === 'writing') {
    const writeExp = updated.sectionExpiryTimes.writing ?? Infinity;
    if (nowMs >= writeExp) {
      return submitActiveAttempt(updated.attemptId, questions, true, writeExp, storage) ?? updated;
    }
  }

  return updated;
}

export function toggleSelfAssessmentCheck(
  attemptId: string,
  taskId: string,
  criterionIndex: number,
  totalCriteria: number,
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState | null {
  const attempts = listSubmittedAttempts(storage);
  const idx = attempts.findIndex((a) => a.attemptId === attemptId);
  if (idx === -1) return null;

  const target = attempts[idx];
  if (!isSolutionsUnlocked(target)) return target;

  const existingTaskChecks = target.selfAssessmentChecks?.[taskId] ?? Array(totalCriteria).fill(false);
  const normalized = Array.from({ length: totalCriteria }, (_, i) => Boolean(existingTaskChecks[i]));
  if (criterionIndex >= 0 && criterionIndex < totalCriteria) {
    normalized[criterionIndex] = !normalized[criterionIndex];
  }

  const updated: LocalAttemptState = {
    ...target,
    selfAssessmentChecks: {
      ...(target.selfAssessmentChecks ?? {}),
      [taskId]: normalized,
    },
  };

  const nextList = [...attempts];
  nextList[idx] = updated;
  saveSubmittedAttempts(nextList, storage);
  return updated;
}

export function setWritingComparedWithModel(
  attemptId: string,
  taskId: string,
  compared: boolean,
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState | null {
  const attempts = listSubmittedAttempts(storage);
  const idx = attempts.findIndex((a) => a.attemptId === attemptId);
  if (idx === -1) return null;

  const target = attempts[idx];
  if (!isSolutionsUnlocked(target)) return target;

  const prevEntry: WritingRubricEntry = target.writingRubric?.[taskId] ?? {
    comparedWithModel: false,
    ratings: {},
  };

  const updated: LocalAttemptState = {
    ...target,
    writingRubric: {
      ...(target.writingRubric ?? {}),
      [taskId]: {
        ...prevEntry,
        comparedWithModel: compared,
      },
    },
  };

  const nextList = [...attempts];
  nextList[idx] = updated;
  saveSubmittedAttempts(nextList, storage);
  return updated;
}

export function setWritingRubricRating(
  attemptId: string,
  taskId: string,
  criterionId: string,
  level: RubricLevel,
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState | null {
  const attempts = listSubmittedAttempts(storage);
  const idx = attempts.findIndex((a) => a.attemptId === attemptId);
  if (idx === -1) return null;

  const target = attempts[idx];
  if (!isSolutionsUnlocked(target)) return target;

  const prevEntry: WritingRubricEntry = target.writingRubric?.[taskId] ?? {
    comparedWithModel: false,
    ratings: {},
  };

  const updated: LocalAttemptState = {
    ...target,
    writingRubric: {
      ...(target.writingRubric ?? {}),
      [taskId]: {
        comparedWithModel: prevEntry.comparedWithModel,
        ratings: {
          ...prevEntry.ratings,
          [criterionId]: level,
        },
      },
    },
  };

  const nextList = [...attempts];
  nextList[idx] = updated;
  saveSubmittedAttempts(nextList, storage);
  return updated;
}

export function calculateSelfAssessmentProgress(
  writingSolutions: WritingTaskSolution[],
  checksMap: Record<string, boolean[]> | undefined,
  writingRubric?: Record<string, WritingRubricEntry>
): { checkedCount: number; totalCount: number; percent: number } {
  let checkedCount = 0;
  let totalCount = 0;

  for (const task of writingSolutions) {
    if (task.part === 'part1') {
      const count = task.selfAssessmentCriteria.length;
      totalCount += count;
      const taskChecks = checksMap?.[task.taskId] ?? [];
      for (let i = 0; i < count; i++) {
        if (taskChecks[i]) checkedCount += 1;
      }
    } else {
      const criteria = getCriteriaForWritingPart(task.part);
      totalCount += criteria.length;
      const ratings = writingRubric?.[task.taskId]?.ratings ?? {};
      for (const c of criteria) {
        if (ratings[c.id]) checkedCount += 1;
      }
    }
  }

  const percent = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;
  return { checkedCount, totalCount, percent };
}

export function calculateTotalActiveTimeMs(attempt: LocalAttemptState): number {
  const { core, reading, writing } = attempt.sectionTimings;
  const summed = (core?.timeSpentMs || 0) + (reading?.timeSpentMs || 0) + (writing?.timeSpentMs || 0);
  if (summed > 0) return summed;
  if (attempt.submissionTime && attempt.submissionTime >= attempt.startTime) {
    return attempt.submissionTime - attempt.startTime;
  }
  return 0;
}

export function clearActiveAttempt(storage: KeyValueStorage | null = getDefaultStorage()): void {
  if (!storage) return;
  storage.removeItem(ACTIVE_ATTEMPT_STORAGE_KEY);
}

export function clearSubmittedAttempt(
  attemptId: string,
  storage: KeyValueStorage | null = getDefaultStorage()
): void {
  const remaining = listSubmittedAttempts(storage).filter((a) => a.attemptId !== attemptId);
  saveSubmittedAttempts(remaining, storage);
}

export function clearAllSavedAttempts(storage: KeyValueStorage | null = getDefaultStorage()): void {
  if (!storage) return;
  storage.removeItem(ACTIVE_ATTEMPT_STORAGE_KEY);
  storage.removeItem(SUBMITTED_ATTEMPTS_STORAGE_KEY);
}
