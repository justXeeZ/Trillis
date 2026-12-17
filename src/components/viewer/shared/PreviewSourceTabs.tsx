import { Code2, Eye } from 'lucide-react';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';

export type PreviewSourceMode = 'preview' | 'source';

export interface PreviewSourceTabsProps {
  mode: PreviewSourceMode;
  onChange: (mode: PreviewSourceMode) => void;
  previewLabel?: string;
  sourceLabel?: string;
}

export function PreviewSourceTabs({
  mode,
  onChange,
  previewLabel = 'Preview',
  sourceLabel = 'Source',
}: PreviewSourceTabsProps) {
  const options: ReadonlyArray<{ id: PreviewSourceMode; label: string; icon: typeof Eye }> = [
    { id: 'preview', label: previewLabel, icon: Eye },
    { id: 'source', label: sourceLabel, icon: Code2 },
  ];

  return (
    <div
      role="tablist"
      aria-label="View mode"
      className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-0.5"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = mode === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
            className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
              active
                ? 'bg-[var(--solid-bg)] text-[var(--solid-text)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
