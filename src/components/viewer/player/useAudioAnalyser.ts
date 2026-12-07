import { useEffect, useRef, useState } from 'react';

export interface AudioAnalyserState {
  analyser: AnalyserNode | null;
  isCorsRestricted: boolean;
}

export function isCrossOriginUrl(srcUrl: string): boolean {
  const trimmed = srcUrl.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return false;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.origin !== window.location.origin;
  } catch {
    return true;
  }
}

export function useAudioAnalyser(
  mediaEl: HTMLMediaElement | null,
  srcUrl: string
): AudioAnalyserState {
  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const isCorsRestricted = isCrossOriginUrl(srcUrl);

  useEffect(() => {
    if (!mediaEl || isCorsRestricted) {
      setAnalyser(null);
      return;
    }

    const onPlay = () => {
      if (typeof AudioContext === 'undefined') return;

      if (!sourceRef.current) {
        try {
          const ctx = new AudioContext();
          const source = ctx.createMediaElementSource(mediaEl);
          const node = ctx.createAnalyser();
          node.fftSize = 128;
          node.smoothingTimeConstant = 0.86;
          source.connect(node);
          node.connect(ctx.destination);
          ctxRef.current = ctx;
          sourceRef.current = source;
          analyserRef.current = node;
          setAnalyser(node);
        } catch {
          return;
        }
      }

      if (ctxRef.current) {
        Promise.resolve(ctxRef.current.resume()).catch(() => {});
      }
    };

    mediaEl.addEventListener('play', onPlay);

    return () => {
      mediaEl.removeEventListener('play', onPlay);
      try {
        sourceRef.current?.disconnect();
      } catch {
        // Ignore disconnect errors during teardown
      }
      try {
        analyserRef.current?.disconnect();
      } catch {
        // Ignore disconnect errors during teardown
      }
      if (ctxRef.current) {
        Promise.resolve(ctxRef.current.close()).catch(() => {});
      }
      sourceRef.current = null;
      analyserRef.current = null;
      ctxRef.current = null;
      setAnalyser(null);
    };
  }, [mediaEl, isCorsRestricted]);

  return { analyser, isCorsRestricted };
}
