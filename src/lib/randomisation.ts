import type { AttemptPresentationOrder, PublicQuestionItem, QuestionBankItem } from '../../shared/types';

/**
 * Deterministic 32-bit FNV-1a string hash for seeding PRNG cleanly per attempt.
 */
function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Mulberry32 seeded pseudo-random number generator.
 */
export function createSeededRng(seedStr: string): () => number {
  let state = hashSeed(seedStr) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Non-mutating Fisher-Yates shuffle using a seeded RNG.
 */
export function fisherYatesShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generates a persisted, per-attempt presentation ordering for:
 * - MCQ option IDs (Core Grammar, Core Vocabulary, Reading Part 1)
 * - Reading Part 2 sentence IDs (ensuring shuffled order is never already the exact solution)
 * - Reading Part 4 heading IDs (independently shuffled from paragraph order)
 */
export function generateAttemptPresentationOrder(
  questions: QuestionBankItem[],
  seed: string
): AttemptPresentationOrder {
  const rng = createSeededRng(seed);
  const mcqOptionOrder: Record<string, string[]> = {};
  const cohesionSentenceOrder: Record<string, string[]> = {};
  const headingOrder: Record<string, string[]> = {};

  for (const q of questions) {
    if (
      (q.questionType === 'grammar_mcq' ||
        q.questionType === 'vocabulary_mcq' ||
        q.questionType === 'reading_sentence_mcq') &&
      q.answerOptions?.length
    ) {
      mcqOptionOrder[q.questionId] = fisherYatesShuffle(
        q.answerOptions.map((o) => o.id),
        rng
      );
    } else if (q.questionType === 'reading_cohesion_order' && q.questionContent.sentences?.length) {
      const expected = Array.isArray(q.correctAnswer) ? q.correctAnswer : q.questionContent.sentences.map((s) => s.id);
      let shuffled = fisherYatesShuffle(
        q.questionContent.sentences.map((s) => s.id),
        rng
      );
      // Guarantee the initial displayed order is never already the exact answer sequence
      if (shuffled.every((id, idx) => id === expected[idx]) && shuffled.length > 1) {
        shuffled = [...shuffled.slice(1), shuffled[0]];
      }
      cohesionSentenceOrder[q.questionId] = shuffled;
    } else if (q.questionType === 'reading_long_heading' && q.questionContent.headings?.length) {
      headingOrder[q.questionId] = fisherYatesShuffle(
        q.questionContent.headings.map((h) => h.id),
        rng
      );
    }
  }

  return {
    seed,
    mcqOptionOrder,
    cohesionSentenceOrder,
    headingOrder,
  };
}

/**
 * Applies a persisted presentationOrder to public question items for display
 * without mutating stable internal IDs or answer keys.
 */
export function applyPresentationOrder<T extends PublicQuestionItem | QuestionBankItem>(
  question: T,
  presentationOrder?: AttemptPresentationOrder
): T {
  if (!presentationOrder) return question;

  if (
    (question.questionType === 'grammar_mcq' ||
      question.questionType === 'vocabulary_mcq' ||
      question.questionType === 'reading_sentence_mcq') &&
    question.answerOptions?.length
  ) {
    const order = presentationOrder.mcqOptionOrder[question.questionId];
    if (order?.length) {
      const byId = new Map(question.answerOptions.map((o) => [o.id, o]));
      const ordered = order.map((id) => byId.get(id)).filter(Boolean) as { id: string; text: string }[];
      if (ordered.length === question.answerOptions.length) {
        return { ...question, answerOptions: ordered };
      }
    }
  }

  if (question.questionType === 'reading_cohesion_order' && question.questionContent.sentences?.length) {
    const order = presentationOrder.cohesionSentenceOrder[question.questionId];
    if (order?.length) {
      const byId = new Map(question.questionContent.sentences.map((s) => [s.id, s]));
      const ordered = order.map((id) => byId.get(id)).filter(Boolean) as { id: string; text: string }[];
      if (ordered.length === question.questionContent.sentences.length) {
        return {
          ...question,
          questionContent: {
            ...question.questionContent,
            sentences: ordered,
          },
        };
      }
    }
  }

  if (question.questionType === 'reading_long_heading' && question.questionContent.headings?.length) {
    const order = presentationOrder.headingOrder[question.questionId];
    if (order?.length) {
      const byId = new Map(question.questionContent.headings.map((h) => [h.id, h]));
      const ordered = order.map((id) => byId.get(id)).filter(Boolean) as { id: string; text: string }[];
      if (ordered.length === question.questionContent.headings.length) {
        return {
          ...question,
          questionContent: {
            ...question.questionContent,
            headings: ordered,
          },
        };
      }
    }
  }

  return question;
}

export const VISIBLE_OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export function getVisibleOptionLabel(
  question: Pick<PublicQuestionItem, 'questionId' | 'answerOptions'> | undefined,
  internalOptionId: string,
  presentationOrder?: AttemptPresentationOrder
): string {
  if (!internalOptionId) return '';
  const order =
    (question && presentationOrder?.mcqOptionOrder?.[question.questionId]) ||
    question?.answerOptions?.map((o) => o.id) ||
    [];
  const idx = order.indexOf(internalOptionId);
  if (idx >= 0 && idx < VISIBLE_OPTION_LABELS.length) {
    return VISIBLE_OPTION_LABELS[idx];
  }
  return internalOptionId;
}

export function getVisibleHeadingLabel(
  questionId: string,
  internalHeadingId: string,
  headings: { id: string; text: string }[] | undefined,
  presentationOrder?: AttemptPresentationOrder
): string {
  if (!internalHeadingId) return '';
  const order =
    presentationOrder?.headingOrder?.[questionId] || headings?.map((h) => h.id) || [];
  const idx = order.indexOf(internalHeadingId);
  if (idx >= 0) {
    return `H${idx + 1}`;
  }
  return internalHeadingId;
}
