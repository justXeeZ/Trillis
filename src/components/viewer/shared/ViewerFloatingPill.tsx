import type { ReactNode } from 'react';

export interface ViewerFloatingPillProps {
  visible?: boolean;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
}

export function ViewerFloatingPill({
  visible = true,
  ariaLabel,
  children,
  className = '',
}: ViewerFloatingPillProps) {
  return (
    <div
      role="toolbar"
      aria-label={ariaLabel}
      className={`pointer-events-auto flex max-w-[calc(100%-1rem)] flex-wrap items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-1)] px-2 py-1.5 text-xs text-[var(--text-primary)] shadow-md transition-opacity duration-200 focus-within:opacity-100 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      } ${className}`.trim()}
    >
      {children}
    </div>
  );
}
