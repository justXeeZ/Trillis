let activeScrollLockCount = 0;
let savedBodyOverflow = '';

export function acquireBodyScrollLock(): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }
  if (activeScrollLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  activeScrollLockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeScrollLockCount = Math.max(0, activeScrollLockCount - 1);
    if (activeScrollLockCount === 0) {
      document.body.style.overflow = savedBodyOverflow;
    }
  };
}

export function getActiveBodyScrollLockCount(): number {
  return activeScrollLockCount;
}
