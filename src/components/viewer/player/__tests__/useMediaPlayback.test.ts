import { act, fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  useMediaKeyboardShortcuts,
  useMediaPlayback,
} from '@/components/viewer/player/useMediaPlayback';

function createMockMediaElement(
  tagName: 'video' | 'audio',
  initialDuration = 120
) {
  const media = document.createElement(tagName);
  let pausedValue = true;
  let durationValue = initialDuration;
  let currentTimeValue = 0;
  let volumeValue = 1;
  let mutedValue = false;

  Object.defineProperty(media, 'paused', {
    configurable: true,
    get: () => pausedValue,
  });
  Object.defineProperty(media, 'duration', {
    configurable: true,
    get: () => durationValue,
  });
  Object.defineProperty(media, 'currentTime', {
    configurable: true,
    get: () => currentTimeValue,
    set: (v: number) => {
      currentTimeValue = v;
    },
  });
  Object.defineProperty(media, 'volume', {
    configurable: true,
    get: () => volumeValue,
    set: (v: number) => {
      volumeValue = v;
    },
  });
  Object.defineProperty(media, 'muted', {
    configurable: true,
    get: () => mutedValue,
    set: (v: boolean) => {
      mutedValue = v;
    },
  });
  Object.defineProperty(media, 'buffered', {
    configurable: true,
    get: () => ({
      length: 1,
      start: () => 0,
      end: () => 45,
    }),
  });

  const playSpy = vi.spyOn(media, 'play').mockImplementation(async () => {
    pausedValue = false;
    media.dispatchEvent(new Event('play'));
  });
  const pauseSpy = vi.spyOn(media, 'pause').mockImplementation(() => {
    pausedValue = true;
    media.dispatchEvent(new Event('pause'));
  });

  return {
    media,
    playSpy,
    pauseSpy,
    setDuration: (d: number) => {
      durationValue = d;
    },
    setCurrentTime: (t: number) => {
      currentTimeValue = t;
    },
    getCurrentTime: () => currentTimeValue,
    getVolume: () => volumeValue,
    getMuted: () => mutedValue,
  };
}

describe('useMediaPlayback', () => {
  it('tracks media element events and invokes playback controls', () => {
    const mock = createMockMediaElement('video', 120);

    const { result } = renderHook(() => useMediaPlayback(mock.media, 1.25));
    expect(mock.media.playbackRate).toBe(1.25);

    act(() => {
      mock.media.dispatchEvent(new Event('loadedmetadata'));
      mock.media.dispatchEvent(new Event('progress'));
    });
    expect(result.current.duration).toBe(120);
    expect(result.current.buffered).toBe(45);
    expect(result.current.playing).toBe(false);

    act(() => {
      result.current.togglePlay();
    });
    expect(mock.playSpy).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(true);

    act(() => {
      result.current.togglePlay();
    });
    expect(mock.pauseSpy).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);

    act(() => {
      mock.setCurrentTime(30);
      mock.media.dispatchEvent(new Event('timeupdate'));
    });
    expect(result.current.currentTime).toBe(30);

    act(() => {
      result.current.seek(75);
    });
    expect(mock.getCurrentTime()).toBe(75);
    expect(result.current.currentTime).toBe(75);

    act(() => {
      result.current.seekBy(-10);
    });
    expect(mock.getCurrentTime()).toBe(65);

    act(() => {
      result.current.setVolume(0.4);
    });
    expect(mock.getVolume()).toBe(0.4);
    expect(result.current.volume).toBe(0.4);

    act(() => {
      result.current.toggleMute();
    });
    expect(mock.getMuted()).toBe(true);
    expect(result.current.muted).toBe(true);

    act(() => {
      mock.setDuration(180);
      mock.media.dispatchEvent(new Event('durationchange'));
      mock.media.dispatchEvent(new Event('ended'));
    });
    expect(result.current.duration).toBe(180);
    expect(result.current.playing).toBe(false);

    act(() => {
      mock.media.dispatchEvent(new Event('error'));
    });
    expect(result.current.hasError).toBe(true);
  });

  it('detaches listeners from previous element and re-attaches on element swap or null', () => {
    const first = createMockMediaElement('video', 90);
    const second = createMockMediaElement('audio', 240);

    const { result, rerender } = renderHook(
      ({ el }: { el: HTMLMediaElement | null }) => useMediaPlayback(el),
      { initialProps: { el: first.media as HTMLMediaElement | null } }
    );

    act(() => {
      first.media.dispatchEvent(new Event('loadedmetadata'));
      result.current.togglePlay();
    });
    expect(result.current.duration).toBe(90);
    expect(result.current.playing).toBe(true);

    rerender({ el: second.media });
    expect(result.current.duration).toBe(240);
    expect(result.current.playing).toBe(false);

    // Events on the old element no longer mutate hook state
    act(() => {
      first.media.dispatchEvent(new Event('play'));
      first.media.dispatchEvent(new Event('error'));
    });
    expect(result.current.playing).toBe(false);
    expect(result.current.hasError).toBe(false);

    // Events on the new element update hook state
    act(() => {
      second.media.dispatchEvent(new Event('play'));
    });
    expect(result.current.playing).toBe(true);

    rerender({ el: null });
    expect(result.current.duration).toBe(0);
    expect(result.current.playing).toBe(false);
  });

  it('handles keyboard shortcuts while ignoring typing targets and Space on buttons', () => {
    const togglePlay = vi.fn();
    const seekBy = vi.fn();
    const toggleMute = vi.fn();
    const onToggleFullscreen = vi.fn();
    const onToggleShortcuts = vi.fn();

    const playback = {
      playing: false,
      currentTime: 20,
      duration: 100,
      buffered: 50,
      volume: 1,
      muted: false,
      hasError: false,
      togglePlay,
      seek: vi.fn(),
      seekBy,
      setVolume: vi.fn(),
      toggleMute,
    };

    renderHook(() =>
      useMediaKeyboardShortcuts({
        enabled: true,
        playback,
        onToggleFullscreen,
        onToggleShortcuts,
      })
    );

    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: 'k' });
    expect(togglePlay).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'j' });
    fireEvent.keyDown(window, { key: 'l' });
    expect(seekBy).toHaveBeenNthCalledWith(1, -5);
    expect(seekBy).toHaveBeenNthCalledWith(2, 5);
    expect(seekBy).toHaveBeenNthCalledWith(3, -10);
    expect(seekBy).toHaveBeenNthCalledWith(4, 10);

    fireEvent.keyDown(window, { key: 'm' });
    expect(toggleMute).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'f' });
    expect(onToggleFullscreen).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: '?', shiftKey: true });
    expect(onToggleShortcuts).toHaveBeenCalledTimes(1);

    const input = document.createElement('input');
    document.body.appendChild(input);
    fireEvent.keyDown(input, { key: 'k' });
    expect(togglePlay).toHaveBeenCalledTimes(2);
    input.remove();

    const btn = document.createElement('button');
    document.body.appendChild(btn);
    fireEvent.keyDown(btn, { key: ' ' });
    expect(togglePlay).toHaveBeenCalledTimes(2);
    btn.remove();
  });
});
