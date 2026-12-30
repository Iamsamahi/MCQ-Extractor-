import type {
  McqType,
  NumberedQuestionEntry,
  PaperSettings,
  QuestionBlock,
} from '../types';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const ROMAN_NUMERALS = ['i', 'ii', 'iii', 'iv', 'v'];

export function toBengaliNumber(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

export function getRomanLabel(index: number): string {
  return ROMAN_NUMERALS[index] ?? String(index + 1);
}

export function countTotalQuestions(blocks: QuestionBlock[]): number {
  return blocks.reduce(
    (sum, block) => sum + (block.type === 'stimulus' ? block.questions.length : 1),
    0
  );
}

export function countByType(blocks: QuestionBlock[]): Record<McqType, number> {
  const counts: Record<McqType, number> = {
    simple: 0,
    multiple: 0,
    stimulus: 0,
  };
  for (const block of blocks) {
    if (block.type === 'stimulus') {
      counts.stimulus += block.questions.length;
    } else {
      counts[block.type] += 1;
    }
  }
  return counts;
}

export function countStimulusSets(blocks: QuestionBlock[]): number {
  return blocks.filter((b) => b.type === 'stimulus').length;
}

export function computeBlockStartNumbers(blocks: QuestionBlock[]): number[] {
  const starts: number[] = [];
  let cursor = 1;
  for (const block of blocks) {
    starts.push(cursor);
    cursor += block.type === 'stimulus' ? block.questions.length : 1;
  }
  return starts;
}

export function buildAnswerKey(blocks: QuestionBlock[]): NumberedQuestionEntry[] {
  const entries: NumberedQuestionEntry[] = [];
  let cursor = 1;
  for (const block of blocks) {
    if (block.type === 'stimulus') {
      for (const q of block.questions) {
        entries.push({
          number: cursor++,
          blockId: block.id,
          subQuestionId: q.id,
          type: 'stimulus',
          correct: q.correct,
          explanation: q.explanation,
          sourcePage: q.sourcePage ?? block.sourcePage,
          sourceQuestionNo: q.sourceQuestionNo ?? block.sourceQuestionNo,
          topic: q.topic ?? block.topic,
        });
      }
    } else {
      entries.push({
        number: cursor++,
        blockId: block.id,
        type: block.type,
        correct: block.correct,
        explanation: block.explanation,
        sourcePage: block.sourcePage,
        sourceQuestionNo: block.sourceQuestionNo,
        topic: block.topic,
      });
    }
  }
  return entries;
}

export function shuffleBlocks<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function formatStimulusHeader(startNum: number, count: number): string {
  if (count <= 1) {
    return `নিচের উদ্দীপকটি পড়ে ${toBengaliNumber(startNum)} নং প্রশ্নের উত্তর দাও:`;
  }
  const nums = Array.from({ length: count }, (_, idx) => toBengaliNumber(startNum + idx));
  if (nums.length === 2) {
    return `নিচের উদ্দীপকটি পড়ে ${nums[0]} ও ${nums[1]} নং প্রশ্নের উত্তর দাও:`;
  }
  const last = nums.pop();
  return `নিচের উদ্দীপকটি পড়ে ${nums.join(', ')} ও ${last} নং প্রশ্নের উত্তর দাও:`;
}

export function collectAllStems(blocks: QuestionBlock[]): string[] {
  const stems: string[] = [];
  for (const block of blocks) {
    if (block.type === 'simple') {
      stems.push(block.stem);
    } else if (block.type === 'multiple') {
      stems.push(`${block.stem} ${block.statements.join(' ')}`);
    } else {
      stems.push(block.stimulus);
      for (const q of block.questions) {
        stems.push(
          q.statements?.length ? `${q.stem} ${q.statements.join(' ')}` : q.stem
        );
      }
    }
  }
  return stems;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatSourceRef(
  sourcePage?: string,
  sourceQuestionNo?: string
): string {
  const cleanPage = (sourcePage ?? '')
    .replace(/^(পৃষ্ঠা|পৃ\.|পৃ|page|p\.)\s*/i, '')
    .trim();
  const cleanQ = (sourceQuestionNo ?? '')
    .replace(/^(প্রশ্ন|প্র\.|নং|q\.?|#)\s*/i, '')
    .trim();

  if (cleanPage && cleanQ) {
    return `${cleanPage}/${cleanQ}`;
  }
  if (cleanPage) {
    return `পৃ. ${cleanPage}`;
  }
  if (cleanQ) {
    return `প্রশ্ন ${cleanQ}`;
  }
  return '';
}

export function defaultPaperSettings(): PaperSettings {
  return {
    title: 'বহুনির্বাচনি অভীক্ষা',
    institution: '',
    subject: '',
    classLevel: '',
    duration: '৩০ মিনিট',
    fullMarks: '',
    columns: 2,
    includeAnswerKey: true,
    includeExplanations: false,
    includeSourcePage: true,
    shuffleOnExport: false,
    showInstructions: true,
    instructionText:
      'দ্রষ্টব্য: প্রতিটি প্রশ্নের মান ১। সঠিক উত্তরটি বেছে নিয়ে উত্তরপত্রে বৃত্ত ভরাট করো। কোনো প্রশ্নের পুনরাবৃত্তি নেই।',
  };
}
