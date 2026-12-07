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
      className={`pointer-events-auto flex max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-1)]/92 px-2.5 py-1.5 text-xs text-[var(--text-primary)] shadow-lg backdrop-blur-md transition-opacity duration-200 focus-within:opacity-100 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      } ${className}`.trim()}
    >
      {children}
    </div>
  );
}
