import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FileText,
  Loader2,
  Minus,
  Plus,
  Shuffle,
} from 'lucide-react';
import {
  SELECTION_MODE_LABELS,
  type ExtractionRequestCounts,
  type ExtractionStrategy,
  type SelectionMode,
} from '../types';
import { formatFileSize, toBengaliNumber } from '../utils/bengali';

interface ConfigureStepProps {
  pdfFile: File;
  selectionMode: SelectionMode;
  onSelectionModeChange: (mode: SelectionMode) => void;
  counts: ExtractionRequestCounts;
  onCountsChange: (counts: ExtractionRequestCounts) => void;
  strategy: ExtractionStrategy;
  onStrategyChange: (strategy: ExtractionStrategy) => void;
  topicFocus: string;
  onTopicFocusChange: (topic: string) => void;
  shouldMix: boolean;
  onShouldMixChange: (mix: boolean) => void;
  isExtracting: boolean;
  existingQuestionCount: number;
  errorMessage: string | null;
  onBack: () => void;
  onExtract: (appendMode: boolean) => void;
}

interface NumberStepperProps {
  label: string;
  sublabel?: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}

function NumberStepper({
  label,
  sublabel,
  value,
  min,
  max,
  onChange,
}: NumberStepperProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--color-ink)]">{label}</div>
        {sublabel && (
          <div className="text-xs text-[var(--color-ink-muted)]">{sublabel}</div>
        )}
      </div>
      <div className="flex items-center overflow-hidden rounded-md border border-[var(--color-line)] bg-white shrink-0">
        <button
          type="button"
          aria-label={`${label} কমান`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="flex h-9 w-9 cursor-pointer items-center justify-center text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (Number.isFinite(parsed)) {
              onChange(Math.max(min, Math.min(max, Math.round(parsed))));
            }
          }}
          className="h-9 w-12 border-x border-[var(--color-line)] bg-white text-center text-sm font-semibold text-[var(--color-ink)] tabular-nums focus:outline-none"
        />
        <button
          type="button"
          aria-label={`${label} বাড়ান`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="flex h-9 w-9 cursor-pointer items-center justify-center text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ConfigureStep({
  pdfFile,
  selectionMode,
  onSelectionModeChange,
  counts,
  onCountsChange,
  strategy,
  onStrategyChange,
  topicFocus,
  onTopicFocusChange,
  shouldMix,
  onShouldMixChange,
  isExtracting,
  existingQuestionCount,
  errorMessage,
  onBack,
  onExtract,
}: ConfigureStepProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const effectiveTotal = (() => {
    if (selectionMode === 'simple') return counts.simple;
    if (selectionMode === 'multiple') return counts.multiple;
    if (selectionMode === 'stimulus') {
      return counts.stimulusSets * counts.questionsPerStimulus;
    }
    return (
      counts.simple +
      counts.multiple +
      counts.stimulusSets * counts.questionsPerStimulus
    );
  })();

  return (
    <section className="mx-auto max-w-xl py-8 sm:py-12">
      <div className="mb-7 text-center">
        <p className="text-xs font-medium text-[var(--color-accent)]">
          ধাপ ২ / ৩
        </p>
        <h1 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-tight text-[var(--color-ink)] sm:text-3xl [text-wrap:balance]">
          কী ধরনের প্রশ্ন সংগ্রহ করতে চান?
        </h1>
      </div>

      <div className="paper-sheet rounded-xl border border-[var(--color-line)] bg-white p-6 sm:p-8 space-y-6">
        {/* Selected source PDF summary */}
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-subtle)] px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
            <span className="truncate text-sm font-medium text-[var(--color-ink)]">
              {pdfFile.name}
            </span>
            <span className="hidden text-xs text-[var(--color-ink-muted)] tabular-nums sm:inline shrink-0">
              · {formatFileSize(pdfFile.size)}
            </span>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer whitespace-nowrap shrink-0 text-xs font-medium text-[var(--color-accent)] hover:underline"
          >
            বদলান
          </button>
        </div>

        {/* Question Type Dropdown */}
        <div>
          <label
            htmlFor="mcq-type-select"
            className="mb-2 block font-[var(--font-display)] text-sm font-semibold text-[var(--color-ink)]"
          >
            বহুনির্বাচনি প্রশ্নের ধরন
          </label>
          <select
            id="mcq-type-select"
            value={selectionMode}
            onChange={(e) => onSelectionModeChange(e.target.value as SelectionMode)}
            className="w-full cursor-pointer rounded-lg border border-[var(--color-line-strong)] bg-white px-3.5 py-3 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/20"
          >
            <option value="mixed">{SELECTION_MODE_LABELS.mixed}</option>
            <option value="simple">{SELECTION_MODE_LABELS.simple}</option>
            <option value="multiple">{SELECTION_MODE_LABELS.multiple}</option>
            <option value="stimulus">{SELECTION_MODE_LABELS.stimulus}</option>
          </select>

          <div className="mt-4 divide-y divide-[var(--color-line)] rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-subtle)] px-4 py-1">
            {(selectionMode === 'simple' || selectionMode === 'mixed') && (
              <NumberStepper
                label="সাধারণ বহুনির্বাচনি"
                sublabel="ক, খ, গ, ঘ বিকল্পসহ সরাসরি প্রশ্ন"
                value={counts.simple}
                min={selectionMode === 'simple' ? 1 : 0}
                max={40}
                onChange={(simple) => onCountsChange({ ...counts, simple })}
              />
            )}

            {(selectionMode === 'multiple' || selectionMode === 'mixed') && (
              <NumberStepper
                label="বহুপদী বহুনির্বাচনি"
                sublabel="i, ii, iii বিবৃতিভিত্তিক প্রশ্ন"
                value={counts.multiple}
                min={selectionMode === 'multiple' ? 1 : 0}
                max={25}
                onChange={(multiple) => onCountsChange({ ...counts, multiple })}
              />
            )}

            {(selectionMode === 'stimulus' || selectionMode === 'mixed') && (
              <>
                <NumberStepper
                  label="অভিন্ন তথ্যভিত্তিক উদ্দীপক"
                  sublabel="প্রতিটি উদ্দীপকের সাথে সংযুক্ত প্রশ্ন"
                  value={counts.stimulusSets}
                  min={selectionMode === 'stimulus' ? 1 : 0}
                  max={10}
                  onChange={(stimulusSets) =>
                    onCountsChange({ ...counts, stimulusSets })
                  }
                />
                {counts.stimulusSets > 0 && (
                  <div className="flex items-center justify-between py-3 text-xs">
                    <span className="text-[var(--color-ink-secondary)]">
                      প্রতি উদ্দীপকে প্রশ্ন সংখ্যা
                    </span>
                    <div className="flex items-center gap-1 rounded-md border border-[var(--color-line)] bg-white p-0.5">
                      {[2, 3, 4].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() =>
                            onCountsChange({
                              ...counts,
                              questionsPerStimulus: num,
                            })
                          }
                          className={`cursor-pointer rounded px-2.5 py-1 font-semibold tabular-nums transition-colors ${
                            counts.questionsPerStimulus === num
                              ? 'bg-[var(--color-accent)] text-white'
                              : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)]'
                          }`}
                        >
                          {toBengaliNumber(num)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--color-ink-muted)] tabular-nums">
            <span>মোট প্রশ্ন সংখ্যা</span>
            <span className="font-semibold text-[var(--color-ink)]">
              {toBengaliNumber(effectiveTotal)}টি
            </span>
          </div>
        </div>

        {/* Collapsible Optional Settings to keep Step 2 clean */}
        <div className="border-t border-[var(--color-line)] pt-4">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full cursor-pointer items-center justify-between text-left text-xs font-medium text-[var(--color-ink-secondary)] transition-colors hover:text-[var(--color-ink)]"
          >
            <span>ঐচ্ছিক সেটিংস (পদ্ধতি, অধ্যায়, মিশ্রণ)</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showAdvanced ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showAdvanced && (
            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="strategy-select"
                  className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]"
                >
                  সংগ্রহের পদ্ধতি
                </label>
                <select
                  id="strategy-select"
                  value={strategy}
                  onChange={(e) =>
                    onStrategyChange(e.target.value as ExtractionStrategy)
                  }
                  className="w-full cursor-pointer rounded-md border border-[var(--color-line)] bg-white px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
                >
                  <option value="auto">স্বয়ংক্রিয় (প্রথমে সংগ্রহ, প্রয়োজনে তৈরি)</option>
                  <option value="extract_first">সরাসরি PDF-এ থাকা প্রশ্ন অগ্রাধিকার</option>
                  <option value="generate_from_text">অধ্যায় থেকে হুবহু মানসম্মত নতুন প্রশ্ন</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="topic-focus-input"
                  className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]"
                >
                  অধ্যায় বা পৃষ্ঠা সীমা (ঐচ্ছিক)
                </label>
                <input
                  id="topic-focus-input"
                  type="text"
                  value={topicFocus}
                  onChange={(e) => onTopicFocusChange(e.target.value)}
                  placeholder="যেমন: অধ্যায় ২ বা পৃষ্ঠা ১০–১৮"
                  className="w-full rounded-md border border-[var(--color-line)] bg-white px-2.5 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
                  <Shuffle className="h-4 w-4 text-[var(--color-ink-secondary)]" />
                  প্রশ্নগুলোর ক্রম মিশ্রিত করুন
                </span>
                <input
                  type="checkbox"
                  checked={shouldMix}
                  onChange={(e) => onShouldMixChange(e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[var(--color-accent)]"
                />
              </label>
            </div>
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--color-danger)]"
          >
            {errorMessage}
          </div>
        )}

        {/* Primary Step Actions */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isExtracting}
              onClick={onBack}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-line)] bg-white px-4 py-3 text-sm font-medium text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              পূর্ববর্তী
            </button>
            <button
              type="button"
              disabled={effectiveTotal <= 0 || effectiveTotal > 60 || isExtracting}
              onClick={() => onExtract(false)}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>প্রশ্ন সংগ্রহ চলছে...</span>
                </>
              ) : (
                <>
                  <span>প্রশ্ন সংগ্রহ করুন</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          {existingQuestionCount > 0 && (
            <button
              type="button"
              disabled={effectiveTotal <= 0 || effectiveTotal > 60 || isExtracting}
              onClick={() => onExtract(true)}
              className="w-full cursor-pointer rounded-lg border border-[var(--color-accent)] bg-white px-4 py-2.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent-soft)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              বিদ্যমান প্রশ্ন বাদ দিয়ে আরও যোগ করুন
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
