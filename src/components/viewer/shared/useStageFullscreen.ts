import { useCallback, useEffect, useState, type RefObject } from 'react';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

export interface StageFullscreenState {
  isStageFullscreen: boolean;
  isNativeFullscreen: boolean;
  toggleStageFullscreen: () => void;
  exitStageFullscreen: () => void;
}

export function useStageFullscreen(
  stageRef: RefObject<HTMLElement | null>,
  registerEscapeHandler: RegisterEscapeHandler
): StageFullscreenState {
  const [isStageFullscreen, setIsStageFullscreen] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const exitStageFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      Promise.resolve(document.exitFullscreen?.()).catch(() => {});
    }
    setIsNativeFullscreen(false);
    setIsStageFullscreen(false);
  }, []);

  const toggleStageFullscreen = useCallback(() => {
    const el = stageRef.current;
    if (isStageFullscreen || document.fullscreenElement) {
      exitStageFullscreen();
      return;
    }

    if (el && typeof el.requestFullscreen === 'function') {
      Promise.resolve(el.requestFullscreen())
        .then(() => {
          setIsNativeFullscreen(true);
          setIsStageFullscreen(true);
        })
        .catch(() => {
          setIsNativeFullscreen(false);
          setIsStageFullscreen(true);
        });
      return;
    }

    setIsNativeFullscreen(false);
    setIsStageFullscreen(true);
  }, [stageRef, isStageFullscreen, exitStageFullscreen]);

  useEffect(() => {
    const stageEl = stageRef.current;
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsNativeFullscreen(active);
      if (!active) {
        setIsStageFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement && stageEl && stageEl === document.fullscreenElement) {
        Promise.resolve(document.exitFullscreen?.()).catch(() => {});
      }
    };
  }, [stageRef]);

  useEffect(() => {
    if (!isStageFullscreen) return;
    return registerEscapeHandler(() => {
      exitStageFullscreen();
      return true;
    });
  }, [isStageFullscreen, registerEscapeHandler, exitStageFullscreen]);

  return {
    isStageFullscreen,
    isNativeFullscreen,
    toggleStageFullscreen,
    exitStageFullscreen,
  };
}
