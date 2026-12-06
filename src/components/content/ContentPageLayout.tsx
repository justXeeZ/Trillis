import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react';
import { useScrollSpy, type ScrollSpyItem } from '@/hooks/useScrollSpy';

interface ContentPageLayoutProps {
  badgeIcon: ReactNode;
  badgeLabel: string;
  title: string;
  shortTitle: string;
  description: ReactNode;
  tocItems?: readonly ScrollSpyItem[];
  tocTitle?: string;
  backTo?: string;
  backLabel?: string;
  children: ReactNode;
}

export function ContentPageLayout({
  badgeIcon,
  badgeLabel,
  title,
  shortTitle,
  description,
  tocItems = [],
  tocTitle = 'On this page',
  backTo = '/',
  backLabel = 'All Courses',
  children,
}: ContentPageLayoutProps) {
  const hasToc = tocItems.length > 0;
  const { activeHref, activeItem, handleTocClick, handleScrollToTop } = useScrollSpy(tocItems);
  const desktopLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{ top: number; height: number } | null>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const inlineTocRef = useRef<HTMLElement | null>(null);
  const mobileBarRef = useRef<HTMLElement | null>(null);
  const mobileMenuId = useId();

  useLayoutEffect(() => {
    if (!hasToc) return;
    const updateIndicator = () => {
      const el = desktopLinkRefs.current[activeHref];
      if (!el) return;
      setIndicator({ top: el.offsetTop, height: el.offsetHeight });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeHref, hasToc]);

  useEffect(() => {
    if (!hasToc || typeof IntersectionObserver === 'undefined') return;
    const el = inlineTocRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const scrolledPast = !entry.isIntersecting && entry.boundingClientRect.bottom <= 64;
        setShowStickyBar(scrolledPast);
        if (!scrolledPast) {
          setMobileMenuOpen(false);
        }
      },
      { rootMargin: '-64px 0px 0px 0px', threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasToc]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    const handlePointerDown = (e: globalThis.MouseEvent) => {
      if (mobileBarRef.current && !mobileBarRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [mobileMenuOpen]);

  const mobileTocLinkClass = (isActive: boolean) =>
    `block rounded-md px-2.5 py-1.5 font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
      isActive
        ? 'bg-[var(--accent-purple-soft-bg)] font-semibold text-[var(--accent-purple-text)]'
        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
    }`;

  const desktopTocLinkClass = (isActive: boolean) =>
    `relative z-10 block rounded-md px-2.5 py-1.5 font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
      isActive
        ? 'font-semibold text-[var(--accent-purple-text)]'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`;

  const containerMaxWidth = hasToc ? 'max-w-6xl' : 'max-w-4xl';

  return (
    <main
      id="main-content"
      className="min-h-[calc(100vh-64px)] bg-[var(--surface-canvas)] text-[var(--text-primary)]"
    >
      {/* Mobile / Tablet Scroll-Revealed Collapsible Breadcrumb Jumper */}
      {hasToc && activeItem && (
        <nav
          ref={mobileBarRef}
          aria-label="Page location"
          aria-hidden={!showStickyBar}
          className={`fixed inset-x-0 top-16 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-1)]/95 backdrop-blur-xs transition-[transform,opacity] duration-200 motion-reduce:transition-none lg:hidden ${
            showStickyBar
              ? 'translate-y-0 opacity-100'
              : 'pointer-events-none -translate-y-full opacity-0'
          }`}
        >
          <div className={`mx-auto flex ${containerMaxWidth} items-center gap-1.5 px-4 py-2 text-xs sm:px-6`}>
            <button
              type="button"
              tabIndex={showStickyBar ? 0 : -1}
              onClick={() => handleScrollToTop(() => setMobileMenuOpen(false))}
              className="shrink-0 font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
            >
              {shortTitle}
            </button>
            <ChevronRight
              className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <button
              type="button"
              tabIndex={showStickyBar ? 0 : -1}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuId}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-1.5 py-1 text-left font-medium text-[var(--accent-purple-text)] transition-colors hover:bg-[var(--surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
            >
              <span aria-current="location" className="truncate">
                {activeItem.label}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                  mobileMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {mobileMenuOpen && (
            <div
              id={mobileMenuId}
              className="border-t border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-3 shadow-lg sm:px-6"
            >
              <p className="mb-2 text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                {tocTitle}
              </p>
              <ol className="flex flex-col gap-1 text-sm">
                {tocItems.map((item) => {
                  const isActive = activeHref === item.href;
                  return (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        aria-current={isActive ? 'location' : undefined}
                        onClick={(e) =>
                          handleTocClick(e, item.href, () => setMobileMenuOpen(false), true)
                        }
                        className={mobileTocLinkClass(isActive)}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </nav>
      )}

      <div className={`mx-auto ${containerMaxWidth} space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10`}>
        {/* Top Back Navigation, Page Intro & Mobile/Tablet Inline TOC */}
        <div className="space-y-4 border-b border-[var(--border-subtle)] pb-6">
          <Link
            to={backTo}
            className="link-dotted inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {backLabel}
          </Link>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--recommended-border)] bg-[var(--accent-purple-soft-bg)] px-3 py-1 text-xs font-medium text-[var(--accent-purple-text)]">
              {badgeIcon}
              {badgeLabel}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {title}
            </h1>
            <p className="max-w-3xl text-sm text-[var(--text-secondary)]">{description}</p>
          </div>

          {hasToc && (
            <nav
              ref={inlineTocRef}
              aria-label="On this page"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3.5 shadow-xs sm:p-4 lg:hidden"
            >
              <h2 className="mb-2 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                {tocTitle}
              </h2>
              <ol className="grid grid-cols-1 gap-0.5 text-sm sm:grid-cols-2 sm:gap-1">
                {tocItems.map((item) => {
                  const isActive = activeHref === item.href;
                  return (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        aria-current={isActive ? 'location' : undefined}
                        onClick={(e) => handleTocClick(e, item.href)}
                        className={mobileTocLinkClass(isActive)}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}
        </div>

        {hasToc ? (
          <div className="lg:flex lg:gap-8">
            <aside className="hidden lg:block lg:w-56 lg:shrink-0">
              <nav
                aria-label="Table of contents"
                className="sticky top-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 shadow-xs"
              >
                <h2 className="mb-3 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                  {tocTitle}
                </h2>
                <ol className="relative flex flex-col gap-1 text-xs">
                  {indicator && (
                    <div
                      aria-hidden="true"
                      data-testid="toc-active-indicator"
                      style={{
                        transform: `translateY(${indicator.top}px)`,
                        height: `${indicator.height}px`,
                      }}
                      className="pointer-events-none absolute inset-x-0 top-0 rounded-md bg-[var(--accent-purple-soft-bg)] ring-1 ring-inset ring-[var(--recommended-border)]/35 transition-[transform,height] duration-200 ease-out motion-reduce:transition-none"
                    />
                  )}
                  {tocItems.map((item) => {
                    const isActive = activeHref === item.href;
                    return (
                      <li key={item.href}>
                        <a
                          ref={(el) => {
                            desktopLinkRefs.current[item.href] = el;
                          }}
                          href={item.href}
                          aria-current={isActive ? 'location' : undefined}
                          onClick={(e) => handleTocClick(e, item.href)}
                          className={desktopTocLinkClass(isActive)}
                        >
                          {item.label}
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </aside>

            <div className="min-w-0 flex-1 space-y-6 sm:space-y-8">{children}</div>
          </div>
        ) : (
          <div className="min-w-0 space-y-6 sm:space-y-8">{children}</div>
        )}
      </div>
    </main>
  );
}
