import type { InputHTMLAttributes } from 'react';

export interface ViewerRangeSliderProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  value: number;
  min?: number;
  max: number;
  bufferedValue?: number;
  className?: string;
}

export function ViewerRangeSlider({
  value,
  min = 0,
  max,
  bufferedValue = 0,
  className = '',
  style,
  ...rest
}: ViewerRangeSliderProps) {
  const safeMax = Number.isFinite(max) && max > min ? max : min;
  const span = safeMax - min;
  const clamped = Math.max(min, Math.min(safeMax, Number.isFinite(value) ? value : min));
  const clampedBuffered = Math.max(
    min,
    Math.min(safeMax, Number.isFinite(bufferedValue) ? bufferedValue : min)
  );
  const filledPct = span > 0 ? ((clamped - min) / span) * 100 : 0;
  const bufferedPct = span > 0 ? ((clampedBuffered - min) / span) * 100 : 0;

  return (
    <div className={`relative flex min-h-6 items-center max-sm:min-h-[44px] ${className}`.trim()}>
      <input
        type="range"
        min={min}
        max={safeMax}
        value={clamped}
        style={{
          background: `linear-gradient(to right, var(--accent-purple) 0%, var(--accent-purple) ${filledPct}%, var(--border-strong) ${filledPct}%, var(--border-strong) ${Math.max(filledPct, bufferedPct)}%, var(--surface-inset) ${Math.max(filledPct, bufferedPct)}%, var(--surface-inset) 100%)`,
          ...style,
        }}
        className="viewer-range-slider w-full border border-[var(--border-subtle)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] focus-visible:ring-offset-2"
        {...rest}
      />
    </div>
  );
}
