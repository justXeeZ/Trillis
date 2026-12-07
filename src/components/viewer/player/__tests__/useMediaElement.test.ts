import { useRef } from 'react';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useMediaElement } from '@/components/viewer/player/useMediaElement';

describe('useMediaElement', () => {
  it('updates reactive mediaEl state and optionally syncs an external RefObject on swap', () => {
    const { result: refHook } = renderHook(() => useRef<HTMLMediaElement | null>(null));
    const externalRef = refHook.current;

    const { result } = renderHook(() => useMediaElement(externalRef));
    expect(result.current.mediaEl).toBeNull();
    expect(externalRef.current).toBeNull();

    const videoEl = document.createElement('video');
    act(() => {
      result.current.setMediaRef(videoEl);
    });
    expect(result.current.mediaEl).toBe(videoEl);
    expect(externalRef.current).toBe(videoEl);

    const audioEl = document.createElement('audio');
    act(() => {
      result.current.setMediaRef(audioEl);
    });
    expect(result.current.mediaEl).toBe(audioEl);
    expect(externalRef.current).toBe(audioEl);

    act(() => {
      result.current.setMediaRef(null);
    });
    expect(result.current.mediaEl).toBeNull();
    expect(externalRef.current).toBeNull();
  });
});
