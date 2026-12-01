import speakingJson from './speaking.json';
import writingTask1Json from './writingTask1.json';
import writingTask2Json from './writingTask2.json';
import grammarJson from './grammar.json';
import vocabJson from './vocab.json';
import readingJson from './reading.json';
import listeningJson from './listening.json';
import type {
  GrammarTopic,
  ListeningItem,
  ReadingPassage,
  SpeakingTopic,
  VocabTopic,
  WritingTask1Topic,
  WritingTask2Topic,
} from '../types';

export const speakingTopics = speakingJson as SpeakingTopic[];
export const writingTask1Topics = writingTask1Json as WritingTask1Topic[];
export const writingTask2Topics = writingTask2Json as WritingTask2Topic[];
export const grammarTopics = grammarJson as GrammarTopic[];
export const vocabTopics = vocabJson as VocabTopic[];
export const readingPassages = readingJson as ReadingPassage[];
export const listeningItems = listeningJson as ListeningItem[];

export const writingGenres = [
  'All',
  'Advantage - Disadvantage',
  'Opinion',
  'Discussion',
  'Problem - Solution / Cause - Effect',
] as const;

export const readingQuestionTypes = [
  'Understand vocabulary from context',
  'Recognize referents',
  'Simplify meanings of sentences',
  'Insert sentences into the passage',
  'Find factual information',
  'Understand negative facts',
  'Make inferences from stated facts',
  'Infer rhetorical purpose',
] as const;
