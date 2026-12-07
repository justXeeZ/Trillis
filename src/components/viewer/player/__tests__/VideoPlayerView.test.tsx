import { useRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { VideoPlayerView } from '@/components/viewer/player/VideoPlayerView';
import { VideoViewerView } from '@/components/viewer/player/VideoViewerView';
import type { EscapeHandler, RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

function VideoPlayerHarness({ onDownload = vi.fn() }: { onDownload?: () => void }) {
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  return (
    <VideoPlayerView
      srcUrl="blob:video-1"
      label="audio-only.mp4"
      mediaRef={mediaRef}
      playbackRate={1}
      onPlaybackRateChange={vi.fn()}
      isFullscreen={false}
      onToggleFullscreen={vi.fn()}
      fileName="audio-only.mp4"
      mimeType="video/mp4"
      sizeBytes={2048}
      onDownload={onDownload}
    />
  );
}

describe('VideoPlayerView & VideoViewerView', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('switches to AudioPlayerView in standalone mode when videoWidth === 0 && videoHeight === 0', () => {
    render(<VideoPlayerHarness />);
    const video = document.querySelector('video');
    expect(video).not.toBeNull();
    if (!video) return;

    Object.defineProperty(video, 'videoWidth', { configurable: true, value: 0 });
    Object.defineProperty(video, 'videoHeight', { configurable: true, value: 0 });
    fireEvent(video, new Event('loadedmetadata'));

    expect(document.querySelector('audio')).not.toBeNull();
    expect(document.querySelector('video')).toBeNull();
    expect(screen.getByText('audio-only.mp4')).toBeInTheDocument();
  });

  it('invokes onAudioOnlyDetected from VideoViewerView when videoWidth === 0 && videoHeight === 0', () => {
    const onAudioOnlyDetected = vi.fn();
    render(
      <VideoViewerView
        source={{
          kind: 'stored',
          fileId: 'vid-1',
          blob: new Blob(['mp4'], { type: 'video/mp4' }),
          blobUrl: 'blob:mp4-audio-only',
          fileName: 'lecture.mp4',
          mimeType: 'video/mp4',
          sizeBytes: 2048,
          category: 'video',
        }}
        title="Lecture Recording"
        onDownload={vi.fn()}
        registerEscapeHandler={vi.fn(() => () => {})}
        onAudioOnlyDetected={onAudioOnlyDetected}
      />
    );

    const video = document.querySelector('video');
    expect(video).not.toBeNull();
    if (!video) return;

    Object.defineProperty(video, 'videoWidth', { configurable: true, value: 0 });
    Object.defineProperty(video, 'videoHeight', { configurable: true, value: 0 });
    fireEvent(video, new Event('loadedmetadata'));

    expect(onAudioOnlyDetected).toHaveBeenCalledTimes(1);
    expect(document.querySelector('audio')).toBeNull();
  });

  it('renders UnsupportedFileCard on stored media error and errorFallback on external-direct error', () => {
    const onDownload = vi.fn();
    const { unmount } = render(<VideoPlayerHarness onDownload={onDownload} />);
    const video = document.querySelector('video');
    expect(video).not.toBeNull();
    if (!video) return;

    fireEvent(video, new Event('error'));
    expect(
      screen.getByText(
        "Your browser can't play this file format. Download it to play it in another app."
      )
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);

    unmount();

    render(
      <VideoViewerView
        source={{
          kind: 'external-direct',
          url: 'https://cdn.example.com/broken.mp4',
          category: 'video',
          providerLabel: 'Direct Video',
        }}
        title="External Video"
        registerEscapeHandler={vi.fn(() => () => {})}
        errorFallback={<div>External fallback card</div>}
      />
    );
    const extVideo = document.querySelector('video');
    expect(extVideo).not.toBeNull();
    if (!extVideo) return;
    fireEvent(extVideo, new Event('error'));
    expect(screen.getByText('External fallback card')).toBeInTheDocument();
  });

  it('supports stage fullscreen via F shortcut and Escape layering, plus ? shortcuts popover', () => {
    const stack: EscapeHandler[] = [];
    const registerEscapeHandler: RegisterEscapeHandler = (handler) => {
      stack.push(handler);
      return () => {
        const idx = stack.lastIndexOf(handler);
        if (idx !== -1) stack.splice(idx, 1);
      };
    };

    render(
      <VideoViewerView
        source={{
          kind: 'stored',
          fileId: 'vid-2',
          blob: new Blob(['mp4'], { type: 'video/mp4' }),
          blobUrl: 'blob:video-2',
          fileName: 'demo.mp4',
          mimeType: 'video/mp4',
          sizeBytes: 4096,
          category: 'video',
        }}
        title="Demo"
        onDownload={vi.fn()}
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    const stage = screen.getByTestId('video-stage');
    expect(stage).toHaveAttribute('data-fullscreen', 'false');

    fireEvent.keyDown(window, { key: 'f' });
    expect(stage).toHaveAttribute('data-fullscreen', 'true');

    fireEvent.keyDown(window, { key: '?', shiftKey: true });
    expect(screen.getByRole('dialog', { name: 'Media keyboard shortcuts' })).toBeInTheDocument();

    // First Escape closes shortcuts popover, keeping stage fullscreen active
    act(() => {
      stack[stack.length - 1]?.();
    });
    expect(
      screen.queryByRole('dialog', { name: 'Media keyboard shortcuts' })
    ).not.toBeInTheDocument();
    expect(stage).toHaveAttribute('data-fullscreen', 'true');

    // Second Escape exits stage fullscreen
    act(() => {
      stack[stack.length - 1]?.();
    });
    expect(stage).toHaveAttribute('data-fullscreen', 'false');
  });

  it('auto-hides floating overlay after 2.5s idle while playing and toggles on touch tap', () => {
    vi.useFakeTimers();

    render(
      <VideoViewerView
        source={{
          kind: 'stored',
          fileId: 'vid-3',
          blob: new Blob(['mp4'], { type: 'video/mp4' }),
          blobUrl: 'blob:video-3',
          fileName: 'clip.mp4',
          mimeType: 'video/mp4',
          sizeBytes: 4096,
          category: 'video',
        }}
        title="Clip"
        onDownload={vi.fn()}
        registerEscapeHandler={vi.fn(() => () => {})}
      />
    );

    const video = document.querySelector('video');
    const scrim = screen.getByTestId('video-controls-scrim');
    expect(video).not.toBeNull();
    if (!video) return;

    Object.defineProperty(video, 'videoWidth', { configurable: true, value: 1280 });
    Object.defineProperty(video, 'videoHeight', { configurable: true, value: 720 });
    Object.defineProperty(video, 'paused', { configurable: true, get: () => false });
    fireEvent(video, new Event('loadedmetadata'));
    fireEvent(video, new Event('play'));

    expect(scrim).toHaveAttribute('data-visible', 'true');

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(scrim).toHaveAttribute('data-visible', 'false');

    // Touch tap reveals controls again
    const touchDown1 = new Event('pointerdown', { bubbles: true });
    Object.defineProperty(touchDown1, 'pointerType', { value: 'touch' });
    fireEvent(video, touchDown1);
    fireEvent.click(video);
    expect(scrim).toHaveAttribute('data-visible', 'true');

    // Second touch tap hides controls
    const touchDown2 = new Event('pointerdown', { bubbles: true });
    Object.defineProperty(touchDown2, 'pointerType', { value: 'touch' });
    fireEvent(video, touchDown2);
    fireEvent.click(video);
    expect(scrim).toHaveAttribute('data-visible', 'false');
  });

  it('shows codec-unsupported Download card for .ogv when videoWidth=0 instead of audio handoff, while .mp4 hands off to audio', () => {
    const onAudioOnlyDetected = vi.fn();
    const { rerender } = render(
      <VideoViewerView
        source={{
          kind: 'stored',
          fileId: 'vid-ogv',
          blob: new Blob(['ogv'], { type: 'video/ogg' }),
          blobUrl: 'blob:video-ogv',
          fileName: 'lecture.ogv',
          mimeType: 'video/ogg',
          sizeBytes: 2048,
          category: 'video',
        }}
        title="OGV Lecture"
        onDownload={vi.fn()}
        registerEscapeHandler={vi.fn(() => () => {})}
        onAudioOnlyDetected={onAudioOnlyDetected}
      />
    );

    const ogvVideo = document.querySelector('video');
    expect(ogvVideo).not.toBeNull();
    if (!ogvVideo) return;
    Object.defineProperty(ogvVideo, 'videoWidth', { configurable: true, value: 0 });
    Object.defineProperty(ogvVideo, 'videoHeight', { configurable: true, value: 0 });
    fireEvent(ogvVideo, new Event('loadedmetadata'));

    expect(onAudioOnlyDetected).not.toHaveBeenCalled();
    expect(screen.getByText(/Theora codec is unsupported/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument();

    rerender(
      <VideoViewerView
        source={{
          kind: 'stored',
          fileId: 'vid-mp4-audio',
          blob: new Blob(['mp4'], { type: 'video/mp4' }),
          blobUrl: 'blob:video-mp4-audio',
          fileName: 'audio-only.mp4',
          mimeType: 'video/mp4',
          sizeBytes: 1024,
          category: 'video',
        }}
        title="Audio MP4"
        onDownload={vi.fn()}
        registerEscapeHandler={vi.fn(() => () => {})}
        onAudioOnlyDetected={onAudioOnlyDetected}
      />
    );

    const mp4Video = document.querySelector('video');
    expect(mp4Video).not.toBeNull();
    if (!mp4Video) return;
    Object.defineProperty(mp4Video, 'videoWidth', { configurable: true, value: 0 });
    Object.defineProperty(mp4Video, 'videoHeight', { configurable: true, value: 0 });
    fireEvent(mp4Video, new Event('loadeddata'));

    expect(onAudioOnlyDetected).toHaveBeenCalledTimes(1);
  });
});
