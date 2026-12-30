import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Columns2,
  Eye,
  EyeOff,
  FileText,
  Link2,
  Plus,
  Printer,
  Rows2,
  Settings2,
  Shuffle,
} from 'lucide-react';
import type {
  ExtractionMeta,
  ExtractionRequestCounts,
  ExtractionResponse,
  ExtractionStrategy,
  McqType,
  PaperSettings,
  QuestionBlock,
  SavedPaperRecord,
  SelectionMode,
} from './types';
import {
  collectAllStems,
  computeBlockStartNumbers,
  countByType,
  countTotalQuestions,
  defaultPaperSettings,
  shuffleBlocks,
  toBengaliNumber,
} from './utils/bengali';
import { TopBar, type ActivePage } from './components/TopBar';
import { UploadStep } from './components/UploadStep';
import { ConfigureStep } from './components/ConfigureStep';
import { PaperSettingsDrawer } from './components/PaperSettingsDrawer';
import { QuestionBlockView } from './components/QuestionBlockView';
import { AnswerKeyView } from './components/AnswerKeyView';
import { SavedPapersView } from './components/SavedPapersView';

const STORAGE_KEY = 'prashnapatra_saved_papers_v1';

function loadSavedPapers(): SavedPaperRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('upload');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('mixed');
  const [counts, setCounts] = useState<ExtractionRequestCounts>({
    simple: 10,
    multiple: 5,
    stimulusSets: 2,
    questionsPerStimulus: 2,
  });
  const [strategy, setStrategy] = useState<ExtractionStrategy>('auto');
  const [topicFocus, setTopicFocus] = useState('');
  const [shouldMix, setShouldMix] = useState(true);

  const [blocks, setBlocks] = useState<QuestionBlock[]>([]);
  const [meta, setMeta] = useState<ExtractionMeta | null>(null);
  const [settings, setSettings] = useState<PaperSettings>(() =>
    defaultPaperSettings()
  );

  const [filterType, setFilterType] = useState<'all' | McqType>('all');
  const [showAnswers, setShowAnswers] = useState(true);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);

  const [isExtracting, setIsExtracting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const [savedPapers, setSavedPapers] = useState<SavedPaperRecord[]>(() =>
    loadSavedPapers()
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPapers));
    } catch {
      // Ignore quota issues gracefully
    }
  }, [savedPapers]);

  const totalQuestions = useMemo(() => countTotalQuestions(blocks), [blocks]);
  const typeCounts = useMemo(() => countByType(blocks), [blocks]);
  const startNumbers = useMemo(() => computeBlockStartNumbers(blocks), [blocks]);

  const visibleEntries = useMemo(() => {
    return blocks
      .map((block, index) => ({ block, startNumber: startNumbers[index] }))
      .filter((entry) =>
        filterType === 'all' ? true : entry.block.type === filterType
      );
  }, [blocks, startNumbers, filterType]);

  const resolveRequestCounts = (): ExtractionRequestCounts => {
    if (selectionMode === 'simple') {
      return {
        simple: counts.simple,
        multiple: 0,
        stimulusSets: 0,
        questionsPerStimulus: counts.questionsPerStimulus,
      };
    }
    if (selectionMode === 'multiple') {
      return {
        simple: 0,
        multiple: counts.multiple,
        stimulusSets: 0,
        questionsPerStimulus: counts.questionsPerStimulus,
      };
    }
    if (selectionMode === 'stimulus') {
      return {
        simple: 0,
        multiple: 0,
        stimulusSets: counts.stimulusSets,
        questionsPerStimulus: counts.questionsPerStimulus,
      };
    }
    return counts;
  };

  const showTransientNotice = (msg: string) => {
    setNoticeMessage(msg);
    window.setTimeout(() => {
      setNoticeMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleFileSelected = (file: File) => {
    setPdfFile(file);
    setErrorMessage(null);
    setActivePage('configure');
  };

  const handleClearFile = () => {
    setPdfFile(null);
    setErrorMessage(null);
  };

  const handleExtract = async (appendMode: boolean) => {
    if (!pdfFile) {
      setErrorMessage('অনুগ্রহ করে প্রথমে একটি PDF ফাইল আপলোড করুন।');
      setActivePage('upload');
      return;
    }

    setErrorMessage(null);
    setNoticeMessage(null);
    setIsExtracting(true);

    try {
      const reqCounts = resolveRequestCounts();
      const formData = new FormData();
      formData.append('pdf', pdfFile);
      formData.append('simpleCount', String(reqCounts.simple));
      formData.append('multipleCount', String(reqCounts.multiple));
      formData.append('stimulusSets', String(reqCounts.stimulusSets));
      formData.append(
        'questionsPerStimulus',
        String(reqCounts.questionsPerStimulus)
      );
      formData.append('strategy', strategy);
      formData.append('topicFocus', topicFocus);
      formData.append('shouldMix', String(shouldMix));

      if (appendMode && blocks.length > 0) {
        formData.append('excludedStems', JSON.stringify(collectAllStems(blocks)));
      }

      const res = await fetch('/api/extract', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'প্রশ্ন সংগ্রহ করতে সমস্যা হয়েছে।');
      }

      const payload = data as ExtractionResponse;

      if (appendMode) {
        const combined = shouldMix
          ? shuffleBlocks([...blocks, ...payload.blocks])
          : [...blocks, ...payload.blocks];
        setBlocks(combined);
        setMeta((prev) => ({
          ...payload.meta,
          requestedTotal: (prev?.requestedTotal ?? 0) + payload.meta.requestedTotal,
          returnedTotal: countTotalQuestions(combined),
          duplicatesRemoved:
            (prev?.duplicatesRemoved ?? 0) + payload.meta.duplicatesRemoved,
          curriculum: prev?.curriculum ?? payload.meta.curriculum,
        }));
        showTransientNotice(
          `পুনরাবৃত্তি ছাড়া নতুন ${toBengaliNumber(payload.meta.returnedTotal)}টি প্রশ্ন যোগ করা হয়েছে।`
        );
      } else {
        setBlocks(payload.blocks);
        setMeta(payload.meta);
        setFilterType('all');
        if (payload.meta.curriculum) {
          setSettings((prev) => ({
            ...prev,
            subject: prev.subject || payload.meta.curriculum?.subject || '',
            classLevel: prev.classLevel || payload.meta.curriculum?.level || '',
          }));
        }
        showTransientNotice(
          `সফলভাবে ${toBengaliNumber(payload.meta.returnedTotal)}টি অনন্য প্রশ্ন সংগ্রহ করা হয়েছে।`
        );
      }

      // Automatically move user forward to the generated paper page
      setActivePage('paper');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'প্রশ্ন সংগ্রহ করতে সমস্যা হয়েছে।'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleRegenerate = async (targetBlock: QuestionBlock) => {
    if (!pdfFile) return;
    setErrorMessage(null);
    setRegeneratingId(targetBlock.id);

    try {
      const formData = new FormData();
      formData.append('pdf', pdfFile);
      formData.append('targetType', targetBlock.type);
      formData.append(
        'questionsPerStimulus',
        String(
          targetBlock.type === 'stimulus' ? targetBlock.questions.length : 2
        )
      );
      formData.append('topicFocus', topicFocus);
      formData.append('excludedStems', JSON.stringify(collectAllStems(blocks)));

      const res = await fetch('/api/regenerate', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'নতুন প্রশ্ন তৈরি করা যায়নি।');
      }

      const replacement = data.block as QuestionBlock;
      setBlocks((prev) =>
        prev.map((b) => (b.id === targetBlock.id ? replacement : b))
      );
      showTransientNotice('পুনরাবৃত্তি ছাড়া নতুন প্রশ্ন প্রতিস্থাপন করা হয়েছে।');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'নতুন প্রশ্ন তৈরি করা যায়নি।'
      );
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleUpdateBlock = (updated: QuestionBlock) => {
    setBlocks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  };

  const handleDeleteBlock = (blockId: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== blockId));
  };

  const handleShuffleNow = () => {
    setBlocks((prev) => shuffleBlocks(prev));
    showTransientNotice('প্রশ্নগুলোর ক্রম পুনরায় মিশ্রণ করা হয়েছে।');
  };

  const handleExport = async (format: 'docx' | 'doc') => {
    if (blocks.length === 0) return;
    setIsExporting(true);
    setErrorMessage(null);
    try {
      const endpoint = format === 'docx' ? '/api/export-docx' : '/api/export-doc';
      const exportBlocks = settings.shuffleOnExport
        ? shuffleBlocks(blocks)
        : blocks;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blocks: exportBlocks, settings }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || 'Word ফাইল তৈরি করতে সমস্যা হয়েছে।');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = (settings.title || 'mcq_paper')
        .replace(/[/\\?%*:|"<>]/g, '')
        .replace(/\s+/g, '_');
      a.download = `${safeName}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showTransientNotice(`${format.toUpperCase()} ফাইল ডাউনলোড শুরু হয়েছে।`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'ডাউনলোড করতে সমস্যা হয়েছে।'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveDraft = () => {
    if (blocks.length === 0) return;
    const record: SavedPaperRecord = {
      id: `draft_${Date.now()}`,
      name:
        [settings.title, settings.subject].filter(Boolean).join(' — ') ||
        'বহুনির্বাচনি প্রশ্নপত্র',
      sourceFileName: meta?.sourceFileName || pdfFile?.name || 'PDF উৎস',
      savedAt: new Date().toISOString(),
      settings,
      blocks,
      curriculum: meta?.curriculum,
    };
    setSavedPapers((prev) => [record, ...prev]);
    showTransientNotice('প্রশ্নপত্রটি "সংরক্ষিত" তালিকায় যোগ করা হয়েছে।');
  };

  const handleLoadDraft = (record: SavedPaperRecord) => {
    setBlocks(record.blocks);
    setSettings(record.settings);
    setMeta({
      requestedTotal: countTotalQuestions(record.blocks),
      returnedTotal: countTotalQuestions(record.blocks),
      duplicatesRemoved: 0,
      topUpRounds: 0,
      curriculum: record.curriculum,
      sourceFileName: record.sourceFileName,
      extractedAt: record.savedAt,
    });
    setFilterType('all');
    setActivePage('paper');
    showTransientNotice(`"${record.name}" লোড করা হয়েছে।`);
  };

  const handleDeleteDraft = (id: string) => {
    setSavedPapers((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-[var(--color-canvas)]">
      <TopBar
        activePage={activePage}
        onSelectPage={setActivePage}
        hasPdf={Boolean(pdfFile)}
        hasQuestions={blocks.length > 0}
        isExporting={isExporting}
        onExport={handleExport}
      />

      {noticeMessage && (
        <div className="no-print mx-auto max-w-[1200px] px-4 pt-3 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-[var(--color-accent)]/25 bg-[var(--color-accent-soft)] px-4 py-2 text-sm text-[var(--color-accent)]">
            {noticeMessage}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Page 1: PDF Upload */}
        {activePage === 'upload' && (
          <UploadStep
            pdfFile={pdfFile}
            onFileSelected={handleFileSelected}
            onClearFile={handleClearFile}
            onNext={() => setActivePage('configure')}
          />
        )}

        {/* Page 2: Choose Question Type & Counts */}
        {activePage === 'configure' && pdfFile && (
          <ConfigureStep
            pdfFile={pdfFile}
            selectionMode={selectionMode}
            onSelectionModeChange={setSelectionMode}
            counts={counts}
            onCountsChange={setCounts}
            strategy={strategy}
            onStrategyChange={setStrategy}
            topicFocus={topicFocus}
            onTopicFocusChange={setTopicFocus}
            shouldMix={shouldMix}
            onShouldMixChange={setShouldMix}
            isExtracting={isExtracting}
            existingQuestionCount={totalQuestions}
            errorMessage={errorMessage}
            onBack={() => setActivePage('upload')}
            onExtract={handleExtract}
          />
        )}

        {/* Page 3: Extracted Question Paper Preview & Actions */}
        {activePage === 'paper' && (
          <div className="mx-auto max-w-5xl">
            {errorMessage && (
              <div
                role="alert"
                className="no-print mb-3 rounded-lg border border-red-200 bg-[var(--color-danger-soft)] px-4 py-2.5 text-sm text-[var(--color-danger)]"
              >
                {errorMessage}
              </div>
            )}

            {/* Minimal Top Action Strip */}
            <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActivePage(pdfFile ? 'configure' : 'upload')}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  নির্বাচনে ফিরুন
                </button>
                {pdfFile && (
                  <button
                    type="button"
                    onClick={() => setActivePage('configure')}
                    className="flex cursor-pointer items-center gap-1 rounded-md border border-[var(--color-accent)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent-soft)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    আরও প্রশ্ন যোগ
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleShuffleNow}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface-subtle)]"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                  মিশ্রণ
                </button>
                <button
                  type="button"
                  onClick={() => setShowAnswers((v) => !v)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface-subtle)]"
                >
                  {showAnswers ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  {showAnswers ? 'উত্তর লুকান' : 'উত্তর দেখুন'}
                </button>
                <button
                  type="button"
                  title="প্রতিটি প্রশ্নের পাশে পৃষ্ঠা নম্বর/প্রশ্ন নম্বর দেখান বা লুকান"
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      includeSourcePage: !prev.includeSourcePage,
                    }))
                  }
                  className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    settings.includeSourcePage
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                      : 'border-[var(--color-line)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  পৃষ্ঠা/প্রশ্ন
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      columns: prev.columns === 2 ? 1 : 2,
                    }))
                  }
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface-subtle)]"
                >
                  {settings.columns === 2 ? (
                    <Rows2 className="h-3.5 w-3.5" />
                  ) : (
                    <Columns2 className="h-3.5 w-3.5" />
                  )}
                  {settings.columns === 2 ? '১ কলাম' : '২ কলাম'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettingsDrawer((v) => !v)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    showSettingsDrawer
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                      : 'border-[var(--color-line)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
                  }`}
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  শিরোনাম
                </button>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface-subtle)]"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  সংরক্ষণ
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--color-line)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-surface-subtle)]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  প্রিন্ট
                </button>
              </div>
            </div>

            {showSettingsDrawer && (
              <PaperSettingsDrawer settings={settings} onChange={setSettings} />
            )}

            {/* Quiet filter & summary row */}
            <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-lg border border-[var(--color-line)] bg-white p-1">
                {(
                  [
                    { id: 'all', label: `সব (${toBengaliNumber(totalQuestions)})` },
                    { id: 'simple', label: `সাধারণ (${toBengaliNumber(typeCounts.simple)})` },
                    { id: 'multiple', label: `বহুপদী (${toBengaliNumber(typeCounts.multiple)})` },
                    { id: 'stimulus', label: `অভিন্ন (${toBengaliNumber(typeCounts.stimulus)})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterType(tab.id)}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                      filterType === tab.id
                        ? 'bg-[var(--color-accent)] text-white'
                        : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
                {meta?.curriculum?.level && (
                  <>
                    <FileText className="h-3.5 w-3.5 shrink-0" />
                    <span>{meta.curriculum.level}</span>
                    {meta.curriculum.subject && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{meta.curriculum.subject}</span>
                      </>
                    )}
                  </>
                )}
                {meta && meta.duplicatesRemoved > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--color-accent)]">
                      {toBengaliNumber(meta.duplicatesRemoved)}টি পুনরাবৃত্তি বাদ
                    </span>
                  </>
                )}
              </div>
            </div>

            {meta?.warning && (
              <div className="no-print mb-3 rounded-lg border border-amber-200 bg-[var(--color-warn-soft)] px-3.5 py-2.5 text-xs text-[var(--color-warn)]">
                {meta.warning}
              </div>
            )}

            {/* Authentic A4 Exam Paper Sheet */}
            <section className="paper-sheet rounded-xl border border-[var(--color-line)] bg-white px-6 py-8 sm:px-10 sm:py-10">
              <header className="mb-6">
                {settings.institution.trim() && (
                  <div className="text-center font-[var(--font-display)] text-lg font-bold text-[var(--color-ink)]">
                    {settings.institution}
                  </div>
                )}
                <h1 className="text-center font-[var(--font-display)] text-2xl font-bold text-[var(--color-accent)]">
                  {settings.title || 'বহুনির্বাচনি অভীক্ষা'}
                </h1>
                {(settings.classLevel.trim() || settings.subject.trim()) && (
                  <p className="mt-1 text-center text-sm font-medium text-[var(--color-ink-secondary)]">
                    {[
                      settings.classLevel.trim() && `শ্রেণি: ${settings.classLevel.trim()}`,
                      settings.subject.trim() && `বিষয়: ${settings.subject.trim()}`,
                    ]
                      .filter(Boolean)
                      .join('  ·  ')}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between border-y border-[var(--color-ink)] py-1.5 text-sm font-semibold text-[var(--color-ink)] tabular-nums">
                  <span>সময়: {settings.duration || '৩০ মিনিট'}</span>
                  <span className="font-normal text-[var(--color-ink-secondary)]">
                    মোট প্রশ্ন: {toBengaliNumber(totalQuestions)}
                  </span>
                  <span>
                    পূর্ণমান:{' '}
                    {settings.fullMarks.trim() || toBengaliNumber(totalQuestions)}
                  </span>
                </div>

                {settings.showInstructions && settings.instructionText.trim() && (
                  <p className="mt-2.5 text-xs italic text-[var(--color-ink-secondary)]">
                    {settings.instructionText}
                  </p>
                )}
              </header>

              <div
                className={
                  settings.columns === 2
                    ? 'columns-1 gap-x-8 space-y-4 lg:columns-2 lg:[column-rule:1px_solid_#e5e9f0]'
                    : 'space-y-5'
                }
              >
                {visibleEntries.map(({ block, startNumber }) => (
                  <QuestionBlockView
                    key={block.id}
                    block={block}
                    startNumber={startNumber}
                    showAnswers={showAnswers}
                    showSourcePage={settings.includeSourcePage}
                    canRegenerate={Boolean(pdfFile)}
                    isRegenerating={regeneratingId === block.id}
                    onUpdate={handleUpdateBlock}
                    onDelete={handleDeleteBlock}
                    onRegenerate={handleRegenerate}
                  />
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Page 4: Answer Key */}
        {activePage === 'answers' && (
          <AnswerKeyView blocks={blocks} settings={settings} />
        )}

        {/* Page 5: Saved Drafts */}
        {activePage === 'saved' && (
          <SavedPapersView
            items={savedPapers}
            onLoad={handleLoadDraft}
            onDelete={handleDeleteDraft}
          />
        )}
      </main>
    </div>
  );
}
