import type { ReactNode } from 'react';

export interface ViewerToolbarProps {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  className?: string;
}

export function ViewerToolbar({
  left,
  center,
  right,
  className = '',
}: ViewerToolbarProps) {
  return (
    <div
      className={`flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-1.5 text-xs ${className}`.trim()}
    >
      {left ? <div className="flex min-w-0 items-center gap-2">{left}</div> : null}
      {center ? <div className="flex min-w-0 items-center gap-2">{center}</div> : null}
      {right ? <div className="ml-auto flex shrink-0 items-center gap-1.5 max-sm:gap-2.5">{right}</div> : null}
    </div>
  );
}
