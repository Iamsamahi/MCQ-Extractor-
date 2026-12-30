export type McqType = 'simple' | 'multiple' | 'stimulus';

export type SelectionMode = McqType | 'mixed';

export type ExtractionStrategy = 'auto' | 'extract_first' | 'generate_from_text';

export type OptionKey = 'ক' | 'খ' | 'গ' | 'ঘ';

export const OPTION_KEYS: OptionKey[] = ['ক', 'খ', 'গ', 'ঘ'];

export const MCQ_TYPE_LABELS: Record<McqType, string> = {
  simple: 'সাধারণ বহুনির্বাচনি',
  multiple: 'বহুপদী বহুনির্বাচনি',
  stimulus: 'অভিন্ন তথ্যভিত্তিক বহুনির্বাচনি প্রশ্ন',
};

export const MCQ_TYPE_SHORT_LABELS: Record<McqType, string> = {
  simple: 'সাধারণ',
  multiple: 'বহুপদী',
  stimulus: 'অভিন্ন তথ্যভিত্তিক',
};

export const SELECTION_MODE_LABELS: Record<SelectionMode, string> = {
  simple: 'সাধারণ বহুনির্বাচনি',
  multiple: 'বহুপদী বহুনির্বাচনি',
  stimulus: 'অভিন্ন তথ্যভিত্তিক বহুনির্বাচনি প্রশ্ন',
  mixed: 'মিশ্র সেট (সব ধরন মিলিয়ে)',
};

export interface McqOptions {
  ক: string;
  খ: string;
  গ: string;
  ঘ: string;
}

export interface SimpleQuestionBlock {
  id: string;
  type: 'simple';
  stem: string;
  options: McqOptions;
  correct: OptionKey;
  explanation?: string;
  sourcePage?: string;
  sourceQuestionNo?: string;
  topic?: string;
  difficulty?: string;
}

export interface MultipleQuestionBlock {
  id: string;
  type: 'multiple';
  stem: string;
  statements: [string, string, string];
  closingPrompt: string;
  options: McqOptions;
  correct: OptionKey;
  explanation?: string;
  sourcePage?: string;
  sourceQuestionNo?: string;
  topic?: string;
  difficulty?: string;
}

export interface StimulusSubQuestion {
  id: string;
  stem: string;
  statements?: string[];
  closingPrompt?: string;
  options: McqOptions;
  correct: OptionKey;
  explanation?: string;
  sourcePage?: string;
  sourceQuestionNo?: string;
  topic?: string;
}

export interface StimulusQuestionBlock {
  id: string;
  type: 'stimulus';
  stimulus: string;
  questions: StimulusSubQuestion[];
  sourcePage?: string;
  sourceQuestionNo?: string;
  topic?: string;
  difficulty?: string;
}

export type QuestionBlock =
  | SimpleQuestionBlock
  | MultipleQuestionBlock
  | StimulusQuestionBlock;

export interface ExtractionRequestCounts {
  simple: number;
  multiple: number;
  stimulusSets: number;
  questionsPerStimulus: number;
}

export interface CurriculumProfile {
  subject: string;
  level: string;
  chapterOrTopic: string;
  language: string;
  difficultySummary: string;
  detectedStyle: string;
}

export interface ExtractionMeta {
  requestedTotal: number;
  returnedTotal: number;
  duplicatesRemoved: number;
  topUpRounds: number;
  warning?: string;
  curriculum?: CurriculumProfile;
  sourceFileName: string;
  extractedAt: string;
}

export interface ExtractionResponse {
  blocks: QuestionBlock[];
  meta: ExtractionMeta;
}

export interface PaperSettings {
  title: string;
  institution: string;
  subject: string;
  classLevel: string;
  duration: string;
  fullMarks: string;
  columns: 1 | 2;
  includeAnswerKey: boolean;
  includeExplanations: boolean;
  includeSourcePage: boolean;
  shuffleOnExport: boolean;
  showInstructions: boolean;
  instructionText: string;
}

export interface SavedPaperRecord {
  id: string;
  name: string;
  sourceFileName: string;
  savedAt: string;
  settings: PaperSettings;
  blocks: QuestionBlock[];
  curriculum?: CurriculumProfile;
}

export interface NumberedQuestionEntry {
  number: number;
  blockId: string;
  subQuestionId?: string;
  type: McqType;
  correct: OptionKey;
  explanation?: string;
  sourcePage?: string;
  sourceQuestionNo?: string;
  topic?: string;
}
