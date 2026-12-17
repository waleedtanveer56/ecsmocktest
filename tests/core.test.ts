import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countWords,
  createEmptySubmittedAnswers,
  getCriteriaForWritingPart,
  getWordCountStatus,
} from '../shared/utils';
import { MOCK_BUNDLES } from '../src/data/mockCatalog';
import { extractPublicQuestions } from '../src/data/mockBuilder';
import { buildCrossPaperProgressRows, generateDeterministicRecommendations, generateSevenDayRevisionPlan } from '../src/lib/diagnostics';
import { getRouteSeoConfig } from '../src/lib/seo';
import {
  buildWhatsAppContactUrl,
  ENGI_PROMO_ACCESS_MESSAGE,
  ENGI_PROMO_CARD_ENQUIRY_MESSAGE,
  ENGI_PROMO_DETAILS_MESSAGE,
  ENGI_PROMOTION_COPY,
  WHATSAPP_CHANNEL_URL,
  WHATSAPP_CONTACT_URL,
  YOUTUBE_URL,
} from '../src/config/socialAndPromo';
import {
  isPromoDismissedForSession,
  markPromoDismissedForSession,
  shouldScheduleEngiPromoPopup,
  type SessionStorageLike,
} from '../src/lib/promoSession';
import {
  advanceActiveSection,
  calculateSelfAssessmentProgress,
  calculateTotalActiveTimeMs,
  clearActiveAttempt,
  clearAllSavedAttempts,
  clearSubmittedAttempt,
  getActiveAttempt,
  getSubmittedAttemptById,
  isSolutionsUnlocked,
  listSubmittedAttempts,
  reconcileAttemptTimers,
  saveActiveAttemptAnswers,
  setWritingComparedWithModel,
  setWritingRubricRating,
  startNewMockAttempt,
  submitActiveAttempt,
  toggleSelfAssessmentCheck,
  type KeyValueStorage,
} from '../src/lib/localExamStore';
import { applyPresentationOrder, generateAttemptPresentationOrder, getVisibleHeadingLabel, getVisibleOptionLabel } from '../src/lib/randomisation';
import { evaluateExamObjective } from '../src/lib/scoring';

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

function normalizeQuotes(s: string): string {
  return s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
}

test('word count preserves contractions and hyphenated compounds cleanly', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords("We don't accept well-known excuses."), 5);
  assert.equal(getWordCountStatus(25, 20, 30), 'within');
  assert.equal(getWordCountStatus(19, 20, 30), 'under');
  assert.equal(getWordCountStatus(31, 20, 30), 'over');
});

test('all 3 mock bundles match ICAP ECS structure, word limits, difficulty mix, and evidence completeness', () => {
  assert.equal(MOCK_BUNDLES.length, 3);

  for (const bundle of MOCK_BUNDLES) {
    assert.equal(bundle.meta.coreDuration, 25);
    assert.equal(bundle.meta.readingDuration, 35);
    assert.equal(bundle.meta.writingDuration, 50);
    assert.ok(bundle.meta.difficultyFocus.length > 10);
    assert.equal(bundle.questions.length, 63, `${bundle.meta.mockTestId} should contain 63 question items`);

    // Public stripping hides answer keys & explanations
    const pub = extractPublicQuestions(bundle.questions);
    assert.equal(pub.length, 63);
    for (const q of pub) {
      assert.equal('correctAnswer' in q, false);
      assert.equal('explanation' in q, false);
      assert.equal('solutionDetails' in q, false);
    }

    // Grammar & Vocabulary counts & difficulty calibration (5 easy, 12 medium, 8 hard each)
    const grammarQs = bundle.questions.filter((q) => q.questionType === 'grammar_mcq');
    const vocabQs = bundle.questions.filter((q) => q.questionType === 'vocabulary_mcq');
    assert.equal(grammarQs.length, 25);
    assert.equal(vocabQs.length, 25);

    for (const [label, list] of [
      ['grammar', grammarQs],
      ['vocabulary', vocabQs],
    ] as const) {
      const easy = list.filter((q) => q.difficulty === 'easy').length;
      const medium = list.filter((q) => q.difficulty === 'medium').length;
      const hard = list.filter((q) => q.difficulty === 'hard').length;
      assert.equal(easy, 5, `${bundle.meta.mockTestId} ${label} easy count should be 5`);
      assert.equal(medium, 12, `${bundle.meta.mockTestId} ${label} medium count should be 12`);
      assert.equal(hard, 8, `${bundle.meta.mockTestId} ${label} hard count should be 8`);
    }

    // Vocabulary format balance: 5 each across 5 formats
    for (const fmt of ['word_matching', 'definition', 'contextual_usage', 'word_pair', 'collocation'] as const) {
      const count = vocabQs.filter((q) => q.questionContent.vocabFormat === fmt).length;
      assert.equal(count, 5, `${bundle.meta.mockTestId} vocab format ${fmt} should have 5 questions`);
    }

    // Reading Part 1: 5 questions, 3 options each
    const readP1 = bundle.questions.filter((q) => q.questionType === 'reading_sentence_mcq');
    assert.equal(readP1.length, 5);
    for (const q of readP1) {
      assert.equal(q.answerOptions?.length, 3);
      assert.ok(q.solutionDetails?.supportingEvidence);
    }

    // Reading Part 2: 2 cohesion tasks, 1 fixed + 5 unique reorderable sentences
    const readP2 = bundle.questions.filter((q) => q.questionType === 'reading_cohesion_order');
    assert.equal(readP2.length, 2);
    for (const q of readP2) {
      assert.equal(q.questionContent.sentences?.length, 5);
      const expected = q.correctAnswer as string[];
      const shown = (q.questionContent.sentences || []).map((s) => s.id);
      assert.notDeepEqual(shown, expected, `${q.questionId} initial sentences must not match exact solution`);
      assert.equal(q.solutionDetails?.cohesionSolution?.adjacentLinks?.length, 5);
    }

    // Reading Part 3: verbatim supportingQuote in target speaker profile & paraphraseNote present
    const readP3 = bundle.questions.find((q) => q.questionType === 'reading_opinion_match');
    assert.ok(readP3);
    assert.equal(readP3.questionContent.profiles?.length, 4);
    assert.equal(readP3.solutionDetails?.opinionRationales?.length, 7);
    const profMap = new Map((readP3.questionContent.profiles || []).map((p) => [p.id, p.text]));
    for (const rat of readP3.solutionDetails?.opinionRationales || []) {
      const profileText = profMap.get(rat.correctProfile) ?? '';
      assert.ok(
        normalizeQuotes(profileText).includes(normalizeQuotes(rat.supportingQuote)),
        `${readP3.questionId} ${rat.statementId} supportingQuote not verbatim in Person ${rat.correctProfile}`
      );
      assert.ok(rat.paraphraseNote && rat.paraphraseNote.length > 10);
    }

    // Reading Part 4: ~750 words, 7 paragraphs mapped 1-to-1 to non-sequential headings, 1 unused
    const readP4 = bundle.questions.find((q) => q.questionType === 'reading_long_heading');
    assert.ok(readP4);
    const totalWords = (readP4.questionContent.paragraphs || []).reduce((acc, p) => acc + countWords(p.text), 0);
    assert.ok(totalWords >= 690 && totalWords <= 820, `${bundle.meta.mockTestId} Reading P4 words (${totalWords}) near 750`);
    assert.equal(readP4.questionContent.headings?.length, 8);
    const mapping = readP4.correctAnswer as Record<string, string>;
    const mappedHeadings = Object.values(mapping);
    assert.equal(new Set(mappedHeadings).size, 7, `${bundle.meta.mockTestId} Reading P4 must map 7 distinct headings`);
    assert.notDeepEqual(
      mappedHeadings,
      ['hd_1', 'hd_2', 'hd_3', 'hd_4', 'hd_5', 'hd_6', 'hd_7'],
      `${bundle.meta.mockTestId} Reading P4 must not map sequentially hd_1..hd_7`
    );
    assert.equal(readP4.solutionDetails?.headingAnalyses?.length, 7);
    for (const ha of readP4.solutionDetails?.headingAnalyses || []) {
      assert.ok(ha.competingHeadingsNote && ha.competingHeadingsNote.length > 10);
    }
    assert.ok(readP4.solutionDetails?.unusedHeading?.id);

    // Writing Solutions: 7 tasks, exact word limits & consistent mentioned counts
    assert.equal(bundle.writingSolutions.length, 7);
    for (const ws of bundle.writingSolutions) {
      assert.ok(ws.selfAssessmentCriteria.length >= (ws.part === 'part1' ? 3 : 2));
      assert.ok(ws.vocabularyAndExpressions.length >= 3);
      assert.ok(ws.grammarStructures.length >= 2);
      if (ws.modelResponse && ws.minWords !== undefined && ws.maxWords !== undefined) {
        const wc = countWords(ws.modelResponse);
        assert.ok(
          wc >= ws.minWords && wc <= ws.maxWords,
          `${bundle.meta.mockTestId} ${ws.taskId} model response has ${wc} words, expected ${ws.minWords}–${ws.maxWords}`
        );
        const match = ws.whyAppropriate.match(/(\d+)\s+words/);
        if (match) {
          assert.equal(
            Number(match[1]),
            wc,
            `${bundle.meta.mockTestId} ${ws.taskId} whyAppropriate cites ${match[1]} words but actual count is ${wc}`
          );
        }
      }
    }
  }
});

test('all 165 MCQs across 3 mocks have balanced canonical correct-answer distribution and no internal drafts or duplicate options', () => {
  const countsById: Record<string, number> = { opt_1: 0, opt_2: 0, opt_3: 0, opt_4: 0 };

  for (const bundle of MOCK_BUNDLES) {
    for (const q of bundle.questions) {
      const jsonBlob = JSON.stringify(q);
      assert.equal(/Wait—|Wait:/.test(jsonBlob), false, `Internal drafting note found in ${q.questionId}`);

      if (q.questionType === 'grammar_mcq' || q.questionType === 'vocabulary_mcq' || q.questionType === 'reading_sentence_mcq') {
        const opts = q.answerOptions || [];
        const optIds = opts.map((o) => o.id);
        const optTexts = opts.map((o) => o.text.trim().toLowerCase());
        assert.equal(new Set(optIds).size, opts.length, `Duplicate option ID in ${q.questionId}`);
        assert.equal(new Set(optTexts).size, opts.length, `Duplicate option text in ${q.questionId}`);
        for (const t of optTexts) {
          assert.ok(t.length >= 1);
          assert.equal(/(?:\bor|\bin a|\bto)$/.test(t) && t.split(' ').length > 2, false, `Truncated definition in ${q.questionId}: ${t}`);
        }
        const key = String(q.correctAnswer);
        assert.ok(key in countsById);
        countsById[key] += 1;
      }
    }
  }

  // Ensure none of opt_1, opt_2, opt_3 dominates above 45% across the 165 MCQs
  const totalMcqs = 165;
  assert.equal(countsById.opt_1 + countsById.opt_2 + countsById.opt_3 + countsById.opt_4, totalMcqs);
  assert.ok(countsById.opt_1 <= 65 && countsById.opt_1 >= 40, `opt_1 count balanced: ${countsById.opt_1}`);
  assert.ok(countsById.opt_2 <= 65 && countsById.opt_2 >= 40, `opt_2 count balanced: ${countsById.opt_2}`);
  assert.ok(countsById.opt_3 <= 65 && countsById.opt_3 >= 40, `opt_3 count balanced: ${countsById.opt_3}`);
  assert.ok(countsById.opt_4 >= 12, `opt_4 count balanced across vocab: ${countsById.opt_4}`);
});

test('all 3 mock writing sections use distinct unified scenario themes', () => {
  const part1Contexts = MOCK_BUNDLES.map((b) => b.questions.find((q) => q.questionType === 'writing_part1_short')!.questionContent.prompt);
  assert.equal(new Set(part1Contexts).size, 3);
  assert.ok(part1Contexts[0].includes('Professional Communication Club'));
  assert.ok(part1Contexts[1].includes('Community Learning and Reading Club'));
  assert.ok(part1Contexts[2].includes('Digital Skills and Innovation Course'));
});

test('per-attempt presentation shuffling is deterministic, persistent, and scoring-invariant', () => {
  const bundle = MOCK_BUNDLES[0];
  const orderA = generateAttemptPresentationOrder(bundle.questions, 'seed_alpha');
  const orderARepeat = generateAttemptPresentationOrder(bundle.questions, 'seed_alpha');
  assert.deepEqual(orderA, orderARepeat);

  // Build perfect objective answers using canonical keys and check score under shuffled view
  const answers = createEmptySubmittedAnswers();
  for (const q of bundle.questions) {
    const displayed = applyPresentationOrder(q, orderA);
    if (displayed.questionType === 'grammar_mcq' || displayed.questionType === 'vocabulary_mcq' || displayed.questionType === 'reading_sentence_mcq') {
      const visible = getVisibleOptionLabel(displayed, String(q.correctAnswer), orderA);
      assert.ok(['A', 'B', 'C', 'D'].includes(visible));
      answers.mcq[q.questionId] = String(q.correctAnswer);
    } else if (displayed.questionType === 'reading_cohesion_order') {
      answers.cohesion[q.questionId] = q.correctAnswer as string[];
    } else if (displayed.questionType === 'reading_opinion_match') {
      answers.opinionMatch[q.questionId] = q.correctAnswer as Record<string, string>;
    } else if (displayed.questionType === 'reading_long_heading') {
      const map = q.correctAnswer as Record<string, string>;
      answers.headingMatch[q.questionId] = map;
      const firstPara = Object.keys(map)[0];
      const visH = getVisibleHeadingLabel(q.questionId, map[firstPara], displayed.questionContent.headings, orderA);
      assert.ok(/^H[1-8]$/.test(visH));
    }
  }

  const { summary } = evaluateExamObjective(bundle.questions, answers);
  assert.equal(summary.correctObjectiveItems, 79);
  assert.equal(summary.objectiveAccuracyPercent, 100);
});

test('Reading Part 4 scoring enforces one-to-one unique headings even if duplicate IDs are submitted', () => {
  const bundle = MOCK_BUNDLES[0];
  const readP4 = bundle.questions.find((q) => q.questionType === 'reading_long_heading')!;
  const answers = createEmptySubmittedAnswers();
  const mapping = readP4.correctAnswer as Record<string, string>;
  const firstCorrectHeading = Object.values(mapping)[0];

  // Assign the exact same heading ID to all 7 paragraphs
  answers.headingMatch[readP4.questionId] = {};
  for (const p of readP4.questionContent.paragraphs || []) {
    answers.headingMatch[readP4.questionId][p.id] = firstCorrectHeading;
  }

  const { summary } = evaluateExamObjective(bundle.questions, answers);
  assert.equal(summary.readingPart4Score, 1, 'Duplicate heading assignment must score at most 1 mark');
});

test('local storage locks solutions until submission, enforces non-carryover timing, persists rubric & cross-paper trends', () => {
  const storage = createMemoryStorage();
  const bundle1 = MOCK_BUNDLES[0];
  const bundle2 = MOCK_BUNDLES[1];
  const t0 = 1_700_000_000_000;

  const active1 = startNewMockAttempt(bundle1.meta, t0, storage);
  assert.equal(isSolutionsUnlocked(active1), false);
  assert.equal(active1.currentSection, 'core');

  const ans1 = createEmptySubmittedAnswers();
  const g1 = bundle1.questions.filter((q) => q.questionType === 'grammar_mcq');
  for (let i = 0; i < 15; i++) ans1.mcq[g1[i].questionId] = String(g1[i].correctAnswer);
  saveActiveAttemptAnswers(active1.attemptId, ans1, storage);

  // Finish Core early at +10 min -> Reading gets exact 35 min (NO unused Core time carried forward)
  const afterCore = advanceActiveSection(active1.attemptId, bundle1.meta, t0 + 10 * 60_000, storage);
  assert.ok(afterCore);
  assert.equal(afterCore.currentSection, 'reading');
  assert.equal(afterCore.sectionTimings.core.timeSpentMs, 10 * 60_000);
  assert.equal(afterCore.sectionTimings.core.availableRemainingMs, 15 * 60_000);
  assert.equal(afterCore.sectionExpiryTimes.reading, t0 + 10 * 60_000 + 35 * 60_000);

  // Reloading mid-attempt keeps identical presentationOrder
  const reloaded = getActiveAttempt(storage)!;
  assert.deepEqual(reloaded.presentationOrder, active1.presentationOrder);

  // Reloading long after total expiry clamps completion time and auto-submits
  const reconciled = reconcileAttemptTimers(reloaded, bundle1.meta, bundle1.questions, t0 + 200 * 60_000, storage);
  assert.equal(reconciled.status, 'expired_submitted');
  assert.equal(isSolutionsUnlocked(reconciled), true);
  assert.ok(calculateTotalActiveTimeMs(reconciled) <= 110 * 60_000);

  // Writing rubric requires model comparison + 4-level ratings
  const afterCmp = setWritingComparedWithModel(reconciled.attemptId, 'write_p4_2', true, storage);
  assert.equal(afterCmp?.writingRubric.write_p4_2.comparedWithModel, true);
  const afterRate = setWritingRubricRating(reconciled.attemptId, 'write_p4_2', 'grammar_accuracy', 2, storage);
  assert.equal(afterRate?.writingRubric.write_p4_2.ratings.grammar_accuracy, 2);
  const p1Task = bundle1.writingSolutions.find((w) => w.part === 'part1')!;
  const afterTick = toggleSelfAssessmentCheck(reconciled.attemptId, p1Task.taskId, 0, p1Task.selfAssessmentCriteria.length, storage)!;
  const progress = calculateSelfAssessmentProgress(bundle1.writingSolutions, afterTick.selfAssessmentChecks, afterTick.writingRubric);
  assert.equal(progress.checkedCount, 2);

  // Deterministic recommendations & 7-day plan build cleanly
  const recs = generateDeterministicRecommendations(afterTick, bundle1.writingSolutions);
  const plan = generateSevenDayRevisionPlan(afterTick, bundle1.writingSolutions);
  assert.ok(recs.length >= 1);
  assert.equal(plan.length, 7);
  assert.equal(getCriteriaForWritingPart('part2').length, 9);
  assert.equal(getCriteriaForWritingPart('part4').length, 10);

  // Second mock attempt creates cross-paper delta
  const active2 = startNewMockAttempt(bundle2.meta, t0 + 300 * 60_000, storage);
  const ans2 = createEmptySubmittedAnswers();
  const g2 = bundle2.questions.filter((q) => q.questionType === 'grammar_mcq');
  for (let i = 0; i < 25; i++) ans2.mcq[g2[i].questionId] = String(g2[i].correctAnswer);
  saveActiveAttemptAnswers(active2.attemptId, ans2, storage);
  submitActiveAttempt(active2.attemptId, bundle2.questions, false, t0 + 315 * 60_000, storage);

  const savedAll = listSubmittedAttempts(storage);
  assert.equal(savedAll.length, 2);
  const rows = buildCrossPaperProgressRows(savedAll);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].deltaFromPrevious, null);
  assert.ok(rows[1].deltaFromPrevious !== null && rows[1].deltaFromPrevious > 0);

  // Deleting single attempt vs clearing all
  clearSubmittedAttempt(active1.attemptId, storage);
  assert.equal(getSubmittedAttemptById(active1.attemptId, storage), null);
  assert.equal(listSubmittedAttempts(storage).length, 1);

  clearActiveAttempt(storage);
  clearAllSavedAttempts(storage);
  assert.equal(listSubmittedAttempts(storage).length, 0);
});

test('route SEO config keeps optimal title/description lengths and restricts indexing on private session routes', () => {
  const publicRoutes = ['/', '/about'];
  for (const route of publicRoutes) {
    const cfg = getRouteSeoConfig(route);
    assert.ok(cfg.title.length >= 30 && cfg.title.length <= 60, `Title length for ${route}: ${cfg.title.length}`);
    assert.ok(cfg.description.length >= 120 && cfg.description.length <= 165, `Description length for ${route}: ${cfg.description.length}`);
    assert.ok(cfg.robots.startsWith('index, follow'));
    assert.equal(cfg.canonicalPath, route);
  }

  const privateRoutes = ['/exam', '/results/att_123', '/solutions/att_123'];
  for (const route of privateRoutes) {
    const cfg = getRouteSeoConfig(route);
    assert.equal(cfg.robots, 'noindex, nofollow');
  }
});

test('social URLs, WhatsApp encoded messages, and Engi promo URL exclusion match specification', () => {
  assert.equal(YOUTUBE_URL, 'https://youtube.com/@castrategystudy');
  assert.equal(WHATSAPP_CHANNEL_URL, 'https://whatsapp.com/channel/0029VbDTg05DTkK0iQX6Lf3D');
  assert.equal(WHATSAPP_CONTACT_URL, 'https://wa.me/923256146706');

  assert.equal(
    buildWhatsAppContactUrl(ENGI_PROMO_ACCESS_MESSAGE),
    'https://wa.me/923256146706?text=Assalam-o-Alaikum%2C%20I%20am%20interested%20in%20getting%20access%20to%20Engi%20Premium.'
  );
  assert.equal(
    buildWhatsAppContactUrl(ENGI_PROMO_DETAILS_MESSAGE),
    'https://wa.me/923256146706?text=Assalam-o-Alaikum%2C%20I%20would%20like%20to%20know%20more%20about%20Engi%20Premium.'
  );
  assert.equal(
    buildWhatsAppContactUrl(ENGI_PROMO_CARD_ENQUIRY_MESSAGE),
    'https://wa.me/923256146706?text=Assalam-o-Alaikum%2C%20I%20would%20like%20information%20about%20Engi%20Premium.'
  );

  const promoSerialized = JSON.stringify(ENGI_PROMOTION_COPY).toLowerCase();
  assert.equal(promoSerialized.includes('workers.dev'), false);
  assert.equal(promoSerialized.includes('http'), false);
});

test('Engi promo popup session gating blocks exam, results, solutions, active attempts, and survives unavailable sessionStorage', () => {
  const mem = new Map<string, string>();
  const mockSessionStorage: SessionStorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
  };

  assert.equal(
    shouldScheduleEngiPromoPopup({
      pathname: '/',
      hasInProgressExam: false,
      inMemoryDismissed: false,
      storage: mockSessionStorage,
    }),
    true
  );

  // Never show during active exam or on non-homepage routes
  assert.equal(
    shouldScheduleEngiPromoPopup({
      pathname: '/',
      hasInProgressExam: true,
      inMemoryDismissed: false,
      storage: mockSessionStorage,
    }),
    false
  );
  for (const blockedPath of ['/exam', '/results/att_1', '/solutions/att_1', '/about']) {
    assert.equal(
      shouldScheduleEngiPromoPopup({
        pathname: blockedPath,
        hasInProgressExam: false,
        inMemoryDismissed: false,
        storage: mockSessionStorage,
      }),
      false
    );
  }

  // Dismissing in sessionStorage blocks repeat appearance
  markPromoDismissedForSession(mockSessionStorage);
  assert.equal(isPromoDismissedForSession(mockSessionStorage), true);
  assert.equal(
    shouldScheduleEngiPromoPopup({
      pathname: '/',
      hasInProgressExam: false,
      inMemoryDismissed: false,
      storage: mockSessionStorage,
    }),
    false
  );

  // Unavailable/throwing sessionStorage fails gracefully
  const brokenSessionStorage: SessionStorageLike = {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('SecurityError');
    },
  };
  assert.doesNotThrow(() => markPromoDismissedForSession(brokenSessionStorage));
  assert.equal(isPromoDismissedForSession(brokenSessionStorage), false);
  assert.equal(
    shouldScheduleEngiPromoPopup({
      pathname: '/',
      hasInProgressExam: false,
      inMemoryDismissed: false,
      storage: brokenSessionStorage,
    }),
    true
  );
  assert.equal(
    shouldScheduleEngiPromoPopup({
      pathname: '/',
      hasInProgressExam: false,
      inMemoryDismissed: true,
      storage: brokenSessionStorage,
    }),
    false
  );
});
