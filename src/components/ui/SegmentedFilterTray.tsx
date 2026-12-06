import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';

export interface SegmentedFilterOption<T extends string> {
  id: T;
  label: string;
}

export interface SegmentedFilterTrayProps<T extends string> {
  options: readonly SegmentedFilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedFilterTray<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: SegmentedFilterTrayProps<T>) {
  return (
    <div
      role={ariaLabel ? 'group' : undefined}
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center rounded border border-[var(--border-strong)] bg-[var(--surface-inset)] p-0.5 max-sm:gap-2 ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`${TOUCH_TARGET_44_CLASS} rounded px-2 py-0.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
              active
                ? 'bg-[var(--solid-bg)] font-semibold text-[var(--solid-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
