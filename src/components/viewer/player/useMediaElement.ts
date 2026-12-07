import { useCallback, useState, type RefObject } from 'react';

export interface MediaElementState {
  mediaEl: HTMLMediaElement | null;
  setMediaRef: (el: HTMLMediaElement | null) => void;
}

/**
 * Callback-ref state hook for `<video>` / `<audio>` elements.
 * Storing the mounted DOM element in React state guarantees that effects in
 * `useMediaPlayback` and `useAudioAnalyser` cleanly detach and re-attach
 * whenever the underlying media element mounts, unmounts, or swaps.
 */
export function useMediaElement(
  externalRef?: RefObject<HTMLMediaElement | null>
): MediaElementState {
  const [mediaEl, setMediaEl] = useState<HTMLMediaElement | null>(null);

  const setMediaRef = useCallback(
    (el: HTMLMediaElement | null) => {
      if (externalRef) {
        externalRef.current = el;
      }
      setMediaEl(el);
    },
    [externalRef]
  );

  return { mediaEl, setMediaRef };
}
