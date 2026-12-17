import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import { PinnedPanelLayout } from '@/components/ui/PinnedPanelLayout';

export interface ModalSideDrawerProps {
  open: boolean;
  side: 'left' | 'right';
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  breakpointClassName?: string;
  panelWidthClassName?: string;
  panelTestId?: string;
}

const TRANSITION_MS = 200;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches)
  );
}

export function ModalSideDrawer({
  open,
  side,
  title,
  subtitle,
  icon,
  closeLabel = 'Close questions drawer',
  onClose,
  children,
  footer,
  breakpointClassName = 'lg:hidden',
  panelWidthClassName = 'w-[min(280px,84%)]',
  panelTestId,
}: ModalSideDrawerProps) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(open);

  useEffect(() => {
    if (open) {
      if (!wasOpenRef.current || !previousFocusRef.current) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
      }
      wasOpenRef.current = true;
      setMounted(true);
      if (prefersReducedMotion()) {
        setVisible(true);
      }
      return undefined;
    }

    if (!wasOpenRef.current) {
      return undefined;
    }
    wasOpenRef.current = false;
    setVisible(false);
    if (previousFocusRef.current && previousFocusRef.current.isConnected) {
      previousFocusRef.current.focus();
    }
    previousFocusRef.current = null;
    if (prefersReducedMotion()) {
      setMounted(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setMounted(false), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open || !mounted) return undefined;
    if (prefersReducedMotion()) {
      panelRef.current?.focus({ preventScroll: true });
      setVisible(true);
      return undefined;
    }
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true });
      raf2 = window.requestAnimationFrame(() => setVisible(true));
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [open, mounted]);

  if (!mounted) return null;

  const isLeft = side === 'left';
  const slideClass = isLeft
    ? visible
      ? 'translate-x-0'
      : '-translate-x-full'
    : visible
      ? 'translate-x-0'
      : 'translate-x-full';

  return (
    <div
      aria-hidden={!open || undefined}
      inert={!open}
      className={`${open ? 'pointer-events-auto' : 'pointer-events-none'} absolute inset-0 z-30 overflow-hidden ${breakpointClassName}`.trim()}
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`absolute inset-0 bg-[var(--backdrop-drawer)] transition-opacity duration-200 ease-out motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        ref={panelRef}
        data-testid={panelTestId}
        tabIndex={-1}
        role="region"
        aria-label={title}
        className={`absolute top-0 bottom-0 flex ${panelWidthClassName} flex-col overflow-hidden bg-[var(--surface-2)] text-[var(--text-primary)] shadow-2xl will-change-transform transition-transform duration-200 ease-out motion-reduce:transition-none focus:outline-0 ${
          isLeft
            ? 'left-0 border-r border-[var(--border-subtle)]'
            : 'right-0 border-l border-[var(--border-subtle)]'
        } ${slideClass}`}
      >
        <PinnedPanelLayout
          dividers
          header={
            <>
              <div className={`min-w-0 ${isLeft ? 'text-left' : 'text-right'}`}>
                <div
                  className={`flex items-center gap-1.5 ${isLeft ? 'justify-start' : 'justify-end'}`}
                >
                  {icon}
                  <h3 className="truncate text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {title}
                  </h3>
                </div>
                {subtitle && (
                  <div className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                    {subtitle}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                className={`${TOUCH_TARGET_44_CLASS} inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
              >
                {isLeft ? (
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </>
          }
          headerClassName={`flex items-center justify-between gap-2 bg-[var(--surface-1)] px-3.5 py-2.5 ${
            isLeft ? 'flex-row' : 'flex-row-reverse'
          }`}
          bodyClassName="p-3"
          footer={footer}
          footerClassName="bg-[var(--surface-1)] px-3.5 py-2.5"
        >
          {children}
        </PinnedPanelLayout>
      </aside>
    </div>
  );
}
