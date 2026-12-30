import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileText } from 'lucide-react';

export type ActivePage = 'upload' | 'configure' | 'paper' | 'answers' | 'saved';

interface TopBarProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  hasPdf: boolean;
  hasQuestions: boolean;
  isExporting: boolean;
  onExport: (format: 'docx' | 'doc') => void;
}

export function TopBar({
  activePage,
  onSelectPage,
  hasPdf,
  hasQuestions,
  isExporting,
  onExport,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const navItems: { id: ActivePage; label: string; enabled: boolean }[] = [
    { id: 'upload', label: '১. PDF', enabled: true },
    { id: 'configure', label: '২. নির্বাচন', enabled: hasPdf },
    { id: 'paper', label: '৩. প্রশ্নপত্র', enabled: hasQuestions },
    { id: 'answers', label: 'উত্তরমালা', enabled: hasQuestions },
    { id: 'saved', label: 'সংরক্ষিত', enabled: true },
  ];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--color-line)] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectPage('upload')}
          className="cursor-pointer whitespace-nowrap shrink-0 font-[var(--font-display)] text-xl font-bold tracking-tight text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
        >
          প্রশ্নপত্র
        </button>

        {/* Zone 2: Simple step-by-step page navigation */}
        <nav
          aria-label="ধাপসমূহ"
          className="flex h-full items-center gap-4 overflow-x-auto sm:gap-7"
        >
          {navItems.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => onSelectPage(item.id)}
                className={`relative flex h-full items-center whitespace-nowrap shrink-0 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[var(--color-accent)] ${
                  active
                    ? 'cursor-pointer text-[var(--color-accent)]'
                    : item.enabled
                    ? 'cursor-pointer text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                    : 'cursor-not-allowed text-[var(--color-ink-muted)]/55'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-[2px] bg-[var(--color-accent)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary export action */}
        <div ref={menuRef} className="relative flex items-center shrink-0">
          <div className="flex items-stretch overflow-hidden rounded-lg">
            <button
              type="button"
              disabled={!hasQuestions || isExporting}
              onClick={() => onExport('docx')}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 bg-[var(--color-accent)] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:bg-slate-300 sm:px-4 sm:text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{isExporting ? 'তৈরি হচ্ছে...' : 'Word ডাউনলোড'}</span>
            </button>
            <button
              type="button"
              aria-label="অন্যান্য ফরম্যাট"
              disabled={!hasQuestions || isExporting}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex cursor-pointer items-center border-l border-white/20 bg-[var(--color-accent)] px-2 text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {menuOpen && hasQuestions && (
            <div className="absolute top-full right-0 mt-1.5 w-56 rounded-lg border border-[var(--color-line)] bg-white py-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExport('docx');
                }}
                className="flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2 text-left text-sm transition-colors hover:bg-[var(--color-surface-subtle)]"
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" />
                <div>
                  <div className="font-semibold text-[var(--color-ink)]">
                    .docx ফরম্যাট
                  </div>
                  <div className="text-xs text-[var(--color-ink-muted)]">
                    MS Word ও Google Docs এর জন্য
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExport('doc');
                }}
                className="flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2 text-left text-sm transition-colors hover:bg-[var(--color-surface-subtle)]"
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-ink-secondary)]" />
                <div>
                  <div className="font-semibold text-[var(--color-ink)]">
                    .doc ফরম্যাট
                  </div>
                  <div className="text-xs text-[var(--color-ink-muted)]">
                    পুরোনো Word ভার্সনের জন্য
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
