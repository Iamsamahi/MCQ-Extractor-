import { FolderOpen, Trash2 } from 'lucide-react';
import type { SavedPaperRecord } from '../types';
import { countByType, countTotalQuestions, toBengaliNumber } from '../utils/bengali';

interface SavedPapersViewProps {
  items: SavedPaperRecord[];
  onLoad: (record: SavedPaperRecord) => void;
  onDelete: (id: string) => void;
}

export function SavedPapersView({
  items,
  onLoad,
  onDelete,
}: SavedPapersViewProps) {
  if (items.length === 0) {
    return (
      <div className="paper-sheet rounded-xl border border-[var(--color-line)] bg-white p-12 text-center">
        <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--color-ink)]">
          সংরক্ষিত কোনো প্রশ্নপত্র নেই
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-ink-secondary)]">
          তৈরি করা প্রশ্নপত্র "সংরক্ষণ করুন" বাটনে ক্লিক করলে এই ব্রাউজারে সংরক্ষিত থাকবে এবং পরে
          যেকোনো সময় Word ফাইল হিসেবে ডাউনলোড করতে পারবেন।
        </p>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-4xl rounded-xl border border-[var(--color-line)] bg-white">
      <div className="border-b border-[var(--color-line)] px-6 py-4">
        <h2 className="font-[var(--font-display)] text-base font-semibold text-[var(--color-ink)]">
          সংরক্ষিত প্রশ্নপত্র ({toBengaliNumber(items.length)})
        </h2>
        <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
          ব্রাউজারের লোকাল স্টোরেজে সংরক্ষিত।
        </p>
      </div>

      <ul className="divide-y divide-[var(--color-line)]">
        {items.map((record) => {
          const total = countTotalQuestions(record.blocks);
          const breakdown = countByType(record.blocks);
          const dateLabel = new Date(record.savedAt).toLocaleDateString('bn-BD', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          });
          return (
            <li
              key={record.id}
              className="flex flex-col justify-between gap-3 px-6 py-4 transition-colors hover:bg-[var(--color-surface-subtle)] sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <h3 className="truncate font-[var(--font-display)] text-base font-semibold text-[var(--color-ink)]">
                  {record.name}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--color-ink-muted)] tabular-nums">
                  <span>{record.sourceFileName}</span>
                  <span aria-hidden="true">·</span>
                  <span>মোট {toBengaliNumber(total)}টি</span>
                  <span aria-hidden="true">·</span>
                  <span>সাধারণ {toBengaliNumber(breakdown.simple)}</span>
                  <span aria-hidden="true">·</span>
                  <span>বহুপদী {toBengaliNumber(breakdown.multiple)}</span>
                  <span aria-hidden="true">·</span>
                  <span>অভিন্ন {toBengaliNumber(breakdown.stimulus)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{dateLabel}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoad(record)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--color-accent)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-accent)] transition-colors hover:bg-[var(--color-accent-soft)]"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  খুলুন
                </button>
                <button
                  type="button"
                  aria-label="সংরক্ষিত প্রশ্নপত্র মুছুন"
                  onClick={() => onDelete(record.id)}
                  className="flex cursor-pointer items-center rounded-md border border-[var(--color-line)] bg-white p-1.5 text-[var(--color-ink-secondary)] transition-colors hover:border-red-200 hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
