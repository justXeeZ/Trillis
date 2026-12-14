import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ViewerToolbarButton } from './ViewerToolbarButton';

export interface ViewerPageNavProps {
  current: number;
  total: number;
  onChange: (page: number) => void;
  editable?: boolean;
  ariaLabelPrefix: 'Page' | 'Slide' | 'Chapter';
  variant?: 'toolbar' | 'pill';
  counterTestId?: string;
}

export function ViewerPageNav({
  current,
  total,
  onChange,
  editable = true,
  ariaLabelPrefix,
  variant = 'toolbar',
  counterTestId,
}: ViewerPageNavProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(current));
  const inputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const lowerPrefix = ariaLabelPrefix.toLowerCase();

  useEffect(() => {
    if (!isEditing) return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, [isEditing]);

  const commitDraft = () => {
    if (!isEditing) return;
    const parsed = Number.parseInt(draft, 10);
    setIsEditing(false);
    if (Number.isFinite(parsed) && total > 0) {
      const clamped = Math.min(Math.max(parsed, 1), total);
      onChange(clamped);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    commitDraft();
  };

  const startEditing = () => {
    if (total <= 0) return;
    setDraft(String(current));
    setIsEditing(true);
  };

  return (
    <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
      <ViewerToolbarButton
        variant={variant}
        iconOnly
        onClick={() => onChange(Math.max(1, current - 1))}
        disabled={current <= 1}
        aria-label={`Previous ${lowerPrefix}`}
        title={`Previous ${lowerPrefix}`}
        className="w-6 sm:w-7"
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
      </ViewerToolbarButton>

      {editable ? (
        isEditing ? (
          <form
            onSubmit={handleSubmit}
            data-testid={counterTestId}
            className="flex items-center gap-0.5 sm:gap-1"
          >
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              aria-label={`Current ${lowerPrefix}`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitDraft}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setIsEditing(false);
                  setDraft(String(current));
                  window.requestAnimationFrame(() => triggerRef.current?.focus());
                }
              }}
              className="h-7 w-9 rounded-md border border-[var(--border-focus)] bg-[var(--surface-inset)] px-1 text-center font-mono text-xs tabular-nums text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]/30 sm:w-11 sm:px-1.5"
            />
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-muted)] sm:text-xs">
              /<span className="hidden sm:inline"> </span>
              {total}
            </span>
          </form>
        ) : (
          <ViewerToolbarButton
            ref={triggerRef}
            variant={variant}
            onClick={startEditing}
            disabled={total <= 0}
            aria-label={`Current ${lowerPrefix}, ${current} of ${total}. Click to jump`}
            title={`Jump to ${lowerPrefix}`}
            data-testid={counterTestId}
            className="min-w-[2.45rem] px-1 font-mono text-[11px] tabular-nums sm:min-w-[3.5rem] sm:px-2 sm:text-xs"
          >
            <span className="text-[var(--text-primary)]">{current}</span>
            <span className="text-[var(--text-muted)]">
              <span className="hidden sm:inline"> </span>/<span className="hidden sm:inline"> </span>
              {total}
            </span>
          </ViewerToolbarButton>
        )
      ) : (
        <span
          data-testid={counterTestId}
          className="min-w-0 px-0.5 text-center font-mono text-[11px] font-medium tabular-nums text-[var(--text-primary)] sm:min-w-[3rem] sm:px-1 sm:text-xs"
        >
          {current}
          <span className="hidden sm:inline"> </span>/<span className="hidden sm:inline"> </span>
          {total}
        </span>
      )}

      <ViewerToolbarButton
        variant={variant}
        iconOnly
        onClick={() => onChange(Math.min(total, current + 1))}
        disabled={total <= 0 || current >= total}
        aria-label={`Next ${lowerPrefix}`}
        title={`Next ${lowerPrefix}`}
        className="w-6 sm:w-7"
      >
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </ViewerToolbarButton>
    </div>
  );
}
