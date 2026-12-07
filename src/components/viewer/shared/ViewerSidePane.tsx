import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { ModalSideDrawer } from '@/components/ui/ModalSideDrawer';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

export interface ViewerSidePaneProps {
  open: boolean;
  side: 'left' | 'right';
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  closeLabel: string;
  onClose: () => void;
  registerEscapeHandler?: RegisterEscapeHandler;
  desktopWidthClassName?: string;
  desktopTestId?: string;
  children: ReactNode;
}

function isMobileViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return !window.matchMedia('(min-width: 768px)').matches;
}

export function ViewerSidePane({
  open,
  side,
  title,
  subtitle,
  icon,
  closeLabel,
  onClose,
  registerEscapeHandler,
  desktopWidthClassName = 'w-64',
  desktopTestId,
  children,
}: ViewerSidePaneProps) {
  useEffect(() => {
    if (!open || !registerEscapeHandler) return undefined;
    return registerEscapeHandler(() => {
      if (isMobileViewport()) {
        onClose();
        return true;
      }
      return false;
    });
  }, [open, onClose, registerEscapeHandler]);

  if (!open) return null;

  const borderClass =
    side === 'left'
      ? 'border-r border-[var(--border-subtle)]'
      : 'border-l border-[var(--border-subtle)]';

  return (
    <>
      <aside
        data-testid={desktopTestId}
        aria-label={title}
        className={`hidden ${desktopWidthClassName} shrink-0 flex-col ${borderClass} bg-[var(--surface-1)] md:flex`.trim()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {icon}
              <h3 className="truncate text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                {title}
              </h3>
            </div>
            {subtitle ? <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{subtitle}</div> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className={`${TOUCH_TARGET_44_CLASS} inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {children}
        </div>
      </aside>

      <ModalSideDrawer
        open={open}
        side={side}
        title={title}
        subtitle={subtitle}
        closeLabel={closeLabel}
        onClose={onClose}
        breakpointClassName="md:hidden"
      >
        <div className="overscroll-contain p-2">{children}</div>
      </ModalSideDrawer>
    </>
  );
}
