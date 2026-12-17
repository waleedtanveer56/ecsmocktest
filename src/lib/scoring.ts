import type {
  ObjectiveItemResult,
  ObjectiveScoreSummary,
  QuestionBankItem,
  SectionKey,
  SubmittedAnswers,
  TopicBreakdownItem,
} from '../../shared/types';

export function evaluateExamObjective(
  questions: QuestionBankItem[],
  answers: SubmittedAnswers
): {
  results: ObjectiveItemResult[];
  summary: ObjectiveScoreSummary;
} {
  const results: ObjectiveItemResult[] = [];
  const topicBuckets = new Map<string, TopicBreakdownItem>();

  const recordTopic = (section: SectionKey, part: string, topic: string, awarded: number, max: number) => {
    const key = `${section}::${part}::${topic}`;
    const existing = topicBuckets.get(key) ?? {
      topic,
      section,
      part,
      correct: 0,
      total: 0,
      accuracyPercent: 0,
    };
    existing.correct += awarded;
    existing.total += max;
    existing.accuracyPercent = existing.total > 0 ? Math.round((existing.correct / existing.total) * 100) : 0;
    topicBuckets.set(key, existing);
  };

  let coreGrammarScore = 0;
  let coreGrammarMax = 0;
  let coreVocabScore = 0;
  let coreVocabMax = 0;
  let readingPart1Score = 0;
  let readingPart1Max = 0;
  let readingPart2Score = 0;
  let readingPart2Max = 0;
  let readingPart3Score = 0;
  let readingPart3Max = 0;
  let readingPart4Score = 0;
  let readingPart4Max = 0;

  let totalObjectiveItems = 0;
  let attemptedObjectiveItems = 0;
  let correctObjectiveItems = 0;
  let incorrectObjectiveItems = 0;
  let unansweredObjectiveItems = 0;

  let writingPart1Attempted = 0;
  let writingPart1Total = 0;

  const sorted = [...questions].sort((a, b) => a.orderIndex - b.orderIndex);

  for (const q of sorted) {
    if (
      q.questionType === 'grammar_mcq' ||
      q.questionType === 'vocabulary_mcq' ||
      q.questionType === 'reading_sentence_mcq'
    ) {
      const submitted = answers.mcq?.[q.questionId] ?? '';
      const expected = String(q.correctAnswer);
      const attempted = submitted ? 1 : 0;
      const isCorrect = submitted === expected;
      const correctCount = isCorrect ? 1 : 0;
      const incorrectCount = attempted && !isCorrect ? 1 : 0;
      const unansweredCount = attempted ? 0 : 1;

      results.push({
        questionId: q.questionId,
        orderIndex: q.orderIndex,
        section: q.section,
        part: q.part,
        topic: q.topic,
        promptSummary: q.questionContent.prompt,
        submittedAnswer: submitted || '',
        correctAnswer: expected,
        status: !attempted ? 'unanswered' : isCorrect ? 'correct' : 'incorrect',
        isCorrect,
        attemptedCount: attempted,
        correctCount,
        incorrectCount,
        unansweredCount,
        marksAwarded: correctCount,
        maxMarks: 1,
        explanation: q.explanation,
        solutionDetails: q.solutionDetails,
      });

      recordTopic(q.section, q.part, q.topic, correctCount, 1);

      totalObjectiveItems += 1;
      attemptedObjectiveItems += attempted;
      correctObjectiveItems += correctCount;
      incorrectObjectiveItems += incorrectCount;
      unansweredObjectiveItems += unansweredCount;

      if (q.questionType === 'grammar_mcq') {
        coreGrammarScore += correctCount;
        coreGrammarMax += 1;
      } else if (q.questionType === 'vocabulary_mcq') {
        coreVocabScore += correctCount;
        coreVocabMax += 1;
      } else {
        readingPart1Score += correctCount;
        readingPart1Max += 1;
      }
    } else if (q.questionType === 'reading_cohesion_order') {
      const expectedOrder = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
      const submittedOrder = answers.cohesion?.[q.questionId] ?? [];
      const maxMarks = expectedOrder.length || 5;

      let slotMatches = 0;
      let slotAttempted = 0;
      for (let i = 0; i < maxMarks; i++) {
        if (submittedOrder[i]) {
          slotAttempted += 1;
          if (submittedOrder[i] === expectedOrder[i]) {
            slotMatches += 1;
          }
        }
      }
      const slotIncorrect = slotAttempted - slotMatches;
      const slotUnanswered = maxMarks - slotAttempted;
      const status =
        slotAttempted === 0
          ? 'unanswered'
          : slotMatches === maxMarks
          ? 'correct'
          : slotMatches === 0
          ? 'incorrect'
          : 'partial';

      results.push({
        questionId: q.questionId,
        orderIndex: q.orderIndex,
        section: q.section,
        part: q.part,
        topic: q.topic,
        promptSummary: q.questionContent.prompt,
        submittedAnswer: submittedOrder,
        correctAnswer: expectedOrder,
        status,
        isCorrect: slotMatches === maxMarks,
        attemptedCount: slotAttempted,
        correctCount: slotMatches,
        incorrectCount: slotIncorrect,
        unansweredCount: slotUnanswered,
        marksAwarded: slotMatches,
        maxMarks,
        explanation: q.explanation,
        solutionDetails: q.solutionDetails,
      });

      recordTopic(q.section, q.part, q.topic, slotMatches, maxMarks);

      totalObjectiveItems += maxMarks;
      attemptedObjectiveItems += slotAttempted;
      correctObjectiveItems += slotMatches;
      incorrectObjectiveItems += slotIncorrect;
      unansweredObjectiveItems += slotUnanswered;
      readingPart2Score += slotMatches;
      readingPart2Max += maxMarks;
    } else if (q.questionType === 'reading_opinion_match') {
      const expectedMap =
        q.correctAnswer && typeof q.correctAnswer === 'object' && !Array.isArray(q.correctAnswer)
          ? (q.correctAnswer as Record<string, string>)
          : {};
      const submittedMap = answers.opinionMatch?.[q.questionId] ?? {};
      const statementKeys = Object.keys(expectedMap);
      const maxMarks = statementKeys.length || 7;

      let matches = 0;
      let attempted = 0;
      for (const stId of statementKeys) {
        if (submittedMap[stId]) {
          attempted += 1;
          if (submittedMap[stId] === expectedMap[stId]) {
            matches += 1;
          }
        }
      }
      const incorrect = attempted - matches;
      const unanswered = maxMarks - attempted;
      const status =
        attempted === 0 ? 'unanswered' : matches === maxMarks ? 'correct' : matches === 0 ? 'incorrect' : 'partial';

      results.push({
        questionId: q.questionId,
        orderIndex: q.orderIndex,
        section: q.section,
        part: q.part,
        topic: q.topic,
        promptSummary: q.questionContent.prompt,
        submittedAnswer: submittedMap,
        correctAnswer: expectedMap,
        status,
        isCorrect: matches === maxMarks,
        attemptedCount: attempted,
        correctCount: matches,
        incorrectCount: incorrect,
        unansweredCount: unanswered,
        marksAwarded: matches,
        maxMarks,
        explanation: q.explanation,
        solutionDetails: q.solutionDetails,
      });

      recordTopic(q.section, q.part, q.topic, matches, maxMarks);

      totalObjectiveItems += maxMarks;
      attemptedObjectiveItems += attempted;
      correctObjectiveItems += matches;
      incorrectObjectiveItems += incorrect;
      unansweredObjectiveItems += unanswered;
      readingPart3Score += matches;
      readingPart3Max += maxMarks;
    } else if (q.questionType === 'reading_long_heading') {
      const expectedMap =
        q.correctAnswer && typeof q.correctAnswer === 'object' && !Array.isArray(q.correctAnswer)
          ? (q.correctAnswer as Record<string, string>)
          : {};
      const submittedMap = answers.headingMatch?.[q.questionId] ?? {};
      const paraKeys = Object.keys(expectedMap);
      const maxMarks = paraKeys.length || 7;

      // Enforce one-to-one heading use: each heading ID may score at most once
      const claimedHeadings = new Set<string>();
      let matches = 0;
      let attempted = 0;
      for (const pId of paraKeys) {
        const chosen = submittedMap[pId];
        if (chosen) {
          attempted += 1;
          if (!claimedHeadings.has(chosen)) {
            claimedHeadings.add(chosen);
            if (chosen === expectedMap[pId]) {
              matches += 1;
            }
          }
        }
      }
      const incorrect = attempted - matches;
      const unanswered = maxMarks - attempted;
      const status =
        attempted === 0 ? 'unanswered' : matches === maxMarks ? 'correct' : matches === 0 ? 'incorrect' : 'partial';

      results.push({
        questionId: q.questionId,
        orderIndex: q.orderIndex,
        section: q.section,
        part: q.part,
        topic: q.topic,
        promptSummary: q.questionContent.passageTitle || q.questionContent.prompt,
        submittedAnswer: submittedMap,
        correctAnswer: expectedMap,
        status,
        isCorrect: matches === maxMarks,
        attemptedCount: attempted,
        correctCount: matches,
        incorrectCount: incorrect,
        unansweredCount: unanswered,
        marksAwarded: matches,
        maxMarks,
        explanation: q.explanation,
        solutionDetails: q.solutionDetails,
      });

      recordTopic(q.section, q.part, q.topic, matches, maxMarks);

      totalObjectiveItems += maxMarks;
      attemptedObjectiveItems += attempted;
      correctObjectiveItems += matches;
      incorrectObjectiveItems += incorrect;
      unansweredObjectiveItems += unanswered;
      readingPart4Score += matches;
      readingPart4Max += maxMarks;
    } else if (q.questionType === 'writing_part1_short') {
      const subPrompts = q.questionContent.subPrompts ?? [];
      writingPart1Total += subPrompts.length;
      for (const sp of subPrompts) {
        if ((answers.writingPart1?.[sp.id] ?? '').trim()) {
          writingPart1Attempted += 1;
        }
      }
    }
  }

  const coreTotalScore = coreGrammarScore + coreVocabScore;
  const coreTotalMax = coreGrammarMax + coreVocabMax;
  const readingTotalScore = readingPart1Score + readingPart2Score + readingPart3Score + readingPart4Score;
  const readingTotalMax = readingPart1Max + readingPart2Max + readingPart3Max + readingPart4Max;
  const objectiveAccuracyPercent =
    totalObjectiveItems > 0 ? Math.round((correctObjectiveItems / totalObjectiveItems) * 100) : 0;

  return {
    results,
    summary: {
      totalObjectiveItems,
      attemptedObjectiveItems,
      correctObjectiveItems,
      incorrectObjectiveItems,
      unansweredObjectiveItems,
      objectiveAccuracyPercent,
      coreGrammarScore,
      coreGrammarMax,
      coreVocabScore,
      coreVocabMax,
      coreTotalScore,
      coreTotalMax,
      readingPart1Score,
      readingPart1Max,
      readingPart2Score,
      readingPart2Max,
      readingPart3Score,
      readingPart3Max,
      readingPart4Score,
      readingPart4Max,
      readingTotalScore,
      readingTotalMax,
      writingPart1Attempted,
      writingPart1Total,
      topicBreakdown: Array.from(topicBuckets.values()),
    },
  };
}
