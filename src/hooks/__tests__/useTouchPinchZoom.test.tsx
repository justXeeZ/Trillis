import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useTouchPinchZoom } from '@/hooks/useTouchPinchZoom';

function createTouchPoint(clientX: number, clientY: number, identifier = 0): Touch {
  return {
    identifier,
    clientX,
    clientY,
    screenX: clientX,
    screenY: clientY,
    pageX: clientX,
    pageY: clientY,
    radiusX: 1,
    radiusY: 1,
    rotationAngle: 0,
    force: 1,
    target: document.body,
  } as Touch;
}

function dispatchTouchEvent(
  el: HTMLElement,
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
  touches: Touch[],
  changedTouches: Touch[] = touches
): Event {
  const evt = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(evt, 'touches', { value: touches });
  Object.defineProperty(evt, 'changedTouches', { value: changedTouches });
  el.dispatchEvent(evt);
  return evt;
}

function PinchSwipeHarness({
  initialZoom = 1,
  minZoom = 0.5,
  maxZoom = 3,
  liveZoom = false,
  swipeEnabled = false,
  onCommitZoom,
  onSwipeLeft,
  onSwipeRight,
}: {
  initialZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  liveZoom?: boolean;
  swipeEnabled?: boolean;
  onCommitZoom: (zoom: number) => void;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [target, setTarget] = useState<HTMLDivElement | null>(null);

  useTouchPinchZoom({
    container,
    previewTarget: liveZoom ? undefined : target,
    liveZoom,
    zoom: initialZoom,
    minZoom,
    maxZoom,
    onCommitZoom,
    swipeEnabled,
    onSwipeLeft,
    onSwipeRight,
  });

  return (
    <div ref={setContainer} data-testid="pinch-container">
      <div ref={setTarget} data-testid="pinch-target">
        <button type="button">Action</button>
      </div>
    </div>
  );
}

describe('useTouchPinchZoom', () => {
  it('previews scale on 2-finger pinch, prevents browser zoom, clamps bounds, and commits on release', () => {
    const onCommitZoom = vi.fn();
    render(
      <PinchSwipeHarness
        initialZoom={1}
        minZoom={0.5}
        maxZoom={2.5}
        onCommitZoom={onCommitZoom}
      />
    );

    const container = screen.getByTestId('pinch-container');
    const target = screen.getByTestId('pinch-target');

    const t1Start = createTouchPoint(100, 100, 1);
    const t2Start = createTouchPoint(200, 100, 2);
    dispatchTouchEvent(container, 'touchstart', [t1Start, t2Start]);

    // Spread from 100px to 300px centered at (150, 100) -> raw 3x -> clamped to maxZoom 2.5
    const t1Move = createTouchPoint(50, 100, 1);
    const t2Move = createTouchPoint(350, 100, 2);
    const moveEvt = dispatchTouchEvent(container, 'touchmove', [t1Move, t2Move]);
    expect(moveEvt.defaultPrevented).toBe(true);
    expect(target.style.transformOrigin).toBe('150px 100px');
    expect(target.style.transform).toBe('translate3d(50px, 0px, 0) scale(2.5)');

    // Second touchmove with shifted bounding rect keeps initial unscaled origin frozen
    target.getBoundingClientRect = () =>
      ({ left: -200, top: -150, width: 600, height: 600, right: 400, bottom: 450, x: -200, y: -150, toJSON: () => ({}) }) as DOMRect;
    const t1Move2 = createTouchPoint(70, 120, 1);
    const t2Move2 = createTouchPoint(370, 120, 2);
    dispatchTouchEvent(container, 'touchmove', [t1Move2, t2Move2]);
    expect(target.style.transformOrigin).toBe('150px 100px');
    expect(target.style.transform).toBe('translate3d(70px, 20px, 0) scale(2.5)');

    // Lift one finger -> clears preview transform and commits clamped zoom
    dispatchTouchEvent(container, 'touchend', [t1Move2], [t2Move2]);
    expect(target.style.transform).toBe('');
    expect(target.style.transformOrigin).toBe('');
    expect(onCommitZoom).toHaveBeenCalledWith(2.5);
  });

  it('supports liveZoom mode without setting CSS transforms on sticky containers', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    const onCommitZoom = vi.fn();
    render(
      <PinchSwipeHarness
        initialZoom={1}
        minZoom={0.5}
        maxZoom={2}
        liveZoom
        onCommitZoom={onCommitZoom}
      />
    );

    const container = screen.getByTestId('pinch-container');
    const target = screen.getByTestId('pinch-target');

    const t1Start = createTouchPoint(100, 100, 1);
    const t2Start = createTouchPoint(200, 100, 2);
    dispatchTouchEvent(container, 'touchstart', [t1Start, t2Start]);

    const t1Move = createTouchPoint(75, 100, 1);
    const t2Move = createTouchPoint(225, 100, 2);
    dispatchTouchEvent(container, 'touchmove', [t1Move, t2Move]);
    expect(target.style.transform).toBe('');
    while (rafCallbacks.length > 0) {
      rafCallbacks.shift()?.(16);
    }
    expect(onCommitZoom).toHaveBeenCalledWith(1.5);
    vi.restoreAllMocks();
  });

  it('passes through single-finger touch without preventing default when swipeEnabled is false', () => {
    const onCommitZoom = vi.fn();
    render(<PinchSwipeHarness swipeEnabled={false} onCommitZoom={onCommitZoom} />);

    const container = screen.getByTestId('pinch-container');
    const p1 = createTouchPoint(120, 200, 1);
    dispatchTouchEvent(container, 'touchstart', [p1]);

    const p1Move = createTouchPoint(40, 200, 1);
    const moveEvt = dispatchTouchEvent(container, 'touchmove', [p1Move]);
    expect(moveEvt.defaultPrevented).toBe(false);

    dispatchTouchEvent(container, 'touchend', [], [p1Move]);
    expect(onCommitZoom).not.toHaveBeenCalled();
  });

  it('triggers onSwipeLeft and onSwipeRight on horizontal swipes when swipeEnabled is true', () => {
    const onCommitZoom = vi.fn();
    const onSwipeLeft = vi.fn();
    const onSwipeRight = vi.fn();
    render(
      <PinchSwipeHarness
        swipeEnabled
        onCommitZoom={onCommitZoom}
        onSwipeLeft={onSwipeLeft}
        onSwipeRight={onSwipeRight}
      />
    );

    const container = screen.getByTestId('pinch-container');

    // Swipe left (dx = -90)
    const startLeft = createTouchPoint(200, 100, 1);
    dispatchTouchEvent(container, 'touchstart', [startLeft]);
    const endLeft = createTouchPoint(110, 105, 1);
    dispatchTouchEvent(container, 'touchend', [], [endLeft]);
    expect(onSwipeLeft).toHaveBeenCalledTimes(1);
    expect(onSwipeRight).not.toHaveBeenCalled();

    // Swipe right (dx = +90)
    const startRight = createTouchPoint(100, 100, 1);
    dispatchTouchEvent(container, 'touchstart', [startRight]);
    const endRight = createTouchPoint(190, 102, 1);
    dispatchTouchEvent(container, 'touchend', [], [endRight]);
    expect(onSwipeRight).toHaveBeenCalledTimes(1);

    // Ignore vertical drag (dy = 100, dx = 20)
    const startVert = createTouchPoint(100, 50, 1);
    dispatchTouchEvent(container, 'touchstart', [startVert]);
    const endVert = createTouchPoint(120, 150, 1);
    dispatchTouchEvent(container, 'touchend', [], [endVert]);
    expect(onSwipeLeft).toHaveBeenCalledTimes(1);
    expect(onSwipeRight).toHaveBeenCalledTimes(1);

    // Clicking button inside container does not break anything
    fireEvent.click(screen.getByRole('button', { name: 'Action' }));
  });
});
