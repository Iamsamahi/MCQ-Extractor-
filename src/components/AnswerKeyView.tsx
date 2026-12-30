import { MCQ_TYPE_SHORT_LABELS, type PaperSettings, type QuestionBlock } from '../types';
import { buildAnswerKey, formatSourceRef, toBengaliNumber } from '../utils/bengali';

interface AnswerKeyViewProps {
  blocks: QuestionBlock[];
  settings: PaperSettings;
}

export function AnswerKeyView({ blocks, settings }: AnswerKeyViewProps) {
  const entries = buildAnswerKey(blocks);

  if (entries.length === 0) {
    return (
      <div className="paper-sheet rounded-xl border border-[var(--color-line)] bg-white p-12 text-center">
        <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--color-ink)]">
          এখনও কোনো উত্তরমালা তৈরি হয়নি
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-ink-secondary)]">
          বাম পাশের প্যানেল থেকে PDF আপলোড করে প্রশ্ন সংগ্রহ করলে এখানে প্রতিটি প্রশ্নের সঠিক উত্তর ও
          সংক্ষিপ্ত ব্যাখ্যা দেখা যাবে।
        </p>
      </div>
    );
  }

  return (
    <section className="paper-sheet mx-auto max-w-4xl rounded-xl border border-[var(--color-line)] bg-white px-6 py-8 sm:px-10 sm:py-10">
      <div className="border-b border-[var(--color-line)] pb-5 text-center">
        <h2 className="font-[var(--font-display)] text-2xl font-bold text-[var(--color-accent)]">
          উত্তরমালা
        </h2>
        <p className="mt-1 text-sm text-[var(--color-ink-secondary)] tabular-nums">
          {settings.title || 'বহুনির্বাচনি অভীক্ষা'} · মোট {toBengaliNumber(entries.length)}টি প্রশ্ন
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {entries.map((entry) => (
          <div
            key={`${entry.blockId}-${entry.subQuestionId ?? 'main'}`}
            className="flex items-center justify-center gap-2 rounded-md border border-[var(--color-line)] bg-[var(--color-surface-subtle)] px-3 py-2.5 text-sm tabular-nums"
          >
            <span className="font-semibold text-[var(--color-ink-secondary)]">
              {toBengaliNumber(entry.number)}.
            </span>
            <span className="font-bold text-[var(--color-accent)]">{entry.correct}</span>
          </div>
        ))}
      </div>

      <div className="mt-8 border-t border-[var(--color-line)] pt-6">
        <h3 className="mb-4 font-[var(--font-display)] text-base font-semibold text-[var(--color-ink)]">
          বিস্তারিত উত্তর ও উৎস
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-line)] text-xs font-semibold text-[var(--color-ink-secondary)]">
                <th className="py-2 pr-3 w-14">নং</th>
                <th className="py-2 px-3 w-20">উত্তর</th>
                <th className="py-2 px-3 w-36">ধরন</th>
                <th className="py-2 px-3">সংক্ষিপ্ত ব্যাখ্যা</th>
                <th className="py-2 pl-3 w-28 text-right">পৃষ্ঠা/প্রশ্ন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]/60">
              {entries.map((entry) => {
                const sourceRef = formatSourceRef(
                  entry.sourcePage,
                  entry.sourceQuestionNo
                );
                return (
                  <tr key={`row-${entry.number}`} className="align-top">
                    <td className="py-2.5 pr-3 font-semibold tabular-nums">
                      {toBengaliNumber(entry.number)}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[var(--color-accent)]">
                      {entry.correct}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[var(--color-ink-secondary)]">
                      {MCQ_TYPE_SHORT_LABELS[entry.type]}
                    </td>
                    <td className="py-2.5 px-3 text-[13.5px] leading-relaxed text-[var(--color-ink)]">
                      {entry.explanation || '—'}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-[var(--font-mono)] text-xs text-[var(--color-ink-secondary)] tabular-nums">
                      {sourceRef || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
