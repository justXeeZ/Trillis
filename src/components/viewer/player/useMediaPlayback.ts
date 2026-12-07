import { useCallback, useEffect, useRef, useState } from 'react';
import { isTypingTarget } from '@/lib/domEvents';

export interface MediaPlaybackState {
  playing: boolean;
  currentTime: number;
  duration: number;
  buffered: number;
  volume: number;
  muted: boolean;
  hasError: boolean;
  togglePlay: () => void;
  seek: (time: number) => void;
  seekBy: (delta: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
}

function readBufferedEnd(el: HTMLMediaElement): number {
  const ranges = el.buffered;
  if (!ranges || ranges.length === 0) return 0;
  try {
    const end = ranges.end(ranges.length - 1);
    return Number.isFinite(end) && end >= 0 ? end : 0;
  } catch {
    return 0;
  }
}

function readSafeTime(value: number): number {
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function readSafeVolume(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;
}

export function useMediaPlayback(
  mediaEl: HTMLMediaElement | null,
  playbackRate?: number,
  resetKey?: string
): MediaPlaybackState {
  const elRef = useRef<HTMLMediaElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [muted, setMuted] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resetKey]);

  useEffect(() => {
    elRef.current = mediaEl;
    if (!mediaEl) {
      setPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setBuffered(0);
      setVolumeState(1);
      setMuted(false);
      return;
    }

    const syncFromElement = () => {
      setDuration(readSafeTime(mediaEl.duration));
      setCurrentTime(readSafeTime(mediaEl.currentTime));
      setVolumeState(readSafeVolume(mediaEl.volume));
      setMuted(Boolean(mediaEl.muted));
      setBuffered(readBufferedEnd(mediaEl));
      setPlaying(!mediaEl.paused && !mediaEl.ended);
      setHasError(Boolean(mediaEl.error));
    };

    syncFromElement();

    const onPlay = () => {
      setPlaying(true);
      setHasError(false);
    };
    const onPause = () => {
      setPlaying(false);
    };
    const onEnded = () => {
      setPlaying(false);
    };
    const onTimeUpdate = () => {
      setCurrentTime(readSafeTime(mediaEl.currentTime));
    };
    const onDurationChange = () => {
      setDuration(readSafeTime(mediaEl.duration));
    };
    const onLoadedMetadata = () => {
      setDuration(readSafeTime(mediaEl.duration));
      setCurrentTime(readSafeTime(mediaEl.currentTime));
      setVolumeState(readSafeVolume(mediaEl.volume));
      setMuted(Boolean(mediaEl.muted));
      setBuffered(readBufferedEnd(mediaEl));
      setPlaying(!mediaEl.paused && !mediaEl.ended);
      setHasError(false);
    };
    const onProgress = () => {
      setBuffered(readBufferedEnd(mediaEl));
    };
    const onVolumeChange = () => {
      setVolumeState(readSafeVolume(mediaEl.volume));
      setMuted(Boolean(mediaEl.muted));
    };
    const onError = () => {
      setHasError(true);
      setPlaying(false);
    };

    mediaEl.addEventListener('play', onPlay);
    mediaEl.addEventListener('pause', onPause);
    mediaEl.addEventListener('timeupdate', onTimeUpdate);
    mediaEl.addEventListener('durationchange', onDurationChange);
    mediaEl.addEventListener('loadedmetadata', onLoadedMetadata);
    mediaEl.addEventListener('progress', onProgress);
    mediaEl.addEventListener('volumechange', onVolumeChange);
    mediaEl.addEventListener('ended', onEnded);
    mediaEl.addEventListener('error', onError);

    return () => {
      mediaEl.removeEventListener('play', onPlay);
      mediaEl.removeEventListener('pause', onPause);
      mediaEl.removeEventListener('timeupdate', onTimeUpdate);
      mediaEl.removeEventListener('durationchange', onDurationChange);
      mediaEl.removeEventListener('loadedmetadata', onLoadedMetadata);
      mediaEl.removeEventListener('progress', onProgress);
      mediaEl.removeEventListener('volumechange', onVolumeChange);
      mediaEl.removeEventListener('ended', onEnded);
      mediaEl.removeEventListener('error', onError);
    };
  }, [mediaEl]);

  useEffect(() => {
    const el = elRef.current;
    if (el && playbackRate !== undefined) {
      el.playbackRate = playbackRate;
    }
  }, [mediaEl, playbackRate]);

  const togglePlay = useCallback(() => {
    const el = elRef.current;
    if (!el) return;
    if (el.paused || el.ended) {
      Promise.resolve(el.play()).catch(() => {});
    } else {
      el.pause();
    }
  }, []);

  const seek = useCallback((time: number) => {
    const el = elRef.current;
    if (!el) return;
    const max = Number.isFinite(el.duration) && el.duration >= 0 ? el.duration : Infinity;
    const clamped = Math.max(0, Math.min(max, time));
    el.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const seekBy = useCallback((delta: number) => {
    const el = elRef.current;
    if (!el) return;
    const max = Number.isFinite(el.duration) && el.duration >= 0 ? el.duration : Infinity;
    const base = Number.isFinite(el.currentTime) ? el.currentTime : 0;
    const clamped = Math.max(0, Math.min(max, base + delta));
    el.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((nextVolume: number) => {
    const el = elRef.current;
    const clamped = Math.max(0, Math.min(1, nextVolume));
    if (el) {
      el.volume = clamped;
      if (clamped > 0 && el.muted) {
        el.muted = false;
      }
    }
    setVolumeState(clamped);
    if (clamped > 0) {
      setMuted(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const el = elRef.current;
    if (!el) return;
    const nextMuted = !el.muted;
    el.muted = nextMuted;
    setMuted(nextMuted);
  }, []);

  return {
    playing,
    currentTime,
    duration,
    buffered,
    volume,
    muted,
    hasError,
    togglePlay,
    seek,
    seekBy,
    setVolume,
    toggleMute,
  };
}

export interface MediaShortcutsOptions {
  enabled: boolean;
  playback: MediaPlaybackState;
  onToggleFullscreen?: () => void;
  onToggleShortcuts?: () => void;
}

export function useMediaKeyboardShortcuts({
  enabled,
  playback,
  onToggleFullscreen,
  onToggleShortcuts,
}: MediaShortcutsOptions): void {
  const { togglePlay, seekBy, toggleMute } = playback;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      const target = e.target as Element | null;
      if (
        target &&
        e.key === ' ' &&
        typeof (target as Partial<Element>).closest === 'function' &&
        target.closest('button, a, [role="button"], [role="menuitem"], [role="menuitemradio"]')
      ) {
        return;
      }

      if (e.key === ' ' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(5);
      } else if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      } else if ((e.key === 'f' || e.key === 'F') && onToggleFullscreen) {
        e.preventDefault();
        onToggleFullscreen();
      } else if (e.key === '?' && onToggleShortcuts) {
        e.preventDefault();
        onToggleShortcuts();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, togglePlay, seekBy, toggleMute, onToggleFullscreen, onToggleShortcuts]);
}
