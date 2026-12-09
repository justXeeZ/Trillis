import { useEffect } from 'react';
import { acquireBodyScrollLock } from '@/lib/scrollLock';

export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    return acquireBodyScrollLock();
  }, [locked]);
}
