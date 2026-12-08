import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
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

  const handleOpen = () => {
    onOpenChange(true);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  if (!open) {
    return (
      <ViewerToolbarButton
        onClick={handleOpen}
        aria-label="Search in document"
        title="Search"
      >
        <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Search</span>
      </ViewerToolbarButton>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] px-1.5 py-0.5 focus-within:border-[var(--border-focus)]">
      <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matchCount > 0) {
            e.preventDefault();
            onStepMatch(e.shiftKey ? -1 : 1);
          } else if (e.key === 'Escape') {
            e.stopPropagation();
            onOpenChange(false);
          }
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-6 w-28 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:w-36"
      />
      {query.trim().length > 0 ? (
        <span
          data-testid={countTestId}
          aria-live="polite"
          className="px-1 font-mono text-[11px] tabular-nums text-[var(--text-muted)]"
        >
          {matchCount > 0 ? `${activeMatchIndex + 1}/${matchCount}` : '0/0'}
        </span>
      ) : null}
      <button
        type="button"
        onClick={() => onStepMatch(-1)}
        disabled={matchCount === 0}
        aria-label="Previous match"
        className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] disabled:opacity-35"
      >
        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onStepMatch(1)}
        disabled={matchCount === 0}
        aria-label="Next match"
        className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] disabled:opacity-35"
      >
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => {
          onQueryChange('');
          onOpenChange(false);
        }}
        aria-label="Close search"
        className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
