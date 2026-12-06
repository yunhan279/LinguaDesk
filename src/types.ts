export type DifficultyLevel = 'B1' | 'B2' | 'C1';

export interface Article {
  id: string;
  title: string;
  subtitle: string;
  source: string;
  author: string;
  license: string;
  publishDate: string;
  tags: string[];
  /** 段落之间用空行分隔 */
  content: string;
}

export interface DictSense {
  pos: string;
  zh: string;
}

export interface DictEntry {
  word: string;
  phonetic: string;
  senses: DictSense[];
  level: DifficultyLevel | 'A2';
  /** 中文记忆提示 */
  hint?: string;
}

export interface VocabItem {
  id: string;
  word: string;
  phonetic: string;
  pos: string;
  zh: string;
  articleId: string;
  articleTitle: string;
  contextSentence: string;
  mastery: 0 | 1 | 2 | 3;
  addedAt: number;
  srs: SrsState;
}

export interface SrsState {
  due: number;
  interval: number;
  ease: number;
  reviews: number;
  correct: number;
  lapses: number;
}

export interface ReadingState {
  articleId: string;
  progress: number;
  finished: boolean;
  lastReadAt: number;
  seconds: number;
}

export interface DayLog {
  seconds: number;
  words: number;
  articles: number;
}

export interface AiConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface Settings {
  fontSize: number;
  lineHeight: number;
  theme: 'paper' | 'sepia' | 'dark';
  showDifficultyHints: boolean;
  ai: AiConfig;
}

export interface AppState {
  version: number;
  vocab: VocabItem[];
  reading: Record<string, ReadingState>;
  days: Record<string, DayLog>;
  settings: Settings;
}

export interface DifficultyReport {
  level: DifficultyLevel;
  label: string;
  score: number;
  wordCount: number;
  avgSentenceLength: number;
  longWordRatio: number;
  clauseDensity: number;
  reasons: string[];
}

export interface ContextExplanation {
  word: string;
  lemma: string;
  role: string;
  sense: string;
  collocation: string;
  note: string;
  source: 'local' | 'llm';
}

export interface SentenceClause {
  text: string;
  type: string;
  note: string;
}

export interface SentenceAnalysis {
  sentence: string;
  mainClause: string;
  clauses: SentenceClause[];
  connectors: { word: string; type: string; zh: string }[];
  tip: string;
}
