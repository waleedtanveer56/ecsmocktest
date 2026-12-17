import type {
  LocalAttemptState,
  MockTestMeta,
  QuestionBankItem,
  SectionKey,
  SubmittedAnswers,
  WritingTaskSolution,
} from '../../shared/types';
import { createEmptySubmittedAnswers } from '../../shared/utils';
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

export function getActiveAttempt(storage: KeyValueStorage | null = getDefaultStorage()): LocalAttemptState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(ACTIVE_ATTEMPT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalAttemptState;
    if (!parsed || !parsed.attemptId || !parsed.mockTestId) return null;
    return parsed;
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
    return Array.isArray(parsed) ? (parsed as LocalAttemptState[]) : [];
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
  storage: KeyValueStorage | null = getDefaultStorage()
): LocalAttemptState {
  const totalDurationMs = (meta.coreDuration + meta.readingDuration + meta.writingDuration) * 60 * 1000;
  const coreDurationMs = meta.coreDuration * 60 * 1000;

  const attempt: LocalAttemptState = {
    attemptId: generateAttemptId(),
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
    answers: createEmptySubmittedAnswers(),
    objectiveResults: [],
    objectiveSummary: null,
    selfAssessmentChecks: {},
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

  if (current.currentSection === 'core') {
    locked.add('core');
    nextSection = 'reading';
  } else if (current.currentSection === 'reading') {
    locked.add('core');
    locked.add('reading');
    nextSection = 'writing';
  }

  const nextExpiryTimes = { ...current.sectionExpiryTimes };
  if (nextSection === 'reading' && !nextExpiryTimes.reading) {
    nextExpiryTimes.reading = Math.min(current.totalExpiryTime, nowMs + meta.readingDuration * 60 * 1000);
  } else if (nextSection === 'writing' && !nextExpiryTimes.writing) {
    nextExpiryTimes.writing = Math.min(current.totalExpiryTime, nowMs + meta.writingDuration * 60 * 1000);
  }

  const updated: LocalAttemptState = {
    ...current,
    currentSection: nextSection,
    lockedSections: Array.from(locked),
    sectionExpiryTimes: nextExpiryTimes,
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

  const { results, summary } = evaluateExamObjective(questions, current.answers);

  const finalized: LocalAttemptState = {
    ...current,
    status: expired ? 'expired_submitted' : 'submitted',
    currentSection: 'completed',
    lockedSections: ['core', 'reading', 'writing'],
    submissionTime: nowMs,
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
  if (attempt.status !== 'in_progress') return attempt;

  if (nowMs >= attempt.totalExpiryTime) {
    return submitActiveAttempt(attempt.attemptId, questions, true, nowMs, storage) ?? attempt;
  }

  let updated = attempt;
  if (updated.currentSection === 'core') {
    const coreExp = updated.sectionExpiryTimes.core ?? Infinity;
    if (nowMs >= coreExp) {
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
      };
      saveActiveAttempt(updated, storage);
    }
  }

  if (updated.currentSection === 'reading') {
    const readExp = updated.sectionExpiryTimes.reading ?? Infinity;
    if (nowMs >= readExp) {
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
      };
      saveActiveAttempt(updated, storage);
    }
  }

  if (updated.currentSection === 'writing') {
    const writeExp = updated.sectionExpiryTimes.writing ?? Infinity;
    if (nowMs >= writeExp) {
      return submitActiveAttempt(updated.attemptId, questions, true, nowMs, storage) ?? updated;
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

export function calculateSelfAssessmentProgress(
  writingSolutions: WritingTaskSolution[],
  checksMap: Record<string, boolean[]> | undefined
): { checkedCount: number; totalCount: number; percent: number } {
  let checkedCount = 0;
  let totalCount = 0;

  for (const task of writingSolutions) {
    const count = task.selfAssessmentCriteria.length;
    totalCount += count;
    const taskChecks = checksMap?.[task.taskId] ?? [];
    for (let i = 0; i < count; i++) {
      if (taskChecks[i]) checkedCount += 1;
    }
  }

  const percent = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;
  return { checkedCount, totalCount, percent };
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
