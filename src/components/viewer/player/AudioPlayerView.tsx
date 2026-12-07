import { useState, type ReactNode, type RefObject } from 'react';
import { Music, Pause, Play } from 'lucide-react';
import { UnsupportedFileCard } from '@/components/viewer/UnsupportedFileCard';
import { AudioVisualizer } from '@/components/viewer/player/AudioVisualizer';
import { MediaControlBar } from '@/components/viewer/player/MediaControlBar';
import { useAudioAnalyser } from '@/components/viewer/player/useAudioAnalyser';
import { useMediaElement } from '@/components/viewer/player/useMediaElement';
import {
  useMediaKeyboardShortcuts,
  useMediaPlayback,
} from '@/components/viewer/player/useMediaPlayback';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

export interface AudioPlayerViewProps {
  srcUrl: string;
  label: string;
  mediaRef?: RefObject<HTMLMediaElement | null>;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  onDownload?: () => void;
  errorFallback?: ReactNode;
  registerEscapeHandler?: RegisterEscapeHandler;
  enableShortcuts?: boolean;
}

export function AudioPlayerView({
  srcUrl,
  label,
  mediaRef,
  playbackRate,
  onPlaybackRateChange,
  fileName,
  mimeType,
  sizeBytes,
  onDownload,
  errorFallback,
  registerEscapeHandler,
  enableShortcuts,
}: AudioPlayerViewProps) {
  const { mediaEl, setMediaRef } = useMediaElement(mediaRef);
  const playback = useMediaPlayback(mediaEl, playbackRate, srcUrl);
  const { analyser, isCorsRestricted } = useAudioAnalyser(mediaEl, srcUrl);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useMediaKeyboardShortcuts({
    enabled: enableShortcuts ?? !mediaRef,
    playback,
    onToggleShortcuts: () => setShortcutsOpen((prev) => !prev),
  });

  if (playback.hasError) {
    if (onDownload && mimeType !== undefined && sizeBytes !== undefined) {
      return (
        <UnsupportedFileCard
          fileName={fileName ?? label}
          mimeType={mimeType}
          sizeBytes={sizeBytes}
          message="Your browser can't play this file format. Download it to play it in another app."
          onDownload={onDownload}
        />
      );
    }
    if (errorFallback) {
      return <>{errorFallback}</>;
    }
    return (
      <ViewerErrorCard
        message="Your browser can't play this audio file."
        onDownload={onDownload}
      />
    );
  }

  return (
    <div className="flex min-h-[340px] flex-1 flex-col bg-[var(--surface-1)]">
      <div
        className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-6 sm:px-8"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 42%, var(--accent-purple-soft-bg), transparent 65%)',
        }}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-purple-soft-bg)] text-[var(--accent-purple-text)]">
          <Music className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="min-w-0 max-w-full text-center">
          <p className="break-words text-sm font-semibold text-[var(--text-primary)]">{label}</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">Audio Material</p>
        </div>

        <button
          type="button"
          aria-label={playback.playing ? 'Pause audio' : 'Play audio'}
          onClick={playback.togglePlay}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] shadow-sm transition-colors hover:bg-[var(--cta-bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] focus-visible:ring-offset-2"
        >
          {playback.playing ? (
            <Pause className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <AudioVisualizer
          analyser={analyser}
          playing={playback.playing}
          isCorsRestricted={isCorsRestricted}
        />
      </div>

      <audio
        ref={setMediaRef}
        src={srcUrl}
        preload="metadata"
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = playbackRate;
        }}
      />

      <MediaControlBar
        kind="audio"
        variant="docked"
        playback={playback}
        playbackRate={playbackRate}
        onPlaybackRateChange={onPlaybackRateChange}
        registerEscapeHandler={registerEscapeHandler}
        shortcutsOpen={shortcutsOpen}
        onShortcutsOpenChange={setShortcutsOpen}
      />
    </div>
  );
}
