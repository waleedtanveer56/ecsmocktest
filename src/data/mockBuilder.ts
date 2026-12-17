import type {
  DifficultyLevel,
  MockPaperBundle,
  MockTestMeta,
  PublicQuestionItem,
  QuestionBankItem,
  QuestionHeadingAnalysis,
  QuestionOpinionRationale,
  VocabFormat,
  WritingTaskSolution,
} from '../../shared/types';

export interface GrammarSeedInput {
  prompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  topic: string;
  difficulty: DifficultyLevel;
  explanation: string;
}

export interface VocabSeedInput {
  prompt: string;
  vocabFormat: VocabFormat;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  topic: string;
  difficulty: DifficultyLevel;
  explanation: string;
  distractorNotes?: string;
}

export interface ReadingPart1SeedInput {
  prompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  topic: string;
  difficulty?: DifficultyLevel;
  supportingEvidence: string;
  explanation: string;
}

export interface ReadingPart2SeedInput {
  title: string;
  fixedFirstSentence: string;
  orderedSentences: [string, string, string, string, string];
  initialOrderIndices?: [number, number, number, number, number];
  adjacentLinks: [string, string, string, string, string];
  explanation: string;
}

export interface ReadingPart3SeedInput {
  title: string;
  instructions: string;
  profiles: { id: 'A' | 'B' | 'C' | 'D'; name: string; role: string; text: string }[];
  statements: {
    id: string;
    text: string;
    correctProfile: 'A' | 'B' | 'C' | 'D';
    supportingQuote: string;
    rationale: string;
    paraphraseNote: string;
  }[];
}

export interface ReadingPart4SeedInput {
  passageTitle: string;
  paragraphs: {
    id: string;
    label: string;
    text: string;
    centralIdea: string;
    reason: string;
    competingHeadingsNote: string;
  }[];
  headings: { id: string; text: string }[]; // 8 headings (hd_1 - hd_8)
  correctMapping: Record<string, string>; // 7 paragraphIds -> stable internal headingId
  unusedHeadingReason: string;
  explanation: string;
}

export interface WritingSeedInput {
  part1Context: string;
  part1Prompts: {
    id: string;
    sender: string;
    prompt: string;
    acceptedAnswers: string[];
    explanation: string;
  }[];
  part2Prompt: string;
  part3Context: string;
  part3Prompts: { id: string; label: string; prompt: string }[];
  part4Context: string;
  part4Email1Prompt: string;
  part4Email2Prompt: string;
}

export interface CompleteMockSeedInput {
  meta: Omit<MockTestMeta, 'totalQuestionsCount'>;
  grammar: GrammarSeedInput[];
  vocabulary: VocabSeedInput[];
  readingPart1: ReadingPart1SeedInput[];
  readingPart2: [ReadingPart2SeedInput, ReadingPart2SeedInput];
  readingPart3: ReadingPart3SeedInput;
  readingPart4: ReadingPart4SeedInput;
  writing: WritingSeedInput;
  writingSolutions: WritingTaskSolution[];
}

export const INTERNAL_OPTION_IDS = ['opt_1', 'opt_2', 'opt_3', 'opt_4'] as const;

export function buildMockPaper(seed: CompleteMockSeedInput): MockPaperBundle {
  const items: QuestionBankItem[] = [];
  let order = 1;
  const mockTestId = seed.meta.mockTestId;

  // Core Part 1: 25 Grammar MCQs
  seed.grammar.forEach((g, idx) => {
    items.push({
      questionId: `${mockTestId}_core_p1_q${idx + 1}`,
      mockTestId,
      section: 'core',
      part: 'part1',
      orderIndex: order++,
      questionType: 'grammar_mcq',
      questionInstructions: 'Choose the best word or phrase to complete the sentence.',
      questionContent: {
        prompt: g.prompt,
      },
      answerOptions: g.options.map((text, i) => ({ id: INTERNAL_OPTION_IDS[i], text })),
      correctAnswer: INTERNAL_OPTION_IDS[g.correctIndex],
      explanation: g.explanation,
      topic: g.topic,
      difficulty: g.difficulty,
    });
  });

  // Core Part 2: 25 Vocabulary items
  seed.vocabulary.forEach((v, idx) => {
    items.push({
      questionId: `${mockTestId}_core_p2_q${idx + 1}`,
      mockTestId,
      section: 'core',
      part: 'part2',
      orderIndex: order++,
      questionType: 'vocabulary_mcq',
      questionInstructions: 'Select the option that best matches the meaning, collocation, or contextual usage.',
      questionContent: {
        prompt: v.prompt,
        vocabFormat: v.vocabFormat,
      },
      answerOptions: v.options.map((text, i) => ({ id: INTERNAL_OPTION_IDS[i], text })),
      correctAnswer: INTERNAL_OPTION_IDS[v.correctIndex],
      explanation: v.explanation,
      solutionDetails: v.distractorNotes ? { distractorNotes: v.distractorNotes } : undefined,
      topic: v.topic,
      difficulty: v.difficulty,
    });
  });

  // Reading Part 1: 5 Sentence Comprehension MCQs
  seed.readingPart1.forEach((r, idx) => {
    items.push({
      questionId: `${mockTestId}_read_p1_q${idx + 1}`,
      mockTestId,
      section: 'reading',
      part: 'part1',
      orderIndex: order++,
      questionType: 'reading_sentence_mcq',
      questionInstructions: 'Read the sentence carefully and choose the most appropriate word or phrase to complete the gap.',
      questionContent: {
        prompt: r.prompt,
      },
      answerOptions: r.options.map((text, i) => ({ id: INTERNAL_OPTION_IDS[i], text })),
      correctAnswer: INTERNAL_OPTION_IDS[r.correctIndex],
      explanation: r.explanation,
      solutionDetails: {
        supportingEvidence: r.supportingEvidence,
      },
      topic: r.topic,
      difficulty: r.difficulty ?? 'easy',
    });
  });

  // Reading Part 2: 2 Text Cohesion ordering tasks (1 fixed + 5 shuffled)
  seed.readingPart2.forEach((task, idx) => {
    const sentences = task.orderedSentences.map((text, i) => ({
      id: `s${i + 2}`,
      text,
    }));
    const perm = task.initialOrderIndices ?? (idx === 0 ? [2, 0, 4, 1, 3] : [3, 1, 4, 0, 2]);
    const shuffled = perm.map((pIdx) => sentences[pIdx]);

    items.push({
      questionId: `${mockTestId}_read_p2_q${idx + 1}`,
      mockTestId,
      section: 'reading',
      part: 'part2',
      orderIndex: order++,
      questionType: 'reading_cohesion_order',
      questionInstructions:
        'Sentence 1 is fixed in position. Arrange the remaining five sentences in the correct logical order to form a coherent passage.',
      questionContent: {
        prompt: task.title,
        fixedFirstSentence: task.fixedFirstSentence,
        sentences: shuffled,
      },
      correctAnswer: sentences.map((s) => s.id),
      explanation: task.explanation,
      solutionDetails: {
        cohesionSolution: {
          fixedFirstSentence: task.fixedFirstSentence,
          orderedSentences: task.orderedSentences,
          cohesionNotes: task.explanation,
          adjacentLinks: task.adjacentLinks,
        },
      },
      topic: 'Text Cohesion & Discourse Sequencing',
      difficulty: 'medium',
    });
  });

  // Reading Part 3: Opinion Matching (4 profiles, 7 statements)
  const profileMap = new Map(seed.readingPart3.profiles.map((p) => [p.id, p]));
  const p3Correct: Record<string, string> = {};
  const opinionRationales: QuestionOpinionRationale[] = seed.readingPart3.statements.map((st) => {
    p3Correct[st.id] = st.correctProfile;
    const prof = profileMap.get(st.correctProfile);
    return {
      statementId: st.id,
      statementText: st.text,
      correctProfile: st.correctProfile,
      profileName: prof ? `${prof.name} (${prof.role})` : `Person ${st.correctProfile}`,
      supportingQuote: st.supportingQuote,
      explanation: st.rationale,
      paraphraseNote: st.paraphraseNote,
    };
  });

  items.push({
    questionId: `${mockTestId}_read_p3_q1`,
    mockTestId,
    section: 'reading',
    part: 'part3',
    orderIndex: order++,
    questionType: 'reading_opinion_match',
    questionInstructions: seed.readingPart3.instructions,
    questionContent: {
      prompt: seed.readingPart3.title,
      profiles: seed.readingPart3.profiles,
      statements: seed.readingPart3.statements.map((s) => ({ id: s.id, text: s.text })),
    },
    correctAnswer: p3Correct,
    explanation: seed.readingPart3.statements.map((s) => `${s.id} -> Person ${s.correctProfile}: ${s.rationale}`).join(' | '),
    solutionDetails: {
      opinionRationales,
    },
    topic: 'Opinion Matching & Viewpoint Analysis',
    difficulty: 'medium',
  });

  // Reading Part 4: Long Text Comprehension (~750 words, 7 paragraphs, 8 headings)
  const headingMap = new Map(seed.readingPart4.headings.map((h) => [h.id, h.text]));
  const usedHeadingIds = new Set(Object.values(seed.readingPart4.correctMapping));
  const extraHeading =
    seed.readingPart4.headings.find((h) => !usedHeadingIds.has(h.id)) ?? seed.readingPart4.headings[0];

  const headingAnalyses: QuestionHeadingAnalysis[] = seed.readingPart4.paragraphs.map((p) => {
    const hId = seed.readingPart4.correctMapping[p.id] || '';
    return {
      paragraphId: p.id,
      label: p.label,
      centralIdea: p.centralIdea,
      correctHeadingId: hId,
      correctHeadingText: headingMap.get(hId) || '',
      reason: p.reason,
      competingHeadingsNote: p.competingHeadingsNote,
    };
  });

  items.push({
    questionId: `${mockTestId}_read_p4_q1`,
    mockTestId,
    section: 'reading',
    part: 'part4',
    orderIndex: order++,
    questionType: 'reading_long_heading',
    questionInstructions:
      'Read the passage carefully and match the most appropriate heading to each of the seven paragraphs. Each heading may be used only once, and one heading will remain unused.',
    questionContent: {
      prompt: seed.readingPart4.passageTitle,
      passageTitle: seed.readingPart4.passageTitle,
      paragraphs: seed.readingPart4.paragraphs.map((p) => ({ id: p.id, label: p.label, text: p.text })),
      headings: seed.readingPart4.headings,
    },
    correctAnswer: seed.readingPart4.correctMapping,
    explanation: seed.readingPart4.explanation,
    solutionDetails: {
      headingAnalyses,
      unusedHeading: {
        id: extraHeading.id,
        text: extraHeading.text,
        reason: seed.readingPart4.unusedHeadingReason,
      },
    },
    topic: 'Long Text Comprehension & Main Idea Matching',
    difficulty: 'hard',
  });

  // Writing Part 1: 5 Word-Level Text Message Prompts
  items.push({
    questionId: `${mockTestId}_write_p1_q1`,
    mockTestId,
    section: 'writing',
    part: 'part1',
    orderIndex: order++,
    questionType: 'writing_part1_short',
    questionInstructions:
      'You are replying to short messages in an online group. Answer each message with a single word or short phrase (1–5 words). Do not write extended sentences; clear communication is the goal.',
    questionContent: {
      prompt: seed.writing.part1Context,
      subPrompts: seed.writing.part1Prompts.map((p) => ({
        id: p.id,
        label: p.sender,
        prompt: p.prompt,
      })),
    },
    correctAnswer: seed.writing.part1Prompts.map((p) => p.acceptedAnswers[0]),
    acceptedAnswers: seed.writing.part1Prompts.map((p) => p.acceptedAnswers),
    explanation: 'Compare your replies with the acceptable example word-level answers in the Writing Solutions view.',
    topic: 'Word-Level Communication',
    difficulty: 'easy',
  });

  // Writing Part 2: Short Text Writing (20-30 words)
  items.push({
    questionId: `${mockTestId}_write_p2_q1`,
    mockTestId,
    section: 'writing',
    part: 'part2',
    orderIndex: order++,
    questionType: 'writing_part2_short_text',
    questionInstructions: 'Write a short, clear response in complete sentences. Stay strictly within 20 to 30 words.',
    questionContent: {
      prompt: seed.writing.part2Prompt,
      minWords: 20,
      maxWords: 30,
    },
    correctAnswer: 'Self-assessment via model answer',
    explanation: 'Review the model answer, vocabulary, grammar notes, and rubric self-assessment after submission.',
    topic: 'Short Text Writing',
    difficulty: 'medium',
  });

  // Writing Part 3: Three Written Responses (30-40 words each)
  items.push({
    questionId: `${mockTestId}_write_p3_q1`,
    mockTestId,
    section: 'writing',
    part: 'part3',
    orderIndex: order++,
    questionType: 'writing_part3_responses',
    questionInstructions:
      'Answer all three forum questions below. Write 30 to 40 words for each response using clear, connected sentences.',
    questionContent: {
      prompt: seed.writing.part3Context,
      subPrompts: seed.writing.part3Prompts.map((p) => ({
        id: p.id,
        label: p.label,
        prompt: p.prompt,
        minWords: 30,
        maxWords: 40,
      })),
    },
    correctAnswer: 'Self-assessment via model answers',
    explanation: 'Review the model answers, useful expressions, grammar structures, and rubric self-assessment after submission.',
    topic: 'Connected Forum Responses',
    difficulty: 'medium',
  });

  // Writing Part 4: Informal Email (40-50 words) & Formal Email (120-150 words)
  items.push({
    questionId: `${mockTestId}_write_p4_q1`,
    mockTestId,
    section: 'writing',
    part: 'part4',
    orderIndex: order++,
    questionType: 'writing_part4_emails',
    questionInstructions:
      'Read the shared change situation below and write two emails demonstrating clearly different levels of formality (register). Respect both word limits.',
    questionContent: {
      prompt: seed.writing.part4Context,
      subPrompts: [
        {
          id: 'email1',
          label: 'Email 1: Informal Email (to a friend or close family member)',
          prompt: seed.writing.part4Email1Prompt,
          minWords: 40,
          maxWords: 50,
          register: 'informal',
        },
        {
          id: 'email2',
          label: 'Email 2: Formal Email (to an organisation or official)',
          prompt: seed.writing.part4Email2Prompt,
          minWords: 120,
          maxWords: 150,
          register: 'formal',
        },
      ],
    },
    correctAnswer: 'Self-assessment via model emails',
    explanation: 'Review both model emails for tone/register contrast, expressions, grammar structures, and rubric self-assessment.',
    topic: 'Informal & Formal Correspondence',
    difficulty: 'hard',
  });

  return {
    meta: {
      ...seed.meta,
      totalQuestionsCount: items.length,
    },
    questions: items,
    writingSolutions: seed.writingSolutions,
  };
}

/**
 * Strips all answer keys, explanations, and solution details for active examination delivery.
 */
export function extractPublicQuestions(questions: QuestionBankItem[]): PublicQuestionItem[] {
  return questions.map((q) => ({
    questionId: q.questionId,
    mockTestId: q.mockTestId,
    section: q.section,
    part: q.part,
    orderIndex: q.orderIndex,
    questionType: q.questionType,
    questionInstructions: q.questionInstructions,
    questionContent: q.questionContent,
    answerOptions: q.answerOptions,
    topic: q.topic,
    difficulty: q.difficulty,
  }));
}
