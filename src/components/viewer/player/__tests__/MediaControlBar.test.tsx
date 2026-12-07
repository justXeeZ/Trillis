import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MediaControlBar } from '@/components/viewer/player/MediaControlBar';
import { useMediaPlayback } from '@/components/viewer/player/useMediaPlayback';
import type { EscapeHandler, RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

function ControlBarHarness({
  kind,
  variant = 'docked',
  playbackRate = 1,
  onPlaybackRateChange = vi.fn(),
  onToggleFullscreen = vi.fn(),
  registerEscapeHandler,
  mediaEl,
}: {
  kind: 'video' | 'audio';
  variant?: 'docked' | 'overlay';
  playbackRate?: number;
  onPlaybackRateChange?: (rate: number) => void;
  onToggleFullscreen?: () => void;
  registerEscapeHandler?: RegisterEscapeHandler;
  mediaEl: HTMLMediaElement;
}) {
  const playback = useMediaPlayback(mediaEl);
  return (
    <MediaControlBar
      kind={kind}
      variant={variant}
      playback={playback}
      playbackRate={playbackRate}
      onPlaybackRateChange={onPlaybackRateChange}
      onToggleFullscreen={onToggleFullscreen}
      registerEscapeHandler={registerEscapeHandler}
    />
  );
}

function createMediaMock(duration = 200) {
  const media = document.createElement('video');
  let paused = true;
  let currentTime = 0;
  let volume = 1;
  let muted = false;

  Object.defineProperty(media, 'paused', { configurable: true, get: () => paused });
  Object.defineProperty(media, 'duration', { configurable: true, get: () => duration });
  Object.defineProperty(media, 'currentTime', {
    configurable: true,
    get: () => currentTime,
    set: (v: number) => {
      currentTime = v;
    },
  });
  Object.defineProperty(media, 'volume', {
    configurable: true,
    get: () => volume,
    set: (v: number) => {
      volume = v;
    },
  });
  Object.defineProperty(media, 'muted', {
    configurable: true,
    get: () => muted,
    set: (v: boolean) => {
      muted = v;
    },
  });

  const playSpy = vi.spyOn(media, 'play').mockImplementation(async () => {
    paused = false;
    media.dispatchEvent(new Event('play'));
  });
  const pauseSpy = vi.spyOn(media, 'pause').mockImplementation(() => {
    paused = true;
    media.dispatchEvent(new Event('pause'));
  });

  return {
    media,
    playSpy,
    pauseSpy,
    getCurrentTime: () => currentTime,
    getVolume: () => volume,
  };
}

describe('MediaControlBar', () => {
  it('controls play/pause, unified seek & volume sliders, elapsed/remaining toggle, speed menu, and audio skip buttons', () => {
    const mock = createMediaMock(200);
    const onRateChange = vi.fn();
    const { rerender } = render(
      <ControlBarHarness
        kind="video"
        variant="overlay"
        mediaEl={mock.media}
        onPlaybackRateChange={onRateChange}
      />
    );
    fireEvent(mock.media, new Event('loadedmetadata'));

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(mock.playSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(mock.pauseSpy).toHaveBeenCalledTimes(1);

    const seekInput = screen.getByRole('slider', { name: 'Seek' });
    const volumeInput = screen.getByRole('slider', { name: 'Volume' });
    expect(seekInput).toHaveClass('viewer-range-slider');
    expect(volumeInput).toHaveClass('viewer-range-slider');

    fireEvent.change(seekInput, { target: { value: '65' } });
    expect(mock.getCurrentTime()).toBe(65);

    fireEvent.change(volumeInput, { target: { value: '0.5' } });
    expect(mock.getVolume()).toBe(0.5);

    const timeToggle = screen.getByRole('button', { name: /Showing elapsed time/i });
    expect(timeToggle).toHaveTextContent('1:05 / 3:20');
    fireEvent.click(timeToggle);
    expect(timeToggle).toHaveTextContent('-2:15 / 3:20');
    expect(timeToggle).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Playback speed/i }));
    const option15 = screen.getByRole('menuitemradio', { name: '1.5x' });
    fireEvent.click(option15);
    expect(onRateChange).toHaveBeenCalledWith(1.5);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Enter fullscreen' })).toBeInTheDocument();

    rerender(
      <ControlBarHarness
        kind="audio"
        variant="docked"
        mediaEl={mock.media}
        onPlaybackRateChange={onRateChange}
      />
    );
    expect(screen.queryByRole('button', { name: /fullscreen/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Seek back 10 seconds' }));
    expect(mock.getCurrentTime()).toBe(55);
    fireEvent.click(screen.getByRole('button', { name: 'Seek forward 10 seconds' }));
    expect(mock.getCurrentTime()).toBe(65);
  });

  it('registers shortcuts popover and speed menu with registerEscapeHandler', () => {
    const mock = createMediaMock(120);
    const stack: EscapeHandler[] = [];
    const registerEscapeHandler: RegisterEscapeHandler = (handler) => {
      stack.push(handler);
      return () => {
        const idx = stack.lastIndexOf(handler);
        if (idx !== -1) stack.splice(idx, 1);
      };
    };

    render(
      <ControlBarHarness
        kind="video"
        mediaEl={mock.media}
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }));
    expect(screen.getByRole('dialog', { name: 'Media keyboard shortcuts' })).toBeInTheDocument();
    expect(stack).toHaveLength(1);

    let handled = false;
    act(() => {
      handled = stack[stack.length - 1]();
    });
    expect(handled).toBe(true);
    expect(
      screen.queryByRole('dialog', { name: 'Media keyboard shortcuts' })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Playback speed/i }));
    expect(screen.getByRole('menu', { name: 'Playback speed' })).toBeInTheDocument();
    expect(stack).toHaveLength(1);

    act(() => {
      stack[stack.length - 1]();
    });
    expect(screen.queryByRole('menu', { name: 'Playback speed' })).not.toBeInTheDocument();
  });

  it('dismisses popovers in LIFO order before parent handlers and keeps ViewerRangeSlider seek/volume parity', () => {
    const mock = createMediaMock(180);
    const parentEscape = vi.fn(() => true);
    const stack: EscapeHandler[] = [parentEscape];
    const registerEscapeHandler: RegisterEscapeHandler = (handler) => {
      stack.push(handler);
      return () => {
        const idx = stack.lastIndexOf(handler);
        if (idx !== -1) stack.splice(idx, 1);
      };
    };

    render(
      <ControlBarHarness
        kind="video"
        variant="overlay"
        mediaEl={mock.media}
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    const seekSlider = screen.getByRole('slider', { name: 'Seek' });
    const volumeSlider = screen.getByRole('slider', { name: 'Volume' });
    expect(seekSlider).toHaveClass('viewer-range-slider');
    expect(volumeSlider).toHaveClass('viewer-range-slider');
    expect(seekSlider).toHaveAttribute('min', '0');
    expect(volumeSlider).toHaveAttribute('min', '0');
    expect(volumeSlider).toHaveAttribute('max', '1');

    // Open speed menu first, then shortcuts popover second
    fireEvent.click(screen.getByRole('button', { name: /Playback speed/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }));
    expect(screen.getByRole('menu', { name: 'Playback speed' })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Media keyboard shortcuts' })).toBeInTheDocument();
    expect(stack).toHaveLength(3);

    // 1st Esc closes shortcuts popover (most recently opened)
    act(() => {
      stack[stack.length - 1]?.();
    });
    expect(
      screen.queryByRole('dialog', { name: 'Media keyboard shortcuts' })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Playback speed' })).toBeInTheDocument();
    expect(parentEscape).not.toHaveBeenCalled();

    // 2nd Esc closes speed menu
    act(() => {
      stack[stack.length - 1]?.();
    });
    expect(screen.queryByRole('menu', { name: 'Playback speed' })).not.toBeInTheDocument();
    expect(parentEscape).not.toHaveBeenCalled();

    // 3rd Esc reaches parent handler (fullscreen / modal)
    act(() => {
      stack[stack.length - 1]?.();
    });
    expect(parentEscape).toHaveBeenCalledTimes(1);
  });
});
