import { useEffect, useLayoutEffect, useRef } from 'react';
import { clampZoomValue } from '@/lib/canvasViewport';

export interface UseTouchPinchZoomOptions {
  /** Scroll/stage element where touch listeners attach (reactive state node preferred). */
  container: HTMLElement | null;
  /** Optional inner element receiving temporary live CSS `scale()` preview during an active pinch. */
  previewTarget?: HTMLElement | null;
  /** Commit zoom directly per animation frame instead of applying CSS transform preview (preserves sticky children). */
  liveZoom?: boolean;
  zoom: number;
  minZoom: number;
  maxZoom: number;
  enabled?: boolean;
  onCommitZoom: (nextZoom: number) => void;
  /** Optional 1-finger horizontal swipe navigation (used when zoomed-to-fit on Slide Decks). */
  swipeEnabled?: boolean;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

interface PinchState {
  startDist: number;
  startZoom: number;
  pendingZoom: number;
  relX: number;
  relY: number;
  originX: number;
  originY: number;
  anchorContentX: number;
  anchorContentY: number;
  startMidX: number;
  startMidY: number;
  lastMidX: number;
  lastMidY: number;
}

interface SwipeState {
  startX: number;
  startY: number;
  startTime: number;
}

const MIN_PINCH_DELTA = 0.005;
const SWIPE_MIN_DISTANCE_PX = 48;
const SWIPE_MAX_DURATION_MS = 600;
const SWIPE_DIRECTION_RATIO = 1.4;
const INTERACTIVE_TARGET_SELECTOR = 'button, a, input, select, textarea, [role="button"]';

function getTouchDistance(t1: Touch, t2: Touch): number {
  return Math.max(1, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
}

/**
 * Layers 2-finger pinch-to-zoom (and optional Fit-mode horizontal swipe) over
 * scrollable native viewer containers without replacing native momentum scroll.
 */
export function useTouchPinchZoom(options: UseTouchPinchZoomOptions): void {
  const { container, enabled = true } = options;

  const optsRef = useRef(options);
  useLayoutEffect(() => {
    optsRef.current = options;
  });

  useEffect(() => {
    if (!container || !enabled) return undefined;

    let pinch: PinchState | null = null;
    let swipe: SwipeState | null = null;
    let liveRafId: number | null = null;
    let pendingLiveUpdate: { zoom: number; midX: number; midY: number } | null = null;

    const clearPreviewTransform = () => {
      const target = optsRef.current.previewTarget;
      if (!target) return;
      target.style.transform = '';
      target.style.transformOrigin = '';
    };

    const cancelPendingLiveRaf = () => {
      if (liveRafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(liveRafId);
      }
      liveRafId = null;
      pendingLiveUpdate = null;
    };

    const handleTouchStart = (e: TouchEvent) => {
      const current = optsRef.current;

      if (e.touches.length === 2) {
        swipe = null;
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const startDist = getTouchDistance(t1, t2);
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const rect = container.getBoundingClientRect();
        const relX = midX - rect.left;
        const relY = midY - rect.top;
        const safeStartZoom = current.zoom > 0 ? current.zoom : 1;

        const target = current.previewTarget;
        const targetRect = target ? target.getBoundingClientRect() : rect;

        pinch = {
          startDist,
          startZoom: safeStartZoom,
          pendingZoom: safeStartZoom,
          relX,
          relY,
          originX: midX - targetRect.left,
          originY: midY - targetRect.top,
          anchorContentX: (container.scrollLeft + relX) / safeStartZoom,
          anchorContentY: (container.scrollTop + relY) / safeStartZoom,
          startMidX: midX,
          startMidY: midY,
          lastMidX: midX,
          lastMidY: midY,
        };
        return;
      }

      if (
        e.touches.length === 1 &&
        !pinch &&
        current.swipeEnabled &&
        !(e.target instanceof Element && e.target.closest(INTERACTIVE_TARGET_SELECTOR))
      ) {
        const t = e.touches[0];
        swipe = {
          startX: t.clientX,
          startY: t.clientY,
          startTime: Date.now(),
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const current = optsRef.current;

      if (e.touches.length >= 2) {
        if (!pinch) {
          handleTouchStart(e);
        }
        if (!pinch) return;

        // Prevent browser page pinch-zoom inside the viewer modal.
        if (e.cancelable) {
          e.preventDefault();
        }

        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = getTouchDistance(t1, t2);
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const nextZoom = clampZoomValue(
          pinch.startZoom * (dist / pinch.startDist),
          current.minZoom,
          current.maxZoom
        );
        pinch.pendingZoom = nextZoom;
        pinch.lastMidX = midX;
        pinch.lastMidY = midY;

        if (current.liveZoom) {
          const roundedZoom = Math.round(nextZoom * 100) / 100;
          const activePinch = pinch;
          pendingLiveUpdate = { zoom: roundedZoom, midX, midY };
          if (liveRafId === null && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            liveRafId = window.requestAnimationFrame(() => {
              liveRafId = null;
              const latest = pendingLiveUpdate;
              pendingLiveUpdate = null;
              if (!latest) return;
              optsRef.current.onCommitZoom(latest.zoom);
              window.requestAnimationFrame(() => {
                const containerRect = container.getBoundingClientRect();
                const currentRelX = latest.midX - containerRect.left;
                const currentRelY = latest.midY - containerRect.top;
                container.scrollLeft = Math.max(
                  0,
                  activePinch.anchorContentX * latest.zoom - currentRelX
                );
                container.scrollTop = Math.max(
                  0,
                  activePinch.anchorContentY * latest.zoom - currentRelY
                );
              });
            });
          }
          return;
        }

        const target = current.previewTarget;
        if (target) {
          const panDx = midX - pinch.startMidX;
          const panDy = midY - pinch.startMidY;
          const visualScale = nextZoom / pinch.startZoom;
          // Freeze origin at initial unscaled finger midpoint so repeated moves never drift.
          target.style.transformOrigin = `${pinch.originX}px ${pinch.originY}px`;
          target.style.transform = `translate3d(${panDx}px, ${panDy}px, 0) scale(${visualScale})`;
        }
        return;
      }

      if (swipe && e.touches.length === 1) {
        const t = e.touches[0];
        const dx = t.clientX - swipe.startX;
        const dy = t.clientY - swipe.startY;
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) && e.cancelable) {
          e.preventDefault();
        }
      }
    };

    const finishPinch = () => {
      if (!pinch) return;
      const finished = pinch;
      pinch = null;
      cancelPendingLiveRaf();
      clearPreviewTransform();

      const current = optsRef.current;
      if (Math.abs(finished.pendingZoom - finished.startZoom) > MIN_PINCH_DELTA) {
        const committedZoom = current.liveZoom
          ? Math.round(finished.pendingZoom * 100) / 100
          : finished.pendingZoom;
        current.onCommitZoom(committedZoom);
        const target = current.previewTarget;
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          window.requestAnimationFrame(() => {
            const containerRect = container.getBoundingClientRect();
            const endRelX = finished.lastMidX - containerRect.left;
            const endRelY = finished.lastMidY - containerRect.top;
            if (target && target.isConnected && !current.liveZoom) {
              const targetRect = target.getBoundingClientRect();
              const targetOffsetLeft = targetRect.left - containerRect.left + container.scrollLeft;
              const targetOffsetTop = targetRect.top - containerRect.top + container.scrollTop;
              const visualScale = committedZoom / finished.startZoom;
              container.scrollLeft = Math.max(
                0,
                targetOffsetLeft + finished.originX * visualScale - endRelX
              );
              container.scrollTop = Math.max(
                0,
                targetOffsetTop + finished.originY * visualScale - endRelY
              );
            } else {
              container.scrollLeft = Math.max(
                0,
                finished.anchorContentX * committedZoom - endRelX
              );
              container.scrollTop = Math.max(
                0,
                finished.anchorContentY * committedZoom - endRelY
              );
            }
          });
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (pinch && e.touches.length < 2) {
        finishPinch();
        return;
      }

      if (swipe && e.touches.length === 0 && e.changedTouches.length === 1) {
        const finishedSwipe = swipe;
        swipe = null;
        const current = optsRef.current;
        if (!current.swipeEnabled) return;

        const t = e.changedTouches[0];
        const dx = t.clientX - finishedSwipe.startX;
        const dy = t.clientY - finishedSwipe.startY;
        const elapsed = Date.now() - finishedSwipe.startTime;

        if (
          elapsed <= SWIPE_MAX_DURATION_MS &&
          Math.abs(dx) >= SWIPE_MIN_DISTANCE_PX &&
          Math.abs(dx) > Math.abs(dy) * SWIPE_DIRECTION_RATIO
        ) {
          if (dx < 0) {
            current.onSwipeLeft?.();
          } else {
            current.onSwipeRight?.();
          }
        }
      }
    };

    const handleTouchCancel = () => {
      swipe = null;
      finishPinch();
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('touchcancel', handleTouchCancel, { passive: true });

    return () => {
      cancelPendingLiveRaf();
      clearPreviewTransform();
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchCancel);
    };
  }, [container, enabled]);
}
