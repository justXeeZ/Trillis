import { useRef, useState, type FormEvent } from 'react';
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
  editable = false,
  ariaLabelPrefix,
  variant = 'toolbar',
  counterTestId,
}: ViewerPageNavProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(current));
  const inputRef = useRef<HTMLInputElement | null>(null);

  const lowerPrefix = ariaLabelPrefix.toLowerCase();
  const displayedValue = isEditing ? draft : String(current);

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
    inputRef.current?.blur();
  };

  return (
    <div className="flex shrink-0 items-center gap-1">
      <ViewerToolbarButton
        variant={variant}
        iconOnly
        onClick={() => onChange(Math.max(1, current - 1))}
        disabled={current <= 1}
        aria-label={`Previous ${lowerPrefix}`}
        title={`Previous ${lowerPrefix}`}
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
      </ViewerToolbarButton>

      {editable ? (
        <form onSubmit={handleSubmit} data-testid={counterTestId} className="flex items-center gap-1">
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            aria-label={`Current ${lowerPrefix}`}
            value={displayedValue}
            onFocus={() => {
              setDraft(String(current));
              setIsEditing(true);
            }}
            onChange={(e) => {
              setDraft(e.target.value);
              if (!isEditing) {
                setIsEditing(true);
              }
            }}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                setIsEditing(false);
                setDraft(String(current));
                inputRef.current?.blur();
              }
            }}
            className="h-7 w-11 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] px-1.5 text-center font-mono text-xs tabular-nums text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none"
          />
          <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
            / {total}
          </span>
        </form>
      ) : (
        <span
          data-testid={counterTestId}
          className="min-w-[3rem] px-1 text-center font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]"
        >
          {current} / {total}
        </span>
      )}

      <ViewerToolbarButton
        variant={variant}
        iconOnly
        onClick={() => onChange(Math.min(total, current + 1))}
        disabled={total <= 0 || current >= total}
        aria-label={`Next ${lowerPrefix}`}
        title={`Next ${lowerPrefix}`}
      >
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </ViewerToolbarButton>
    </div>
  );
}
