import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { UnsupportedFileCard } from '@/components/viewer/UnsupportedFileCard';
import { AudioPlayerView } from '@/components/viewer/player/AudioPlayerView';
import { MediaControlBar } from '@/components/viewer/player/MediaControlBar';
import { useMediaElement } from '@/components/viewer/player/useMediaElement';
import {
  useMediaKeyboardShortcuts,
  useMediaPlayback,
} from '@/components/viewer/player/useMediaPlayback';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { useStageFullscreen } from '@/components/viewer/shared/useStageFullscreen';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

const IDLE_HIDE_DELAY_MS = 2500;

function isOgvVideoSource(fileName?: string, mimeType?: string, srcUrl?: string): boolean {
  const lowerName = (fileName ?? '').trim().toLowerCase();
  const lowerMime = (mimeType ?? '').split(';')[0].trim().toLowerCase();
  const lowerUrl = (srcUrl ?? '').split(/[?#]/)[0].trim().toLowerCase();
  return lowerName.endsWith('.ogv') || lowerUrl.endsWith('.ogv') || lowerMime === 'video/ogg';
}

export interface VideoPlayerViewProps {
  srcUrl: string;
  label: string;
  mediaRef?: RefObject<HTMLMediaElement | null>;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  onDownload?: () => void;
  errorFallback?: ReactNode;
  registerEscapeHandler?: RegisterEscapeHandler;
  onAudioOnlyDetected?: () => void;
  enableShortcuts?: boolean;
}

interface VideoStageProps {
  srcUrl: string;
  label: string;
  mediaRef?: RefObject<HTMLMediaElement | null>;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  onDownload?: () => void;
  errorFallback?: ReactNode;
  registerEscapeHandler?: RegisterEscapeHandler;
  onDetectedAudioOnly: () => void;
  enableShortcuts?: boolean;
}

function VideoStage({
  srcUrl,
  label,
  mediaRef,
  playbackRate,
  onPlaybackRateChange,
  isFullscreen: controlledIsFullscreen,
  onToggleFullscreen: controlledToggleFullscreen,
  fileName,
  mimeType,
  sizeBytes,
  onDownload,
  errorFallback,
  registerEscapeHandler,
  onDetectedAudioOnly,
  enableShortcuts,
}: VideoStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  const { mediaEl, setMediaRef } = useMediaElement(mediaRef);
  const playback = useMediaPlayback(mediaEl, playbackRate, srcUrl);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [scrimHovered, setScrimHovered] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [codecUnsupported, setCodecUnsupported] = useState(false);

  const noopRegisterEscape = useCallback<RegisterEscapeHandler>(() => () => {}, []);
  const { isStageFullscreen, isNativeFullscreen, toggleStageFullscreen } = useStageFullscreen(
    stageRef,
    registerEscapeHandler ?? noopRegisterEscape
  );

  const effectiveIsFullscreen = controlledIsFullscreen ?? isStageFullscreen;
  const effectiveToggleFullscreen = controlledToggleFullscreen ?? toggleStageFullscreen;

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleIdleHide = useCallback(() => {
    clearHideTimer();
    if (!playback.playing || scrimHovered || shortcutsOpen) return;
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
      hideTimerRef.current = null;
    }, IDLE_HIDE_DELAY_MS);
  }, [clearHideTimer, playback.playing, scrimHovered, shortcutsOpen]);

  useEffect(() => {
    if (!playback.playing || scrimHovered || shortcutsOpen) {
      clearHideTimer();
      setControlsVisible(true);
      return;
    }
    scheduleIdleHide();
    return clearHideTimer;
  }, [playback.playing, scrimHovered, shortcutsOpen, clearHideTimer, scheduleIdleHide]);

  useEffect(() => clearHideTimer, [clearHideTimer]);

  const toggleShortcuts = useCallback(() => {
    setControlsVisible(true);
    setShortcutsOpen((prev) => !prev);
  }, []);

  const inspectVideoTracks = useCallback(
    (videoEl: HTMLVideoElement) => {
      if (videoEl.videoWidth === 0 && videoEl.videoHeight === 0) {
        if (isOgvVideoSource(fileName, mimeType, srcUrl)) {
          setCodecUnsupported(true);
        } else {
          onDetectedAudioOnly();
        }
      }
    },
    [fileName, mimeType, onDetectedAudioOnly, srcUrl]
  );

  useEffect(() => {
    setCodecUnsupported(false);
  }, [srcUrl]);

  useEffect(() => {
    if (!(mediaEl instanceof HTMLVideoElement)) return;
    if (mediaEl.readyState >= 1) {
      inspectVideoTracks(mediaEl);
    }
  }, [mediaEl, inspectVideoTracks]);

  useMediaKeyboardShortcuts({
    enabled: enableShortcuts ?? !mediaRef,
    playback,
    onToggleFullscreen: effectiveToggleFullscreen,
    onToggleShortcuts: toggleShortcuts,
  });

  if (codecUnsupported) {
    if (onDownload && mimeType !== undefined && sizeBytes !== undefined) {
      return (
        <UnsupportedFileCard
          fileName={fileName ?? label}
          mimeType={mimeType}
          sizeBytes={sizeBytes}
          message="Your browser cannot decode .ogv video (Theora codec is unsupported). Download it to play locally."
          onDownload={onDownload}
        />
      );
    }
    if (errorFallback) {
      return <>{errorFallback}</>;
    }
    return (
      <ViewerErrorCard
        message="Your browser cannot decode .ogv video (Theora codec is unsupported). Download it to play locally."
        onDownload={onDownload}
      />
    );
  }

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
        message="Your browser can't play this video file."
        onDownload={onDownload}
      />
    );
  }

  const showOverlay = !playback.playing || controlsVisible || scrimHovered || shortcutsOpen;
  const isCssFallbackFullscreen =
    controlledIsFullscreen === undefined && effectiveIsFullscreen && !isNativeFullscreen;

  return (
    <div
      ref={stageRef}
      data-testid="video-stage"
      data-fullscreen={effectiveIsFullscreen ? 'true' : 'false'}
      onPointerMove={(e) => {
        if (e.pointerType !== 'touch') {
          setControlsVisible(true);
          scheduleIdleHide();
        }
      }}
      onMouseLeave={() => {
        if (playback.playing && !shortcutsOpen) {
          clearHideTimer();
          setControlsVisible(false);
        }
      }}
      className={
        isCssFallbackFullscreen
          ? 'fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-center overflow-hidden bg-black'
          : 'relative flex h-full min-h-[280px] w-full flex-1 flex-col items-center justify-center overflow-hidden bg-black'
      }
    >
      <video
        ref={setMediaRef}
        src={srcUrl}
        playsInline
        onPointerDown={(e) => {
          lastPointerTypeRef.current = e.pointerType || 'mouse';
        }}
        onClick={() => {
          if (lastPointerTypeRef.current === 'touch') {
            setControlsVisible((prev) => {
              const next = !prev;
              if (next && playback.playing) {
                scheduleIdleHide();
              } else {
                clearHideTimer();
              }
              return next;
            });
            return;
          }
          setControlsVisible(true);
          playback.togglePlay();
        }}
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = playbackRate;
          inspectVideoTracks(e.currentTarget);
        }}
        onLoadedData={(e) => {
          inspectVideoTracks(e.currentTarget);
        }}
        className="h-full max-h-full w-full bg-black object-contain"
      />

      <div
        data-testid="video-controls-scrim"
        data-visible={showOverlay ? 'true' : 'false'}
        onMouseEnter={() => {
          setScrimHovered(true);
          setControlsVisible(true);
          clearHideTimer();
        }}
        onMouseLeave={() => {
          setScrimHovered(false);
          if (playback.playing && !shortcutsOpen) {
            scheduleIdleHide();
          }
        }}
        className={`absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pb-3 pt-10 transition-opacity duration-200 focus-within:pointer-events-auto focus-within:opacity-100 ${
          showOverlay ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <MediaControlBar
          kind="video"
          variant="overlay"
          playback={playback}
          playbackRate={playbackRate}
          onPlaybackRateChange={onPlaybackRateChange}
          isFullscreen={effectiveIsFullscreen}
          onToggleFullscreen={effectiveToggleFullscreen}
          registerEscapeHandler={registerEscapeHandler}
          shortcutsOpen={shortcutsOpen}
          onShortcutsOpenChange={setShortcutsOpen}
        />
      </div>
    </div>
  );
}

export function VideoPlayerView({
  srcUrl,
  label,
  mediaRef,
  playbackRate,
  onPlaybackRateChange,
  isFullscreen,
  onToggleFullscreen,
  fileName,
  mimeType,
  sizeBytes,
  onDownload,
  errorFallback,
  registerEscapeHandler,
  onAudioOnlyDetected,
  enableShortcuts,
}: VideoPlayerViewProps) {
  const [audioOnly, setAudioOnly] = useState(false);

  const handleAudioOnly = useCallback(() => {
    if (onAudioOnlyDetected) {
      onAudioOnlyDetected();
      return;
    }
    setAudioOnly(true);
  }, [onAudioOnlyDetected]);

  if (audioOnly) {
    return (
      <AudioPlayerView
        srcUrl={srcUrl}
        label={fileName ?? label}
        mediaRef={mediaRef}
        playbackRate={playbackRate}
        onPlaybackRateChange={onPlaybackRateChange}
        fileName={fileName}
        mimeType={mimeType}
        sizeBytes={sizeBytes}
        onDownload={onDownload}
        errorFallback={errorFallback}
        registerEscapeHandler={registerEscapeHandler}
        enableShortcuts={enableShortcuts}
      />
    );
  }

  return (
    <VideoStage
      srcUrl={srcUrl}
      label={label}
      mediaRef={mediaRef}
      playbackRate={playbackRate}
      onPlaybackRateChange={onPlaybackRateChange}
      isFullscreen={isFullscreen}
      onToggleFullscreen={onToggleFullscreen}
      fileName={fileName}
      mimeType={mimeType}
      sizeBytes={sizeBytes}
      onDownload={onDownload}
      errorFallback={errorFallback}
      registerEscapeHandler={registerEscapeHandler}
      onDetectedAudioOnly={handleAudioOnly}
      enableShortcuts={enableShortcuts}
    />
  );
}
