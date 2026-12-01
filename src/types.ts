export type NavTab =
  | 'overview'
  | 'speaking'
  | 'writing'
  | 'reading'
  | 'listening'
  | 'grammar-vocab'
  | 'progress';

export type TargetLevel = 'B1' | 'B2';

export interface SamplePair {
  b1: string;
  b2: string;
}

export interface SpeakingTopic {
  id: string;
  code: string;
  category: 'core' | 'recent';
  title: string;
  titleVi: string;
  part1: {
    topics: Array<{
      topicName: string;
      questions: string[];
    }>;
    samples: SamplePair[];
  };
  part2: {
    situation: string;
    options: string[];
    samples: SamplePair;
  };
  part3: {
    topicStatement: string;
    mindmapIdeas: string[];
    followUpQuestions: string[];
    samples: SamplePair;
    followUpSamples: SamplePair[];
  };
  vocabulary: Array<{
    term: string;
    level: string;
    meaningVi: string;
  }>;
}

export interface WritingTask1Topic {
  id: string;
  code: string;
  style: string;
  title: string;
  titleVi: string;
  prompt: string;
  requirementVi: string;
  outlineVi: string[];
  samples: SamplePair;
  vocabulary: Array<{
    word: string;
    level: string;
    meaningVi: string;
  }>;
}

export interface WritingTask2Topic {
  id: number;
  title: string;
  titleVi: string;
  genre: string;
  prompt: string;
  requirementVi: string;
  outlineVi: string[];
  replacementPhrases: string[];
  samples: SamplePair;
  vocabulary: Array<{
    word: string;
    level: string;
    meaningVi: string;
  }>;
}

export interface GrammarTopic {
  id: string;
  order: number;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  formulas: Array<{
    label: string;
    structure: string;
    example: string;
  }>;
  usagesVi: string[];
  signalWords: string[];
  vstepSpeakingApp: {
    tipVi: string;
    b1Example: string;
    b2Example: string;
  };
  vstepWritingApp: {
    tipVi: string;
    b1Example: string;
    b2Example: string;
  };
  exercises: Array<{
    id: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanationVi: string;
  }>;
}

export interface VocabTopic {
  id: string;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  levelTable: Array<{
    conceptVi: string;
    b1: { word: string; phonetic?: string; example: string };
    b2: { word: string; phonetic?: string; example: string };
  }>;
  collocations: Array<{
    phrase: string;
    level: string;
    meaningVi: string;
    example: string;
  }>;
  exercises: {
    findWord: Array<{
      id: string;
      clueVi: string;
      sentenceWithBlank: string;
      options: string[];
      correctIndex: number;
      explanationVi: string;
    }>;
    matchWord: Array<{
      id: string;
      term: string;
      meaningVi: string;
    }>;
    matchSentence: Array<{
      id: string;
      firstHalf: string;
      secondHalf: string;
      explanationVi: string;
    }>;
  };
}

export interface ReadingQuestion {
  id: string;
  number: number;
  questionType: string;
  questionText: string;
  highlightedExcerpt?: string;
  options: string[];
  correctIndex: number;
  evidenceQuote: string;
  explanationVi: string;
}

export interface ReadingPassage {
  id: string;
  passageNumber: number;
  title: string;
  topicTag: string;
  difficultyLabel: string;
  targetBand: string;
  paragraphs: Array<{ label: string; text: string }>;
  questions: ReadingQuestion[];
}

export interface ListeningQuestion {
  id: string;
  number: number;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface ListeningItem {
  id: string;
  part: 1 | 2 | 3;
  title: string;
  contextVi: string;
  mode: 'single' | 'dialogue';
  voiceName?: string;
  narratorStyle?: string;
  scriptText?: string;
  dialogueLines?: Array<{
    speaker: string;
    style: string;
    text: string;
  }>;
  transcriptDisplay: string;
  questions: ListeningQuestion[];
}

export interface SpeakingEvaluationResult {
  transcript: string;
  overallScore: number;
  cefrLevel: string;
  criteria: {
    fluencyCoherence: { score: number; comment: string };
    lexicalResource: { score: number; comment: string };
    grammaticalRange: { score: number; comment: string };
    pronunciationAccuracy: { score: number; comment: string };
  };
  strengths: string[];
  improvements: string[];
  upgradedVersion: SamplePair;
}

export interface WritingEvaluationResult {
  wordCount: number;
  wordCountCheck: string;
  overallScore: number;
  cefrLevel: string;
  criteria: {
    taskFulfillment: { score: number; comment: string };
    organization: { score: number; comment: string };
    vocabulary: { score: number; comment: string };
    grammar: { score: number; comment: string };
  };
  overallFeedback: string;
  grammarCorrections: Array<{
    original: string;
    corrected: string;
    explanation: string;
  }>;
  vocabularyUpgrades: Array<{
    basic: string;
    upgradedB2: string;
    meaning: string;
  }>;
}

export interface SpeakingAttempt {
  id: string;
  topicId: string;
  topicTitle: string;
  partLabel: string;
  score: number;
  cefrLevel: string;
  criteria: {
    fluency: number;
    lexical: number;
    grammar: number;
    pronunciation: number;
  };
  transcript: string;
  timestamp: string;
}

export interface WritingAttempt {
  id: string;
  taskType: 'task1' | 'task2';
  topicId: string;
  topicTitle: string;
  wordCount: number;
  score: number;
  cefrLevel: string;
  criteria: {
    taskFulfillment: number;
    organization: number;
    vocabulary: number;
    grammar: number;
  };
  timestamp: string;
}

export interface ReadingAttempt {
  id: string;
  mode: 'single' | 'full';
  label: string;
  correctCount: number;
  totalQuestions: number;
  vstepScore: number;
  cefrLevel: string;
  byQuestionType: Record<string, { correct: number; total: number }>;
  timestamp: string;
}

export interface ListeningAttempt {
  id: string;
  mode: 'part' | 'full';
  label: string;
  correctCount: number;
  totalQuestions: number;
  vstepScore: number;
  cefrLevel: string;
  timestamp: string;
}

export interface ExerciseRecord {
  score: number;
  total: number;
  lastPracticed: string;
}

export interface UserProgress {
  speakingAttempts: SpeakingAttempt[];
  writingAttempts: WritingAttempt[];
  readingAttempts: ReadingAttempt[];
  listeningAttempts: ListeningAttempt[];
  completedGrammarIds: Record<string, ExerciseRecord>;
  completedVocabIds: Record<string, ExerciseRecord>;
  studiedSpeakingTopicIds: string[];
  studiedWritingTopicIds: string[];
}

export interface ProgressMetrics {
  speakingAvg: number | null;
  writingAvg: number | null;
  readingBestOrLatest: number | null;
  listeningBestOrLatest: number | null;
  estimatedOverallBand: number | null;
  estimatedCefr: string | null;
  grammarCompletedCount: number;
  vocabCompletedCount: number;
  readingTypeMastery: Record<string, { correct: number; total: number; pct: number }>;
}
