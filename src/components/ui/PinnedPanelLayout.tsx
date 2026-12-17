import type { ReactNode } from 'react';

export interface PinnedPanelLayoutProps {
  header: ReactNode;
  footer?: ReactNode;
  dividers?: boolean;
  headerClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
  children: ReactNode;
}

/**
 * Three-slot flex panel layout with a pinned header, isolated scrollable body,
 * and optional pinned footer. Pass dividers for full-bleed hairline separators
 * (e.g., drawers and side panes).
 */
export function PinnedPanelLayout({
  header,
  footer,
  dividers = false,
  headerClassName = '',
  bodyClassName = '',
  footerClassName = '',
  children,
}: PinnedPanelLayoutProps) {
  return (
    <>
      <div
        className={`shrink-0 ${dividers ? 'border-b border-[var(--border-subtle)]' : ''} ${headerClassName}`.trim()}
      >
        {header}
      </div>

      <div
        className={`min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y ${bodyClassName}`.trim()}
      >
        {children}
      </div>

      {footer && (
        <div
          className={`shrink-0 ${dividers ? 'border-t border-[var(--border-subtle)]' : ''} ${footerClassName}`.trim()}
        >
          {footer}
        </div>
      )}
    </>
  );
}
