import type { PaperSettings } from '../types';

interface PaperSettingsDrawerProps {
  settings: PaperSettings;
  onChange: (next: PaperSettings) => void;
}

export function PaperSettingsDrawer({
  settings,
  onChange,
}: PaperSettingsDrawerProps) {
  const update = <K extends keyof PaperSettings>(
    key: K,
    value: PaperSettings[K]
  ) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="no-print mb-4 rounded-xl border border-[var(--color-line)] bg-white p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]">
            প্রতিষ্ঠানের নাম (ঐচ্ছিক)
          </label>
          <input
            type="text"
            value={settings.institution}
            onChange={(e) => update('institution', e.target.value)}
            placeholder="যেমন: সরকারি উচ্চ বিদ্যালয়"
            className="w-full rounded-md border border-[var(--color-line)] px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]">
            পরীক্ষার শিরোনাম
          </label>
          <input
            type="text"
            value={settings.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="বহুনির্বাচনি অভীক্ষা"
            className="w-full rounded-md border border-[var(--color-line)] px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]">
            বিষয়
          </label>
          <input
            type="text"
            value={settings.subject}
            onChange={(e) => update('subject', e.target.value)}
            placeholder="যেমন: জীববিজ্ঞান"
            className="w-full rounded-md border border-[var(--color-line)] px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]">
            শ্রেণি
          </label>
          <input
            type="text"
            value={settings.classLevel}
            onChange={(e) => update('classLevel', e.target.value)}
            placeholder="যেমন: নবম–দশম শ্রেণি"
            className="w-full rounded-md border border-[var(--color-line)] px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]">
            সময়
          </label>
          <input
            type="text"
            value={settings.duration}
            onChange={(e) => update('duration', e.target.value)}
            placeholder="৩০ মিনিট"
            className="w-full rounded-md border border-[var(--color-line)] px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]">
            পূর্ণমান (ফাঁকা রাখলে স্বয়ংক্রিয়)
          </label>
          <input
            type="text"
            value={settings.fullMarks}
            onChange={(e) => update('fullMarks', e.target.value)}
            placeholder="স্বয়ংক্রিয়"
            className="w-full rounded-md border border-[var(--color-line)] px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4">
        <label className="mb-1 block text-xs font-medium text-[var(--color-ink-secondary)]">
          নির্দেশনা (শিরোনামের নিচে)
        </label>
        <input
          type="text"
          value={settings.instructionText}
          onChange={(e) => update('instructionText', e.target.value)}
          className="w-full rounded-md border border-[var(--color-line)] px-2.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)] focus:outline-none"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--color-line)] pt-3.5 text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-[var(--color-ink)]">
          <input
            type="checkbox"
            checked={settings.showInstructions}
            onChange={(e) => update('showInstructions', e.target.checked)}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          নির্দেশনা দেখান
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[var(--color-ink)]">
          <input
            type="checkbox"
            checked={settings.includeAnswerKey}
            onChange={(e) => update('includeAnswerKey', e.target.checked)}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          Word ফাইলে উত্তরমালা যোগ করুন
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[var(--color-ink)]">
          <input
            type="checkbox"
            checked={settings.includeExplanations}
            onChange={(e) => update('includeExplanations', e.target.checked)}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          ব্যাখ্যা যোগ করুন
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[var(--color-ink)]">
          <input
            type="checkbox"
            checked={settings.includeSourcePage}
            onChange={(e) => update('includeSourcePage', e.target.checked)}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          প্রতিটি প্রশ্নের পাশে উৎস (পৃষ্ঠা/প্রশ্ন নং) দেখান
        </label>
      </div>
    </div>
  );
}
