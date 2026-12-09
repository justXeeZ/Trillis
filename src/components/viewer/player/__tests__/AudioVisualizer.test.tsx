import { useRef } from 'react';
import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioPlayerView } from '@/components/viewer/player/AudioPlayerView';
import { AudioViewerView } from '@/components/viewer/player/AudioViewerView';
import { AudioVisualizer } from '@/components/viewer/player/AudioVisualizer';
import {
  isCrossOriginUrl,
  useAudioAnalyser,
} from '@/components/viewer/player/useAudioAnalyser';

function AudioPlayerHarness({ srcUrl = 'blob:audio-1' }: { srcUrl?: string }) {
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  return (
    <AudioPlayerView
      srcUrl={srcUrl}
      label="lecture.m4a"
      mediaRef={mediaRef}
      playbackRate={1}
      onPlaybackRateChange={vi.fn()}
      fileName="lecture.m4a"
      mimeType="audio/mp4"
      sizeBytes={1024}
      onDownload={vi.fn()}
    />
  );
}

describe('AudioPlayerView, useAudioAnalyser & AudioVisualizer', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('creates MediaElementAudioSourceNode once across play events and cleans up on unmount', () => {
    const sourceDisconnect = vi.fn();
    const analyserDisconnect = vi.fn();
    const createMediaElementSource = vi.fn(() => ({
      connect: vi.fn(),
      disconnect: sourceDisconnect,
    }));
    const resume = vi.fn().mockResolvedValue(undefined);
    const close = vi.fn().mockResolvedValue(undefined);

    class FakeAudioContext {
      destination = {};
      createMediaElementSource = createMediaElementSource;
      createAnalyser = vi.fn(() => ({
        fftSize: 0,
        frequencyBinCount: 64,
        connect: vi.fn(),
        disconnect: analyserDisconnect,
        getByteFrequencyData: vi.fn(),
      }));
      resume = resume;
      close = close;
    }

    vi.stubGlobal('AudioContext', FakeAudioContext);

    const { unmount } = render(<AudioPlayerHarness />);
    const audio = document.querySelector('audio');
    expect(audio).not.toBeNull();
    if (!audio) return;

    fireEvent(audio, new Event('play'));
    fireEvent(audio, new Event('play'));

    expect(createMediaElementSource).toHaveBeenCalledTimes(1);
    expect(resume).toHaveBeenCalledTimes(2);

    unmount();
    expect(sourceDisconnect).toHaveBeenCalledTimes(1);
    expect(analyserDisconnect).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('skips AudioContext.createMediaElementSource for cross-origin URLs so audio is never muted', () => {
    const createMediaElementSource = vi.fn();
    class FakeAudioContext {
      destination = {};
      createMediaElementSource = createMediaElementSource;
      createAnalyser = vi.fn();
      resume = vi.fn().mockResolvedValue(undefined);
      close = vi.fn().mockResolvedValue(undefined);
    }

    vi.stubGlobal('AudioContext', FakeAudioContext);

    expect(isCrossOriginUrl('https://cdn.example.com/track.mp3')).toBe(true);
    expect(isCrossOriginUrl('http://other.example.org/track.mp3')).toBe(true);
    expect(isCrossOriginUrl('blob:https://app.test/123')).toBe(false);
    expect(isCrossOriginUrl('/local/audio.mp3')).toBe(false);
    expect(isCrossOriginUrl(`${window.location.origin}/local.mp3`)).toBe(false);

    const audio = document.createElement('audio');
    const { result } = renderHook(() =>
      useAudioAnalyser(audio, 'https://cdn.example.com/track.mp3')
    );

    fireEvent(audio, new Event('play'));
    expect(result.current.isCorsRestricted).toBe(true);
    expect(result.current.analyser).toBeNull();
    expect(createMediaElementSource).not.toHaveBeenCalled();
  });

  it('renders and plays without throwing when AudioContext is undefined', () => {
    vi.stubGlobal('AudioContext', undefined);
    render(<AudioPlayerHarness />);
    const audio = document.querySelector('audio');
    expect(audio).not.toBeNull();
    if (!audio) return;
    expect(() => {
      fireEvent(audio, new Event('play'));
    }).not.toThrow();
    expect(document.querySelector('canvas')).not.toBeNull();
  });

  it('renders AudioVisualizer cleanly with and without ResizeObserver and cancels RAF on unmount', () => {
    const mockCtx = {
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      setTransform: vi.fn(),
      beginPath: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      fillStyle: '',
      globalAlpha: 1,
    };
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => mockCtx,
    });
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(() => 42);

    vi.stubGlobal('ResizeObserver', undefined);
    try {
      const { unmount } = render(
        <AudioVisualizer analyser={null} playing isCorsRestricted />
      );
      expect(document.querySelector('canvas')).not.toBeNull();
      expect(rafSpy).toHaveBeenCalled();

      unmount();
      expect(cancelSpy).toHaveBeenCalledWith(42);
    } finally {
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
        configurable: true,
        value: originalGetContext,
      });
    }
  });

  it('renders AudioViewerView implementing ViewerRenderProps with studio deck controls', () => {
    const registerEscapeHandler = vi.fn(() => () => {});
    render(
      <AudioViewerView
        source={{
          kind: 'stored',
          fileId: 'audio-1',
          blob: new Blob(['audio'], { type: 'audio/mpeg' }),
          blobUrl: 'blob:audio-stored',
          fileName: 'podcast.mp3',
          mimeType: 'audio/mpeg',
          sizeBytes: 4096,
          category: 'audio',
        }}
        title="Podcast Episode 1"
        onDownload={vi.fn()}
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    expect(screen.getByText('podcast.mp3')).toBeInTheDocument();
    expect(document.querySelector('svg.lucide-music')).toBeNull();
    expect(screen.getByRole('button', { name: 'Play audio' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seek back 10 seconds' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seek forward 10 seconds' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: '?', shiftKey: true });
    expect(screen.getByRole('dialog', { name: 'Media keyboard shortcuts' })).toBeInTheDocument();
  });

  it('attaches useAudioAnalyser once for same-origin URL and closes AudioContext on unmount', () => {
    const sourceDisconnect = vi.fn();
    const analyserDisconnect = vi.fn();
    const createMediaElementSource = vi.fn(() => ({
      connect: vi.fn(),
      disconnect: sourceDisconnect,
    }));
    const close = vi.fn().mockResolvedValue(undefined);

    class FakeAudioContext {
      destination = {};
      createMediaElementSource = createMediaElementSource;
      createAnalyser = vi.fn(() => ({
        fftSize: 0,
        frequencyBinCount: 64,
        connect: vi.fn(),
        disconnect: analyserDisconnect,
        getByteFrequencyData: vi.fn(),
      }));
      resume = vi.fn().mockResolvedValue(undefined);
      close = close;
    }

    vi.stubGlobal('AudioContext', FakeAudioContext);

    const audio = document.createElement('audio');
    const sameOriginUrl = `${window.location.origin}/media/lecture.mp3`;
    const { result, unmount } = renderHook(() => useAudioAnalyser(audio, sameOriginUrl));

    expect(result.current.isCorsRestricted).toBe(false);
    fireEvent(audio, new Event('play'));
    fireEvent(audio, new Event('play'));
    expect(createMediaElementSource).toHaveBeenCalledTimes(1);
    expect(result.current.analyser).not.toBeNull();

    unmount();
    expect(sourceDisconnect).toHaveBeenCalledTimes(1);
    expect(analyserDisconnect).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });
});
