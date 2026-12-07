import { useEffect, useRef, useState } from 'react';
import { Check, Gauge } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';
import { SPEED_OPTIONS } from '@/lib/viewerFileClassifier';

export interface PlaybackSpeedMenuProps {
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  variant?: 'docked' | 'overlay';
  registerEscapeHandler?: RegisterEscapeHandler;
}

export function PlaybackSpeedMenu({
  playbackRate,
  onPlaybackRateChange,
  variant = 'docked',
  registerEscapeHandler,
}: PlaybackSpeedMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || !registerEscapeHandler) return;
    return registerEscapeHandler(() => {
      setOpen(false);
      return true;
    });
  }, [open, registerEscapeHandler]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!registerEscapeHandler && e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, registerEscapeHandler]);

  return (
    <div ref={containerRef} className="relative">
      {variant === 'overlay' ? (
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Playback speed ${playbackRate}x`}
          onClick={() => setOpen((prev) => !prev)}
          className={`${TOUCH_TARGET_44_CLASS} inline-flex items-center justify-center gap-1 rounded-md border border-white/20 bg-black/50 px-2 py-1 font-mono text-xs font-medium text-white transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-black`}
        >
          <Gauge className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{playbackRate}x</span>
        </button>
      ) : (
        <Button
          variant="secondary"
          size="xs"
          touchTarget44
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Playback speed ${playbackRate}x`}
          onClick={() => setOpen((prev) => !prev)}
          className="gap-1 font-mono"
        >
          <Gauge className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{playbackRate}x</span>
        </Button>
      )}

      {open && (
        <div
          role="menu"
          aria-label="Playback speed"
          className="absolute bottom-full right-0 z-30 mb-1.5 min-w-[5.5rem] rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] p-1 shadow-lg"
        >
          {SPEED_OPTIONS.map((rate) => {
            const active = playbackRate === rate;
            return (
              <button
                key={rate}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onPlaybackRateChange(rate);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-1.5 font-mono text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--border-focus)] ${
                  active
                    ? 'bg-[var(--accent-purple-soft-bg)] font-semibold text-[var(--accent-purple-text)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                <span>{rate}x</span>
                {active && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
