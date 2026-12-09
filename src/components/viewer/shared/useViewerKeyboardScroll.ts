import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { isTypingTarget } from '@/lib/domEvents';

export interface UseViewerKeyboardScrollOptions {
  enabled?: boolean;
  scrollElement?: HTMLElement | null | RefObject<HTMLElement | null>;
  stepPx?: number;
  onPrevPage?: () => void;
  onNextPage?: () => void;
  enablePageKeys?: boolean;
  allowHorizontalScroll?: boolean;
  onPanStep?: (dx: number, dy: number) => void;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches)
  );
}

function scrollBySafe(el: HTMLElement, dx: number, dy: number, smooth: boolean): void {
  if (typeof el.scrollBy === 'function') {
    el.scrollBy({
      left: dx,
      top: dy,
      behavior: smooth ? 'smooth' : 'auto',
    });
    return;
  }
  el.scrollLeft += dx;
  el.scrollTop += dy;
}

export function useViewerKeyboardScroll(options: UseViewerKeyboardScrollOptions): void {
  const { enabled = true } = options;

  const optsRef = useRef(options);
  useLayoutEffect(() => {
    optsRef.current = options;
  });

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      if (
        e.target instanceof Element &&
        e.target.closest('[role="menu"], [role="listbox"], [role="alertdialog"]')
      ) {
        return;
      }

      const currentOpts = optsRef.current;
      const stepPx = currentOpts.stepPx ?? 64;

      if (currentOpts.onPanStep) {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          currentOpts.onPanStep(0, stepPx);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          currentOpts.onPanStep(0, -stepPx);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          currentOpts.onPanStep(stepPx, 0);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          currentOpts.onPanStep(-stepPx, 0);
        }
        return;
      }

      const rawTarget = currentOpts.scrollElement;
      const scrollEl =
        rawTarget && typeof rawTarget === 'object' && 'current' in rawTarget
          ? rawTarget.current
          : (rawTarget ?? null);

      const smooth = !prefersReducedMotion();

      if (e.key === 'ArrowUp') {
        if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight) {
          e.preventDefault();
          scrollBySafe(scrollEl, 0, -stepPx, smooth);
        }
        return;
      }

      if (e.key === 'ArrowDown') {
        if (scrollEl && scrollEl.scrollHeight > scrollEl.clientHeight) {
          e.preventDefault();
          scrollBySafe(scrollEl, 0, stepPx, smooth);
        }
        return;
      }

      if (e.key === 'ArrowLeft' || (currentOpts.enablePageKeys && e.key === 'PageUp')) {
        if (currentOpts.onPrevPage) {
          e.preventDefault();
          currentOpts.onPrevPage();
          return;
        }
        if (
          e.key === 'ArrowLeft' &&
          currentOpts.allowHorizontalScroll !== false &&
          scrollEl &&
          scrollEl.scrollWidth > scrollEl.clientWidth
        ) {
          e.preventDefault();
          scrollBySafe(scrollEl, -stepPx, 0, smooth);
        }
        return;
      }

      if (e.key === 'ArrowRight' || (currentOpts.enablePageKeys && e.key === 'PageDown')) {
        if (currentOpts.onNextPage) {
          e.preventDefault();
          currentOpts.onNextPage();
          return;
        }
        if (
          e.key === 'ArrowRight' &&
          currentOpts.allowHorizontalScroll !== false &&
          scrollEl &&
          scrollEl.scrollWidth > scrollEl.clientWidth
        ) {
          e.preventDefault();
          scrollBySafe(scrollEl, stepPx, 0, smooth);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled]);
}
