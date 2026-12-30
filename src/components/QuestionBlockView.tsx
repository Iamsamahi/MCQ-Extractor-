import { useState } from 'react';
import { Check, Loader2, Pencil, RefreshCw, Trash2, X } from 'lucide-react';
import {
  MCQ_TYPE_SHORT_LABELS,
  OPTION_KEYS,
  type McqOptions,
  type OptionKey,
  type QuestionBlock,
} from '../types';
import {
  formatSourceRef,
  formatStimulusHeader,
  getRomanLabel,
  toBengaliNumber,
} from '../utils/bengali';

interface QuestionBlockViewProps {
  block: QuestionBlock;
  startNumber: number;
  showAnswers: boolean;
  showSourcePage: boolean;
  canRegenerate: boolean;
  isRegenerating: boolean;
  onUpdate: (updated: QuestionBlock) => void;
  onDelete: (blockId: string) => void;
  onRegenerate: (block: QuestionBlock) => void;
}

function OptionsGrid({
  options,
  correct,
  showAnswer,
}: {
  options: McqOptions;
  correct: OptionKey;
  showAnswer: boolean;
}) {
  return (
    <div className="mt-1.5 grid grid-cols-1 gap-x-5 gap-y-1 sm:grid-cols-2">
      {OPTION_KEYS.map((key) => {
        const isCorrect = showAnswer && correct === key;
        return (
          <div
            key={key}
            className={`flex items-start gap-1.5 rounded px-1.5 py-0.5 text-[14.5px] leading-snug ${
              isCorrect
                ? 'bg-[var(--color-accent-soft)] font-semibold text-[var(--color-accent)]'
                : 'text-[var(--color-ink)]'
            }`}
          >
            <span className="font-semibold shrink-0">{key}.</span>
            <span className="min-w-0 break-words">{options[key]}</span>
          </div>
        );
      })}
    </div>
  );
}

export function QuestionBlockView({
  block,
  startNumber,
  showAnswers,
  showSourcePage,
  canRegenerate,
  isRegenerating,
  onUpdate,
  onDelete,
  onRegenerate,
}: QuestionBlockViewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<QuestionBlock>(block);

  const startEdit = () => {
    setDraft(JSON.parse(JSON.stringify(block)) as QuestionBlock);
    setEditing(true);
  };

  const saveEdit = () => {
    onUpdate(draft);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="no-print break-inside-avoid rounded-lg border border-[var(--color-accent)]/40 bg-[var(--color-surface-subtle)] p-4">
        <div className="mb-3 flex items-center justify-between text-xs font-medium text-[var(--color-ink-secondary)]">
          <span>
            সম্পাদনা · {MCQ_TYPE_SHORT_LABELS[draft.type]} ({toBengaliNumber(startNumber)})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[var(--color-ink-secondary)] hover:bg-white"
            >
              <X className="h-3.5 w-3.5" />
              বাতিল
            </button>
            <button
              type="button"
              onClick={saveEdit}
              className="flex cursor-pointer items-center gap-1 rounded bg-[var(--color-accent)] px-2.5 py-1 text-white hover:bg-[var(--color-accent-hover)]"
            >
              <Check className="h-3.5 w-3.5" />
              সংরক্ষণ
            </button>
          </div>
        </div>

        {draft.type === 'simple' && (
          <div className="space-y-3">
            <textarea
              rows={2}
              value={draft.stem}
              onChange={(e) => setDraft({ ...draft, stem: e.target.value })}
              className="w-full rounded-md border border-[var(--color-line)] bg-white px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {OPTION_KEYS.map((key) => (
                <div key={key} className="flex items-center gap-2">
                  <span className="w-5 text-sm font-semibold">{key}.</span>
                  <input
                    type="text"
                    value={draft.options[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        options: { ...draft.options, [key]: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[var(--color-line)] bg-white px-2 py-1.5 text-sm focus:border-[var(--color-accent)] focus:outline-none"
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 font-medium">
                সঠিক উত্তর:
                <select
                  value={draft.correct}
                  onChange={(e) =>
                    setDraft({ ...draft, correct: e.target.value as OptionKey })
                  }
                  className="rounded border border-[var(--color-line)] bg-white px-2 py-1 text-sm"
                >
                  {OPTION_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
              <input
                type="text"
                value={draft.sourcePage ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, sourcePage: e.target.value })
                }
                placeholder="পৃষ্ঠা নং"
                className="w-20 rounded border border-[var(--color-line)] bg-white px-2 py-1 text-xs tabular-nums focus:border-[var(--color-accent)] focus:outline-none"
              />
              <input
                type="text"
                value={draft.sourceQuestionNo ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, sourceQuestionNo: e.target.value })
                }
                placeholder="প্রশ্ন নং"
                className="w-20 rounded border border-[var(--color-line)] bg-white px-2 py-1 text-xs tabular-nums focus:border-[var(--color-accent)] focus:outline-none"
              />
              <input
                type="text"
                value={draft.explanation ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, explanation: e.target.value })
                }
                placeholder="সংক্ষিপ্ত ব্যাখ্যা (ঐচ্ছিক)"
                className="flex-1 min-w-[140px] rounded border border-[var(--color-line)] bg-white px-2 py-1 text-xs focus:border-[var(--color-accent)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {draft.type === 'multiple' && (
          <div className="space-y-3">
            <input
              type="text"
              value={draft.stem}
              onChange={(e) => setDraft({ ...draft, stem: e.target.value })}
              className="w-full rounded-md border border-[var(--color-line)] bg-white px-2.5 py-1.5 text-sm focus:border-[var(--color-accent)] focus:outline-none"
            />
            <div className="space-y-1.5">
              {draft.statements.map((stmt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 text-right text-xs font-semibold">
                    {getRomanLabel(idx)}.
                  </span>
                  <input
                    type="text"
                    value={stmt}
                    onChange={(e) => {
                      const next: [string, string, string] = [...draft.statements];
                      next[idx] = e.target.value;
                      setDraft({ ...draft, statements: next });
                    }}
                    className="w-full rounded-md border border-[var(--color-line)] bg-white px-2 py-1.5 text-sm focus:border-[var(--color-accent)] focus:outline-none"
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {OPTION_KEYS.map((key) => (
                <div key={key} className="flex items-center gap-2">
                  <span className="w-5 text-sm font-semibold">{key}.</span>
                  <input
                    type="text"
                    value={draft.options[key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        options: { ...draft.options, [key]: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[var(--color-line)] bg-white px-2 py-1.5 text-sm focus:border-[var(--color-accent)] focus:outline-none"
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 font-medium">
                সঠিক উত্তর:
                <select
                  value={draft.correct}
                  onChange={(e) =>
                    setDraft({ ...draft, correct: e.target.value as OptionKey })
                  }
                  className="rounded border border-[var(--color-line)] bg-white px-2 py-1 text-sm"
                >
                  {OPTION_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
              <input
                type="text"
                value={draft.sourcePage ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, sourcePage: e.target.value })
                }
                placeholder="পৃষ্ঠা নং"
                className="w-20 rounded border border-[var(--color-line)] bg-white px-2 py-1 text-xs tabular-nums focus:border-[var(--color-accent)] focus:outline-none"
              />
              <input
                type="text"
                value={draft.sourceQuestionNo ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, sourceQuestionNo: e.target.value })
                }
                placeholder="প্রশ্ন নং"
                className="w-20 rounded border border-[var(--color-line)] bg-white px-2 py-1 text-xs tabular-nums focus:border-[var(--color-accent)] focus:outline-none"
              />
              <input
                type="text"
                value={draft.explanation ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, explanation: e.target.value })
                }
                placeholder="সংক্ষিপ্ত ব্যাখ্যা (ঐচ্ছিক)"
                className="flex-1 min-w-[140px] rounded border border-[var(--color-line)] bg-white px-2 py-1 text-xs focus:border-[var(--color-accent)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {draft.type === 'stimulus' && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]">
                উদ্দীপক
              </label>
              <textarea
                rows={3}
                value={draft.stimulus}
                onChange={(e) => setDraft({ ...draft, stimulus: e.target.value })}
                className="w-full rounded-md border border-[var(--color-line)] bg-white px-2.5 py-2 text-sm focus:border-[var(--color-accent)] focus:outline-none"
              />
            </div>
            {draft.questions.map((sub, qIdx) => (
              <div
                key={sub.id}
                className="space-y-2 border-t border-[var(--color-line)] pt-3"
              >
                <div className="text-xs font-semibold text-[var(--color-ink-secondary)]">
                  প্রশ্ন {toBengaliNumber(startNumber + qIdx)}
                </div>
                <input
                  type="text"
                  value={sub.stem}
                  onChange={(e) => {
                    const next = [...draft.questions];
                    next[qIdx] = { ...sub, stem: e.target.value };
                    setDraft({ ...draft, questions: next });
                  }}
                  className="w-full rounded-md border border-[var(--color-line)] bg-white px-2 py-1.5 text-sm focus:border-[var(--color-accent)] focus:outline-none"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {OPTION_KEYS.map((key) => (
                    <div key={key} className="flex items-center gap-2">
                      <span className="w-5 text-sm font-semibold">{key}.</span>
                      <input
                        type="text"
                        value={sub.options[key]}
                        onChange={(e) => {
                          const next = [...draft.questions];
                          next[qIdx] = {
                            ...sub,
                            options: { ...sub.options, [key]: e.target.value },
                          };
                          setDraft({ ...draft, questions: next });
                        }}
                        className="w-full rounded-md border border-[var(--color-line)] bg-white px-2 py-1.5 text-sm focus:border-[var(--color-accent)] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="flex items-center gap-1.5 font-medium">
                    সঠিক উত্তর:
                    <select
                      value={sub.correct}
                      onChange={(e) => {
                        const next = [...draft.questions];
                        next[qIdx] = {
                          ...sub,
                          correct: e.target.value as OptionKey,
                        };
                        setDraft({ ...draft, questions: next });
                      }}
                      className="rounded border border-[var(--color-line)] bg-white px-2 py-1 text-sm"
                    >
                      {OPTION_KEYS.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </label>
                  <input
                    type="text"
                    value={sub.sourcePage ?? draft.sourcePage ?? ''}
                    onChange={(e) => {
                      const next = [...draft.questions];
                      next[qIdx] = { ...sub, sourcePage: e.target.value };
                      setDraft({ ...draft, questions: next });
                    }}
                    placeholder="পৃষ্ঠা নং"
                    className="w-20 rounded border border-[var(--color-line)] bg-white px-2 py-1 text-xs tabular-nums focus:border-[var(--color-accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={sub.sourceQuestionNo ?? ''}
                    onChange={(e) => {
                      const next = [...draft.questions];
                      next[qIdx] = { ...sub, sourceQuestionNo: e.target.value };
                      setDraft({ ...draft, questions: next });
                    }}
                    placeholder="প্রশ্ন নং"
                    className="w-20 rounded border border-[var(--color-line)] bg-white px-2 py-1 text-xs tabular-nums focus:border-[var(--color-accent)] focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <article className="group relative break-inside-avoid border-b border-[var(--color-line)]/70 pb-4 last:border-b-0">
      {/* Subtle inline meta + hover actions */}
      <div className="no-print mb-1 flex items-center justify-between gap-2 text-[11.5px] text-[var(--color-ink-muted)]">
        <div className="flex items-center gap-1.5 truncate">
          <span>{MCQ_TYPE_SHORT_LABELS[block.type]}</span>
          {showAnswers && block.type !== 'stimulus' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[var(--color-accent)]">
                উত্তর: {block.correct}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            title="সম্পাদনা"
            onClick={startEdit}
            className="flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink)]"
          >
            <Pencil className="h-3 w-3" />
            <span className="hidden sm:inline">সম্পাদনা</span>
          </button>
          <button
            type="button"
            title={
              canRegenerate
                ? 'পুনরাবৃত্তি ছাড়া নতুন প্রশ্ন দিয়ে বদলান'
                : 'বদলাতে মূল PDF আপলোড করুন'
            }
            disabled={!canRegenerate || isRegenerating}
            onClick={() => onRegenerate(block)}
            className="flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isRegenerating ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            <span className="hidden sm:inline">বদলান</span>
          </button>
          <button
            type="button"
            title="মুছে ফেলুন"
            onClick={() => onDelete(block.id)}
            className="flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[var(--color-ink-secondary)] hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)]"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {block.type === 'simple' && (() => {
        const refText = showSourcePage
          ? formatSourceRef(block.sourcePage, block.sourceQuestionNo)
          : '';
        return (
          <div>
            <p className="text-[15px] leading-relaxed font-semibold text-[var(--color-ink)]">
              <span className="tabular-nums">{toBengaliNumber(startNumber)}।</span>{' '}
              {block.stem}
              {refText && (
                <span
                  title="উৎস PDF (পৃষ্ঠা নম্বর/প্রশ্ন নম্বর)"
                  className="ml-2 inline-block align-baseline font-[var(--font-mono)] text-[11.5px] font-normal text-[var(--color-ink-secondary)] tabular-nums"
                >
                  [{refText}]
                </span>
              )}
            </p>
            <OptionsGrid
              options={block.options}
              correct={block.correct}
              showAnswer={showAnswers}
            />
            {showAnswers && block.explanation && (
              <p className="mt-1.5 text-xs text-[var(--color-ink-secondary)]">
                ব্যাখ্যা: {block.explanation}
              </p>
            )}
          </div>
        );
      })()}

      {block.type === 'multiple' && (() => {
        const refText = showSourcePage
          ? formatSourceRef(block.sourcePage, block.sourceQuestionNo)
          : '';
        return (
          <div>
            <p className="text-[15px] leading-relaxed font-semibold text-[var(--color-ink)]">
              <span className="tabular-nums">{toBengaliNumber(startNumber)}।</span>{' '}
              {block.stem}
              {refText && (
                <span
                  title="উৎস PDF (পৃষ্ঠা নম্বর/প্রশ্ন নম্বর)"
                  className="ml-2 inline-block align-baseline font-[var(--font-mono)] text-[11.5px] font-normal text-[var(--color-ink-secondary)] tabular-nums"
                >
                  [{refText}]
                </span>
              )}
            </p>
            <ol className="mt-1.5 space-y-0.5 pl-5 text-[14.5px] leading-relaxed text-[var(--color-ink)]">
              {block.statements.map((stmt, idx) => (
                <li key={idx} className="list-none">
                  <span className="mr-1.5 font-semibold">{getRomanLabel(idx)}.</span>
                  {stmt}
                </li>
              ))}
            </ol>
            <p className="mt-1.5 text-[14.5px] font-semibold text-[var(--color-ink)]">
              {block.closingPrompt || 'নিচের কোনটি সঠিক?'}
            </p>
            <OptionsGrid
              options={block.options}
              correct={block.correct}
              showAnswer={showAnswers}
            />
            {showAnswers && block.explanation && (
              <p className="mt-1.5 text-xs text-[var(--color-ink-secondary)]">
                ব্যাখ্যা: {block.explanation}
              </p>
            )}
          </div>
        );
      })()}

      {block.type === 'stimulus' && (
        <div className="space-y-3">
          <p className="text-[14.5px] font-semibold italic text-[var(--color-accent)]">
            {formatStimulusHeader(startNumber, block.questions.length)}
          </p>
          <div className="rounded-md border border-[var(--color-line)] bg-[var(--color-surface-subtle)] px-3.5 py-2.5 text-[14.5px] leading-relaxed text-[var(--color-ink)]">
            {block.stimulus}
          </div>

          <div className="space-y-3.5 pt-0.5">
            {block.questions.map((sub, idx) => {
              const subRef = showSourcePage
                ? formatSourceRef(
                    sub.sourcePage ?? block.sourcePage,
                    sub.sourceQuestionNo ?? block.sourceQuestionNo
                  )
                : '';
              return (
              <div key={sub.id}>
                <p className="text-[15px] leading-relaxed font-semibold text-[var(--color-ink)]">
                  <span className="tabular-nums">
                    {toBengaliNumber(startNumber + idx)}।
                  </span>{' '}
                  {sub.stem}
                  {subRef && (
                    <span
                      title="উৎস PDF (পৃষ্ঠা নম্বর/প্রশ্ন নম্বর)"
                      className="ml-2 inline-block align-baseline font-[var(--font-mono)] text-[11.5px] font-normal text-[var(--color-ink-secondary)] tabular-nums"
                    >
                      [{subRef}]
                    </span>
                  )}
                </p>
                {sub.statements && sub.statements.length > 0 && (
                  <ol className="mt-1 space-y-0.5 pl-5 text-[14.5px] leading-relaxed text-[var(--color-ink)]">
                    {sub.statements.map((stmt, sIdx) => (
                      <li key={sIdx} className="list-none">
                        <span className="mr-1.5 font-semibold">
                          {getRomanLabel(sIdx)}.
                        </span>
                        {stmt}
                      </li>
                    ))}
                  </ol>
                )}
                {sub.closingPrompt && (
                  <p className="mt-1 text-[14.5px] font-semibold text-[var(--color-ink)]">
                    {sub.closingPrompt}
                  </p>
                )}
                <OptionsGrid
                  options={sub.options}
                  correct={sub.correct}
                  showAnswer={showAnswers}
                />
                {showAnswers && sub.explanation && (
                  <p className="mt-1 text-xs text-[var(--color-ink-secondary)]">
                    ব্যাখ্যা: {sub.explanation}
                  </p>
                )}
              </div>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}
