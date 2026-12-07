import { useContext, useEffect, useRef, useState } from 'react';
import { ThemeContext } from '@/store/useThemeStore';

const BAR_COUNT = 32;

export interface AudioVisualizerProps {
  analyser: AnalyserNode | null;
  playing: boolean;
  isCorsRestricted?: boolean;
}

function drawRoundedBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  } else {
    ctx.fillRect(x, y, width, height);
  }
}

function idleAmplitude(index: number): number {
  const envelope = Math.sin((index / (BAR_COUNT - 1)) * Math.PI);
  const ripple = 0.6 + 0.4 * Math.cos(index * 0.85);
  return 0.14 + 0.24 * envelope * ripple;
}

export function AudioVisualizer({
  analyser,
  playing,
  isCorsRestricted = false,
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const amplitudesRef = useRef<Float32Array | null>(null);
  const alphaRef = useRef<number>(0.55);
  const themeCtx = useContext(ThemeContext);
  const resolvedTheme = themeCtx?.resolvedTheme ?? 'light';
  const [resizeTick, setResizeTick] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;

    let lastWidth = 0;
    let lastHeight = 0;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const nextWidth = Math.round(entry?.contentRect.width ?? canvas.clientWidth);
      const nextHeight = Math.round(entry?.contentRect.height ?? canvas.clientHeight);
      if (nextWidth !== lastWidth || nextHeight !== lastHeight) {
        lastWidth = nextWidth;
        lastHeight = nextHeight;
        setResizeTick((tick) => tick + 1);
      }
    });

    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || canvas.clientWidth || 300;
    const height = rect.height || canvas.clientHeight || 96;
    const targetW = Math.max(1, Math.round(width * dpr));
    const targetH = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const barColor =
      getComputedStyle(canvas).getPropertyValue('--accent-purple').trim() ||
      getComputedStyle(canvas).color ||
      'currentColor';

    const gap = 3;
    const barWidth = Math.max(2, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT);
    const radius = Math.min(4, barWidth / 2);
    const minBarHeight = Math.max(4, height * 0.12);
    const maxBarHeight = Math.max(minBarHeight, height - 8);
    const centerY = height / 2;

    const drawCenterlineAndBars = (amplitudes: Float32Array, alpha = 1) => {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.fillStyle = barColor;
      ctx.globalAlpha = 0.14;
      ctx.fillRect(0, centerY - 0.5, width, 1);
      ctx.globalAlpha = alpha;
      for (let i = 0; i < BAR_COUNT; i++) {
        const x = i * (barWidth + gap);
        const barHeight = Math.max(minBarHeight, amplitudes[i] * maxBarHeight);
        const y = centerY - barHeight / 2;
        drawRoundedBar(ctx, x, y, barWidth, barHeight, radius);
      }
      ctx.restore();
    };

    const staticAmplitudes = new Float32Array(BAR_COUNT);
    for (let i = 0; i < BAR_COUNT; i++) {
      staticAmplitudes[i] = idleAmplitude(i);
    }

    if (!amplitudesRef.current || amplitudesRef.current.length !== BAR_COUNT) {
      amplitudesRef.current = new Float32Array(staticAmplitudes);
    }
    const currentAmplitudes = amplitudesRef.current;

    if (prefersReducedMotion) {
      currentAmplitudes.set(staticAmplitudes);
      alphaRef.current = playing ? 0.85 : 0.55;
      drawCenterlineAndBars(currentAmplitudes, alphaRef.current);
      return;
    }

    let rafId = 0;

    if (!playing) {
      let maxDelta = 0;
      for (let i = 0; i < BAR_COUNT; i++) {
        maxDelta = Math.max(maxDelta, Math.abs(currentAmplitudes[i] - staticAmplitudes[i]));
      }
      if (maxDelta < 0.004 && Math.abs(alphaRef.current - 0.55) < 0.01) {
        currentAmplitudes.set(staticAmplitudes);
        alphaRef.current = 0.55;
        drawCenterlineAndBars(currentAmplitudes, 0.55);
        return;
      }

      const settleFrame = () => {
        let remainingDelta = 0;
        for (let i = 0; i < BAR_COUNT; i++) {
          const next =
            currentAmplitudes[i] + (staticAmplitudes[i] - currentAmplitudes[i]) * 0.12;
          currentAmplitudes[i] = next;
          remainingDelta = Math.max(remainingDelta, Math.abs(next - staticAmplitudes[i]));
        }
        alphaRef.current = alphaRef.current + (0.55 - alphaRef.current) * 0.14;
        drawCenterlineAndBars(currentAmplitudes, alphaRef.current);
        if (remainingDelta < 0.004 && Math.abs(alphaRef.current - 0.55) < 0.01) {
          currentAmplitudes.set(staticAmplitudes);
          alphaRef.current = 0.55;
          drawCenterlineAndBars(currentAmplitudes, 0.55);
          return;
        }
        rafId = requestAnimationFrame(settleFrame);
      };
      rafId = requestAnimationFrame(settleFrame);
      return () => {
        cancelAnimationFrame(rafId);
      };
    }

    if (!analyser && isCorsRestricted) {
      const drawCorsPulse = (now: number) => {
        const phase = now * 0.0026;
        for (let i = 0; i < BAR_COUNT; i++) {
          const base = idleAmplitude(i);
          const wave = 0.5 + 0.5 * Math.sin(phase + i * 0.32);
          const target = Math.min(0.75, base + wave * 0.24);
          currentAmplitudes[i] = currentAmplitudes[i] + (target - currentAmplitudes[i]) * 0.16;
        }
        alphaRef.current = 0.85;
        drawCenterlineAndBars(currentAmplitudes, 0.85);
        rafId = requestAnimationFrame(drawCorsPulse);
      };
      rafId = requestAnimationFrame(drawCorsPulse);
      return () => {
        cancelAnimationFrame(rafId);
      };
    }

    if (!analyser) {
      const drawGentleIdle = (now: number) => {
        const phase = now * 0.002;
        for (let i = 0; i < BAR_COUNT; i++) {
          const wave = 0.5 + 0.5 * Math.sin(phase + i * 0.28);
          const target = Math.min(0.6, staticAmplitudes[i] + wave * 0.12);
          currentAmplitudes[i] = currentAmplitudes[i] + (target - currentAmplitudes[i]) * 0.14;
        }
        alphaRef.current = 0.85;
        drawCenterlineAndBars(currentAmplitudes, 0.85);
        rafId = requestAnimationFrame(drawGentleIdle);
      };
      rafId = requestAnimationFrame(drawGentleIdle);
      return () => {
        cancelAnimationFrame(rafId);
      };
    }

    const bins = new Uint8Array(analyser.frequencyBinCount);
    const rawTargets = new Float32Array(BAR_COUNT);

    const drawFrame = (now: number) => {
      analyser.getByteFrequencyData(bins);
      const phase = now * 0.0024;
      for (let i = 0; i < BAR_COUNT; i++) {
        const binIndex = bins.length > 0 ? Math.floor((i * bins.length) / BAR_COUNT) : 0;
        const binVal = bins.length > 0 ? bins[binIndex] / 255 : 0;
        const organicFloor = staticAmplitudes[i] * (0.85 + 0.2 * Math.sin(phase + i * 0.3));
        rawTargets[i] = Math.max(organicFloor, binVal * 0.92);
      }

      for (let i = 0; i < BAR_COUNT; i++) {
        const left = rawTargets[Math.max(0, i - 1)];
        const center = rawTargets[i];
        const right = rawTargets[Math.min(BAR_COUNT - 1, i + 1)];
        const blendedTarget = 0.22 * left + 0.56 * center + 0.22 * right;
        const prev = currentAmplitudes[i];
        const rate = blendedTarget > prev ? 0.16 : 0.07;
        currentAmplitudes[i] = prev + (blendedTarget - prev) * rate;
      }

      alphaRef.current = 0.94;
      drawCenterlineAndBars(currentAmplitudes, 0.94);
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [analyser, playing, isCorsRestricted, resolvedTheme, resizeTick]);

  return (
    <div className="w-full max-w-2xl px-2 py-2">
      <canvas ref={canvasRef} aria-hidden="true" className="block h-28 w-full sm:h-36" />
    </div>
  );
}
