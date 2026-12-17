import type { RubricLevel, SubmittedAnswers } from './types';

export const WORD_COUNT_RULE_DESCRIPTION =
  'Words are separated by whitespace. Contractions (e.g., "don\'t") and hyphenated compounds (e.g., "well-known") count as one word; standalone punctuation is excluded.';

export function countWords(text: string): number {
  if (!text || typeof text !== 'string') return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const matches = trimmed.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return matches ? matches.length : 0;
}

export function getWordCountStatus(count: number, min: number, max: number): 'under' | 'within' | 'over' {
  if (count < min) return 'under';
  if (count > max) return 'over';
  return 'within';
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDurationMs(durationMs: number | null | undefined): string {
  if (!durationMs || durationMs <= 0) return '0 sec';
  const totalSec = Math.max(1, Math.round(durationMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs} sec`;
  if (secs === 0) return `${mins} ${mins === 1 ? 'min' : 'mins'}`;
  return `${mins}m ${secs}s`;
}

export function formatDurationMinutesSeconds(startMs: number, endMs: number | null): string {
  if (!endMs || endMs < startMs) return '0 mins';
  return formatDurationMs(endMs - startMs);
}

export function createEmptySubmittedAnswers(): SubmittedAnswers {
  return {
    mcq: {},
    cohesion: {},
    opinionMatch: {},
    headingMatch: {},
    writingPart1: {},
    writingPart2: '',
    writingPart3: {},
    writingPart4: {
      email1: '',
      email2: '',
    },
    flagged: [],
  };
}

export interface RubricCriterionDefinition {
  id: string;
  label: string;
  applicableParts: ('part2' | 'part3' | 'part4')[];
  descriptions: Record<RubricLevel, string>;
}

export const RUBRIC_LEVEL_LABELS: Record<RubricLevel, string> = {
  1: '1 — Needs substantial improvement',
  2: '2 — Partially achieved',
  3: '3 — Mostly achieved',
  4: '4 — Achieved confidently',
};

export const WRITING_RUBRIC_CRITERIA: RubricCriterionDefinition[] = [
  {
    id: 'task_achievement',
    label: 'Task achievement',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Misses the core communicative purpose of the prompt.',
      2: 'Addresses the prompt only superficially or incompletely.',
      3: 'Satisfies the main task purpose with minor room for sharper focus.',
      4: 'Fulfills the communicative goal clearly and effectively.',
    },
  },
  {
    id: 'relevance',
    label: 'Relevance',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Includes mostly off-topic remarks or unrelated details.',
      2: 'Stays partly on topic but includes unnecessary or tangential material.',
      3: 'Remains relevant throughout with only minor padding.',
      4: 'Every sentence contributes directly to the specific question.',
    },
  },
  {
    id: 'content_completeness',
    label: 'Content completeness',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Omits most required bullet points or key facts.',
      2: 'Covers one requested point while neglecting another.',
      3: 'Covers all main points, though one could be developed slightly better.',
      4: 'Covers every required detail clearly and completely.',
    },
  },
  {
    id: 'grammar_accuracy',
    label: 'Grammar accuracy',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Frequent tense, agreement, or clause errors obscure meaning.',
      2: 'Noticeable grammar slips occur, though basic meaning stays clear.',
      3: 'Generally accurate grammar with only occasional minor errors.',
      4: 'Consistently accurate sentence structures, tenses, and agreements.',
    },
  },
  {
    id: 'vocabulary_range',
    label: 'Vocabulary range & appropriateness',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Very repetitive or inaccurate word choices weaken clarity.',
      2: 'Basic vocabulary communicates meaning with awkward collocations.',
      3: 'Appropriate vocabulary with natural phrasing and few slips.',
      4: 'Precise, natural B2-level words and collocations fit the context.',
    },
  },
  {
    id: 'coherence',
    label: 'Coherence',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Ideas feel disconnected and difficult to follow.',
      2: 'Connections between sentences rely on abrupt jumps or weak links.',
      3: 'Ideas flow logically using sensible linking words and pronouns.',
      4: 'Smooth, effortless flow of ideas from opening to closing.',
    },
  },
  {
    id: 'organisation',
    label: 'Organisation',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Lacks logical grouping, paragraphing, or email layout.',
      2: 'Shows basic grouping, but transitions or paragraph breaks are uneven.',
      3: 'Clear structure with sensible opening, body, and closing.',
      4: 'Well-balanced paragraphing and layout tailored to the task.',
    },
  },
  {
    id: 'spelling_punctuation',
    label: 'Spelling & punctuation',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Frequent spelling or punctuation errors distract the reader.',
      2: 'Several avoidable typos, comma splices, or capitalisation slips.',
      3: 'Accurate spelling and punctuation with at most one minor slip.',
      4: 'Clean, accurate spelling, capitalisation, and punctuation throughout.',
    },
  },
  {
    id: 'tone_register',
    label: 'Tone & register',
    applicableParts: ['part3', 'part4'],
    descriptions: {
      1: 'Tone clashes sharply with the reader (e.g., slang in a formal letter).',
      2: 'Register shifts inconsistently between casual and formal expressions.',
      3: 'Generally matches the intended audience and forum/email context.',
      4: 'Consistently maintains natural informal or polite formal register.',
    },
  },
  {
    id: 'word_count_compliance',
    label: 'Word-count compliance',
    applicableParts: ['part2', 'part3', 'part4'],
    descriptions: {
      1: 'Significantly outside the stated word range (>10 words off).',
      2: 'Slightly under or over the target word range.',
      3: 'Meets the range closely, though tight editing could improve balance.',
      4: 'Strictly within the required word range without awkward padding.',
    },
  },
];

export function getCriteriaForWritingPart(part: 'part1' | 'part2' | 'part3' | 'part4'): RubricCriterionDefinition[] {
  if (part === 'part1') return [];
  return WRITING_RUBRIC_CRITERIA.filter((c) => c.applicableParts.includes(part));
}
