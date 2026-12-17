export type SectionKey = 'core' | 'reading' | 'writing';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type VocabFormat =
  | 'word_matching'
  | 'definition'
  | 'contextual_usage'
  | 'word_pair'
  | 'collocation';

export type QuestionType =
  | 'grammar_mcq'
  | 'vocabulary_mcq'
  | 'reading_sentence_mcq'
  | 'reading_cohesion_order'
  | 'reading_opinion_match'
  | 'reading_long_heading'
  | 'writing_part1_short'
  | 'writing_part2_short_text'
  | 'writing_part3_responses'
  | 'writing_part4_emails';

export interface QuestionCohesionSolution {
  fixedFirstSentence: string;
  orderedSentences: string[];
  cohesionNotes: string;
  adjacentLinks?: string[];
}

export interface QuestionOpinionRationale {
  statementId: string;
  statementText: string;
  correctProfile: 'A' | 'B' | 'C' | 'D';
  profileName: string;
  supportingQuote: string;
  explanation: string;
  paraphraseNote?: string;
}

export interface QuestionHeadingAnalysis {
  paragraphId: string;
  label: string;
  centralIdea: string;
  correctHeadingId: string;
  correctHeadingText: string;
  reason: string;
  competingHeadingsNote?: string;
}

export interface QuestionSolutionDetails {
  supportingEvidence?: string;
  distractorNotes?: string;
  cohesionSolution?: QuestionCohesionSolution;
  opinionRationales?: QuestionOpinionRationale[];
  headingAnalyses?: QuestionHeadingAnalysis[];
  unusedHeading?: { id: string; text: string; reason: string };
}

export interface QuestionBankItem {
  questionId: string;
  mockTestId: string;
  section: SectionKey;
  part: string; // 'part1' | 'part2' | 'part3' | 'part4'
  orderIndex: number;
  questionType: QuestionType;
  questionInstructions: string;
  questionContent: {
    prompt: string;
    contextText?: string;
    // Reading Part 2 (Text Cohesion)
    fixedFirstSentence?: string;
    sentences?: { id: string; text: string }[];
    // Reading Part 3 (Opinion Matching)
    profiles?: { id: string; name: string; role: string; text: string }[];
    statements?: { id: string; text: string }[];
    // Reading Part 4 (Long Text)
    passageTitle?: string;
    paragraphs?: { id: string; label: string; text: string }[];
    headings?: { id: string; text: string }[];
    // Writing Part 1 / 3 / 4 sub-prompts
    subPrompts?: {
      id: string;
      label: string;
      prompt: string;
      minWords?: number;
      maxWords?: number;
      register?: 'informal' | 'formal';
    }[];
    minWords?: number;
    maxWords?: number;
    vocabFormat?: VocabFormat;
  };
  answerOptions?: { id: string; text: string }[];
  correctAnswer: string | Record<string, string> | string[];
  acceptedAnswers?: string[][];
  explanation: string;
  solutionDetails?: QuestionSolutionDetails;
  topic: string;
  difficulty: DifficultyLevel;
}

export type PublicQuestionItem = Omit<
  QuestionBankItem,
  'correctAnswer' | 'acceptedAnswers' | 'explanation' | 'solutionDetails'
>;

export interface WritingPart1SolutionItem {
  id: string;
  sender: string;
  prompt: string;
  acceptableExamples: string[];
  explanation: string;
}

export interface WritingTaskSolution {
  taskId: string;
  part: 'part1' | 'part2' | 'part3' | 'part4';
  partLabel: string;
  title: string;
  contextText?: string;
  prompt: string;
  requiredWordRange: string;
  minWords?: number;
  maxWords?: number;
  part1Items?: WritingPart1SolutionItem[];
  modelResponse?: string;
  whyAppropriate: string;
  vocabularyAndExpressions: string[];
  grammarStructures: string[];
  toneAndRegister: string;
  selfAssessmentCriteria: string[];
}

export interface MockTestMeta {
  mockTestId: string;
  title: string;
  description: string;
  focusArea: string;
  difficultyFocus: string;
  syllabusVersion: string;
  coreDuration: number; // 25 mins
  readingDuration: number; // 35 mins
  writingDuration: number; // 50 mins
  totalQuestionsCount: number;
}

export interface MockPaperBundle {
  meta: MockTestMeta;
  questions: QuestionBankItem[];
  writingSolutions: WritingTaskSolution[];
}

export interface SubmittedAnswers {
  mcq: Record<string, string>;
  cohesion: Record<string, string[]>;
  opinionMatch: Record<string, Record<string, string>>;
  headingMatch: Record<string, Record<string, string>>;
  writingPart1: Record<string, string>;
  writingPart2: string;
  writingPart3: Record<string, string>;
  writingPart4: {
    email1: string;
    email2: string;
  };
  flagged: string[];
}

export type ItemStatus = 'correct' | 'incorrect' | 'unanswered' | 'partial';

export interface ObjectiveItemResult {
  questionId: string;
  orderIndex: number;
  section: SectionKey;
  part: string;
  topic: string;
  promptSummary: string;
  submittedAnswer: unknown;
  correctAnswer: unknown;
  status: ItemStatus;
  isCorrect: boolean;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  marksAwarded: number;
  maxMarks: number;
  explanation: string;
  solutionDetails?: QuestionSolutionDetails;
}

export interface TopicBreakdownItem {
  topic: string;
  section: SectionKey;
  part: string;
  correct: number;
  total: number;
  accuracyPercent: number;
}

export interface ObjectiveScoreSummary {
  totalObjectiveItems: number;
  attemptedObjectiveItems: number;
  correctObjectiveItems: number;
  incorrectObjectiveItems: number;
  unansweredObjectiveItems: number;
  objectiveAccuracyPercent: number;
  coreGrammarScore: number;
  coreGrammarMax: number;
  coreVocabScore: number;
  coreVocabMax: number;
  coreTotalScore: number;
  coreTotalMax: number;
  readingPart1Score: number;
  readingPart1Max: number;
  readingPart2Score: number;
  readingPart2Max: number;
  readingPart3Score: number;
  readingPart3Max: number;
  readingPart4Score: number;
  readingPart4Max: number;
  readingTotalScore: number;
  readingTotalMax: number;
  writingPart1Attempted: number;
  writingPart1Total: number;
  topicBreakdown: TopicBreakdownItem[];
}

export interface AttemptPresentationOrder {
  seed: string;
  mcqOptionOrder: Record<string, string[]>;
  cohesionSentenceOrder: Record<string, string[]>;
  headingOrder: Record<string, string[]>;
}

export interface SectionTimingRecord {
  startedAt: number | null;
  completedAt: number | null;
  expiredAt: number | null;
  timeSpentMs: number;
  availableRemainingMs: number;
  completionType: 'manual' | 'expired' | 'submitted' | null;
}

export type RubricLevel = 1 | 2 | 3 | 4;

export interface WritingRubricEntry {
  comparedWithModel: boolean;
  ratings: Record<string, RubricLevel>;
}

export type AttemptStatus = 'in_progress' | 'submitted' | 'expired_submitted';

export interface LocalAttemptState {
  attemptId: string;
  mockTestId: string;
  mockTestTitle: string;
  status: AttemptStatus;
  currentSection: SectionKey | 'completed';
  lockedSections: SectionKey[];
  startTime: number;
  submissionTime: number | null;
  totalExpiryTime: number;
  sectionExpiryTimes: Partial<Record<SectionKey, number>>;
  sectionTimings: Record<SectionKey, SectionTimingRecord>;
  presentationOrder: AttemptPresentationOrder;
  answers: SubmittedAnswers;
  objectiveResults: ObjectiveItemResult[];
  objectiveSummary: ObjectiveScoreSummary | null;
  selfAssessmentChecks: Record<string, boolean[]>;
  writingRubric: Record<string, WritingRubricEntry>;
}
