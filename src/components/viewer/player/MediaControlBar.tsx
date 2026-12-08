import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import { formatMediaTime } from '@/components/viewer/player/formatMediaTime';
import { PlaybackSpeedMenu } from '@/components/viewer/player/PlaybackSpeedMenu';
import type { MediaPlaybackState } from '@/components/viewer/player/useMediaPlayback';
import { ViewerRangeSlider } from '@/components/viewer/shared/ViewerRangeSlider';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

export interface MediaControlBarProps {
  kind: 'video' | 'audio';
  playback: MediaPlaybackState;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  variant?: 'docked' | 'overlay';
  registerEscapeHandler?: RegisterEscapeHandler;
  shortcutsOpen?: boolean;
  onShortcutsOpenChange?: (open: boolean) => void;
}

const OVERLAY_ICON_BTN_CLASS = `${TOUCH_TARGET_44_CLASS} inline-flex shrink-0 items-center justify-center rounded-md border border-white/20 bg-black/50 p-1.5 text-white transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-black`;

export function MediaControlBar({
  kind,
  playback,
  playbackRate,
  onPlaybackRateChange,
  isFullscreen = false,
  onToggleFullscreen,
  variant = 'docked',
  registerEscapeHandler,
  shortcutsOpen: controlledShortcutsOpen,
  onShortcutsOpenChange,
}: MediaControlBarProps) {
  const [internalShortcutsOpen, setInternalShortcutsOpen] = useState(false);
  const [showRemaining, setShowRemaining] = useState(false);
  const shortcutsRef = useRef<HTMLDivElement | null>(null);

  const shortcutsOpen = controlledShortcutsOpen ?? internalShortcutsOpen;
  const setShortcutsOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(shortcutsOpen) : next;
      if (onShortcutsOpenChange) {
        onShortcutsOpenChange(resolved);
      } else {
        setInternalShortcutsOpen(resolved);
      }
    },
    [onShortcutsOpenChange, shortcutsOpen]
  );

  useEffect(() => {
    if (!shortcutsOpen || !registerEscapeHandler) return;
    return registerEscapeHandler(() => {
      setShortcutsOpen(false);
      return true;
    });
  }, [shortcutsOpen, registerEscapeHandler, setShortcutsOpen]);

  useEffect(() => {
    if (!shortcutsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (shortcutsRef.current && !shortcutsRef.current.contains(e.target as Node)) {
        setShortcutsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!registerEscapeHandler && e.key === 'Escape') {
        setShortcutsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcutsOpen, registerEscapeHandler, setShortcutsOpen]);

  const isOverlay = variant === 'overlay';
  const isMuted = playback.muted || playback.volume === 0;
  const safeDuration =
    Number.isFinite(playback.duration) && playback.duration > 0 ? playback.duration : 0;
  const clampedTime = Math.max(
    0,
    Math.min(safeDuration, Number.isFinite(playback.currentTime) ? playback.currentTime : 0)
  );
  const clampedBuffered = Math.max(
    0,
    Math.min(safeDuration, Number.isFinite(playback.buffered) ? playback.buffered : 0)
  );
  const remaining = Math.max(0, safeDuration - clampedTime);
  const timeText = showRemaining
    ? `-${formatMediaTime(remaining)} / ${formatMediaTime(safeDuration)}`
    : `${formatMediaTime(clampedTime)} / ${formatMediaTime(safeDuration)}`;

  const playButton = isOverlay ? (
    <button
      type="button"
      aria-label={playback.playing ? 'Pause' : 'Play'}
      onClick={playback.togglePlay}
      className={OVERLAY_ICON_BTN_CLASS}
    >
      {playback.playing ? (
        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Play className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  ) : (
    <Button
      variant="secondary"
      size="xs"
      touchTarget44
      aria-label={playback.playing ? 'Pause' : 'Play'}
      onClick={playback.togglePlay}
      className="shrink-0 !p-1.5"
    >
      {playback.playing ? (
        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Play className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </Button>
  );

  const skipButtons =
    kind === 'audio' ? (
      <>
        {isOverlay ? (
          <button
            type="button"
            aria-label="Seek back 10 seconds"
            onClick={() => playback.seekBy(-10)}
            className={OVERLAY_ICON_BTN_CLASS}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            aria-label="Seek back 10 seconds"
            onClick={() => playback.seekBy(-10)}
            className="shrink-0 !p-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
        {isOverlay ? (
          <button
            type="button"
            aria-label="Seek forward 10 seconds"
            onClick={() => playback.seekBy(10)}
            className={OVERLAY_ICON_BTN_CLASS}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            aria-label="Seek forward 10 seconds"
            onClick={() => playback.seekBy(10)}
            className="shrink-0 !p-1.5"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
      </>
    ) : null;

  const timeButton = (
    <button
      type="button"
      aria-pressed={showRemaining}
      aria-label={
        showRemaining
          ? 'Showing remaining time. Switch to elapsed time'
          : 'Showing elapsed time. Switch to remaining time'
      }
      title="Toggle elapsed / remaining time"
      onClick={() => setShowRemaining((prev) => !prev)}
      className={`${TOUCH_TARGET_44_CLASS} shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
        isOverlay
          ? 'text-white/90 hover:bg-white/15 hover:text-white'
          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
      }`}
    >
      {timeText}
    </button>
  );

  const seekSlider = (
    <ViewerRangeSlider
      min={0}
      max={safeDuration}
      step={safeDuration > 0 && safeDuration < 20 ? 0.1 : 1}
      value={clampedTime}
      bufferedValue={clampedBuffered}
      aria-label="Seek"
      aria-valuetext={`${formatMediaTime(clampedTime)} of ${formatMediaTime(safeDuration)}`}
      onChange={(e) => playback.seek(Number(e.target.value))}
      className={
        isOverlay
          ? 'w-full'
          : 'order-first basis-full sm:order-none sm:min-w-0 sm:flex-1 sm:basis-auto'
      }
    />
  );

  const rightControls = (
    <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:ml-0">
      {isOverlay ? (
        <button
          type="button"
          aria-label={isMuted ? 'Unmute' : 'Mute'}
          onClick={playback.toggleMute}
          className={OVERLAY_ICON_BTN_CLASS}
        >
          {isMuted ? (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      ) : (
        <Button
          variant="secondary"
          size="xs"
          touchTarget44
          aria-label={isMuted ? 'Unmute' : 'Mute'}
          onClick={playback.toggleMute}
          className="shrink-0 !p-1.5"
        >
          {isMuted ? (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </Button>
      )}

      <ViewerRangeSlider
        min={0}
        max={1}
        step={0.05}
        value={playback.muted ? 0 : playback.volume}
        aria-label="Volume"
        aria-valuetext={`${Math.round((playback.muted ? 0 : playback.volume) * 100)}%`}
        onChange={(e) => playback.setVolume(Number(e.target.value))}
        className="w-16 max-sm:hidden"
      />

      <PlaybackSpeedMenu
        playbackRate={playbackRate}
        onPlaybackRateChange={onPlaybackRateChange}
        variant={variant}
        registerEscapeHandler={registerEscapeHandler}
      />

      {kind === 'video' && onToggleFullscreen && (
        isOverlay ? (
          <button
            type="button"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            onClick={onToggleFullscreen}
            className={OVERLAY_ICON_BTN_CLASS}
          >
            {isFullscreen ? (
              <Minimize className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        ) : (
          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            onClick={onToggleFullscreen}
            className="shrink-0 !p-1.5"
          >
            {isFullscreen ? (
              <Minimize className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </Button>
        )
      )}

      <div ref={shortcutsRef} className="relative hidden lg:block">
        {isOverlay ? (
          <button
            type="button"
            aria-label="Keyboard shortcuts"
            aria-expanded={shortcutsOpen}
            onClick={() => setShortcutsOpen((prev) => !prev)}
            className={OVERLAY_ICON_BTN_CLASS}
          >
            <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            aria-label="Keyboard shortcuts"
            aria-expanded={shortcutsOpen}
            onClick={() => setShortcutsOpen((prev) => !prev)}
            className="shrink-0 !p-1.5"
          >
            <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}

        {shortcutsOpen && (
          <div
            role="dialog"
            aria-label="Media keyboard shortcuts"
            className="absolute bottom-full right-0 z-30 mb-1.5 w-52 max-w-[calc(100vw-2rem)] rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] p-2.5 text-xs text-[var(--text-primary)] shadow-lg"
          >
            <p className="mb-1.5 font-semibold text-[var(--text-primary)]">Shortcuts</p>
            <ul className="space-y-1 text-[11px] text-[var(--text-secondary)]">
              <li className="flex items-center justify-between gap-2">
                <span>Play / pause</span>
                <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px]">
                  Space / K
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Seek 5s</span>
                <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px]">
                  ← / →
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Seek 10s</span>
                <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px]">
                  J / L
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Mute</span>
                <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px]">
                  M
                </kbd>
              </li>
              {kind === 'video' && (
                <li className="flex items-center justify-between gap-2">
                  <span>Fullscreen</span>
                  <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px]">
                    F
                  </kbd>
                </li>
              )}
              <li className="flex items-center justify-between gap-2">
                <span>Toggle help</span>
                <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px]">
                  ?
                </kbd>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );

  if (isOverlay) {
    return (
      <div className="flex w-full flex-col gap-1.5 text-xs">
        {seekSlider}
        <div className="flex flex-nowrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {playButton}
            {skipButtons}
            {timeButton}
          </div>
          {rightControls}
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-x-2 gap-y-1.5 self-stretch border-t border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-xs sm:flex-nowrap">
      {playButton}
      {skipButtons}
      {timeButton}
      {seekSlider}
      {rightControls}
    </div>
  );
}
