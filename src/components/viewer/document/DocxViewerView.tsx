import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { AlertTriangle, PanelLeft } from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ReadingTintToggle } from '@/components/viewer/shared/ReadingTintToggle';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerSearchBar } from '@/components/viewer/shared/ViewerSearchBar';
import { ViewerSidePane } from '@/components/viewer/shared/ViewerSidePane';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import { ViewerZoomControls } from '@/components/viewer/shared/ViewerZoomControls';
import type { ReadingTint, ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { BRAND } from '@/config/brand';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import { sanitizeDocxContainer, validateDocxArchive } from './docxSanitize';

type DocxStatus = 'loading' | 'ready' | 'error';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.15;
const DEFAULT_PAGE_WIDTH = 816;

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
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
  const [viewportWidth, setViewportWidth] = useState<number>(0);
  const [contentSize, setContentSize] = useState<{ width: number; height: number }>({
    width: DEFAULT_PAGE_WIDTH,
    height: 0,
  });
  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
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

  const storedBlob = source.kind === 'stored' ? source.blob : null;
  const magicWarning = source.kind === 'stored' ? source.magicWarning : undefined;

  useEffect(() => {
    if (!storedBlob) {
      setStatus('error');
      setErrorMessage('Word document preview is only available for stored files.');
      setRenderedEl(null);
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setErrorMessage('');
    setRenderedEl(null);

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
    if (!hostEl || !renderedEl) return;
    hostEl.replaceChildren(renderedEl);

    const measure = () => {
      const pageSection = renderedEl.querySelector('section.docx');
      const measuredW =
        pageSection instanceof HTMLElement && pageSection.offsetWidth > 0
          ? pageSection.offsetWidth + 32
          : renderedEl.scrollWidth > 0
            ? renderedEl.scrollWidth
            : DEFAULT_PAGE_WIDTH;
      const measuredH = renderedEl.scrollHeight;
      setContentSize({
        width: Math.max(320, measuredW),
        height: measuredH,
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
      hostEl.replaceChildren();
    };
  }, [hostEl, renderedEl]);

  useEffect(() => {
    if (!viewportEl) return;
    const updateWidth = () => {
      setViewportWidth(viewportEl.clientWidth);
    };
    updateWidth();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(viewportEl);
    return () => observer.disconnect();
  }, [viewportEl]);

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
      if (!hostEl) return;
      const escaped = escapeCssSelectorValue(id);
      const match = hostEl.querySelector(`[id="${escaped}"]`);
      if (match instanceof HTMLElement && typeof match.scrollIntoView === 'function') {
        match.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [hostEl]
  );

  const fitScale =
    viewportWidth > 0 && contentSize.width > 0
      ? Math.min(1, Math.max(0.3, (viewportWidth - 24) / contentSize.width))
      : 1;
  const effectiveZoom = zoomMode === 'fit' ? fitScale : manualZoom;
  const zoomPercent = Math.round(effectiveZoom * 100);

  const handleZoomOut = useCallback(() => {
    const base = zoomMode === 'fit' ? fitScale : manualZoom;
    setZoomMode('manual');
    setManualZoom(clampZoom(base - ZOOM_STEP));
  }, [zoomMode, fitScale, manualZoom]);

  const handleZoomIn = useCallback(() => {
    const base = zoomMode === 'fit' ? fitScale : manualZoom;
    setZoomMode('manual');
    setManualZoom(clampZoom(base + ZOOM_STEP));
  }, [zoomMode, fitScale, manualZoom]);

  const handleFit = useCallback(() => {
    setZoomMode('fit');
  }, []);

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

  const scaledWidth = Math.round(contentSize.width * effectiveZoom);
  const scaledHeight = contentSize.height > 0 ? Math.round(contentSize.height * effectiveZoom) : 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--surface-inset)]">
      <ViewerToolbar
        left={
          <ViewerToolbarButton
            active={outlineOpen}
            onClick={() => setOutlineOpen((prev) => !prev)}
            aria-label="Toggle outline"
            aria-pressed={outlineOpen}
          >
            <PanelLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Outline</span>
          </ViewerToolbarButton>
        }
        center={
          <ViewerZoomControls
            zoomLabel={`${zoomPercent}%`}
            onFitWidth={handleFit}
            isFitWidth={zoomMode === 'fit'}
            onZoomOut={handleZoomOut}
            onZoomIn={handleZoomIn}
            canZoomOut={effectiveZoom > MIN_ZOOM}
            canZoomIn={effectiveZoom < MAX_ZOOM}
            readoutTestId="docx-zoom-readout"
          />
        }
        right={
          <div className="flex flex-wrap items-center gap-1.5">
            <ViewerSearchBar
              open={searchOpen}
              onOpenChange={setSearchOpen}
              query={searchQuery}
              onQueryChange={(next) => {
                setSearchQuery(next);
                setActiveMatchIdx(0);
              }}
              matchCount={searchMatchCount}
              activeMatchIndex={safeActiveMatchIdx}
              onStepMatch={handleStepMatch}
              placeholder="Search in document..."
              ariaLabel="Search in Word document"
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

      {status === 'loading' ? (
        <ViewerLoadingState label="Rendering Word document..." />
      ) : (
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <ViewerSidePane
            open={outlineOpen}
            side="left"
            title="Outline"
            closeLabel="Close outline"
            onClose={() => setOutlineOpen(false)}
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
            className="min-h-0 flex-1 overflow-auto overscroll-contain p-3 sm:p-5"
          >
            <div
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
