import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ExtractionRequestCounts,
  ExtractionStrategy,
  McqType,
  PaperSettings,
  QuestionBlock,
} from './src/types.ts';
import { buildDocxBuffer, buildLegacyDocBuffer } from './server/docBuilder.ts';
import {
  extractMcqsFromPdf,
  regenerateSingleBlock,
} from './server/geminiExtractor.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB max PDF
  },
  fileFilter: (_req, file, cb) => {
    const isPdf =
      file.mimetype === 'application/pdf' ||
      file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      cb(new Error('শুধুমাত্র PDF ফাইল আপলোড করা যাবে।'));
      return;
    }
    cb(null, true);
  },
});

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function safeJsonArray(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function sanitizeDownloadFilename(title: string, ext: string): string {
  const cleaned = title
    .replace(/[/\\?%*:|"<>]/g, '')
    .replace(/\s+/g, '_')
    .trim()
    .slice(0, 60);
  const base = cleaned || 'mcq_question_paper';
  return `${base}.${ext}`;
}

function contentDispositionHeader(filename: string, asciiFallback: string): string {
  const encoded = encodeURIComponent(filename);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return {
      status: 403,
      message:
        'Gemini API কী সঠিক নয় বা অনুমোদিত নয়। অনুগ্রহ করে Settings > Secrets প্যানেল পরীক্ষা করুন।',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message:
        'API কোটা সাময়িকভাবে পূর্ণ হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
    };
  }
  if (/GEMINI_API_KEY is not configured/i.test(raw)) {
    return {
      status: 500,
      message: 'সার্ভারে Gemini API কী কনফিগার করা হয়নি।',
    };
  }
  return {
    status: 500,
    message: raw || 'প্রশ্ন সংগ্রহের সময় একটি ত্রুটি ঘটেছে।',
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/extract', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'অনুগ্রহ করে একটি PDF ফাইল নির্বাচন করুন।' });
      return;
    }

    const counts: ExtractionRequestCounts = {
      simple: clampInt(req.body.simpleCount, 0, 50, 0),
      multiple: clampInt(req.body.multipleCount, 0, 30, 0),
      stimulusSets: clampInt(req.body.stimulusSets, 0, 12, 0),
      questionsPerStimulus: clampInt(req.body.questionsPerStimulus, 2, 4, 2),
    };

    const requestedTotal =
      counts.simple +
      counts.multiple +
      counts.stimulusSets * counts.questionsPerStimulus;

    if (requestedTotal <= 0) {
      res.status(400).json({ error: 'অন্তত ১টি প্রশ্ন নির্বাচনের সংখ্যা দিন।' });
      return;
    }

    if (requestedTotal > 60) {
      res.status(400).json({
        error: 'একবারে সর্বোচ্চ ৬০টি প্রশ্ন সংগ্রহ করা যাবে। অতিরিক্ত প্রশ্নের জন্য "আরও যোগ করুন" ব্যবহার করুন।',
      });
      return;
    }

    const rawStrategy = String(req.body.strategy ?? 'auto');
    const strategy: ExtractionStrategy =
      rawStrategy === 'extract_first' || rawStrategy === 'generate_from_text'
        ? rawStrategy
        : 'auto';

    const topicFocus = String(req.body.topicFocus ?? '').slice(0, 200);
    const excludedStems = safeJsonArray(req.body.excludedStems);
    const shouldMix = String(req.body.shouldMix ?? 'true') !== 'false';

    const pdfBase64 = req.file.buffer.toString('base64');

    const result = await extractMcqsFromPdf({
      pdfBase64,
      fileName: req.file.originalname,
      counts,
      strategy,
      topicFocus,
      excludedStems,
      shouldMix,
    });

    res.json(result);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/regenerate', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({
        error: 'নতুন প্রশ্ন তৈরি করতে মূল PDF ফাইলটি প্রয়োজন।',
      });
      return;
    }

    const rawType = String(req.body.targetType ?? 'simple');
    const targetType: McqType =
      rawType === 'multiple' || rawType === 'stimulus' ? rawType : 'simple';
    const questionsPerStimulus = clampInt(req.body.questionsPerStimulus, 2, 4, 2);
    const topicFocus = String(req.body.topicFocus ?? '').slice(0, 200);
    const excludedStems = safeJsonArray(req.body.excludedStems);

    const block = await regenerateSingleBlock({
      pdfBase64: req.file.buffer.toString('base64'),
      targetType,
      questionsPerStimulus,
      topicFocus,
      excludedStems,
    });

    res.json({ block });
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/export-docx', async (req, res) => {
  try {
    const blocks = Array.isArray(req.body?.blocks)
      ? (req.body.blocks as QuestionBlock[])
      : [];
    const settings = req.body?.settings as PaperSettings | undefined;

    if (blocks.length === 0 || !settings) {
      res.status(400).json({ error: 'ডাউনলোডের জন্য কোনো প্রশ্ন পাওয়া যায়নি।' });
      return;
    }

    const buffer = await buildDocxBuffer(blocks, settings);
    const filename = sanitizeDownloadFilename(settings.title || 'question_paper', 'docx');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      contentDispositionHeader(filename, 'prashnapatra_mcq.docx')
    );
    res.send(buffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Word ফাইল তৈরি করতে সমস্যা হয়েছে।';
    res.status(500).json({ error: message });
  }
});

app.post('/api/export-doc', (req, res) => {
  try {
    const blocks = Array.isArray(req.body?.blocks)
      ? (req.body.blocks as QuestionBlock[])
      : [];
    const settings = req.body?.settings as PaperSettings | undefined;

    if (blocks.length === 0 || !settings) {
      res.status(400).json({ error: 'ডাউনলোডের জন্য কোনো প্রশ্ন পাওয়া যায়নি।' });
      return;
    }

    const buffer = buildLegacyDocBuffer(blocks, settings);
    const filename = sanitizeDownloadFilename(settings.title || 'question_paper', 'doc');
    res.setHeader('Content-Type', 'application/msword; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      contentDispositionHeader(filename, 'prashnapatra_mcq.doc')
    );
    res.send(buffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'DOC ফাইল তৈরি করতে সমস্যা হয়েছে।';
    res.status(500).json({ error: message });
  }
});

// Handle multer upload errors cleanly
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'PDF ফাইলের আকার ২৫ মেগাবাইটের কম হতে হবে।' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof Error && _req.path.startsWith('/api/')) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PrashnaPatra server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
