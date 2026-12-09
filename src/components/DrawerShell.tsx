import { useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { useDialogFocus } from '@/hooks/useDialogFocus';

interface DrawerShellProps {
  title: string;
  closeLabel?: string;
  onClose: () => void;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function DrawerShell({
  title,
  closeLabel = 'Close drawer',
  onClose,
  headerLeft,
  headerRight,
  footer,
  children,
}: DrawerShellProps) {
  const drawerRef = useRef<HTMLElement>(null);

  useDialogFocus({
    isOpen: true,
    containerRef: drawerRef,
    initialFocusRef: drawerRef,
    onEscape: onClose,
  });

  useBodyScrollLock(true);

  return (
    <>
      <div
        className="fixed inset-0 z-40 overscroll-contain bg-[var(--backdrop-drawer)] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed top-0 right-0 z-[45] flex h-dvh w-full flex-col overflow-y-auto overscroll-contain border-l border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 text-[var(--text-primary)] shadow-2xl focus:outline-0 sm:max-w-[600px] sm:p-6"
      >
        <div className="flex flex-nowrap items-center justify-between gap-1.5 border-b border-[var(--border-subtle)] pb-4 min-[410px]:gap-2">
          <div className="flex min-w-0 shrink-0 items-center gap-1 min-[410px]:gap-1.5">{headerLeft}</div>

          <div className="flex shrink-0 items-center gap-1.5 min-[410px]:gap-2">
            {headerRight}
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className={`${TOUCH_TARGET_44_CLASS} inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 py-5">{children}</div>

        {footer && (
          <div className="mt-auto border-t border-[var(--border-subtle)] pt-4">
            {footer}
          </div>
        )}
      </aside>
    </>
  );
}
