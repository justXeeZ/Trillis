import {
  buildCanvasTransform,
  clampCanvasPan,
  clampZoomValue,
  computeFitScale,
  DEFAULT_PAN_SLACK,
  type Point,
  type Size,
} from '@/lib/canvasViewport';

export type { Point, Size };

export const MIN_IMAGE_ZOOM = 0.25;
export const MAX_IMAGE_ZOOM = 5;
export const IMAGE_ZOOM_STEP = 0.25;
export const IMAGE_FIT_PADDING = 32;

export type ImageZoomMode = 'fit' | 'scale';
export type ImageBackdrop = 'checkerboard' | 'light' | 'dark';

export function clampZoom(
  zoom: number,
  minZoom = MIN_IMAGE_ZOOM,
  maxZoom = MAX_IMAGE_ZOOM
): number {
  return clampZoomValue(zoom, minZoom, maxZoom);
}

export function stepZoomIn(
  zoom: number,
  minZoom = MIN_IMAGE_ZOOM,
  maxZoom = MAX_IMAGE_ZOOM
): number {
  return clampZoom(Math.round((zoom + IMAGE_ZOOM_STEP) * 100) / 100, minZoom, maxZoom);
}

export function stepZoomOut(
  zoom: number,
  minZoom = MIN_IMAGE_ZOOM,
  maxZoom = MAX_IMAGE_ZOOM
): number {
  return clampZoom(Math.round((zoom - IMAGE_ZOOM_STEP) * 100) / 100, minZoom, maxZoom);
}

export function rotateClockwise(deg: number): number {
  return deg + 90;
}

export function nextBackdrop(current: ImageBackdrop): ImageBackdrop {
  if (current === 'checkerboard') return 'light';
  if (current === 'light') return 'dark';
  return 'checkerboard';
}

export function formatZoomReadout(zoom: number): string {
  return `${Math.round(zoom * 100)}%`;
}

export function computeImageFitScale(
  stage: Size,
  natural: Size,
  rotation = 0,
  padding = IMAGE_FIT_PADDING
): number {
  return computeFitScale(stage, natural, rotation, padding);
}

export function clampPan(
  pan: Point,
  stageWidth: number,
  stageHeight: number,
  zoom: number,
  contentWidth = stageWidth,
  contentHeight = stageHeight,
  rotation = 0
): Point {
  return clampCanvasPan(pan, {
    viewport: { width: stageWidth, height: stageHeight },
    content: { width: contentWidth, height: contentHeight },
    zoom,
    rotation,
    originMode: 'center',
    slack: DEFAULT_PAN_SLACK,
  });
}

export function buildImageTransform(pan: Point, zoom: number, rotation: number): string {
  return buildCanvasTransform(pan, zoom, rotation);
}
