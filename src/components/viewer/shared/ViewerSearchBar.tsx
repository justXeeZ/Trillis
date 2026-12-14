import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';
import { ViewerToolbarButton } from './ViewerToolbarButton';

export interface ViewerSearchBarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  matchCount: number;
  activeMatchIndex: number;
  onStepMatch: (delta: number) => void;
  placeholder?: string;
  ariaLabel?: string;
  buttonLabel?: string;
  buttonAriaLabel?: string;
  countLabel?: string;
  hideStepControls?: boolean;
  alwaysShowButtonLabel?: boolean;
  countTestId?: string;
  registerEscapeHandler?: RegisterEscapeHandler;
}

export function ViewerSearchBar({
  open,
  onOpenChange,
  query,
  onQueryChange,
  matchCount,
  activeMatchIndex,
  onStepMatch,
  placeholder = 'Search document...',
  ariaLabel = 'Search document',
  buttonLabel = 'Search',
  buttonAriaLabel = 'Search in document',
  countLabel,
  hideStepControls = false,
  alwaysShowButtonLabel = false,
  countTestId,
  registerEscapeHandler,
}: ViewerSearchBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open || !registerEscapeHandler) return undefined;
    return registerEscapeHandler(() => {
      onOpenChange(false);
      return true;
    });
  }, [open, onOpenChange, registerEscapeHandler]);

  const handleToggle = () => {
    if (open) {
      onOpenChange(false);
      return;
    }
    onOpenChange(true);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  return (
    <>
      <ViewerToolbarButton
        active={open || query.trim().length > 0}
        aria-pressed={open}
        aria-expanded={open}
        onClick={handleToggle}
        aria-label={buttonAriaLabel}
        title={buttonLabel}
        className={alwaysShowButtonLabel ? 'px-2' : 'px-1.5 sm:px-2'}
      >
        <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className={alwaysShowButtonLabel ? undefined : 'hidden sm:inline'}>
          {buttonLabel}
        </span>
      </ViewerToolbarButton>

      {open ? (
        <div className="pointer-events-none absolute inset-x-0 top-full z-30 flex justify-end px-2.5 pt-2 sm:px-3">
          <div
            role="search"
            aria-label={`${ariaLabel} bar`}
            className="pointer-events-auto flex w-64 max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-1)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] shadow-md focus-within:border-[var(--border-focus)] sm:w-80"
          >
            <Search
              className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (!hideStepControls && e.key === 'Enter' && matchCount > 0) {
                  e.preventDefault();
                  onStepMatch(e.shiftKey ? -1 : 1);
                } else if (e.key === 'Escape') {
                  e.stopPropagation();
                  onOpenChange(false);
                }
              }}
              placeholder={placeholder}
              aria-label={ariaLabel}
              className="h-6 min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {query.trim().length > 0 ? (
              <span
                data-testid={countTestId}
                aria-live="polite"
                className="shrink-0 px-1 font-mono text-[11px] tabular-nums text-[var(--text-muted)]"
              >
                {countLabel ?? (matchCount > 0 ? `${activeMatchIndex + 1}/${matchCount}` : '0/0')}
              </span>
            ) : null}
            {!hideStepControls ? (
              <>
                <button
                  type="button"
                  onClick={() => onStepMatch(-1)}
                  disabled={matchCount === 0}
                  aria-label="Previous match"
                  className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] disabled:opacity-35`}
                >
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onStepMatch(1)}
                  disabled={matchCount === 0}
                  aria-label="Next match"
                  className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] disabled:opacity-35`}
                >
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                onOpenChange(false);
              }}
              aria-label="Close search"
              className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
