import { BookOpen, Moon, Sun } from 'lucide-react';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';
import type { ReadingTint } from '@/components/viewer/viewerTypes';

export interface ReadingTintToggleProps {
  tint: ReadingTint;
  onChange: (tint: ReadingTint) => void;
  alwaysShowLabels?: boolean;
}

const TINT_OPTIONS: ReadonlyArray<{
  value: ReadingTint;
  label: string;
  icon: typeof Sun;
}> = [
  { value: 'original', label: 'Original', icon: Sun },
  { value: 'cream', label: 'Cream', icon: BookOpen },
  { value: 'dark', label: 'Dark', icon: Moon },
];

export function ReadingTintToggle({
  tint,
  onChange,
  alwaysShowLabels = false,
}: ReadingTintToggleProps) {
  return (
    <div
      role="group"
      aria-label="Reading page tint"
      className="inline-flex shrink-0 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5"
    >
      {TINT_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = tint === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            aria-label={opt.label}
            title={opt.label}
            onClick={() => onChange(opt.value)}
            className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
              active
                ? 'bg-[var(--solid-bg)] text-[var(--solid-text)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className={alwaysShowLabels ? undefined : 'hidden lg:inline'}>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
