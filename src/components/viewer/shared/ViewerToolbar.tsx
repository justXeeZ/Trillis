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
      className={`flex min-h-11 items-center justify-between gap-x-2.5 gap-y-2 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs max-lg:flex-nowrap max-lg:overflow-x-auto max-lg:overscroll-x-contain lg:flex-wrap lg:px-3 ${className}`.trim()}
    >
      {left ? <div className="flex shrink-0 items-center gap-1.5">{left}</div> : null}
      {center ? <div className="flex shrink-0 items-center gap-1.5">{center}</div> : null}
      {right ? <div className="ml-auto flex shrink-0 items-center gap-1.5">{right}</div> : null}
    </div>
  );
}
