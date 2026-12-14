import type { ReactNode } from 'react';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';

export interface SegmentedFilterOption<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedFilterTrayProps<T extends string> {
  options: readonly SegmentedFilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  size?: 'xs' | 'sm';
  surface?: 'inset' | 'surface-1';
  className?: string;
}

export function SegmentedFilterTray<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'sm',
  surface = 'inset',
  className = '',
}: SegmentedFilterTrayProps<T>) {
  const surfaceClass =
    surface === 'surface-1' ? 'bg-[var(--surface-1)]' : 'bg-[var(--surface-inset)]';
  const itemSizeClass =
    size === 'xs' ? 'gap-1 px-2 py-0.5 text-[11px]' : 'gap-1 px-2 py-0.5 text-xs';

  return (
    <div
      role={ariaLabel ? 'group' : undefined}
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center rounded-md border border-[var(--border-strong)] ${surfaceClass} p-0.5 ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex items-center rounded font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${itemSizeClass} ${
              active
                ? 'bg-[var(--solid-bg)] font-semibold text-[var(--solid-text)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
