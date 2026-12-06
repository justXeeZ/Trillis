import { Ban, BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';
import type { LessonStatus } from '@/types/course';

interface StatusSegmentedControlProps {
  status: LessonStatus;
  onChange: (next: LessonStatus) => void;
  showReset?: boolean;
  itemRole?: 'button' | 'menuitem';
  ariaLabel?: string;
  compactMobile?: boolean;
}

export function StatusSegmentedControl({
  status,
  onChange,
  showReset = false,
  itemRole = 'button',
  ariaLabel = 'Item progress status',
  compactMobile = false,
}: StatusSegmentedControlProps) {
  const toggleStatus = (target: Exclude<LessonStatus, 'todo'>) => {
    onChange(status === target ? 'todo' : target);
  };

  const buttonRoleProps = (target: LessonStatus) =>
    itemRole === 'menuitem'
      ? { role: 'menuitem' as const }
      : { 'aria-pressed': status === target };

  const segmentLayoutClass = compactMobile
    ? `${TOUCH_TARGET_COMPACT_CLASS} gap-1 px-2 text-[11px] min-[370px]:px-1.5 min-[450px]:px-2 min-[450px]:text-xs sm:px-2.5`
    : 'gap-1 px-2.5 text-xs';
  const iconClass = compactMobile
    ? 'h-3.5 w-3.5 shrink-0 min-[370px]:h-3 min-[370px]:w-3 min-[450px]:h-3.5 min-[450px]:w-3.5'
    : 'h-3.5 w-3.5 shrink-0';
  const labelClass = compactMobile ? 'sr-only min-[370px]:not-sr-only' : undefined;

  return (
    <div
      role={itemRole === 'menuitem' ? 'menu' : 'group'}
      aria-label={ariaLabel}
      className="inline-flex h-8 shrink-0 items-center overflow-hidden rounded-md border border-[var(--border-strong)] bg-[var(--surface-inset)]"
    >
      <button
        type="button"
        title="Learning (L)"
        onClick={() => toggleStatus('learning')}
        className={`inline-flex h-full items-center whitespace-nowrap font-medium transition-colors hover:bg-[var(--surface-hover)] ${segmentLayoutClass} ${
          status === 'learning'
            ? 'bg-[var(--status-learning-bg)] text-[var(--status-learning-text)]'
            : 'text-[var(--text-secondary)]'
        }`}
        {...buttonRoleProps('learning')}
      >
        <BookOpen className={`${iconClass} text-[var(--status-learning-icon)]`} />
        <span className={labelClass}>Learning</span>
      </button>

      <button
        type="button"
        title="Done (D)"
        onClick={() => toggleStatus('done')}
        className={`inline-flex h-full items-center whitespace-nowrap border-l border-[var(--border-strong)] font-medium transition-colors hover:bg-[var(--surface-hover)] ${segmentLayoutClass} ${
          status === 'done'
            ? 'bg-[var(--status-done-bg)] text-[var(--status-done-text)]'
            : 'text-[var(--text-secondary)]'
        }`}
        {...buttonRoleProps('done')}
      >
        <CheckCircle2 className={`${iconClass} text-[var(--accent-done)]`} />
        <span className={labelClass}>Done</span>
      </button>

      <button
        type="button"
        title="Skip (S)"
        onClick={() => toggleStatus('skipped')}
        className={`inline-flex h-full items-center whitespace-nowrap border-l border-[var(--border-strong)] font-medium transition-colors hover:bg-[var(--surface-hover)] ${segmentLayoutClass} ${
          status === 'skipped'
            ? 'bg-[var(--status-skipped-bg)] text-[var(--status-skipped-text)]'
            : 'text-[var(--text-secondary)]'
        }`}
        {...buttonRoleProps('skipped')}
      >
        <Ban className={`${iconClass} text-[var(--status-skipped-text)]`} />
        <span className={labelClass}>Skip</span>
      </button>

      {showReset && status !== 'todo' && (
        <button
          type="button"
          title="Reset to Todo"
          aria-label="Reset to Todo"
          onClick={() => onChange('todo')}
          className="inline-flex h-full items-center gap-1 border-l border-[var(--border-strong)] px-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
          {...(itemRole === 'menuitem' ? { role: 'menuitem' as const } : {})}
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
