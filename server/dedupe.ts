import type { QuestionBlock } from '../src/types.ts';

const STOP_WORDS = new Set([
  'নিচের',
  'কোনটি',
  'কোন',
  'সঠিক',
  'নয়',
  'হয়',
  'হলো',
  'করে',
  'এবং',
  'অথবা',
  'তবে',
  'কী',
  'কি',
  'কে',
  'কার',
  'কোথায়',
  'কখন',
  'কত',
  'এর',
  'ও',
  'থেকে',
  'জন্য',
  'দিয়ে',
  'সাথে',
  'হিসেবে',
  'বলা',
  'যায়',
  'পারে',
  'একটি',
  'দুটি',
  'তিনটি',
  'এই',
  'সেই',
  'যে',
  'তা',
  'উপরের',
  'উদ্দীপকটি',
  'পড়ে',
  'প্রশ্নের',
  'উত্তর',
  'দাও',
  'the',
  'is',
  'are',
  'of',
  'in',
  'to',
  'and',
  'or',
  'which',
  'what',
  'following',
]);

export function normalizeBengaliText(input: string): string {
  return input
    .normalize('NFC')
    .toLowerCase()
    .replace(/[।,;:!?'"`~()[\]{}<>|/\\=+*_@#$%^&—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(input: string): Set<string> {
  const norm = normalizeBengaliText(input);
  const tokens = norm
    .split(' ')
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
  return new Set(tokens);
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function isNearDuplicateText(
  candidate: string,
  existingTexts: string[],
  threshold = 0.72
): boolean {
  const normCandidate = normalizeBengaliText(candidate);
  if (!normCandidate) return true;

  for (const existing of existingTexts) {
    const normExisting = normalizeBengaliText(existing);
    if (!normExisting) continue;
    if (normCandidate === normExisting) return true;
    if (
      normCandidate.length > 20 &&
      normExisting.length > 20 &&
      (normCandidate.includes(normExisting) || normExisting.includes(normCandidate))
    ) {
      return true;
    }
    if (jaccardSimilarity(normCandidate, normExisting) >= threshold) {
      return true;
    }
  }
  return false;
}

function blockSignatures(block: QuestionBlock): string[] {
  if (block.type === 'simple') {
    return [block.stem];
  }
  if (block.type === 'multiple') {
    return [`${block.stem} ${block.statements.join(' ')}`];
  }
  return [
    block.stimulus,
    ...block.questions.map((q) =>
      q.statements?.length ? `${q.stem} ${q.statements.join(' ')}` : q.stem
    ),
  ];
}

export interface DedupeResult {
  uniqueBlocks: QuestionBlock[];
  duplicatesRemoved: number;
  seenSignatures: string[];
}

export function deduplicateBlocks(
  candidates: QuestionBlock[],
  initialExcludedTexts: string[] = []
): DedupeResult {
  const seenSignatures: string[] = [...initialExcludedTexts];
  const uniqueBlocks: QuestionBlock[] = [];
  let duplicatesRemoved = 0;

  for (const block of candidates) {
    if (block.type === 'stimulus') {
      if (isNearDuplicateText(block.stimulus, seenSignatures, 0.68)) {
        duplicatesRemoved += block.questions.length;
        continue;
      }
      const uniqueSubQuestions = [];
      for (const q of block.questions) {
        const qText = q.statements?.length
          ? `${q.stem} ${q.statements.join(' ')}`
          : q.stem;
        if (isNearDuplicateText(qText, seenSignatures, 0.72)) {
          duplicatesRemoved += 1;
          continue;
        }
        seenSignatures.push(qText);
        uniqueSubQuestions.push(q);
      }
      if (uniqueSubQuestions.length > 0) {
        seenSignatures.push(block.stimulus);
        uniqueBlocks.push({
          ...block,
          questions: uniqueSubQuestions,
        });
      }
    } else {
      const sigs = blockSignatures(block);
      const isDup = sigs.some((sig) =>
        isNearDuplicateText(sig, seenSignatures, block.type === 'multiple' ? 0.68 : 0.72)
      );
      if (isDup) {
        duplicatesRemoved += 1;
        continue;
      }
      seenSignatures.push(...sigs);
      uniqueBlocks.push(block);
    }
  }

  return {
    uniqueBlocks,
    duplicatesRemoved,
    seenSignatures,
  };
}
