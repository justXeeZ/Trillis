import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useViewerKeyboardScroll } from '@/components/viewer/shared/useViewerKeyboardScroll';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerSidePane } from '@/components/viewer/shared/ViewerSidePane';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import type { ReadingTint, ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { BRAND } from '@/config/brand';
import { useTouchPinchZoom } from '@/hooks/useTouchPinchZoom';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import { sanitizeDocxContainer, validateDocxArchive } from './docxSanitize';

type DocxStatus = 'loading' | 'ready' | 'error';
type DocxZoomMode = 'fit-width' | 'fit-page' | 'custom';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;
const DEFAULT_PAGE_WIDTH = 816;
const DEFAULT_PAGE_HEIGHT = 1056;

function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

function clampFitScale(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const floored = Math.floor(value * 1000) / 1000;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, floored));
}

function escapeCssSelectorValue(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/["\\#.:[\]()]/g, '\\$&');
}

interface DocxHeading {
  id: string;
  text: string;
  level: number;
}

export function DocxViewerView({
  source,
  onDownload,
  registerEscapeHandler,
  errorFallback,
}: ViewerRenderProps) {
  const [status, setStatus] = useState<DocxStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [renderedEl, setRenderedEl] = useState<HTMLDivElement | null>(null);
  const [hostEl, setHostEl] = useState<HTMLDivElement | null>(null);
  const [viewportEl, setViewportEl] = useState<HTMLDivElement | null>(null);
  const [scaledWrapperEl, setScaledWrapperEl] = useState<HTMLDivElement | null>(null);
  const [viewportBox, setViewportBox] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [contentSize, setContentSize] = useState<{
    width: number;
    height: number;
    firstPageHeight: number;
  }>({
    width: DEFAULT_PAGE_WIDTH,
    height: 0,
    firstPageHeight: DEFAULT_PAGE_HEIGHT,
  });
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoomMode, setZoomMode] = useState<DocxZoomMode>('fit-page');
  const [manualZoom, setManualZoom] = useState<number>(1);
  const [tint, setTint] = useState<ReadingTint>('original');
  const [outlineOpen, setOutlineOpen] = useState<boolean>(false);
  const [headings, setHeadings] = useState<DocxHeading[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchMatchCount, setSearchMatchCount] = useState<number>(0);
  const [activeMatchIdx, setActiveMatchIdx] = useState<number>(0);
  const [pendingExternalUrl, setPendingExternalUrl] = useState<string | null>(null);

  const pageElementsRef = useRef<HTMLElement[]>([]);

  const storedBlob = source.kind === 'stored' ? source.blob : null;
  const magicWarning = source.kind === 'stored' ? source.magicWarning : undefined;

  useEffect(() => {
    if (!storedBlob) {
      setStatus('error');
      setErrorMessage('Word document preview is only available for stored files.');
      setRenderedEl(null);
      setNumPages(0);
      setCurrentPage(1);
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setErrorMessage('');
    setRenderedEl(null);
    setNumPages(0);
    setCurrentPage(1);
    setZoomMode('fit-page');
    setManualZoom(1);

    const loadDocx = async () => {
      try {
        await validateDocxArchive(storedBlob);
        if (cancelled) return;

        const docxPreview = await import('docx-preview');
        if (cancelled) return;

        const detached = document.createElement('div');
        await docxPreview.renderAsync(storedBlob, detached, undefined, {
          inWrapper: true,
          ignoreWidth: false,
          breakPages: true,
          useBase64URL: true,
        });
        if (cancelled) return;

        sanitizeDocxContainer(detached);
        if (cancelled) return;

        const extractedHeadings: DocxHeading[] = [];
        const headingNodes = detached.querySelectorAll('h1, h2, h3');
        headingNodes.forEach((node, idx) => {
          const text = (node.textContent ?? '').trim();
          if (!text) return;
          const id = node.id || `docx-heading-${idx}`;
          if (!node.id) {
            node.id = id;
          }
          const level = Number.parseInt(node.tagName.slice(1), 10) || 1;
          extractedHeadings.push({ id, text, level });
        });

        setHeadings(extractedHeadings);
        setActiveHeadingId(null);
        setRenderedEl(detached);
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to render this Word document.';
        setErrorMessage(msg);
        setStatus('error');
      }
    };

    void loadDocx();

    return () => {
      cancelled = true;
    };
  }, [storedBlob]);

  useEffect(() => {
    if (!hostEl || !renderedEl) {
      pageElementsRef.current = [];
      return;
    }
    hostEl.replaceChildren(renderedEl);

    const pages = Array.from(renderedEl.querySelectorAll('section.docx')).filter(
      (el): el is HTMLElement => el instanceof HTMLElement
    );
    pageElementsRef.current = pages;
    setNumPages(pages.length);
    setCurrentPage(1);

    const measure = () => {
      const firstPage = pages[0];
      const measuredW =
        firstPage && firstPage.offsetWidth > 0
          ? firstPage.offsetWidth + 32
          : renderedEl.scrollWidth > 0
            ? renderedEl.scrollWidth
            : DEFAULT_PAGE_WIDTH;
      const measuredFirstH =
        firstPage && firstPage.offsetHeight > 0
          ? firstPage.offsetHeight + 16
          : DEFAULT_PAGE_HEIGHT;
      const measuredH = renderedEl.scrollHeight;
      setContentSize({
        width: Math.max(320, measuredW),
        height: measuredH,
        firstPageHeight: Math.max(200, measuredFirstH),
      });
    };

    measure();
    const rafId =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(measure)
        : 0;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    resizeObserver?.observe(renderedEl);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
      pageElementsRef.current = [];
      hostEl.replaceChildren();
    };
  }, [hostEl, renderedEl]);

  useEffect(() => {
    if (!viewportEl) return;
    const updateSize = () => {
      const rawW = viewportEl.clientWidth;
      const rawH = viewportEl.clientHeight;
      if (rawW <= 0 && rawH <= 0) return;
      let padX = typeof window !== 'undefined' && window.innerWidth < 640 ? 24 : 40;
      let padY = typeof window !== 'undefined' && window.innerWidth < 640 ? 24 : 40;
      if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        const style = window.getComputedStyle(viewportEl);
        const pl = Number.parseFloat(style.paddingLeft);
        const pr = Number.parseFloat(style.paddingRight);
        const pt = Number.parseFloat(style.paddingTop);
        const pb = Number.parseFloat(style.paddingBottom);
        if (Number.isFinite(pl) && Number.isFinite(pr) && (pl > 0 || pr > 0)) {
          padX = pl + pr;
        }
        if (Number.isFinite(pt) && Number.isFinite(pb) && (pt > 0 || pb > 0)) {
          padY = pt + pb;
        }
      }
      const nextWidth = Math.max(160, rawW - padX);
      const nextHeight = Math.max(160, rawH - padY);
      setViewportBox((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    };
    updateSize();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(updateSize);
    observer.observe(viewportEl);
    return () => observer.disconnect();
  }, [viewportEl]);

  useEffect(() => {
    if (!viewportEl || numPages <= 0) return;

    const handleScroll = () => {
      const pages = pageElementsRef.current;
      if (pages.length === 0) return;
      const vpRect = viewportEl.getBoundingClientRect();
      const targetY = vpRect.top + viewportEl.clientHeight * 0.25;
      let closestPage = 1;
      let closestDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < pages.length; i += 1) {
        const dist = Math.abs(pages[i].getBoundingClientRect().top - targetY);
        if (dist < closestDist) {
          closestDist = dist;
          closestPage = i + 1;
        }
      }

      setCurrentPage((prev) => (prev !== closestPage ? closestPage : prev));
    };

    viewportEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => viewportEl.removeEventListener('scroll', handleScroll);
  }, [viewportEl, numPages]);

  const safeActiveMatchIdx =
    searchMatchCount > 0
      ? ((activeMatchIdx % searchMatchCount) + searchMatchCount) % searchMatchCount
      : 0;

  useEffect(() => {
    if (!hostEl) {
      setSearchMatchCount(0);
      return;
    }
    const prevMarked = hostEl.querySelectorAll('[data-docx-search-active="true"]');
    prevMarked.forEach((el) => {
      if (el instanceof HTMLElement) {
        el.removeAttribute('data-docx-search-active');
        el.style.outline = '';
        el.style.outlineOffset = '';
        el.style.borderRadius = '';
      }
    });
    const needle = searchQuery.trim().toLowerCase();
    if (!needle) {
      setSearchMatchCount(0);
      return;
    }
    const matches = Array.from(
      hostEl.querySelectorAll('p, h1, h2, h3, h4, li, td, th')
    ).filter((el): el is HTMLElement => {
      if (!(el instanceof HTMLElement)) return false;
      return (el.textContent ?? '').toLowerCase().includes(needle);
    });
    setSearchMatchCount(matches.length);
    if (matches.length === 0) return;
    const boundedIdx = ((activeMatchIdx % matches.length) + matches.length) % matches.length;
    const activeEl = matches[boundedIdx];
    if (activeEl) {
      activeEl.setAttribute('data-docx-search-active', 'true');
      activeEl.style.outline = '2px solid var(--accent-purple)';
      activeEl.style.outlineOffset = '2px';
      activeEl.style.borderRadius = '4px';
      activeEl.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }
  }, [hostEl, searchQuery, activeMatchIdx, renderedEl]);

  const handleStepMatch = useCallback(
    (delta: number) => {
      if (searchMatchCount === 0) return;
      setActiveMatchIdx(
        (prev) => (prev + delta + searchMatchCount) % searchMatchCount
      );
    },
    [searchMatchCount]
  );

  const scrollToHeading = useCallback(
    (id: string) => {
      setActiveHeadingId(id);
      setOutlineOpen(false);
      if (!hostEl) return;
      const escaped = escapeCssSelectorValue(id);
      const match = hostEl.querySelector(`[id="${escaped}"]`);
      if (match instanceof HTMLElement && typeof match.scrollIntoView === 'function') {
        match.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [hostEl]
  );

  const scrollToPage = useCallback((targetPage: number) => {
    const pages = pageElementsRef.current;
    if (pages.length === 0) return;
    const clamped = Math.min(Math.max(Math.round(targetPage), 1), pages.length);
    setCurrentPage(clamped);
    const el = pages[clamped - 1];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  }, []);

  const fitWidthScale =
    viewportBox.width > 0 && contentSize.width > 0
      ? clampFitScale(viewportBox.width / contentSize.width)
      : 1;
  const fitPageScale =
    viewportBox.width > 0 && viewportBox.height > 0 && contentSize.width > 0
      ? clampFitScale(
          Math.min(
            viewportBox.width / contentSize.width,
            viewportBox.height / contentSize.firstPageHeight
          )
        )
      : 1;
  const effectiveZoom =
    zoomMode === 'fit-width'
      ? fitWidthScale
      : zoomMode === 'fit-page'
        ? fitPageScale
        : manualZoom;
  const zoomPercent = Math.round(effectiveZoom * 100);

  const handleZoomOut = useCallback(() => {
    setZoomMode('custom');
    setManualZoom(clampZoom(effectiveZoom - ZOOM_STEP));
  }, [effectiveZoom]);

  const handleZoomIn = useCallback(() => {
    setZoomMode('custom');
    setManualZoom(clampZoom(effectiveZoom + ZOOM_STEP));
  }, [effectiveZoom]);

  const handleResetZoom = useCallback(() => {
    setZoomMode('custom');
    setManualZoom(1);
  }, []);

  const handleCloseOutline = useCallback(() => {
    setOutlineOpen(false);
  }, []);

  const handlePrevPage = useCallback(() => {
    scrollToPage(currentPage - 1);
  }, [scrollToPage, currentPage]);

  const handleNextPage = useCallback(() => {
    scrollToPage(currentPage + 1);
  }, [scrollToPage, currentPage]);

  useViewerKeyboardScroll({
    enabled: status === 'ready' && !pendingExternalUrl,
    scrollElement: viewportEl,
    onPrevPage: numPages > 0 ? handlePrevPage : undefined,
    onNextPage: numPages > 0 ? handleNextPage : undefined,
    enablePageKeys: numPages > 0,
  });

  const handlePinchCommit = useCallback((nextZoom: number) => {
    setZoomMode('custom');
    setManualZoom(clampZoom(nextZoom));
  }, []);

  useTouchPinchZoom({
    container: viewportEl,
    previewTarget: scaledWrapperEl,
    zoom: effectiveZoom,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    enabled: status === 'ready' && !pendingExternalUrl,
    onCommitZoom: handlePinchCommit,
  });

  const handleDocumentClick = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      const target = e.target instanceof Element ? e.target.closest('a') : null;
      if (!target) return;
      e.preventDefault();

      const rawHref = (target.getAttribute('href') ?? '').trim();
      if (!rawHref || rawHref === '#') return;

      if (rawHref.startsWith('#')) {
        const fragment = rawHref.slice(1);
        if (hostEl && fragment) {
          let decoded = fragment;
          try {
            decoded = decodeURIComponent(fragment);
          } catch {
            decoded = fragment;
          }
          const escaped = escapeCssSelectorValue(decoded);
          const match =
            hostEl.querySelector(`[id="${escaped}"]`) ??
            hostEl.querySelector(`[name="${escaped}"]`);
          if (match instanceof HTMLElement && typeof match.scrollIntoView === 'function') {
            match.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
        return;
      }

      const safeUrl = normalizeSafeHttpUrl(rawHref);
      if (safeUrl) {
        setPendingExternalUrl(safeUrl);
      }
    },
    [hostEl]
  );

  if (source.kind !== 'stored') {
    return (
      errorFallback ?? (
        <ViewerErrorCard
          title="Preview unavailable"
          message="Word document preview is only available for stored files."
        />
      )
    );
  }

  if (status === 'error') {
    return (
      <ViewerErrorCard
        title="Unable to preview Word document"
        message={errorMessage}
        onDownload={onDownload}
      />
    );
  }

  const tintClass =
    tint === 'cream'
      ? 'viewer-tint-cream'
      : tint === 'dark'
        ? 'viewer-tint-dark'
        : '';

  const scaledWidth = Math.floor(contentSize.width * effectiveZoom);
  const scaledHeight = contentSize.height > 0 ? Math.floor(contentSize.height * effectiveZoom) : 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--surface-inset)]">
      <ViewerToolbar
        layout="two-row"
        primaryPaneToggle={{
          active: outlineOpen,
          onToggle: () => setOutlineOpen((prev) => !prev),
          label: 'Outline',
          ariaLabel: 'Toggle outline',
          ariaExpanded: outlineOpen,
          icon: 'outline',
        }}
        pageNav={
          numPages > 0
            ? {
                current: currentPage,
                total: numPages,
                onChange: scrollToPage,
                editable: true,
                ariaLabelPrefix: 'Page',
              }
            : undefined
        }
        zoom={{
          label: `${zoomPercent}%`,
          onFitWidth: () => setZoomMode('fit-width'),
          isFitWidth: zoomMode === 'fit-width',
          fitWidthLabel: 'Fit Width',
          onFitPage: () => setZoomMode('fit-page'),
          isFitPage: zoomMode === 'fit-page',
          fitPageLabel: 'Fit Page',
          onZoomOut: handleZoomOut,
          onZoomIn: handleZoomIn,
          onResetZoom: handleResetZoom,
          isResetActive: zoomMode === 'custom' && Math.abs(effectiveZoom - 1) < 0.005,
          canZoomOut: effectiveZoom > MIN_ZOOM,
          canZoomIn: effectiveZoom < MAX_ZOOM,
          readoutTestId: 'docx-zoom-readout',
        }}
        search={{
          open: searchOpen,
          onOpenChange: setSearchOpen,
          query: searchQuery,
          onQueryChange: (next) => {
            setSearchQuery(next);
            setActiveMatchIdx(0);
          },
          matchCount: searchMatchCount,
          activeMatchIndex: safeActiveMatchIdx,
          onStepMatch: handleStepMatch,
          placeholder: 'Search in document...',
          ariaLabel: 'Search in Word document',
          registerEscapeHandler,
        }}
        tint={{
          value: tint,
          onChange: setTint,
        }}
      />

      {magicWarning && (
        <div
          role="status"
          className="flex items-center gap-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-1.5 text-xs text-[var(--status-warning-text)]"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{magicWarning}</span>
        </div>
      )}

      {status === 'loading' ? (
        <ViewerLoadingState label="Rendering Word document..." />
      ) : (
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <ViewerSidePane
            open={outlineOpen}
            side="left"
            title="Outline"
            closeLabel="Close outline"
            onClose={handleCloseOutline}
            registerEscapeHandler={registerEscapeHandler}
          >
            {headings.length > 0 ? (
              <ul className="space-y-0.5">
                {headings.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => scrollToHeading(h.id)}
                      style={{ paddingLeft: `${8 + (h.level - 1) * 10}px` }}
                      className={`w-full rounded px-2 py-1 text-left text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                        activeHeadingId === h.id
                          ? 'bg-[var(--accent-purple-soft-bg)] font-semibold text-[var(--accent-purple-text)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="line-clamp-2 break-words">{h.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-1 py-4 text-center text-xs text-[var(--text-muted)]">
                No headings in this document.
              </p>
            )}
          </ViewerSidePane>

          <div
            ref={setViewportEl}
            data-testid="docx-scroll-container"
            className={`min-h-0 min-w-0 flex-1 overflow-auto overscroll-none touch-pan-x touch-pan-y p-3 sm:p-5 ${
              searchOpen ? 'pt-14 sm:pt-14 scroll-pt-14' : ''
            }`.trim()}
          >
            <div
              ref={setScaledWrapperEl}
              className="mx-auto"
              style={{
                width: scaledWidth > 0 ? `${scaledWidth}px` : undefined,
                height: scaledHeight > 0 ? `${scaledHeight}px` : undefined,
              }}
            >
              <div
                ref={setHostEl}
                dir="auto"
                onClick={handleDocumentClick}
                data-testid="docx-document-host"
                className={`origin-top-left [&_.docx-wrapper]:!bg-transparent [&_.docx-wrapper]:!p-0 [&_.docx-wrapper>section.docx]:!mb-4 [&_.docx-wrapper>section.docx]:!shadow-md ${tintClass}`.trim()}
                style={{
                  width: `${contentSize.width}px`,
                  transform: effectiveZoom !== 1 ? `scale(${effectiveZoom})` : undefined,
                }}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingExternalUrl)}
        variant="external"
        title={`Leaving ${BRAND.shortName}?`}
        description="You are about to open an external link in a new browser tab."
        targetUrl={pendingExternalUrl ?? undefined}
        confirmLabel="Open in new tab"
        onConfirm={() => {
          if (pendingExternalUrl) {
            window.open(pendingExternalUrl, '_blank', 'noopener,noreferrer');
          }
          setPendingExternalUrl(null);
        }}
        onCancel={() => setPendingExternalUrl(null)}
      />
    </div>
  );
}
