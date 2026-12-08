export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type OriginMode = 'top-left' | 'center';

export interface PanBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface CanvasClampOptions {
  viewport: Size;
  content: Size;
  zoom: number;
  rotation?: number;
  originMode: OriginMode;
  slack?: number;
  extraMinX?: number;
  extraMaxX?: number;
  extraMinY?: number;
  extraMaxY?: number;
}

export const DEFAULT_PAN_SLACK = 64;

export function getRotatedSize(content: Size, rotation = 0): Size {
  const normalized = ((rotation % 360) + 360) % 360;
  if (normalized === 90 || normalized === 270) {
    return { width: content.height, height: content.width };
  }
  return { width: content.width, height: content.height };
}

export function clampZoomValue(zoom: number, minZoom: number, maxZoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  const clamped = Math.min(maxZoom, Math.max(minZoom, zoom));
  return Math.round(clamped * 1000) / 1000;
}

export function computePanBounds({
  viewport,
  content,
  zoom,
  rotation = 0,
  originMode,
  slack = DEFAULT_PAN_SLACK,
  extraMinX,
  extraMaxX,
  extraMinY,
  extraMaxY,
}: CanvasClampOptions): PanBounds {
  const effective = getRotatedSize(content, rotation);
  const sw = effective.width * zoom;
  const sh = effective.height * zoom;
  const cw = viewport.width;
  const ch = viewport.height;

  if (cw <= 0 || ch <= 0) {
    const boundX = Math.max(slack, Math.round(sw));
    const boundY = Math.max(slack, Math.round(sh));
    return {
      minX: -boundX,
      maxX: boundX,
      minY: -boundY,
      maxY: boundY,
    };
  }

  let minX: number;
  let maxX: number;
  let minY: number;
  let maxY: number;

  if (originMode === 'center') {
    const halfX = Math.abs(sw - cw) / 2 + slack;
    const halfY = Math.abs(sh - ch) / 2 + slack;
    minX = -halfX;
    maxX = halfX;
    minY = -halfY;
    maxY = halfY;
  } else {
    minX = sw > cw ? -(sw - cw) - slack : -slack;
    maxX = sw > cw ? slack : cw - sw + slack;
    minY = sh > ch ? -(sh - ch) - slack : -slack;
    maxY = sh > ch ? slack : ch - sh + slack;
  }

  if (extraMinX !== undefined) minX = Math.min(minX, extraMinX);
  if (extraMaxX !== undefined) maxX = Math.max(maxX, extraMaxX);
  if (extraMinY !== undefined) minY = Math.min(minY, extraMinY);
  if (extraMaxY !== undefined) maxY = Math.max(maxY, extraMaxY);

  return { minX, maxX, minY, maxY };
}

export function clampCanvasPan(pan: Point, options: CanvasClampOptions): Point {
  const { minX, maxX, minY, maxY } = computePanBounds(options);
  return {
    x: Math.max(minX, Math.min(maxX, pan.x)),
    y: Math.max(minY, Math.min(maxY, pan.y)),
  };
}

/**
 * Computes the new pan offset so the content point currently under `focalPoint`
 * (relative to the viewport's top-left corner) stays fixed as zoom changes
 * from `oldZoom` to `newZoom`.
 */
export function zoomAroundPoint(
  pan: Point,
  oldZoom: number,
  newZoom: number,
  focalPoint: Point,
  viewport: Size,
  originMode: OriginMode
): Point {
  if (oldZoom <= 0 || !Number.isFinite(oldZoom) || !Number.isFinite(newZoom)) {
    return pan;
  }
  const ratio = newZoom / oldZoom;
  const originX = originMode === 'center' ? viewport.width / 2 : 0;
  const originY = originMode === 'center' ? viewport.height / 2 : 0;
  const fx = focalPoint.x - originX;
  const fy = focalPoint.y - originY;

  return {
    x: fx - (fx - pan.x) * ratio,
    y: fy - (fy - pan.y) * ratio,
  };
}

export function computeFitScale(
  viewport: Size,
  content: Size,
  rotation = 0,
  padding = 32
): number {
  const effective = getRotatedSize(content, rotation);
  if (effective.width <= 0 || effective.height <= 0) return 1;
  const availW = Math.max(1, viewport.width - padding);
  const availH = Math.max(1, viewport.height - padding);
  if (viewport.width <= 0 || viewport.height <= 0) return 1;
  return Math.min(availW / effective.width, availH / effective.height);
}

export function buildCanvasTransform(pan: Point, zoom: number, rotation?: number): string {
  const x = Math.round(pan.x * 100) / 100;
  const y = Math.round(pan.y * 100) / 100;
  const z = Math.round(zoom * 1000) / 1000;
  const base = `translate3d(${x}px, ${y}px, 0) scale(${z})`;
  return rotation === undefined ? base : `${base} rotate(${rotation}deg)`;
}

export function normalizeWheelZoomFactor(
  deltaY: number,
  deltaMode: number,
  ctrlKey: boolean
): number {
  const pxDelta =
    deltaMode === 1 ? deltaY * 32 : deltaMode === 2 ? deltaY * 400 : deltaY;
  const clamped = Math.max(-180, Math.min(180, pxDelta));
  const sensitivity = ctrlKey ? 0.008 : 0.0022;
  return Math.exp(-clamped * sensitivity);
}
