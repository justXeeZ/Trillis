export const MIN_IMAGE_ZOOM = 0.25;
export const MAX_IMAGE_ZOOM = 5;
export const IMAGE_ZOOM_STEP = 0.25;

export type ImageZoomMode = 'fit' | 'scale';
export type ImageBackdrop = 'checkerboard' | 'light' | 'dark';

export interface Point {
  x: number;
  y: number;
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  const clamped = Math.min(MAX_IMAGE_ZOOM, Math.max(MIN_IMAGE_ZOOM, zoom));
  return Math.round(clamped * 100) / 100;
}

export function stepZoomIn(zoom: number): number {
  return clampZoom(zoom + IMAGE_ZOOM_STEP);
}

export function stepZoomOut(zoom: number): number {
  return clampZoom(zoom - IMAGE_ZOOM_STEP);
}

export function rotateClockwise(deg: number): number {
  return deg + 90;
}

export function nextBackdrop(current: ImageBackdrop): ImageBackdrop {
  if (current === 'checkerboard') return 'light';
  if (current === 'light') return 'dark';
  return 'checkerboard';
}

export function formatZoomReadout(mode: ImageZoomMode, zoom: number): string {
  return mode === 'fit' ? 'Fit' : `${Math.round(zoom * 100)}%`;
}

export function clampPan(
  pan: Point,
  stageWidth: number,
  stageHeight: number,
  zoom: number
): Point {
  const maxX = Math.max(240, Math.round(stageWidth * zoom * 0.75));
  const maxY = Math.max(240, Math.round(stageHeight * zoom * 0.75));
  return {
    x: Math.min(maxX, Math.max(-maxX, pan.x)),
    y: Math.min(maxY, Math.max(-maxY, pan.y)),
  };
}

export function buildImageTransform(
  pan: Point,
  mode: ImageZoomMode,
  zoom: number,
  rotation: number
): string {
  const scalePart = mode === 'scale' ? ` scale(${zoom})` : '';
  return `translate3d(${pan.x}px, ${pan.y}px, 0)${scalePart} rotate(${rotation}deg)`;
}
