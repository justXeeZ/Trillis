import { describe, expect, it } from 'vitest';
import {
  buildCanvasTransform,
  clampCanvasPan,
  computeFitScale,
  computePanBounds,
  DEFAULT_PAN_SLACK,
  getRotatedSize,
  normalizeWheelZoomFactor,
  zoomAroundPoint,
} from '@/lib/canvasViewport';

describe('canvasViewport', () => {
  it('swaps width and height on 90° and 270° rotations (including monotonic angles > 360°)', () => {
    expect(getRotatedSize({ width: 800, height: 400 }, 0)).toEqual({ width: 800, height: 400 });
    expect(getRotatedSize({ width: 800, height: 400 }, 90)).toEqual({ width: 400, height: 800 });
    expect(getRotatedSize({ width: 800, height: 400 }, 180)).toEqual({ width: 800, height: 400 });
    expect(getRotatedSize({ width: 800, height: 400 }, 270)).toEqual({ width: 400, height: 800 });
    expect(getRotatedSize({ width: 800, height: 400 }, 450)).toEqual({ width: 400, height: 800 });
  });

  it('computes unified 64px slack bounds in both top-left and center origin modes', () => {
    // Top-left mode: content larger than viewport
    const tlLarge = computePanBounds({
      viewport: { width: 400, height: 500 },
      content: { width: 800, height: 700 },
      zoom: 1,
      originMode: 'top-left',
    });
    expect(tlLarge).toEqual({
      minX: -400 - DEFAULT_PAN_SLACK,
      maxX: DEFAULT_PAN_SLACK,
      minY: -200 - DEFAULT_PAN_SLACK,
      maxY: DEFAULT_PAN_SLACK,
    });

    // Center mode: content larger than viewport (e.g., 1200x800 in 800x600)
    const centerLarge = computePanBounds({
      viewport: { width: 800, height: 600 },
      content: { width: 1200, height: 800 },
      zoom: 1,
      originMode: 'center',
    });
    expect(centerLarge).toEqual({
      minX: -(200 + DEFAULT_PAN_SLACK),
      maxX: 200 + DEFAULT_PAN_SLACK,
      minY: -(100 + DEFAULT_PAN_SLACK),
      maxY: 100 + DEFAULT_PAN_SLACK,
    });

    // Center mode with 90° rotation swaps effective dimensions
    const centerRotated = computePanBounds({
      viewport: { width: 800, height: 600 },
      content: { width: 1200, height: 400 },
      zoom: 1,
      rotation: 90,
      originMode: 'center',
    });
    // Effective size is 400x1200: halfX = |400-800|/2 + 64 = 264, halfY = |1200-600|/2 + 64 = 364
    expect(centerRotated).toEqual({
      minX: -264,
      maxX: 264,
      minY: -364,
      maxY: 364,
    });
  });

  it('clamps pan to stay within bounds after zooming out', () => {
    const clamped = clampCanvasPan(
      { x: 1500, y: -1200 },
      {
        viewport: { width: 800, height: 600 },
        content: { width: 800, height: 600 },
        zoom: 1,
        originMode: 'center',
      }
    );
    expect(clamped).toEqual({ x: DEFAULT_PAN_SLACK, y: -DEFAULT_PAN_SLACK });
  });

  it('keeps the exact content point under the focal point stationary during zoom (top-left & center)', () => {
    // Top-left mode: focal point at (300, 200) with initial pan (-50, -20) at zoom 1 -> zoom 2
    const nextTl = zoomAroundPoint(
      { x: -50, y: -20 },
      1,
      2,
      { x: 300, y: 200 },
      { width: 800, height: 600 },
      'top-left'
    );
    // Content point before zoom: ((300 - (-50))/1, (200 - (-20))/1) = (350, 220)
    // Screen pos after zoom: nextTl + 2 * (350, 220) should equal (300, 200)
    expect(nextTl.x + 2 * 350).toBeCloseTo(300, 5);
    expect(nextTl.y + 2 * 220).toBeCloseTo(200, 5);

    // Center mode: focal point at (600, 150) in 800x600 viewport (offset (+200, -150) from center)
    const nextCenter = zoomAroundPoint(
      { x: 40, y: -10 },
      1,
      2,
      { x: 600, y: 150 },
      { width: 800, height: 600 },
      'center'
    );
    // Content offset from center before zoom: (200 - 40, -150 - (-10)) = (160, -140)
    // Screen offset after zoom: nextCenter + 2 * (160, -140) should equal (200, -150)
    expect(nextCenter.x + 2 * 160).toBeCloseTo(200, 5);
    expect(nextCenter.y + 2 * -140).toBeCloseTo(-150, 5);
  });

  it('computes Fit scale for both oversized and undersized images including rotation', () => {
    // Large 2000x1000 image in 832x632 stage (padding 32 -> 800x600 available) => 0.4
    expect(computeFitScale({ width: 832, height: 632 }, { width: 2000, height: 1000 }, 0, 32)).toBeCloseTo(0.4, 5);

    // Small 200x100 image upscales to fill available 800x600 => min(4, 6) = 4
    expect(computeFitScale({ width: 832, height: 632 }, { width: 200, height: 100 }, 0, 32)).toBeCloseTo(4, 5);

    // Rotated 90°: 2000x1000 becomes 1000x2000 in 800x600 => min(0.8, 0.3) = 0.3
    expect(computeFitScale({ width: 832, height: 632 }, { width: 2000, height: 1000 }, 90, 32)).toBeCloseTo(0.3, 5);
  });

  it('formats GPU translate3d + scale (+ optional rotate) transforms and normalizes wheel deltas', () => {
    expect(buildCanvasTransform({ x: -40, y: 20 }, 1.5)).toBe('translate3d(-40px, 20px, 0) scale(1.5)');
    expect(buildCanvasTransform({ x: 0, y: 0 }, 1, 90)).toBe('translate3d(0px, 0px, 0) scale(1) rotate(90deg)');

    // Trackpad micro-delta produces gentle zoom (< 2%), mouse notch produces ~25%
    const trackpadStep = normalizeWheelZoomFactor(-4, 0, false);
    const mouseStep = normalizeWheelZoomFactor(-100, 0, false);
    expect(trackpadStep).toBeGreaterThan(1);
    expect(trackpadStep).toBeLessThan(1.02);
    expect(mouseStep).toBeGreaterThan(1.2);
    expect(mouseStep).toBeLessThan(1.3);
  });
});
