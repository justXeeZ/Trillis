import { useEffect, useRef, useState, type MouseEvent } from 'react';

export interface ScrollSpyItem {
  href: string;
  label: string;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function useScrollSpy<T extends ScrollSpyItem>(items: readonly T[]) {
  const firstHref = items[0]?.href ?? '';
  const lastHref = items[items.length - 1]?.href ?? '';
  const [activeHref, setActiveHref] = useState<string>(firstHref);
  const isProgrammaticScrollRef = useRef(false);
  const scrollLockTimerRef = useRef<number | null>(null);
  const scrollIdleTimerRef = useRef<number | null>(null);
  const cleanupLockRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupLockRef.current?.();
      cleanupLockRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (items.length === 0) return;

    const sectionIds = items.map((item) => item.href.replace(/^#/, ''));
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined' && elements.length > 0) {
      const visibleRatios = new Map<string, number>();
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
          }
          if (isProgrammaticScrollRef.current) return;
          const topVisible = sectionIds.find((id) => (visibleRatios.get(id) ?? 0) > 0);
          if (topVisible) {
            setActiveHref(`#${topVisible}`);
          }
        },
        { rootMargin: '-112px 0px -55% 0px', threshold: [0, 0.1, 0.5] }
      );

      for (const el of elements) {
        observer.observe(el);
      }
    }

    const handleScrollEdge = () => {
      if (isProgrammaticScrollRef.current) return;
      if (window.scrollY <= 16 && firstHref) {
        setActiveHref(firstHref);
        return;
      }
      if (
        lastHref &&
        document.documentElement.scrollHeight > window.innerHeight &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24
      ) {
        setActiveHref(lastHref);
      }
    };

    window.addEventListener('scroll', handleScrollEdge, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', handleScrollEdge);
    };
  }, [items, firstHref, lastHref]);

  const lockScrollSpyForSmoothScroll = () => {
    cleanupLockRef.current?.();
    isProgrammaticScrollRef.current = true;

    const unlock = () => {
      isProgrammaticScrollRef.current = false;
      if (scrollLockTimerRef.current !== null) {
        window.clearTimeout(scrollLockTimerRef.current);
        scrollLockTimerRef.current = null;
      }
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
        scrollIdleTimerRef.current = null;
      }
      window.removeEventListener('scrollend', unlock);
      window.removeEventListener('scroll', resetIdleTimer);
      cleanupLockRef.current = null;
    };

    const resetIdleTimer = () => {
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }
      scrollIdleTimerRef.current = window.setTimeout(unlock, 180);
    };

    cleanupLockRef.current = unlock;
    window.addEventListener('scrollend', unlock, { once: true });
    window.addEventListener('scroll', resetIdleTimer, { passive: true });
    scrollIdleTimerRef.current = window.setTimeout(unlock, 180);
    scrollLockTimerRef.current = window.setTimeout(unlock, 2500);
  };

  const handleTocClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
    onAfterSelect?: () => void,
    deferScroll = false
  ) => {
    const id = href.replace(/^#/, '');
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    setActiveHref(href);
    onAfterSelect?.();

    const reduced = prefersReducedMotion();
    if (!reduced) {
      lockScrollSpyForSmoothScroll();
    }

    const performScroll = () => {
      target.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      });
    };

    if (deferScroll && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(performScroll);
    } else {
      performScroll();
    }

    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', href);
    }
  };

  const handleScrollToTop = (onAfterScroll?: () => void) => {
    if (firstHref) {
      setActiveHref(firstHref);
    }
    onAfterScroll?.();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      const reduced = prefersReducedMotion();
      if (!reduced) {
        lockScrollSpyForSmoothScroll();
      }
      window.scrollTo({
        top: 0,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
  };

  const activeItem = items.find((item) => item.href === activeHref) ?? items[0];

  return {
    activeHref,
    activeItem,
    handleTocClick,
    handleScrollToTop,
  };
}
