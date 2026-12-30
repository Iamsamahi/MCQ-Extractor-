import { useRef, useState } from 'react';
import { ArrowRight, FileText, FileUp, Trash2 } from 'lucide-react';
import { formatFileSize } from '../utils/bengali';

interface UploadStepProps {
  pdfFile: File | null;
  onFileSelected: (file: File) => void;
  onClearFile: () => void;
  onNext: () => void;
}

export function UploadStep({
  pdfFile,
  onFileSelected,
  onClearFile,
  onNext,
}: UploadStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handlePickedFile = (file: File | undefined) => {
    if (!file) return;
    if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      return;
    }
    onFileSelected(file);
  };

  return (
    <section className="mx-auto max-w-xl py-8 sm:py-14">
      <div className="mb-8 text-center">
        <p className="text-xs font-medium text-[var(--color-accent)]">
          ধাপ ১ / ৩
        </p>
        <h1 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-tight text-[var(--color-ink)] sm:text-3xl [text-wrap:balance]">
          আপনার PDF ফাইলটি আপলোড করুন
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-[15px] leading-relaxed text-[var(--color-ink-secondary)]">
          পাঠ্যবই, নোট বা প্রশ্নব্যাংক থেকে পুনরাবৃত্তিমুক্ত বহুনির্বাচনি প্রশ্ন সংগ্রহ করে
          পৃষ্ঠা ও প্রশ্ন নম্বরসহ Word ফাইল তৈরি করুন।
        </p>
      </div>

      <div className="paper-sheet rounded-xl border border-[var(--color-line)] bg-white p-6 sm:p-8">
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => handlePickedFile(e.target.files?.[0])}
        />

        {!pdfFile ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handlePickedFile(e.dataTransfer.files?.[0]);
            }}
            className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-12 text-center transition-colors ${
              dragging
                ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]'
                : 'border-[var(--color-line-strong)] bg-[var(--color-surface-subtle)] hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]/50'
            }`}
          >
            <FileUp
              className="mb-3 h-8 w-8 text-[var(--color-accent)]"
              aria-hidden="true"
            />
            <span className="font-[var(--font-display)] text-base font-semibold text-[var(--color-ink)]">
              PDF নির্বাচন করুন বা এখানে টেনে আনুন
            </span>
            <span className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
              শুধুমাত্র PDF ফাইল · সর্বোচ্চ ২৫ MB
            </span>
          </button>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-subtle)] p-4">
              <div className="flex min-w-0 items-start gap-3">
                <FileText className="mt-0.5 h-6 w-6 shrink-0 text-[var(--color-accent)]" />
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-semibold text-[var(--color-ink)]"
                    title={pdfFile.name}
                  >
                    {pdfFile.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] tabular-nums">
                    PDF · {formatFileSize(pdfFile.size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="cursor-pointer text-xs font-medium text-[var(--color-accent)] hover:underline"
                >
                  পরিবর্তন
                </button>
                <button
                  type="button"
                  aria-label="ফাইল মুছুন"
                  onClick={() => {
                    onClearFile();
                    if (inputRef.current) inputRef.current.value = '';
                  }}
                  className="cursor-pointer text-[var(--color-ink-muted)] hover:text-[var(--color-danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onNext}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)]"
            >
              <span>পরবর্তী ধাপ: প্রশ্নের ধরন নির্বাচন</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[var(--color-ink-muted)]">
        <span>সাধারণ বহুনির্বাচনি</span>
        <span aria-hidden="true">·</span>
        <span>বহুপদী</span>
        <span aria-hidden="true">·</span>
        <span>অভিন্ন তথ্যভিত্তিক</span>
        <span aria-hidden="true">·</span>
        <span>পৃষ্ঠা/প্রশ্ন সূত্রসহ</span>
      </div>
    </section>
  );
}
