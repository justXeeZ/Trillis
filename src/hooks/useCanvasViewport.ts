import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import {
  buildCanvasTransform,
  clampCanvasPan,
  clampZoomValue,
  computePanBounds,
  DEFAULT_PAN_SLACK,
  normalizeWheelZoomFactor,
  zoomAroundPoint,
  type OriginMode,
  type Point,
  type Size,
} from '@/lib/canvasViewport';

export type WheelBehavior = 'zoom' | 'pan-and-ctrl-zoom';

export interface ExtraPanBounds {
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}

export interface UseCanvasViewportOptions {
  viewportRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLElement | null>;
  contentSize: Size;
  originMode: OriginMode;
  minZoom: number;
  maxZoom: number;
  rotation?: number;
  slack?: number;
  wheelBehavior: WheelBehavior;
  chainVerticalScrollOnTouch?: boolean;
  ignoreDragSelector?: string;
  attachKey?: string | number | boolean;
  getExtraBounds?: (zoom: number, viewport: Size) => ExtraPanBounds | undefined;
  onUserInteract?: () => void;
  onZoomGesture?: () => void;
  onTap?: (viewportPoint: Point) => void;
  onDoubleTap?: (viewportPoint: Point) => void;
}

interface ActivePointer {
  x: number;
  y: number;
  type: string;
}

interface DragGesture {
  mode: 'drag';
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startPan: Point;
  moved: boolean;
  hadPinch: boolean;
}

interface PinchGesture {
  mode: 'pinch';
  startDist: number;
  startZoom: number;
  startPan: Point;
  startMid: Point;
  moved: boolean;
  hadPinch: boolean;
}

type ActiveGesture = DragGesture | PinchGesture | null;

const DRAG_THRESHOLD_PX = 5;
const DOUBLE_TAP_MAX_MS = 280;
const DOUBLE_TAP_MAX_DIST_PX = 32;
const WHEEL_IDLE_MS = 120;

function getViewportInnerSize(el: HTMLElement | null): Size {
  if (!el) return { width: 0, height: 0 };
  const rawW = el.clientWidth || el.getBoundingClientRect().width || 0;
  const rawH = el.clientHeight || el.getBoundingClientRect().height || 0;
  if (rawW <= 0 && rawH <= 0) return { width: 0, height: 0 };
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return { width: rawW, height: rawH };
  }
  const style = window.getComputedStyle(el);
  const padX = (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0);
  const padY = (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0);
  return {
    width: Math.max(0, rawW - padX),
    height: Math.max(0, rawH - padY),
  };
}

function getClientToViewportPoint(el: HTMLElement | null, clientX: number, clientY: number): Point {
  if (!el) return { x: clientX, y: clientY };
  const rect = el.getBoundingClientRect();
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return { x: clientX - rect.left, y: clientY - rect.top };
  }
  const style = window.getComputedStyle(el);
  const padLeft = Number.parseFloat(style.paddingLeft) || 0;
  const padTop = Number.parseFloat(style.paddingTop) || 0;
  return {
    x: clientX - rect.left - padLeft,
    y: clientY - rect.top - padTop,
  };
}

function scrollNearestVerticalParent(el: HTMLElement | null, deltaY: number): void {
  if (deltaY === 0 || typeof window === 'undefined') return;
  let current = el?.parentElement ?? null;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      current.scrollHeight > current.clientHeight + 1
    ) {
      current.scrollBy({ top: deltaY, behavior: 'auto' });
      return;
    }
    current = current.parentElement;
  }
  if (typeof window.scrollBy === 'function') {
    window.scrollBy(0, deltaY);
  }
}

export function useCanvasViewport(options: UseCanvasViewportOptions) {
  const {
    viewportRef,
    contentRef,
    rotation,
    attachKey,
  } = options;

  const [zoom, setZoomState] = useState(1);
  const [pan, setPanState] = useState<Point>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isPinching, setIsPinching] = useState(false);
  const [isWheeling, setIsWheeling] = useState(false);
  const [viewportSize, setViewportSize] = useState<Size>({ width: 0, height: 0 });

  const liveRef = useRef<{ zoom: number; pan: Point }>({ zoom: 1, pan: { x: 0, y: 0 } });
  const viewportSizeRef = useRef<Size>({ width: 0, height: 0 });
  const pointersRef = useRef<Map<number, ActivePointer>>(new Map());
  const gestureRef = useRef<ActiveGesture>(null);
  const suppressClickRef = useRef(false);
  const wheelTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const optsRef = useRef(options);
  useLayoutEffect(() => {
    optsRef.current = options;
  });

  const measureViewport = useCallback((): Size => {
    const measured = getViewportInnerSize(viewportRef.current);
    viewportSizeRef.current = measured;
    return measured;
  }, [viewportRef]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const update = () => {
      const next = getViewportInnerSize(el);
      viewportSizeRef.current = next;
      setViewportSize((prev) =>
        prev.width === next.width && prev.height === next.height ? prev : next
      );
    };
    update();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [viewportRef, attachKey]);

  useEffect(() => {
    return () => {
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
        wheelTimerRef.current = null;
      }
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
    };
  }, []);

  const getClampOptions = useCallback(
    (targetZoom: number, vpOverride?: Size, rotationOverride?: number) => {
      const currentOpts = optsRef.current;
      const vp = vpOverride ?? measureViewport();
      const extra = currentOpts.getExtraBounds?.(targetZoom, vp);
      return {
        viewport: vp,
        content: currentOpts.contentSize,
        zoom: targetZoom,
        rotation: rotationOverride ?? currentOpts.rotation ?? 0,
        originMode: currentOpts.originMode,
        slack: currentOpts.slack ?? DEFAULT_PAN_SLACK,
        extraMinX: extra?.minX,
        extraMaxX: extra?.maxX,
        extraMinY: extra?.minY,
        extraMaxY: extra?.maxY,
      };
    },
    [measureViewport]
  );

  const clampPanFor = useCallback(
    (rawPan: Point, targetZoom: number, vpOverride?: Size, rotationOverride?: number): Point =>
      clampCanvasPan(rawPan, getClampOptions(targetZoom, vpOverride, rotationOverride)),
    [getClampOptions]
  );

  const writeDomTransform = useCallback(
    (nextPan: Point, nextZoom: number) => {
      const el = contentRef.current;
      if (el) {
        el.style.transform = buildCanvasTransform(nextPan, nextZoom, optsRef.current.rotation);
      }
    },
    [contentRef]
  );

  // Keep DOM transform pinned to liveRef during active gestures even if React re-renders.
  useLayoutEffect(() => {
    if (gestureRef.current && gestureRef.current.moved) {
      writeDomTransform(liveRef.current.pan, liveRef.current.zoom);
    }
  });

  const setViewportTransform = useCallback(
    (
      nextZoom: number,
      nextPan: Point,
      clamp = true,
      rotationOverride?: number
    ) => {
      const currentOpts = optsRef.current;
      const clampedZoom = clamp
        ? clampZoomValue(nextZoom, currentOpts.minZoom, currentOpts.maxZoom)
        : Number.isFinite(nextZoom) && nextZoom > 0
          ? Math.round(nextZoom * 1000) / 1000
          : 1;
      const finalPan = clamp
        ? clampPanFor(nextPan, clampedZoom, undefined, rotationOverride)
        : nextPan;
      liveRef.current = { zoom: clampedZoom, pan: finalPan };
      setZoomState(clampedZoom);
      setPanState(finalPan);
    },
    [clampPanFor]
  );

  const zoomTo = useCallback(
    (nextZoom: number, focalPoint?: Point, markUserInteracted = true) => {
      const currentOpts = optsRef.current;
      if (markUserInteracted) {
        currentOpts.onUserInteract?.();
      }
      const vp = measureViewport();
      const clampedZoom = clampZoomValue(nextZoom, currentOpts.minZoom, currentOpts.maxZoom);
      const focal = focalPoint ?? { x: vp.width / 2, y: vp.height / 2 };
      const rawPan = zoomAroundPoint(
        liveRef.current.pan,
        liveRef.current.zoom,
        clampedZoom,
        focal,
        vp,
        currentOpts.originMode
      );
      const clampedPan = clampPanFor(rawPan, clampedZoom, vp);
      liveRef.current = { zoom: clampedZoom, pan: clampedPan };
      setZoomState(clampedZoom);
      setPanState(clampedPan);
    },
    [clampPanFor, measureViewport]
  );

  const reclampCurrentPan = useCallback(
    (rotationOverride?: number) => {
      const clamped = clampPanFor(
        liveRef.current.pan,
        liveRef.current.zoom,
        undefined,
        rotationOverride
      );
      liveRef.current = { ...liveRef.current, pan: clamped };
      setPanState(clamped);
    },
    [clampPanFor]
  );

  const panBy = useCallback(
    (dx: number, dy: number) => {
      if (dx === 0 && dy === 0) return;
      const vp = measureViewport();
      const current = liveRef.current;
      const clampedPan = clampPanFor(
        { x: current.pan.x + dx, y: current.pan.y + dy },
        current.zoom,
        vp
      );
      if (clampedPan.x === current.pan.x && clampedPan.y === current.pan.y) {
        return;
      }
      optsRef.current.onUserInteract?.();
      liveRef.current = { zoom: current.zoom, pan: clampedPan };
      setPanState(clampedPan);
    },
    [clampPanFor, measureViewport]
  );

  const supportsPointerEvents =
    typeof window !== 'undefined' && 'PointerEvent' in window;

  const isDragActive = useCallback(
    () => gestureRef.current !== null && gestureRef.current.moved,
    []
  );

  const startPointer = useCallback(
    (
      pointerId: number,
      clientX: number,
      clientY: number,
      button: number,
      target: EventTarget | null,
      pointerType: string
    ) => {
      if (pointerType === 'mouse' && button !== 0) return false;
      const selector = optsRef.current.ignoreDragSelector;
      if (selector && target instanceof Element && target.closest(selector)) {
        return false;
      }

      suppressClickRef.current = false;
      pointersRef.current.set(pointerId, { x: clientX, y: clientY, type: pointerType });

      if (pointersRef.current.size === 1) {
        gestureRef.current = {
          mode: 'drag',
          pointerId,
          pointerType,
          startX: clientX,
          startY: clientY,
          lastX: clientX,
          lastY: clientY,
          startPan: { ...liveRef.current.pan },
          moved: false,
          hadPinch: false,
        };
        setIsDragging(true);
        setIsPinching(false);
        return true;
      }

      if (pointersRef.current.size >= 2) {
        if (tapTimerRef.current !== null) {
          window.clearTimeout(tapTimerRef.current);
          tapTimerRef.current = null;
        }
        lastTapRef.current = null;

        const [p1, p2] = Array.from(pointersRef.current.values());
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const midClientX = (p1.x + p2.x) / 2;
        const midClientY = (p1.y + p2.y) / 2;
        const startMid = getClientToViewportPoint(viewportRef.current, midClientX, midClientY);

        gestureRef.current = {
          mode: 'pinch',
          startDist: Math.max(dist, 1),
          startZoom: liveRef.current.zoom,
          startPan: { ...liveRef.current.pan },
          startMid,
          moved: true,
          hadPinch: true,
        };
        setIsDragging(false);
        setIsPinching(true);
        return true;
      }

      return false;
    },
    [viewportRef]
  );

  const movePointer = useCallback(
    (pointerId: number, clientX: number, clientY: number, preventDefault?: () => void) => {
      const existing = pointersRef.current.get(pointerId);
      if (!existing) return;
      pointersRef.current.set(pointerId, { ...existing, x: clientX, y: clientY });

      const gesture = gestureRef.current;
      if (!gesture) return;
      const currentOpts = optsRef.current;

      if (gesture.mode === 'pinch' && pointersRef.current.size >= 2) {
        preventDefault?.();
        const [p1, p2] = Array.from(pointersRef.current.values());
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        if (dist <= 0 || gesture.startDist <= 0) return;

        const vp = measureViewport();
        const mid = getClientToViewportPoint(
          viewportRef.current,
          (p1.x + p2.x) / 2,
          (p1.y + p2.y) / 2
        );
        const nextZoom = clampZoomValue(
          gesture.startZoom * (dist / gesture.startDist),
          currentOpts.minZoom,
          currentOpts.maxZoom
        );

        const zoomedPan = zoomAroundPoint(
          gesture.startPan,
          gesture.startZoom,
          nextZoom,
          gesture.startMid,
          vp,
          currentOpts.originMode
        );
        const rawPan = {
          x: zoomedPan.x + (mid.x - gesture.startMid.x),
          y: zoomedPan.y + (mid.y - gesture.startMid.y),
        };
        const clampedPan = clampPanFor(rawPan, nextZoom, vp);

        currentOpts.onUserInteract?.();
        currentOpts.onZoomGesture?.();
        liveRef.current = { zoom: nextZoom, pan: clampedPan };
        writeDomTransform(clampedPan, nextZoom);
        setZoomState(nextZoom);
        return;
      }

      if (gesture.mode === 'drag' && gesture.pointerId === pointerId) {
        const dx = clientX - gesture.startX;
        const dy = clientY - gesture.startY;
        const stepX = clientX - gesture.lastX;
        const stepY = clientY - gesture.lastY;
        gesture.lastX = clientX;
        gesture.lastY = clientY;

        if (!gesture.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
          gesture.moved = true;
          const vpEl = viewportRef.current;
          if (
            supportsPointerEvents &&
            vpEl &&
            typeof vpEl.setPointerCapture === 'function'
          ) {
            try {
              vpEl.setPointerCapture(pointerId);
            } catch {
              // Ignore synthetic events without active pointer
            }
          }
        }
        if (!gesture.moved) return;

        preventDefault?.();
        currentOpts.onUserInteract?.();

        const vp = measureViewport();
        const currentZoom = liveRef.current.zoom;
        const bounds = computePanBounds(getClampOptions(currentZoom, vp));

        let nextX: number;
        let nextY: number;

        if (currentOpts.chainVerticalScrollOnTouch && gesture.pointerType === 'touch') {
          nextX = Math.max(bounds.minX, Math.min(bounds.maxX, liveRef.current.pan.x + stepX));
          const candidateY = liveRef.current.pan.y + stepY;
          if (candidateY > bounds.maxY) {
            nextY = bounds.maxY;
            if (Math.abs(stepY) > Math.abs(stepX)) {
              scrollNearestVerticalParent(viewportRef.current, -(candidateY - bounds.maxY));
            }
          } else if (candidateY < bounds.minY) {
            nextY = bounds.minY;
            if (Math.abs(stepY) > Math.abs(stepX)) {
              scrollNearestVerticalParent(viewportRef.current, -(candidateY - bounds.minY));
            }
          } else {
            nextY = candidateY;
          }
        } else {
          nextX = Math.max(bounds.minX, Math.min(bounds.maxX, gesture.startPan.x + dx));
          nextY = Math.max(bounds.minY, Math.min(bounds.maxY, gesture.startPan.y + dy));
        }

        const nextPan = { x: nextX, y: nextY };
        liveRef.current = { zoom: currentZoom, pan: nextPan };
        writeDomTransform(nextPan, currentZoom);
      }
    },
    [clampPanFor, getClampOptions, measureViewport, supportsPointerEvents, viewportRef, writeDomTransform]
  );

  const endPointer = useCallback(
    (pointerId: number, isCancel = false) => {
      const vpEl = viewportRef.current;
      if (
        supportsPointerEvents &&
        vpEl &&
        typeof vpEl.hasPointerCapture === 'function' &&
        typeof vpEl.releasePointerCapture === 'function'
      ) {
        try {
          if (vpEl.hasPointerCapture(pointerId)) {
            vpEl.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore synthetic events without active pointer
        }
      }

      const ended = pointersRef.current.get(pointerId);
      pointersRef.current.delete(pointerId);

      const gesture = gestureRef.current;
      if (!gesture) return;

      // Smooth 2-finger -> 1-finger handoff without jump or accidental tap
      if (pointersRef.current.size === 1) {
        const [[remId, remPointer]] = Array.from(pointersRef.current.entries());
        gestureRef.current = {
          mode: 'drag',
          pointerId: remId,
          pointerType: remPointer.type,
          startX: remPointer.x,
          startY: remPointer.y,
          lastX: remPointer.x,
          lastY: remPointer.y,
          startPan: { ...liveRef.current.pan },
          moved: true,
          hadPinch: true,
        };
        setIsPinching(false);
        setIsDragging(true);
        setZoomState(liveRef.current.zoom);
        setPanState(liveRef.current.pan);
        return;
      }

      if (pointersRef.current.size > 1) {
        return;
      }

      const wasMoved = gesture.moved || gesture.hadPinch;
      gestureRef.current = null;
      setIsDragging(false);
      setIsPinching(false);
      setZoomState(liveRef.current.zoom);
      setPanState(liveRef.current.pan);

      if (wasMoved) {
        suppressClickRef.current = true;
        return;
      }

      if (isCancel || !ended) return;

      const currentOpts = optsRef.current;
      const tapPoint = getClientToViewportPoint(viewportRef.current, ended.x, ended.y);

      if (currentOpts.onDoubleTap) {
        const now = Date.now();
        const prev = lastTapRef.current;
        if (
          prev &&
          now - prev.time <= DOUBLE_TAP_MAX_MS &&
          Math.hypot(ended.x - prev.x, ended.y - prev.y) <= DOUBLE_TAP_MAX_DIST_PX
        ) {
          if (tapTimerRef.current !== null) {
            window.clearTimeout(tapTimerRef.current);
            tapTimerRef.current = null;
          }
          lastTapRef.current = null;
          currentOpts.onDoubleTap(tapPoint);
          return;
        }
        lastTapRef.current = { time: now, x: ended.x, y: ended.y };
        if (currentOpts.onTap) {
          if (tapTimerRef.current !== null) {
            window.clearTimeout(tapTimerRef.current);
          }
          tapTimerRef.current = window.setTimeout(() => {
            tapTimerRef.current = null;
            optsRef.current.onTap?.(tapPoint);
          }, DOUBLE_TAP_MAX_MS);
        }
      } else if (currentOpts.onTap) {
        currentOpts.onTap(tapPoint);
      }
    },
    [supportsPointerEvents, viewportRef]
  );

  // Native non-passive wheel listener for smooth focal-point zoom & boundary scroll chaining
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY === 0 && e.deltaX === 0) return;
      const currentOpts = optsRef.current;
      const isZoomWheel =
        currentOpts.wheelBehavior === 'zoom' || e.ctrlKey || e.metaKey;

      if (isZoomWheel) {
        if (e.deltaY === 0) return;
        e.preventDefault();
        const vp = measureViewport();
        const focal = getClientToViewportPoint(el, e.clientX, e.clientY);
        const factor = normalizeWheelZoomFactor(e.deltaY, e.deltaMode, e.ctrlKey || e.metaKey);
        const nextZoom = clampZoomValue(
          liveRef.current.zoom * factor,
          currentOpts.minZoom,
          currentOpts.maxZoom
        );
        const rawPan = zoomAroundPoint(
          liveRef.current.pan,
          liveRef.current.zoom,
          nextZoom,
          focal,
          vp,
          currentOpts.originMode
        );
        const clampedPan = clampPanFor(rawPan, nextZoom, vp);

        currentOpts.onUserInteract?.();
        currentOpts.onZoomGesture?.();
        liveRef.current = { zoom: nextZoom, pan: clampedPan };
        writeDomTransform(clampedPan, nextZoom);
        setIsWheeling(true);
        setZoomState(nextZoom);
        setPanState(clampedPan);

        if (wheelTimerRef.current !== null) {
          window.clearTimeout(wheelTimerRef.current);
        }
        wheelTimerRef.current = window.setTimeout(() => {
          wheelTimerRef.current = null;
          setIsWheeling(false);
        }, WHEEL_IDLE_MS);
        return;
      }

      // pan-and-ctrl-zoom: plain wheel pans vertically/horizontally inside bounds,
      // and chains natively to parent page scroll once at the top/bottom edge.
      const pxScale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1;
      const deltaX = e.deltaX * pxScale;
      const deltaY = e.deltaY * pxScale;
      const vp = measureViewport();
      const currentZoom = liveRef.current.zoom;
      const bounds = computePanBounds(getClampOptions(currentZoom, vp));

      const canPanVert =
        (deltaY > 0 && liveRef.current.pan.y > bounds.minY + 0.5) ||
        (deltaY < 0 && liveRef.current.pan.y < bounds.maxY - 0.5);
      const canPanHoriz =
        Math.abs(deltaX) > 0 &&
        ((deltaX > 0 && liveRef.current.pan.x > bounds.minX + 0.5) ||
          (deltaX < 0 && liveRef.current.pan.x < bounds.maxX - 0.5));

      if (!canPanVert && !canPanHoriz) {
        return;
      }

      e.preventDefault();
      currentOpts.onUserInteract?.();
      const nextPan = {
        x: Math.max(bounds.minX, Math.min(bounds.maxX, liveRef.current.pan.x - deltaX)),
        y: Math.max(bounds.minY, Math.min(bounds.maxY, liveRef.current.pan.y - deltaY)),
      };
      liveRef.current = { zoom: currentZoom, pan: nextPan };
      writeDomTransform(nextPan, currentZoom);
      setIsWheeling(true);
      setPanState(nextPan);

      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
      }
      wheelTimerRef.current = window.setTimeout(() => {
        wheelTimerRef.current = null;
        setIsWheeling(false);
      }, WHEEL_IDLE_MS);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [attachKey, clampPanFor, getClampOptions, measureViewport, viewportRef, writeDomTransform]);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!supportsPointerEvents) return;
      startPointer(
        e.pointerId,
        e.clientX,
        e.clientY,
        e.button,
        e.target,
        e.pointerType || 'mouse'
      );
    },
    [startPointer, supportsPointerEvents]
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!supportsPointerEvents) return;
      movePointer(e.pointerId, e.clientX, e.clientY, () => e.preventDefault());
    },
    [movePointer, supportsPointerEvents]
  );

  const onPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!supportsPointerEvents) return;
      endPointer(e.pointerId, false);
    },
    [endPointer, supportsPointerEvents]
  );

  const onPointerCancel = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!supportsPointerEvents) return;
      endPointer(e.pointerId, true);
    },
    [endPointer, supportsPointerEvents]
  );

  // Fallback mouse & touch handlers for environments without PointerEvent (e.g. jsdom)
  const onMouseDown = useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      if (supportsPointerEvents) return;
      startPointer(-1, e.clientX, e.clientY, e.button, e.target, 'mouse');
    },
    [startPointer, supportsPointerEvents]
  );

  const onMouseMove = useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      if (supportsPointerEvents) return;
      movePointer(-1, e.clientX, e.clientY, () => e.preventDefault());
    },
    [movePointer, supportsPointerEvents]
  );

  const onMouseUp = useCallback(() => {
    if (supportsPointerEvents) return;
    endPointer(-1, false);
  }, [endPointer, supportsPointerEvents]);

  const onMouseLeave = useCallback(() => {
    if (supportsPointerEvents) return;
    if (pointersRef.current.has(-1)) {
      endPointer(-1, true);
    }
  }, [endPointer, supportsPointerEvents]);

  const onTouchStart = useCallback(
    (e: ReactTouchEvent<HTMLElement>) => {
      if (supportsPointerEvents) return;
      for (let i = 0; i < e.touches.length; i += 1) {
        const t = e.touches[i];
        const id = t.identifier ?? i;
        const existing = pointersRef.current.get(id);
        if (existing) {
          pointersRef.current.set(id, { ...existing, x: t.clientX, y: t.clientY });
        }
      }
      const list = e.changedTouches.length > 0 ? e.changedTouches : e.touches;
      for (let i = 0; i < list.length; i += 1) {
        const t = list[i];
        const id = t.identifier ?? i;
        if (!pointersRef.current.has(id)) {
          startPointer(id, t.clientX, t.clientY, 0, e.target, 'touch');
        }
      }
      // Also ensure all active touches are registered (handles synthetic tests with only `touches`)
      for (let i = 0; i < e.touches.length; i += 1) {
        const t = e.touches[i];
        const id = t.identifier ?? i;
        if (!pointersRef.current.has(id)) {
          startPointer(id, t.clientX, t.clientY, 0, e.target, 'touch');
        }
      }
    },
    [startPointer, supportsPointerEvents]
  );

  const onTouchMove = useCallback(
    (e: ReactTouchEvent<HTMLElement>) => {
      if (supportsPointerEvents) return;
      for (let i = 0; i < e.touches.length; i += 1) {
        const t = e.touches[i];
        const id = t.identifier ?? i;
        movePointer(id, t.clientX, t.clientY);
      }
    },
    [movePointer, supportsPointerEvents]
  );

  const onTouchEnd = useCallback(
    (e: ReactTouchEvent<HTMLElement>) => {
      if (supportsPointerEvents) return;
      const remainingIds = new Set<number>();
      for (let i = 0; i < e.touches.length; i += 1) {
        remainingIds.add(e.touches[i].identifier ?? i);
      }
      for (const id of Array.from(pointersRef.current.keys())) {
        if (id !== -1 && !remainingIds.has(id)) {
          endPointer(id, false);
        }
      }
    },
    [endPointer, supportsPointerEvents]
  );

  const onTouchCancel = useCallback(
    (e: ReactTouchEvent<HTMLElement>) => {
      if (supportsPointerEvents) return;
      const remainingIds = new Set<number>();
      for (let i = 0; i < e.touches.length; i += 1) {
        remainingIds.add(e.touches[i].identifier ?? i);
      }
      for (const id of Array.from(pointersRef.current.keys())) {
        if (id !== -1 && !remainingIds.has(id)) {
          endPointer(id, true);
        }
      }
    },
    [endPointer, supportsPointerEvents]
  );

  const onClickCapture = useCallback((e: ReactMouseEvent<HTMLElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      const selector = optsRef.current.ignoreDragSelector;
      if (selector && e.target instanceof Element && e.target.closest(selector)) {
        return;
      }
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  const isInteracting = isDragging || isPinching || isWheeling;

  return {
    zoom,
    pan,
    viewportSize,
    isDragging,
    isPinching,
    isInteracting,
    isDragActive,
    transform: buildCanvasTransform(pan, zoom, rotation),
    measureViewport,
    setViewportTransform,
    zoomTo,
    reclampCurrentPan,
    panBy,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onMouseDown,
      onMouseMove,
      onMouseUp,
      onMouseLeave,
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel,
      onClickCapture,
    },
  };
}
