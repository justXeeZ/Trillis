import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  PanelLeft,
  RotateCw,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';
import { ReadingTintToggle } from '@/components/viewer/shared/ReadingTintToggle';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerSearchBar } from '@/components/viewer/shared/ViewerSearchBar';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import { ViewerZoomControls } from '@/components/viewer/shared/ViewerZoomControls';
import type { ReadingTint, ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { BRAND } from '@/config/brand';
import { PdfOutlineDrawer } from './PdfOutlineDrawer';
import { PdfPageCanvas } from './PdfPageCanvas';
import {
  createPdfCanvasPool,
  usePdfDocument,
  type PdfSearchMatch,
} from './usePdfDocument';

type ZoomMode = 'fit-width' | 'fit-page' | 'custom';

const MIN_SCALE = 0.25;
const MAX_SCALE = 3;
const ZOOM_STEP = 0.25;

function clampScale(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(value * 100) / 100));
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function extractPageText(items: Array<{ str?: unknown }>): string {
  const parts: string[] = [];
  for (const item of items) {
    if (typeof item.str === 'string' && item.str.length > 0) {
      parts.push(item.str);
    }
  }
  return parts.join(' ');
}

export function PdfViewerView({
  source,
  onDownload,
  registerEscapeHandler,
  errorFallback,
}: ViewerRenderProps) {
  const {
    status,
    pdfDoc,
    numPages,
    outline,
    errorMessage,
    passwordError,
    magicWarning,
    submitPassword,
  } = usePdfDocument(source);

  const [passwordInput, setPasswordInput] = useState('');
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInputText, setPageInputText] = useState('1');
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit-width');
  const [customScale, setCustomScale] = useState(1);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [tint, setTint] = useState<ReadingTint>('original');

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState<PdfSearchMatch[]>([]);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [pendingExternalUrl, setPendingExternalUrl] = useState<string | null>(null);

  const [scrollContainerEl, setScrollContainerEl] = useState<HTMLDivElement | null>(null);
  const [viewportBox, setViewportBox] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });
  const [basePageSize, setBasePageSize] = useState<{ width: number; height: number }>({
    width: 612,
    height: 792,
  });

  const [canvasPool] = useState(() => createPdfCanvasPool(7));
  const [pageElements] = useState(() => new Map<number, HTMLDivElement>());
  const [textCache] = useState(() => new Map<number, string>());

  const registerPageElement = useCallback(
    (pageNumber: number, el: HTMLDivElement | null) => {
      if (el) {
        pageElements.set(pageNumber, el);
      } else {
        pageElements.delete(pageNumber);
      }
    },
    [pageElements]
  );

  // Reset per-document state when pdfDoc changes
  useEffect(() => {
    setCurrentPage(1);
    setPageInputText('1');
    setRotation(0);
    setZoomMode('fit-width');
    setCustomScale(1);
    setSearchQuery('');
    setSearchMatches([]);
    setActiveMatchIdx(0);
    setOutlineOpen(false);
    textCache.clear();
    return () => {
      canvasPool.clear();
      textCache.clear();
    };
  }, [pdfDoc, canvasPool, textCache]);

  // Reset password draft when source changes
  useEffect(() => {
    setPasswordInput('');
  }, [source]);

  // Measure base dimensions of page 1 for Fit Width / Fit Page
  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;

    const measureFirstPage = async () => {
      try {
        const page = await pdfDoc.getPage(1);
        if (cancelled) {
          page.cleanup();
          return;
        }
        const vp = page.getViewport({ scale: 1, rotation: page.rotate || 0 });
        setBasePageSize({
          width: Math.max(100, vp.width),
          height: Math.max(100, vp.height),
        });
        page.cleanup();
      } catch {
        // Keep US Letter fallback dimensions
      }
    };

    void measureFirstPage();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc]);

  // Observe viewport container size for responsive Fit Width / Fit Page
  useEffect(() => {
    if (!scrollContainerEl) return;

    const updateSize = () => {
      if (scrollContainerEl.clientWidth > 0 && scrollContainerEl.clientHeight > 0) {
        setViewportBox({
          width: Math.max(240, scrollContainerEl.clientWidth - 32),
          height: Math.max(240, scrollContainerEl.clientHeight - 32),
        });
      }
    };

    updateSize();

    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      updateSize();
    });
    observer.observe(scrollContainerEl);
    return () => {
      observer.disconnect();
    };
  }, [scrollContainerEl]);

  const isQuarterRotated = rotation === 90 || rotation === 270;
  const effectiveBaseWidth = isQuarterRotated ? basePageSize.height : basePageSize.width;
  const effectiveBaseHeight = isQuarterRotated ? basePageSize.width : basePageSize.height;

  const fitWidthScale = clampScale((viewportBox.width - 16) / effectiveBaseWidth);
  const fitPageScale = clampScale(
    Math.min(
      (viewportBox.width - 16) / effectiveBaseWidth,
      (viewportBox.height - 16) / effectiveBaseHeight
    )
  );

  const activeScale =
    zoomMode === 'fit-width'
      ? fitWidthScale
      : zoomMode === 'fit-page'
        ? fitPageScale
        : customScale;

  const scrollToPage = useCallback(
    (targetPage: number) => {
      if (numPages <= 0) return;
      const clamped = Math.min(Math.max(Math.round(targetPage), 1), numPages);
      setCurrentPage(clamped);
      setPageInputText(String(clamped));
      const el = pageElements.get(clamped);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'start', behavior: 'auto' });
      }
    },
    [numPages, pageElements]
  );

  // Track visible page during scroll
  useEffect(() => {
    if (!scrollContainerEl || numPages <= 0) return;

    const handleScroll = () => {
      const targetY = scrollContainerEl.scrollTop + scrollContainerEl.clientHeight * 0.25;
      let closestPage = 1;
      let closestDist = Number.POSITIVE_INFINITY;

      for (const [pageNum, el] of pageElements.entries()) {
        const dist = Math.abs(el.offsetTop - targetY);
        if (dist < closestDist) {
          closestDist = dist;
          closestPage = pageNum;
        }
      }

      setCurrentPage((prev) => {
        if (prev !== closestPage) {
          setPageInputText(String(closestPage));
          return closestPage;
        }
        return prev;
      });
    };

    scrollContainerEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scrollContainerEl.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerEl, numPages, pageElements]);

  // Search text across PDF pages
  useEffect(() => {
    if (!pdfDoc) return;
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      setSearchMatches([]);
      setActiveMatchIdx(0);
      return;
    }

    let cancelled = false;

    const runSearch = async () => {
      const found: PdfSearchMatch[] = [];

      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
        if (cancelled) return;
        let text = textCache.get(pageNum);
        if (text === undefined) {
          try {
            const page = await pdfDoc.getPage(pageNum);
            if (cancelled) {
              page.cleanup();
              return;
            }
            const content = await page.getTextContent();
            page.cleanup();
            if (cancelled) return;
            text = extractPageText(content.items as Array<{ str?: unknown }>);
            textCache.set(pageNum, text);
          } catch {
            text = '';
          }
        }

        const lower = text.toLowerCase();
        let idx = lower.indexOf(trimmed);
        let matchOnPage = 0;
        while (idx !== -1) {
          found.push({ pageNumber: pageNum, matchIndexOnPage: matchOnPage });
          matchOnPage += 1;
          idx = lower.indexOf(trimmed, idx + trimmed.length);
        }
      }

      if (cancelled) return;
      setSearchMatches(found);
      setActiveMatchIdx(0);
      if (found.length > 0) {
        scrollToPage(found[0].pageNumber);
      }
    };

    void runSearch();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, searchQuery, textCache, scrollToPage]);

  const handleStepMatch = useCallback(
    (delta: number) => {
      if (searchMatches.length === 0) return;
      const nextIdx =
        (activeMatchIdx + delta + searchMatches.length) % searchMatches.length;
      setActiveMatchIdx(nextIdx);
      scrollToPage(searchMatches[nextIdx].pageNumber);
    },
    [searchMatches, activeMatchIdx, scrollToPage]
  );

  const handleZoomBy = useCallback(
    (delta: number) => {
      setZoomMode('custom');
      setCustomScale(clampScale(activeScale + delta));
    },
    [activeScale]
  );

  const handleRotate = useCallback(() => {
    setRotation((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    if (status !== 'ready' || pendingExternalUrl) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRotate();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToPage(currentPage - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToPage(currentPage + 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomBy(ZOOM_STEP);
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomBy(-ZOOM_STEP);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [status, pendingExternalUrl, handleRotate, scrollToPage, currentPage, handleZoomBy]);

  const handlePasswordSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!passwordInput) return;
    submitPassword(passwordInput);
  };

  const handlePageInputSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = Number.parseInt(pageInputText, 10);
    if (Number.isFinite(parsed)) {
      scrollToPage(parsed);
    } else {
      setPageInputText(String(currentPage));
    }
  };

  if (status === 'loading') {
    return <ViewerLoadingState label="Loading PDF..." />;
  }

  if (status === 'password-required') {
    return (
      <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center p-6">
        <form
          onSubmit={handlePasswordSubmit}
          className="w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-6 text-center shadow-sm"
        >
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-1)] text-[var(--accent-purple)] shadow-xs">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Password-protected PDF
          </h3>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Enter the document password to unlock preview. Passwords are never saved.
          </p>

          <input
            type="password"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="Enter PDF password"
            aria-label="PDF password"
            autoComplete="off"
            className="mt-4 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
          />

          {passwordError && (
            <p
              role="alert"
              className="mt-2 rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2.5 py-1.5 text-xs text-[var(--status-danger-text)]"
            >
              {passwordError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Button type="submit" variant="primary" size="sm" disabled={!passwordInput}>
              Unlock PDF
            </Button>
            {onDownload && (
              <Button type="button" variant="secondary" size="sm" onClick={onDownload}>
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Download
              </Button>
            )}
          </div>
        </form>
      </div>
    );
  }

  if (status === 'cors-error') {
    if (errorFallback) {
      return <>{errorFallback}</>;
    }
    return (
      <ViewerErrorCard
        title="This PDF host restricts in-app preview"
        message="The remote server does not allow cross-origin PDF rendering in the browser."
        externalUrl={source.kind === 'external-direct' ? source.url : undefined}
        onDownload={onDownload}
      />
    );
  }

  if (status === 'error' || !pdfDoc) {
    return (
      <ViewerErrorCard
        title="Unable to open PDF"
        message={errorMessage ?? 'This PDF could not be parsed.'}
        externalUrl={source.kind === 'external-direct' ? source.url : undefined}
        onDownload={onDownload}
      />
    );
  }

  const activeMatch =
    searchMatches.length > 0 && activeMatchIdx < searchMatches.length
      ? searchMatches[activeMatchIdx]
      : null;

  const pageNumbers = Array.from({ length: numPages }, (_, idx) => idx + 1);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-inset)]">
      <ViewerToolbar
        left={
          <div className="flex flex-nowrap items-center gap-1.5">
            <ViewerToolbarButton
              active={outlineOpen}
              onClick={() => setOutlineOpen((prev) => !prev)}
              aria-label="Toggle outline"
              aria-pressed={outlineOpen}
            >
              <PanelLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Outline</span>
            </ViewerToolbarButton>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => scrollToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Previous page"
                className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <form onSubmit={handlePageInputSubmit} className="flex items-center gap-1">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Current page"
                  value={pageInputText}
                  onChange={(e) => setPageInputText(e.target.value)}
                  onBlur={() => {
                    const parsed = Number.parseInt(pageInputText, 10);
                    if (Number.isFinite(parsed)) {
                      scrollToPage(parsed);
                    } else {
                      setPageInputText(String(currentPage));
                    }
                  }}
                  className="h-7 w-11 rounded border border-[var(--border-subtle)] bg-[var(--surface-1)] px-1.5 text-center font-mono text-xs tabular-nums text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none"
                />
                <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                  / {numPages}
                </span>
              </form>

              <button
                type="button"
                onClick={() => scrollToPage(currentPage + 1)}
                disabled={currentPage >= numPages}
                aria-label="Next page"
                className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        }
        center={
          <div className="flex flex-nowrap items-center gap-1">
            <ViewerZoomControls
              zoomLabel={`${Math.round(activeScale * 100)}%`}
              onFitWidth={() => setZoomMode('fit-width')}
              isFitWidth={zoomMode === 'fit-width'}
              onFitPage={() => setZoomMode('fit-page')}
              isFitPage={zoomMode === 'fit-page'}
              onZoomOut={() => handleZoomBy(-ZOOM_STEP)}
              onZoomIn={() => handleZoomBy(ZOOM_STEP)}
              canZoomOut={activeScale > MIN_SCALE}
              canZoomIn={activeScale < MAX_SCALE}
              readoutTestId="pdf-zoom-readout"
            />

            <ViewerToolbarButton
              iconOnly
              onClick={handleRotate}
              aria-label="Rotate clockwise"
              title="Rotate 90° (R)"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            </ViewerToolbarButton>
          </div>
        }
        right={
          <div className="flex flex-nowrap items-center gap-1.5">
            <ViewerSearchBar
              open={searchOpen}
              onOpenChange={setSearchOpen}
              query={searchQuery}
              onQueryChange={setSearchQuery}
              matchCount={searchMatches.length}
              activeMatchIndex={activeMatchIdx}
              onStepMatch={handleStepMatch}
              placeholder="Search in PDF..."
              ariaLabel="Search in PDF"
              countTestId="pdf-search-count"
              registerEscapeHandler={registerEscapeHandler}
            />

            <ReadingTintToggle tint={tint} onChange={setTint} />
          </div>
        }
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

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <PdfOutlineDrawer
          open={outlineOpen}
          outline={outline}
          pdfDoc={pdfDoc}
          onSelectPage={scrollToPage}
          onExternalLinkClick={(url) => setPendingExternalUrl(url)}
          onClose={() => setOutlineOpen(false)}
          registerEscapeHandler={registerEscapeHandler}
        />

        <div
          ref={setScrollContainerEl}
          data-testid="pdf-scroll-container"
          className="min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain p-4"
        >
          <div className="flex flex-col items-center gap-4">
            {pageNumbers.map((pageNumber) => (
              <PdfPageCanvas
                key={pageNumber}
                pdfDoc={pdfDoc}
                pageNumber={pageNumber}
                scale={activeScale}
                rotation={rotation}
                defaultPageSize={basePageSize}
                currentPage={currentPage}
                tint={tint}
                canvasPool={canvasPool}
                scrollRoot={scrollContainerEl}
                searchQuery={searchQuery}
                activeMatchOnPageIndex={
                  activeMatch && activeMatch.pageNumber === pageNumber
                    ? activeMatch.matchIndexOnPage
                    : null
                }
                onExternalLinkClick={(url) => setPendingExternalUrl(url)}
                onInternalLinkClick={scrollToPage}
                registerPageElement={registerPageElement}
              />
            ))}
          </div>
        </div>
      </div>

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
