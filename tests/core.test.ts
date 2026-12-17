import test from 'node:test';
import assert from 'node:assert/strict';
import { countWords, createEmptySubmittedAnswers, getWordCountStatus } from '../shared/utils';
import { MOCK_BUNDLES } from '../src/data/mockCatalog';
import { extractPublicQuestions } from '../src/data/mockBuilder';
import { evaluateExamObjective } from '../src/lib/scoring';
import {
  advanceActiveSection,
  calculateSelfAssessmentProgress,
  clearActiveAttempt,
  clearAllSavedAttempts,
  getActiveAttempt,
  getSubmittedAttemptById,
  isSolutionsUnlocked,
  reconcileAttemptTimers,
  saveActiveAttemptAnswers,
  startNewMockAttempt,
  submitActiveAttempt,
  toggleSelfAssessmentCheck,
  type KeyValueStorage,
} from '../src/lib/localExamStore';

function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('word count preserves contractions and hyphenated compounds cleanly', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords("We don't accept well-known excuses."), 5);
  assert.equal(getWordCountStatus(25, 20, 30), 'within');
  assert.equal(getWordCountStatus(19, 20, 30), 'under');
  assert.equal(getWordCountStatus(31, 20, 30), 'over');
});

test('all 3 mock bundles match ICAP ECS structure, word limits, and solution evidence completeness', () => {
  assert.equal(MOCK_BUNDLES.length, 3);

  for (const bundle of MOCK_BUNDLES) {
    assert.equal(bundle.meta.coreDuration, 25);
    assert.equal(bundle.meta.readingDuration, 35);
    assert.equal(bundle.meta.writingDuration, 50);
    assert.equal(bundle.questions.length, 63, `${bundle.meta.mockTestId} should contain 63 question items`);

    // Check public stripping hides answer keys & solutions
    const pub = extractPublicQuestions(bundle.questions);
    assert.equal(pub.length, 63);
    for (const q of pub) {
      assert.equal('correctAnswer' in q, false);
      assert.equal('explanation' in q, false);
      assert.equal('solutionDetails' in q, false);
    }

    // Check Reading Part 4 passage length & analyses
    const readP4 = bundle.questions.find((q) => q.questionType === 'reading_long_heading');
    assert.ok(readP4);
    const totalWords = (readP4.questionContent.paragraphs || []).reduce((acc, p) => acc + countWords(p.text), 0);
    assert.ok(totalWords >= 690 && totalWords <= 820, `${bundle.meta.mockTestId} Reading P4 words (${totalWords}) near 750`);
    assert.equal(readP4.solutionDetails?.headingAnalyses?.length, 7);
    assert.ok(readP4.solutionDetails?.unusedHeading?.id);

    // Check Reading Part 3 verbatim supporting quotes
    const readP3 = bundle.questions.find((q) => q.questionType === 'reading_opinion_match');
    assert.ok(readP3);
    assert.equal(readP3.solutionDetails?.opinionRationales?.length, 7);
    for (const rat of readP3.solutionDetails?.opinionRationales || []) {
      assert.ok(rat.supportingQuote.length > 10);
    }

    // Check Writing Solutions completeness & strict word limits
    assert.equal(bundle.writingSolutions.length, 7, `${bundle.meta.mockTestId} should have 7 writing solution blocks`);
    for (const ws of bundle.writingSolutions) {
      assert.ok(ws.selfAssessmentCriteria.length >= 3);
      assert.ok(ws.vocabularyAndExpressions.length >= 3);
      assert.ok(ws.grammarStructures.length >= 2);
      if (ws.modelResponse && ws.minWords !== undefined && ws.maxWords !== undefined) {
        const wc = countWords(ws.modelResponse);
        assert.ok(
          wc >= ws.minWords && wc <= ws.maxWords,
          `${bundle.meta.mockTestId} ${ws.taskId} model response has ${wc} words, expected ${ws.minWords}–${ws.maxWords}`
        );
      }
    }
  }
});

test('deterministic objective scoring tracks attempted, correct, incorrect, and unanswered invariants', () => {
  const bundle = MOCK_BUNDLES[0];
  const answers = createEmptySubmittedAnswers();

  // Answer first 10 grammar questions correctly, 2 vocabulary incorrectly, leave rest unanswered
  const grammarQs = bundle.questions.filter((q) => q.questionType === 'grammar_mcq');
  const vocabQs = bundle.questions.filter((q) => q.questionType === 'vocabulary_mcq');

  for (let i = 0; i < 10; i++) {
    answers.mcq[grammarQs[i].questionId] = String(grammarQs[i].correctAnswer);
  }
  for (let i = 0; i < 2; i++) {
    const wrongOpt = vocabQs[i].correctAnswer === 'A' ? 'B' : 'A';
    answers.mcq[vocabQs[i].questionId] = wrongOpt;
  }

  const { summary } = evaluateExamObjective(bundle.questions, answers);
  assert.equal(summary.totalObjectiveItems, 79);
  assert.equal(summary.attemptedObjectiveItems, 12);
  assert.equal(summary.correctObjectiveItems, 10);
  assert.equal(summary.incorrectObjectiveItems, 2);
  assert.equal(summary.unansweredObjectiveItems, 67);
  assert.equal(summary.correctObjectiveItems + summary.incorrectObjectiveItems, summary.attemptedObjectiveItems);
  assert.equal(summary.attemptedObjectiveItems + summary.unansweredObjectiveItems, summary.totalObjectiveItems);
  assert.equal(summary.coreGrammarScore, 10);
  assert.equal(summary.coreVocabScore, 0);
  assert.equal(summary.readingTotalScore, 0);
});

test('local storage locks solutions before submission, advances timers on expiry, and persists self-assessment', () => {
  const storage = createMemoryStorage();
  const bundle = MOCK_BUNDLES[0];
  const t0 = 1_700_000_000_000;

  const active = startNewMockAttempt(bundle.meta, t0, storage);
  assert.equal(isSolutionsUnlocked(active), false);
  assert.equal(active.currentSection, 'core');

  const answers = createEmptySubmittedAnswers();
  const firstQ = bundle.questions[0];
  answers.mcq[firstQ.questionId] = String(firstQ.correctAnswer);
  saveActiveAttemptAnswers(active.attemptId, answers, storage);

  // Advance section manually Core -> Reading
  const afterAdvance = advanceActiveSection(active.attemptId, bundle.meta, t0 + 10 * 60_000, storage);
  assert.ok(afterAdvance);
  assert.equal(afterAdvance.currentSection, 'reading');
  assert.deepEqual(afterAdvance.lockedSections, ['core']);

  // Simulate reload after total 110 min elapsed -> auto-submits and unlocks solutions
  const reconciled = reconcileAttemptTimers(afterAdvance, bundle.meta, bundle.questions, t0 + 115 * 60_000, storage);
  assert.equal(reconciled.status, 'expired_submitted');
  assert.equal(isSolutionsUnlocked(reconciled), true);
  assert.equal(getActiveAttempt(storage), null);

  const saved = getSubmittedAttemptById(active.attemptId, storage);
  assert.ok(saved);
  assert.equal(saved.objectiveSummary?.correctObjectiveItems, 1);

  // Toggle Writing self-assessment checklist
  const p2 = bundle.writingSolutions.find((w) => w.taskId === 'write_p2')!;
  const afterTick = toggleSelfAssessmentCheck(active.attemptId, 'write_p2', 0, p2.selfAssessmentCriteria.length, storage);
  assert.ok(afterTick);
  const progress = calculateSelfAssessmentProgress(bundle.writingSolutions, afterTick.selfAssessmentChecks);
  assert.equal(progress.checkedCount, 1);
  assert.ok(progress.percent > 0);

  // Clear saved attempts cleanly
  clearActiveAttempt(storage);
  clearAllSavedAttempts(storage);
  assert.equal(getSubmittedAttemptById(active.attemptId, storage), null);
});
