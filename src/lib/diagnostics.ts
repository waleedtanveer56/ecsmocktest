import type {
  LocalAttemptState,
  ObjectiveItemResult,
  ObjectiveScoreSummary,
  WritingRubricEntry,
  WritingTaskSolution,
} from '../../shared/types';
import { countWords, getCriteriaForWritingPart, getWordCountStatus } from '../../shared/utils';

export interface WeakTopicDiagnostic {
  topic: string;
  section: 'core' | 'reading';
  part: string;
  correct: number;
  total: number;
  accuracyPercent: number;
  questionNumbers: number[];
}

export interface RevisionRecommendation {
  id: string;
  area: string;
  severity: 'priority' | 'reinforce';
  evidence: string;
  action: string;
}

export interface SevenDayPlanDay {
  day: string;
  focusTopic: string;
  objective: string;
  practiceTask: string;
  writingActivity: string;
}

export interface WritingTaskSelfDiagnostic {
  taskId: string;
  title: string;
  part: 'part1' | 'part2' | 'part3' | 'part4';
  wordCount: number | null;
  minWords?: number;
  maxWords?: number;
  wordCountStatus: 'under' | 'within' | 'over' | 'n/a';
  ratedCount: number;
  totalCriteria: number;
  averageRating: number | null;
  lowCriteria: string[];
}

export interface CrossPaperSummaryRow {
  attemptId: string;
  mockTestId: string;
  mockTestTitle: string;
  shortLabel: string;
  submissionTime: number;
  coreScore: number;
  coreMax: number;
  corePercent: number;
  grammarScore: number;
  vocabScore: number;
  readingScore: number;
  readingMax: number;
  readingPercent: number;
  readingP1Percent: number;
  readingP2Percent: number;
  readingP3Percent: number;
  readingP4Percent: number;
  objectiveAccuracyPercent: number;
  totalTimeMs: number;
  deltaFromPrevious: number | null;
}

export function getTopicQuestionNumbers(
  results: ObjectiveItemResult[],
  section: 'core' | 'reading',
  part: string,
  topic: string
): number[] {
  return results
    .filter((r) => r.section === section && r.part === part && r.topic === topic && r.status !== 'correct')
    .map((r) => r.orderIndex);
}

export function findWeakestReadingPart(summary: ObjectiveScoreSummary): {
  part: string;
  label: string;
  score: number;
  max: number;
  percent: number;
} {
  const parts = [
    {
      part: 'part1',
      label: 'Part 1: Sentence Comprehension',
      score: summary.readingPart1Score,
      max: summary.readingPart1Max,
      percent: summary.readingPart1Max ? Math.round((summary.readingPart1Score / summary.readingPart1Max) * 100) : 0,
    },
    {
      part: 'part2',
      label: 'Part 2: Text Cohesion',
      score: summary.readingPart2Score,
      max: summary.readingPart2Max,
      percent: summary.readingPart2Max ? Math.round((summary.readingPart2Score / summary.readingPart2Max) * 100) : 0,
    },
    {
      part: 'part3',
      label: 'Part 3: Opinion Matching',
      score: summary.readingPart3Score,
      max: summary.readingPart3Max,
      percent: summary.readingPart3Max ? Math.round((summary.readingPart3Score / summary.readingPart3Max) * 100) : 0,
    },
    {
      part: 'part4',
      label: 'Part 4: Long Text Comprehension',
      score: summary.readingPart4Score,
      max: summary.readingPart4Max,
      percent: summary.readingPart4Max ? Math.round((summary.readingPart4Score / summary.readingPart4Max) * 100) : 0,
    },
  ];
  return parts.reduce((min, cur) => (cur.percent < min.percent ? cur : min), parts[0]);
}

export function analyzeWritingPerformance(
  attempt: LocalAttemptState,
  writingSolutions: WritingTaskSolution[]
): WritingTaskSelfDiagnostic[] {
  return writingSolutions.map((task) => {
    let text = '';
    if (task.taskId === 'write_p2') text = attempt.answers.writingPart2 || '';
    else if (task.taskId === 'write_p3_1') text = attempt.answers.writingPart3?.w3_1 || '';
    else if (task.taskId === 'write_p3_2') text = attempt.answers.writingPart3?.w3_2 || '';
    else if (task.taskId === 'write_p3_3') text = attempt.answers.writingPart3?.w3_3 || '';
    else if (task.taskId === 'write_p4_1') text = attempt.answers.writingPart4?.email1 || '';
    else if (task.taskId === 'write_p4_2') text = attempt.answers.writingPart4?.email2 || '';

    if (task.part === 'part1') {
      const checks = attempt.selfAssessmentChecks?.[task.taskId] ?? [];
      const checked = task.selfAssessmentCriteria.filter((_, i) => Boolean(checks[i])).length;
      return {
        taskId: task.taskId,
        title: task.title,
        part: task.part,
        wordCount: null,
        wordCountStatus: 'n/a',
        ratedCount: checked,
        totalCriteria: task.selfAssessmentCriteria.length,
        averageRating: null,
        lowCriteria: [],
      };
    }

    const wc = countWords(text);
    const wcStatus =
      task.minWords !== undefined && task.maxWords !== undefined
        ? getWordCountStatus(wc, task.minWords, task.maxWords)
        : 'n/a';
    const criteria = getCriteriaForWritingPart(task.part);
    const entry: WritingRubricEntry | undefined = attempt.writingRubric?.[task.taskId];
    const ratings = entry?.ratings ?? {};
    const ratedValues: number[] = [];
    const lowCriteria: string[] = [];

    for (const c of criteria) {
      const val = ratings[c.id];
      if (val) {
        ratedValues.push(val);
        if (val <= 2) lowCriteria.push(c.label);
      }
    }

    const averageRating =
      ratedValues.length > 0
        ? Math.round((ratedValues.reduce((a, b) => a + b, 0) / ratedValues.length) * 10) / 10
        : null;

    return {
      taskId: task.taskId,
      title: task.title,
      part: task.part,
      wordCount: wc,
      minWords: task.minWords,
      maxWords: task.maxWords,
      wordCountStatus: text.trim() ? wcStatus : 'under',
      ratedCount: ratedValues.length,
      totalCriteria: criteria.length,
      averageRating,
      lowCriteria,
    };
  });
}

const GRAMMAR_GUIDANCE_BY_TOPIC: Record<string, string> = {
  Prepositions: 'Review dependent prepositions, adjective-preposition pairings (e.g., committed to, accustomed to), and verb-preposition combinations.',
  Tenses: 'Revise tense timelines, time markers (by the time, since, over the past decade), and perfect vs. simple aspect.',
  Conditionals: 'Practise first, second, third, and mixed conditional structures including formal inversion (Had..., Were..., Should...).',
  'Subject-Verb Agreement': 'Check agreement with collective nouns, correlative pairs (neither...nor), and indefinite subjects (each, every, a number of vs. the number of).',
  'Relative Clauses': 'Distinguish defining vs. non-defining clauses (which vs. that), possessive whose, and preposition + whom/which.',
  'Gerunds and Infinitives': 'Drill verbs taking gerunds vs. to-infinitives and meaning shifts (remember, regret, stop, suggest, appreciate).',
  'Auxiliary Verbs': 'Practise negative adverbial inversion (Hardly had, Seldom have, Not until... did) and auxiliary selection.',
  'Sentence Structure': 'Focus on correlative structures (No sooner... than, Not only... but also) and embedded clause syntax.',
  'Modal Verbs': 'Contrast obligation, prohibition, and lack of necessity (must not vs. need not) as well as past modal deduction.',
  'Reported Speech': 'Check tense backshift rules, modal shifts (can -> could), and when general truths keep present tense.',
  'Passive Voice': 'Practise passive forms across tenses and modal passives in formal notices and reports.',
  Articles: 'Check phonetic vowel/consonant rules (a unanimous, an unexpected), abstract uncountable nouns, and specific plural references.',
  'Formal/Informal Expressions': 'Compare colloquial spoken phrases with formal institutional correspondence conventions.',
};

const VOCAB_GUIDANCE_BY_FORMAT: Record<string, string> = {
  Collocations: 'Study high-frequency verb-noun and adjective-noun combinations (e.g., dispel rumours, lodge a complaint, ensure compliance).',
  'Word Pairs': 'Practise natural professional word pairings and phrasal expressions used in academic and workplace contexts.',
  'Word Matching': 'Build B2 near-synonym precision by contrasting subtle differences in tone, intensity, and scope.',
  'Word Definitions': 'Review precise meanings of formal governance, analytical, and workplace adjectives and verbs.',
  'Contextual Word Usage': 'Read surrounding contrast and cause-effect clues carefully, especially for commonly confused pairs (effective/efficient, economic/economical, adapt/adopt).',
};

export function generateDeterministicRecommendations(
  attempt: LocalAttemptState,
  writingSolutions: WritingTaskSolution[]
): RevisionRecommendation[] {
  const summary = attempt.objectiveSummary;
  if (!summary) return [];

  const recs: RevisionRecommendation[] = [];

  // 1. Grammar topic weaknesses (< 70%)
  const grammarTopics = summary.topicBreakdown
    .filter((t) => t.section === 'core' && t.part === 'part1' && t.accuracyPercent < 70)
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  for (const gt of grammarTopics.slice(0, 3)) {
    const qNums = getTopicQuestionNumbers(attempt.objectiveResults, 'core', 'part1', gt.topic);
    recs.push({
      id: `gram_${gt.topic}`,
      area: `Grammar · ${gt.topic}`,
      severity: gt.accuracyPercent < 50 ? 'priority' : 'reinforce',
      evidence: `Scored ${gt.correct}/${gt.total} (${gt.accuracyPercent}%) on ${gt.topic}${qNums.length ? ` (review Q${qNums.join(', Q')})` : ''}.`,
      action:
        GRAMMAR_GUIDANCE_BY_TOPIC[gt.topic] ||
        `Review core ${gt.topic.toLowerCase()} rules and complete targeted B2 sentence-completion drills.`,
    });
  }

  // 2. Vocabulary format weaknesses (< 70%)
  const vocabFormats = summary.topicBreakdown
    .filter((t) => t.section === 'core' && t.part === 'part2' && t.accuracyPercent < 70)
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  for (const vf of vocabFormats.slice(0, 2)) {
    const qNums = getTopicQuestionNumbers(attempt.objectiveResults, 'core', 'part2', vf.topic);
    recs.push({
      id: `vocab_${vf.topic}`,
      area: `Vocabulary · ${vf.topic}`,
      severity: vf.accuracyPercent < 50 ? 'priority' : 'reinforce',
      evidence: `Scored ${vf.correct}/${vf.total} (${vf.accuracyPercent}%) on ${vf.topic}${qNums.length ? ` (review Q${qNums.join(', Q')})` : ''}.`,
      action:
        VOCAB_GUIDANCE_BY_FORMAT[vf.topic] ||
        'Keep a personal collocation and near-synonym log from quality business and news articles.',
    });
  }

  // 3. Reading part weaknesses
  const p1Pct = summary.readingPart1Max ? Math.round((summary.readingPart1Score / summary.readingPart1Max) * 100) : 0;
  const p2Pct = summary.readingPart2Max ? Math.round((summary.readingPart2Score / summary.readingPart2Max) * 100) : 0;
  const p3Pct = summary.readingPart3Max ? Math.round((summary.readingPart3Score / summary.readingPart3Max) * 100) : 0;
  const p4Pct = summary.readingPart4Max ? Math.round((summary.readingPart4Score / summary.readingPart4Max) * 100) : 0;

  if (p1Pct < 80) {
    recs.push({
      id: 'read_p1',
      area: 'Reading Part 1 · Contextual Sentence Completion',
      severity: p1Pct < 60 ? 'priority' : 'reinforce',
      evidence: `Scored ${summary.readingPart1Score}/${summary.readingPart1Max} (${p1Pct}%) in Reading Part 1.`,
      action: 'Practise reading the entire sentence for contrast, purpose, and grammatical fit before ruling out close synonyms.',
    });
  }
  if (p2Pct < 70) {
    recs.push({
      id: 'read_p2',
      area: 'Reading Part 2 · Logical Sequencing & Cohesion',
      severity: p2Pct < 50 ? 'priority' : 'reinforce',
      evidence: `Scored ${summary.readingPart2Score}/${summary.readingPart2Max} (${p2Pct}%) across sentence slots.`,
      action: 'Practise tracing pronoun references (this, they, such), definite nouns referring back to earlier ideas, and cause-effect transitions.',
    });
  }
  if (p3Pct < 70) {
    recs.push({
      id: 'read_p3',
      area: 'Reading Part 3 · Paraphrase & Opinion Matching',
      severity: p3Pct < 50 ? 'priority' : 'reinforce',
      evidence: `Scored ${summary.readingPart3Score}/${summary.readingPart3Max} (${p3Pct}%) on opinion statements.`,
      action: 'Focus on paraphrase recognition, implied viewpoints, and conditional preferences rather than matching isolated keywords.',
    });
  }
  if (p4Pct < 70) {
    recs.push({
      id: 'read_p4',
      area: 'Reading Part 4 · Central Ideas & Heading Matching',
      severity: p4Pct < 50 ? 'priority' : 'reinforce',
      evidence: `Scored ${summary.readingPart4Score}/${summary.readingPart4Max} (${p4Pct}%) on paragraph headings.`,
      action: 'Summarise each paragraph’s main idea in 8 words before inspecting headings, and eliminate headings that reflect only a minor example.',
    });
  }

  // 4. Writing rubric / word count recommendations
  const writingDiag = analyzeWritingPerformance(attempt, writingSolutions);
  const formalEmail = writingDiag.find((w) => w.taskId === 'write_p4_2');
  const informalEmail = writingDiag.find((w) => w.taskId === 'write_p4_1');
  const outOfRange = writingDiag.filter((w) => w.part !== 'part1' && w.wordCountStatus !== 'within');

  if (formalEmail && ((formalEmail.averageRating !== null && formalEmail.averageRating < 3) || formalEmail.lowCriteria.length > 0)) {
    recs.push({
      id: 'write_formal',
      area: 'Writing Part 4 · Formal Correspondence',
      severity: 'priority',
      evidence: `Formal email self-rating: ${formalEmail.averageRating ?? 'unrated'}/4${formalEmail.lowCriteria.length ? ` (weak on ${formalEmail.lowCriteria.join(', ')})` : ''}.`,
      action: 'Review formal openings/closings, indirect polite requests ("could you please confirm", "we would be grateful"), paragraph organisation, and neutral institutional vocabulary.',
    });
  } else if (informalEmail && informalEmail.averageRating !== null && informalEmail.averageRating < 3) {
    recs.push({
      id: 'write_informal',
      area: 'Writing Part 4 · Informal Email Register',
      severity: 'reinforce',
      evidence: `Informal email self-rating: ${informalEmail.averageRating}/4.`,
      action: 'Practise natural contractions, friendly openings/sign-offs, and covering every required point briskly within 40–50 words.',
    });
  }

  if (outOfRange.length > 0) {
    recs.push({
      id: 'write_word_limits',
      area: 'Writing · Word-Count Discipline',
      severity: 'reinforce',
      evidence: `${outOfRange.length} extended writing task(s) fell outside the target word range (${outOfRange.map((w) => w.title).slice(0, 2).join('; ')}).`,
      action: 'Budget 2 minutes at the end of Writing to trim filler words or add one concrete detail so every response stays inside its target word count.',
    });
  }

  if (recs.length === 0) {
    recs.push({
      id: 'general_polish',
      area: 'Overall Readiness · High Consistency',
      severity: 'reinforce',
      evidence: `Strong accuracy across Core (${summary.coreTotalScore}/${summary.coreTotalMax}) and Reading (${summary.readingTotalScore}/${summary.readingTotalMax}).`,
      action: 'Attempt another mock paper under strict 110-minute timing to test consistency on unfamiliar topics and complete the full 4-level writing self-assessment.',
    });
  }

  return recs;
}

export function generateSevenDayRevisionPlan(
  attempt: LocalAttemptState,
  writingSolutions: WritingTaskSolution[]
): SevenDayPlanDay[] {
  const summary = attempt.objectiveSummary;
  const weakGrammar = summary
    ? summary.topicBreakdown
        .filter((t) => t.section === 'core' && t.part === 'part1')
        .sort((a, b) => a.accuracyPercent - b.accuracyPercent)
    : [];
  const weakVocab = summary
    ? summary.topicBreakdown
        .filter((t) => t.section === 'core' && t.part === 'part2')
        .sort((a, b) => a.accuracyPercent - b.accuracyPercent)
    : [];
  const weakestReading = summary ? findWeakestReadingPart(summary) : null;

  const topG1 = weakGrammar[0]?.topic ?? 'Tenses & Conditionals';
  const topG2 = weakGrammar[1]?.topic ?? 'Prepositions & Relative Clauses';
  const topV1 = weakVocab[0]?.topic ?? 'Collocations & Word Pairs';

  return [
    {
      day: 'Day 1',
      focusTopic: `Review Mock Mistakes & ${topG1}`,
      objective: `Understand every incorrect answer from this attempt and consolidate rules for ${topG1}.`,
      practiceTask: 'Re-read Core Solutions for all missed items and write 10 original example sentences.',
      writingActivity: 'Practise 5 rapid word-level chat replies (Part 1 style) in under 3 minutes.',
    },
    {
      day: 'Day 2',
      focusTopic: `Vocabulary Precision · ${topV1}`,
      objective: 'Distinguish near-synonyms, commonly confused words, and natural professional collocations.',
      practiceTask: 'Extract 15 verb-noun and adjective-noun collocations from a business article and test yourself.',
      writingActivity: 'Write one 20–30 word summary paragraph (Part 2 style) using 3 new collocations.',
    },
    {
      day: 'Day 3',
      focusTopic: `Grammar Refinement · ${topG2}`,
      objective: 'Eliminate recurring slips in clause connectors, verb patterns, and prepositions.',
      practiceTask: 'Complete 25 timed grammar items aiming to finish within 12 minutes.',
      writingActivity: 'Draft one 30–40 word forum response giving advice with clear linking words.',
    },
    {
      day: 'Day 4',
      focusTopic: weakestReading ? `Reading Focus · ${weakestReading.label}` : 'Reading Parts 1 & 2 (Cohesion)',
      objective: 'Strengthen sentence-level inference and trace discourse links across paragraphs.',
      practiceTask: 'Reorder two 6-sentence paragraphs and underline every pronoun or demonstrative anchor.',
      writingActivity: 'Edit yesterday’s 30–40 word response down or up to fit strictly inside the word limit.',
    },
    {
      day: 'Day 5',
      focusTopic: 'Reading Parts 3 & 4 (Inference & Central Ideas)',
      objective: 'Separate main paragraph ideas from supporting examples and recognise paraphrases.',
      practiceTask: 'Read a 750-word opinion/editorial piece and write a 1-line heading for each paragraph.',
      writingActivity: 'Write an informal 40–50 word update email to a friend about a schedule change.',
    },
    {
      day: 'Day 6',
      focusTopic: 'Formal Correspondence & Register Control',
      objective: 'Master formal openings, indirect polite requests, structured body paragraphs, and closings.',
      practiceTask: 'Compare your formal email side-by-side with the model email and score all 10 rubric criteria.',
      writingActivity: 'Write a 120–150 word formal email responding to the same change scenario in 20 minutes.',
    },
    {
      day: 'Day 7',
      focusTopic: 'Full 110-Minute Timed Simulation',
      objective: 'Apply time-management pacing across Core (25m), Reading (35m), and Writing (50m).',
      practiceTask: 'Attempt a fresh mock paper without breaks and compare section timings and accuracy.',
      writingActivity: 'Complete Writing Part 4 with at least 3 minutes reserved at the end for proofreading.',
    },
  ];
}

export function buildCrossPaperProgressRows(attempts: LocalAttemptState[]): CrossPaperSummaryRow[] {
  // Attempts are stored newest-first; sort chronologically oldest->newest for delta & charts
  const chronological = [...attempts]
    .filter((a) => a.objectiveSummary)
    .sort((a, b) => (a.submissionTime ?? a.startTime) - (b.submissionTime ?? b.startTime));

  return chronological.map((a, idx) => {
    const s = a.objectiveSummary!;
    const corePercent = s.coreTotalMax ? Math.round((s.coreTotalScore / s.coreTotalMax) * 100) : 0;
    const readingPercent = s.readingTotalMax ? Math.round((s.readingTotalScore / s.readingTotalMax) * 100) : 0;
    const prev = idx > 0 ? chronological[idx - 1].objectiveSummary!.objectiveAccuracyPercent : null;
    const shortMatch = a.mockTestTitle.match(/Mock Test (\d+)/i);
    const shortLabel = shortMatch ? `Mock ${shortMatch[1]} (#${idx + 1})` : `Attempt #${idx + 1}`;
    const timeMs =
      (a.sectionTimings.core.timeSpentMs || 0) +
      (a.sectionTimings.reading.timeSpentMs || 0) +
      (a.sectionTimings.writing.timeSpentMs || 0) ||
      (a.submissionTime ? Math.max(0, a.submissionTime - a.startTime) : 0);

    return {
      attemptId: a.attemptId,
      mockTestId: a.mockTestId,
      mockTestTitle: a.mockTestTitle,
      shortLabel,
      submissionTime: a.submissionTime ?? a.startTime,
      coreScore: s.coreTotalScore,
      coreMax: s.coreTotalMax,
      corePercent,
      grammarScore: s.coreGrammarScore,
      vocabScore: s.coreVocabScore,
      readingScore: s.readingTotalScore,
      readingMax: s.readingTotalMax,
      readingPercent,
      readingP1Percent: s.readingPart1Max ? Math.round((s.readingPart1Score / s.readingPart1Max) * 100) : 0,
      readingP2Percent: s.readingPart2Max ? Math.round((s.readingPart2Score / s.readingPart2Max) * 100) : 0,
      readingP3Percent: s.readingPart3Max ? Math.round((s.readingPart3Score / s.readingPart3Max) * 100) : 0,
      readingP4Percent: s.readingPart4Max ? Math.round((s.readingPart4Score / s.readingPart4Max) * 100) : 0,
      objectiveAccuracyPercent: s.objectiveAccuracyPercent,
      totalTimeMs: timeMs,
      deltaFromPrevious: prev === null ? null : s.objectiveAccuracyPercent - prev,
    };
  });
}
