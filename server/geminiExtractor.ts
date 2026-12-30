import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
import type {
  CurriculumProfile,
  ExtractionRequestCounts,
  ExtractionResponse,
  ExtractionStrategy,
  McqOptions,
  McqType,
  OptionKey,
  QuestionBlock,
  StimulusSubQuestion,
} from '../src/types.ts';
import { deduplicateBlocks } from './dedupe.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const VALID_OPTION_KEYS: OptionKey[] = ['ক', 'খ', 'গ', 'ঘ'];

function normalizeOptionKey(raw: unknown): OptionKey {
  const s = String(raw ?? '').trim();
  if (VALID_OPTION_KEYS.includes(s as OptionKey)) return s as OptionKey;
  if (/^[aA1]/.test(s)) return 'ক';
  if (/^[bB2]/.test(s)) return 'খ';
  if (/^[cC3]/.test(s)) return 'গ';
  if (/^[dD4]/.test(s)) return 'ঘ';
  return 'ক';
}

function normalizeOptions(raw: Record<string, unknown> | undefined): McqOptions {
  return {
    ক: String(raw?.['ক'] ?? raw?.['a'] ?? raw?.['A'] ?? '').trim(),
    খ: String(raw?.['খ'] ?? raw?.['b'] ?? raw?.['B'] ?? '').trim(),
    গ: String(raw?.['গ'] ?? raw?.['c'] ?? raw?.['C'] ?? '').trim(),
    ঘ: String(raw?.['ঘ'] ?? raw?.['d'] ?? raw?.['D'] ?? '').trim(),
  };
}

function hasCompleteOptions(opts: McqOptions): boolean {
  return Boolean(opts.ক && opts.খ && opts.গ && opts.ঘ);
}

function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(5).toString('hex')}`;
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    curriculum: {
      type: 'object',
      properties: {
        subject: { type: 'string' },
        level: { type: 'string' },
        chapterOrTopic: { type: 'string' },
        language: { type: 'string' },
        difficultySummary: { type: 'string' },
        detectedStyle: { type: 'string' },
      },
      required: [
        'subject',
        'level',
        'chapterOrTopic',
        'language',
        'difficultySummary',
        'detectedStyle',
      ],
    },
    simpleQuestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stem: { type: 'string' },
          options: {
            type: 'object',
            properties: {
              ক: { type: 'string' },
              খ: { type: 'string' },
              গ: { type: 'string' },
              ঘ: { type: 'string' },
            },
            required: ['ক', 'খ', 'গ', 'ঘ'],
          },
          correct: { type: 'string', enum: ['ক', 'খ', 'গ', 'ঘ'] },
          explanation: { type: 'string' },
          sourcePage: {
            type: 'string',
            description:
              'The printed page number (পৃষ্ঠা নম্বর) visible at the TOP of the PDF page where this question comes from (digits only, e.g. "১২" or "45").',
          },
          sourceQuestionNo: {
            type: 'string',
            description:
              'The original question number (প্রশ্ন নম্বর) shown in the PDF for this MCQ (e.g. "৫" or "12"). If generated from textbook prose without a printed MCQ number, leave empty "".',
          },
          topic: { type: 'string' },
          difficulty: { type: 'string' },
        },
        required: ['stem', 'options', 'correct', 'sourcePage'],
      },
    },
    multipleQuestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stem: { type: 'string' },
          statements: {
            type: 'array',
            items: { type: 'string' },
          },
          closingPrompt: { type: 'string' },
          options: {
            type: 'object',
            properties: {
              ক: { type: 'string' },
              খ: { type: 'string' },
              গ: { type: 'string' },
              ঘ: { type: 'string' },
            },
            required: ['ক', 'খ', 'গ', 'ঘ'],
          },
          correct: { type: 'string', enum: ['ক', 'খ', 'গ', 'ঘ'] },
          explanation: { type: 'string' },
          sourcePage: {
            type: 'string',
            description:
              'The printed page number (পৃষ্ঠা নম্বর) visible at the TOP of the PDF page where this question comes from (digits only, e.g. "১২" or "45").',
          },
          sourceQuestionNo: {
            type: 'string',
            description:
              'The original question number (প্রশ্ন নম্বর) shown in the PDF for this MCQ (e.g. "৮" or "19"). If generated from textbook prose without a printed MCQ number, leave empty "".',
          },
          topic: { type: 'string' },
          difficulty: { type: 'string' },
        },
        required: ['stem', 'statements', 'options', 'correct', 'sourcePage'],
      },
    },
    stimulusSets: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stimulus: { type: 'string' },
          sourcePage: {
            type: 'string',
            description:
              'The printed page number (পৃষ্ঠা নম্বর) visible at the TOP of the PDF page where this stimulus appears (digits only, e.g. "১৪").',
          },
          sourceQuestionNo: {
            type: 'string',
            description:
              'The question number range for the stimulus in the PDF if pre-printed (e.g. "১২-১৩"). Otherwise "".',
          },
          topic: { type: 'string' },
          difficulty: { type: 'string' },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                stem: { type: 'string' },
                statements: {
                  type: 'array',
                  items: { type: 'string' },
                },
                closingPrompt: { type: 'string' },
                options: {
                  type: 'object',
                  properties: {
                    ক: { type: 'string' },
                    খ: { type: 'string' },
                    গ: { type: 'string' },
                    ঘ: { type: 'string' },
                  },
                  required: ['ক', 'খ', 'গ', 'ঘ'],
                },
                correct: { type: 'string', enum: ['ক', 'খ', 'গ', 'ঘ'] },
                explanation: { type: 'string' },
                sourcePage: {
                  type: 'string',
                  description:
                    'The printed page number (পৃষ্ঠা নম্বর) visible at the TOP of the PDF page for this specific sub-question (digits only, e.g. "১৪").',
                },
                sourceQuestionNo: {
                  type: 'string',
                  description:
                    'The exact original question number (প্রশ্ন নম্বর) in the PDF for this sub-question (e.g. "১২"). If generated from prose, leave "".',
                },
                topic: { type: 'string' },
              },
              required: ['stem', 'options', 'correct', 'sourcePage'],
            },
          },
        },
        required: ['stimulus', 'questions', 'sourcePage'],
      },
    },
  },
  required: ['curriculum', 'simpleQuestions', 'multipleQuestions', 'stimulusSets'],
};

const SYSTEM_INSTRUCTION = `You are a senior Bangladeshi NCTB curriculum examiner and academic typesetter specializing in Bengali MCQ papers.
Your job is to inspect the provided PDF document carefully and return high-accuracy, strictly grounded Bengali objective questions in JSON format.

CRITICAL RULES:
1. CURRICULUM & DIFFICULTY FIDELITY:
   - Every single question, fact, terminology, formula, spelling, and distractor MUST come from and strictly match the exact curriculum, grade level, chapter scope, and cognitive difficulty of the attached PDF.
   - Do NOT invent facts outside the PDF's syllabus or change the difficulty level (e.g., if the PDF is SSC/HSC level, keep the exact SSC/HSC conceptual depth; if Class 6-8, match that exact reading level).
   - If the PDF contains pre-written MCQs (like a board question bank or guide), extract them accurately in clean Unicode Bengali (even if the PDF uses legacy Bijoy/SutonnyMJ fonts or scanned pages).

2. ZERO REPETITION:
   - Never repeat the same question, the same fact/answer pair, a paraphrased duplicate, or an excluded question listed in the prompt.
   - Spread coverage across different pages, concepts, and sub-topics of the PDF.

3. EXACT QUESTION TYPE STRUCTURES:
   - simpleQuestions (সাধারণ বহুনির্বাচনি):
     Direct single-question stem with 4 plausible, curriculum-matched options under keys ক, খ, গ, ঘ. Exactly one unambiguous correct option.
   - multipleQuestions (বহুপদী বহুনির্বাচনি):
     A lead-in stem (e.g., "কোষ বিভাজনের ক্ষেত্রে—"), EXACTLY 3 concise distinct statements in "statements" array (DO NOT include "i.", "ii.", "iii." prefixes inside the strings), closingPrompt: "নিচের কোনটি সঠিক?", and 4 combination options under ক, খ, গ, ঘ (for example: ক: "i ও ii", খ: "i ও iii", গ: "ii ও iii", ঘ: "i, ii ও iii"). Verify carefully that the "correct" key mathematically matches which statements are actually true according to the PDF!
   - stimulusSets (অভিন্ন তথ্যভিত্তিক বহুনির্বাচনি প্রশ্ন):
     A concise, realistic "stimulus" (উদ্দীপক — paragraph, case, dialogue, short data scenario, or formula context strictly grounded in the PDF), WITHOUT writing "নিচের উদ্দীপকটি পড়ে... প্রশ্নের উত্তর দাও" inside the stimulus field. Followed by the requested number of linked questions in "questions" array that logically depend on the stimulus AND the PDF curriculum. Each linked sub-question has stem, optional statements array (for বহুপদী sub-questions if appropriate; omit or leave empty for simple), optional closingPrompt, 4 options (ক, খ, গ, ঘ), and correct option key.

4. SOURCE REFERENCE (পৃষ্ঠা নম্বর/প্রশ্ন নম্বর) & VERIFICATION:
   - Look carefully at the TOP header/margin of EVERY PDF page to read the printed page number (পৃষ্ঠা নম্বর). Record that exact printed page number in "sourcePage" (just the number, e.g. "১২", "৪৫", or "12"; do NOT include the word "পৃষ্ঠা"). If no printed page number is visible at the top, check the footer or fall back to the PDF page number.
   - Whenever extracting an existing MCQ from the PDF, record its exact original question number in "sourceQuestionNo" (just the number, e.g. "৫", "১৭", or "17"; do NOT include "নং" or "."). If the question is newly authored from textbook prose without an existing MCQ number, leave "sourceQuestionNo" empty "".
   - This lets the teacher trace every MCQ back to the exact source location as "পৃষ্ঠা নম্বর/প্রশ্ন নম্বর" (e.g. ১২/৫).
   - Double-check every Bengali spelling, mathematical symbol, unit, and correct answer key.
   - Keep explanations concise (1 short Bengali sentence grounded in the PDF).`;

function parseInteractionJson(rawText: string | undefined): Record<string, unknown> {
  if (!rawText) {
    throw new Error('Empty response received from Gemini model.');
  }
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const fenced = trimmed.match(/```json\s*([\s\S]*?)\s*```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim()) as Record<string, unknown>;
    }
    const braced = trimmed.match(/\{[\s\S]*\}/);
    if (braced?.[0]) {
      return JSON.parse(braced[0]) as Record<string, unknown>;
    }
    throw new Error('Failed to parse structured JSON output from Gemini.');
  }
}

function mapRawResponseToBlocks(parsed: Record<string, unknown>): {
  curriculum?: CurriculumProfile;
  blocks: QuestionBlock[];
} {
  const rawCurr = parsed.curriculum as Partial<CurriculumProfile> | undefined;
  const curriculum: CurriculumProfile | undefined = rawCurr
    ? {
        subject: String(rawCurr.subject ?? '').trim(),
        level: String(rawCurr.level ?? '').trim(),
        chapterOrTopic: String(rawCurr.chapterOrTopic ?? '').trim(),
        language: String(rawCurr.language ?? 'বাংলা').trim(),
        difficultySummary: String(rawCurr.difficultySummary ?? '').trim(),
        detectedStyle: String(rawCurr.detectedStyle ?? '').trim(),
      }
    : undefined;

  const blocks: QuestionBlock[] = [];

  const simpleArr = Array.isArray(parsed.simpleQuestions) ? parsed.simpleQuestions : [];
  for (const item of simpleArr) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const stem = String(obj.stem ?? '').trim();
    const options = normalizeOptions(obj.options as Record<string, unknown> | undefined);
    if (!stem || !hasCompleteOptions(options)) continue;
    blocks.push({
      id: generateId('smp'),
      type: 'simple',
      stem,
      options,
      correct: normalizeOptionKey(obj.correct),
      explanation: obj.explanation ? String(obj.explanation).trim() : undefined,
      sourcePage: obj.sourcePage ? String(obj.sourcePage).trim() : undefined,
      sourceQuestionNo: obj.sourceQuestionNo ? String(obj.sourceQuestionNo).trim() : undefined,
      topic: obj.topic ? String(obj.topic).trim() : undefined,
      difficulty: obj.difficulty ? String(obj.difficulty).trim() : undefined,
    });
  }

  const multipleArr = Array.isArray(parsed.multipleQuestions)
    ? parsed.multipleQuestions
    : [];
  for (const item of multipleArr) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const stem = String(obj.stem ?? '').trim();
    const rawStatements = Array.isArray(obj.statements) ? obj.statements : [];
    const cleaned = rawStatements
      .map((s) =>
        String(s ?? '')
          .replace(/^(i+|iv|v|\d+|[১-৯]+)[.)\s:-]+/i, '')
          .trim()
      )
      .filter(Boolean);
    const options = normalizeOptions(obj.options as Record<string, unknown> | undefined);
    if (!stem || cleaned.length < 3 || !hasCompleteOptions(options)) continue;
    blocks.push({
      id: generateId('mul'),
      type: 'multiple',
      stem,
      statements: [cleaned[0], cleaned[1], cleaned[2]],
      closingPrompt: String(obj.closingPrompt ?? 'নিচের কোনটি সঠিক?').trim() || 'নিচের কোনটি সঠিক?',
      options,
      correct: normalizeOptionKey(obj.correct),
      explanation: obj.explanation ? String(obj.explanation).trim() : undefined,
      sourcePage: obj.sourcePage ? String(obj.sourcePage).trim() : undefined,
      sourceQuestionNo: obj.sourceQuestionNo ? String(obj.sourceQuestionNo).trim() : undefined,
      topic: obj.topic ? String(obj.topic).trim() : undefined,
      difficulty: obj.difficulty ? String(obj.difficulty).trim() : undefined,
    });
  }

  const stimulusArr = Array.isArray(parsed.stimulusSets) ? parsed.stimulusSets : [];
  for (const item of stimulusArr) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const stimulus = String(obj.stimulus ?? '').trim();
    const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
    const questions: StimulusSubQuestion[] = [];
    for (const qItem of rawQuestions) {
      if (!qItem || typeof qItem !== 'object') continue;
      const qObj = qItem as Record<string, unknown>;
      const qStem = String(qObj.stem ?? '').trim();
      const options = normalizeOptions(qObj.options as Record<string, unknown> | undefined);
      if (!qStem || !hasCompleteOptions(options)) continue;
      const rawStmts = Array.isArray(qObj.statements)
        ? qObj.statements
            .map((s) =>
              String(s ?? '')
                .replace(/^(i+|iv|v|\d+|[১-৯]+)[.)\s:-]+/i, '')
                .trim()
            )
            .filter(Boolean)
        : undefined;
      questions.push({
        id: generateId('stq'),
        stem: qStem,
        statements: rawStmts && rawStmts.length >= 2 ? rawStmts.slice(0, 3) : undefined,
        closingPrompt: qObj.closingPrompt ? String(qObj.closingPrompt).trim() : undefined,
        options,
        correct: normalizeOptionKey(qObj.correct),
        explanation: qObj.explanation ? String(qObj.explanation).trim() : undefined,
        sourcePage: qObj.sourcePage
          ? String(qObj.sourcePage).trim()
          : obj.sourcePage
          ? String(obj.sourcePage).trim()
          : undefined,
        sourceQuestionNo: qObj.sourceQuestionNo
          ? String(qObj.sourceQuestionNo).trim()
          : undefined,
        topic: qObj.topic ? String(qObj.topic).trim() : undefined,
      });
    }
    if (!stimulus || questions.length === 0) continue;
    blocks.push({
      id: generateId('stm'),
      type: 'stimulus',
      stimulus,
      questions,
      sourcePage: obj.sourcePage ? String(obj.sourcePage).trim() : undefined,
      sourceQuestionNo: obj.sourceQuestionNo ? String(obj.sourceQuestionNo).trim() : undefined,
      topic: obj.topic ? String(obj.topic).trim() : undefined,
      difficulty: obj.difficulty ? String(obj.difficulty).trim() : undefined,
    });
  }

  return { curriculum, blocks };
}

function strategyInstruction(strategy: ExtractionStrategy): string {
  if (strategy === 'extract_first') {
    return 'PRIORITY: First extract existing MCQ questions verbatim from the PDF (cleaned into accurate Unicode Bengali). Only construct new matching questions if the PDF does not contain enough existing questions of the requested type.';
  }
  if (strategy === 'generate_from_text') {
    return 'PRIORITY: Read the textbook/lecture content in the PDF and author fresh, curriculum-faithful MCQ questions directly grounded in its facts, definitions, formulas, and difficulty level.';
  }
  return 'PRIORITY (AUTO): If the PDF contains pre-printed MCQs matching the requested type, extract the best non-repeating ones accurately. If it is a textbook chapter or lacks enough questions of a requested type, construct additional strictly curriculum-matched questions from the PDF content so the exact requested counts are met.';
}

function buildPromptText(params: {
  counts: ExtractionRequestCounts;
  strategy: ExtractionStrategy;
  topicFocus: string;
  excludedStems: string[];
  isTopUp: boolean;
}): string {
  const { counts, strategy, topicFocus, excludedStems, isTopUp } = params;
  const parts: string[] = [
    isTopUp
      ? 'TOP-UP REQUEST: Provide ONLY additional unique questions to replace filtered duplicates so we reach the exact target counts below.'
      : 'Analyze the attached PDF carefully and extract/prepare the requested Bengali objective questions.',
    strategyInstruction(strategy),
    '',
    'EXACT REQUESTED COUNTS:',
    `- simpleQuestions (সাধারণ বহুনির্বাচনি): ${counts.simple}`,
    `- multipleQuestions (বহুপদী বহুনির্বাচনি): ${counts.multiple}`,
    `- stimulusSets (অভিন্ন তথ্যভিত্তিক উদ্দীপক সেট): ${counts.stimulusSets} sets, each containing exactly ${counts.questionsPerStimulus} linked questions`,
    '',
    'If a count is 0, return an empty array [] for that category.',
  ];

  if (topicFocus.trim()) {
    parts.push('', `TOPIC / CHAPTER / PAGE FOCUS: Focus specifically on "${topicFocus.trim()}" within the PDF.`);
  }

  if (excludedStems.length > 0) {
    const capped = excludedStems.slice(-120).map((s, idx) => `${idx + 1}. ${s.slice(0, 140)}`);
    parts.push(
      '',
      'STRICT EXCLUSION LIST — DO NOT REPEAT OR PARAPHRASE ANY OF THESE EXISTING QUESTIONS/CONCEPTS:',
      ...capped
    );
  }

  return parts.join('\n');
}

function countBlocksByCategory(blocks: QuestionBlock[]): {
  simple: number;
  multiple: number;
  stimulusSets: number;
} {
  let simple = 0;
  let multiple = 0;
  let stimulusSets = 0;
  for (const b of blocks) {
    if (b.type === 'simple') simple += 1;
    else if (b.type === 'multiple') multiple += 1;
    else stimulusSets += 1;
  }
  return { simple, multiple, stimulusSets };
}

function sliceToExactCounts(
  blocks: QuestionBlock[],
  target: ExtractionRequestCounts
): QuestionBlock[] {
  const result: QuestionBlock[] = [];
  let s = 0;
  let m = 0;
  let st = 0;

  for (const block of blocks) {
    if (block.type === 'simple' && s < target.simple) {
      result.push(block);
      s += 1;
    } else if (block.type === 'multiple' && m < target.multiple) {
      result.push(block);
      m += 1;
    } else if (block.type === 'stimulus' && st < target.stimulusSets) {
      result.push({
        ...block,
        questions: block.questions.slice(0, target.questionsPerStimulus),
      });
      st += 1;
    }
  }
  return result;
}

export function mixInterleaved(blocks: QuestionBlock[]): QuestionBlock[] {
  const simple = blocks.filter((b) => b.type === 'simple');
  const multiple = blocks.filter((b) => b.type === 'multiple');
  const stimulus = blocks.filter((b) => b.type === 'stimulus');

  // Shuffle within each category for freshness, then interleave cleanly
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const buckets: QuestionBlock[][] = [
    shuffle(simple),
    shuffle(multiple),
    shuffle(stimulus),
  ];
  const mixed: QuestionBlock[] = [];

  // Interleave proportionally so all types appear naturally across the paper
  while (buckets.some((b) => b.length > 0)) {
    for (const bucket of buckets) {
      if (bucket.length > 0) {
        mixed.push(bucket.shift()!);
      }
    }
  }

  return mixed;
}

export async function callWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable = /429|503|500|timeout|ECONNRESET|temporarily/i.test(msg);
      if (!retryable || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastError;
}

export async function extractMcqsFromPdf(params: {
  pdfBase64: string;
  fileName: string;
  counts: ExtractionRequestCounts;
  strategy: ExtractionStrategy;
  topicFocus: string;
  excludedStems: string[];
  shouldMix: boolean;
}): Promise<ExtractionResponse> {
  const ai = getClient();
  const requestedTotal =
    params.counts.simple +
    params.counts.multiple +
    params.counts.stimulusSets * params.counts.questionsPerStimulus;

  let collected: QuestionBlock[] = [];
  let curriculum: CurriculumProfile | undefined;
  let totalDuplicatesRemoved = 0;
  let topUpRounds = 0;
  let seenExclusions = [...params.excludedStems];

  const maxRounds = 3;

  for (let round = 0; round < maxRounds; round += 1) {
    const have = countBlocksByCategory(collected);
    const remaining: ExtractionRequestCounts = {
      simple: Math.max(0, params.counts.simple - have.simple),
      multiple: Math.max(0, params.counts.multiple - have.multiple),
      stimulusSets: Math.max(0, params.counts.stimulusSets - have.stimulusSets),
      questionsPerStimulus: params.counts.questionsPerStimulus,
    };

    if (
      remaining.simple === 0 &&
      remaining.multiple === 0 &&
      remaining.stimulusSets === 0
    ) {
      break;
    }

    if (round > 0) topUpRounds += 1;

    const promptText = buildPromptText({
      counts: remaining,
      strategy: params.strategy,
      topicFocus: params.topicFocus,
      excludedStems: seenExclusions,
      isTopUp: round > 0,
    });

    const interaction = await callWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: params.pdfBase64,
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
        generation_config: {
          thinking_level: 'medium',
        },
        store: false,
      })
    );

    const parsed = parseInteractionJson(interaction.output_text);
    const mapped = mapRawResponseToBlocks(parsed);
    if (!curriculum && mapped.curriculum) {
      curriculum = mapped.curriculum;
    }

    const deduped = deduplicateBlocks(mapped.blocks, seenExclusions);
    totalDuplicatesRemoved += deduped.duplicatesRemoved;
    seenExclusions = deduped.seenSignatures;

    collected = [...collected, ...deduped.uniqueBlocks];

    if (mapped.blocks.length === 0) {
      break;
    }
  }

  let finalBlocks = sliceToExactCounts(collected, params.counts);
  if (params.shouldMix) {
    finalBlocks = mixInterleaved(finalBlocks);
  }

  const returnedTotal = finalBlocks.reduce(
    (sum, b) => sum + (b.type === 'stimulus' ? b.questions.length : 1),
    0
  );

  let warning: string | undefined;
  if (returnedTotal < requestedTotal) {
    warning = `উৎস PDF থেকে পুনরাবৃত্তি এড়িয়ে ${requestedTotal}টির মধ্যে ${returnedTotal}টি অনন্য প্রশ্ন সংগ্রহ করা সম্ভব হয়েছে।`;
  }

  return {
    blocks: finalBlocks,
    meta: {
      requestedTotal,
      returnedTotal,
      duplicatesRemoved: totalDuplicatesRemoved,
      topUpRounds,
      warning,
      curriculum,
      sourceFileName: params.fileName,
      extractedAt: new Date().toISOString(),
    },
  };
}

export async function regenerateSingleBlock(params: {
  pdfBase64: string;
  targetType: McqType;
  questionsPerStimulus: number;
  topicFocus: string;
  excludedStems: string[];
}): Promise<QuestionBlock> {
  const ai = getClient();

  const counts: ExtractionRequestCounts = {
    simple: params.targetType === 'simple' ? 1 : 0,
    multiple: params.targetType === 'multiple' ? 1 : 0,
    stimulusSets: params.targetType === 'stimulus' ? 1 : 0,
    questionsPerStimulus: Math.max(2, Math.min(4, params.questionsPerStimulus || 2)),
  };

  const promptText = buildPromptText({
    counts,
    strategy: 'auto',
    topicFocus: params.topicFocus,
    excludedStems: params.excludedStems,
    isTopUp: true,
  });

  const interaction = await callWithRetry(() =>
    ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: [
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: params.pdfBase64,
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    })
  );

  const parsed = parseInteractionJson(interaction.output_text);
  const mapped = mapRawResponseToBlocks(parsed);
  const deduped = deduplicateBlocks(mapped.blocks, params.excludedStems);

  const found = deduped.uniqueBlocks.find((b) => b.type === params.targetType);
  if (!found) {
    const fallback = mapped.blocks.find((b) => b.type === params.targetType);
    if (!fallback) {
      throw new Error('নতুন একটি অনন্য প্রশ্ন তৈরি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    }
    return fallback;
  }
  return found;
}
