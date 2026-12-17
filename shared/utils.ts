import type { SubmittedAnswers } from './types';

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

export function formatDurationMinutesSeconds(startMs: number, endMs: number | null): string {
  if (!endMs || endMs < startMs) return '0 mins';
  const totalSec = Math.max(1, Math.round((endMs - startMs) / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs} sec`;
  if (secs === 0) return `${mins} ${mins === 1 ? 'min' : 'mins'}`;
  return `${mins}m ${secs}s`;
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
