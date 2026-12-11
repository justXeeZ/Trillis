import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  LayoutGrid,
  Minimize,
  StickyNote,
} from 'lucide-react';
import { useStageFullscreen } from '@/components/viewer/shared/useStageFullscreen';
import { useViewerKeyboardScroll } from '@/components/viewer/shared/useViewerKeyboardScroll';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerFloatingPill } from '@/components/viewer/shared/ViewerFloatingPill';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerPageNav } from '@/components/viewer/shared/ViewerPageNav';
import { ViewerSidePane } from '@/components/viewer/shared/ViewerSidePane';
import {
  ViewerToolbar,
  ViewerToolbarDivider,
} from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import { ViewerZoomControls } from '@/components/viewer/shared/ViewerZoomControls';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { useTouchPinchZoom } from '@/hooks/useTouchPinchZoom';
import { isTypingTarget } from '@/lib/domEvents';
import { parsePptxArchive } from './pptxParser';
import type { PptxDeck } from './pptxTypes';
import { SlideCanvas } from './SlideCanvas';

type DeckStatus = 'loading' | 'ready' | 'error';

const DEFAULT_STAGE_WIDTH = 800;
const DEFAULT_STAGE_HEIGHT = 480;
const MIN_SLIDE_ZOOM = 0.5;
const MAX_SLIDE_ZOOM = 2.5;
const SLIDE_ZOOM_STEP = 0.25;

function isInteractiveControlTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('button, a, input, select, textarea, [role="button"]'));
}

export function SlideDeckViewerView({
  source,
  onDownload,
  registerEscapeHandler,
  errorFallback,
}: ViewerRenderProps) {
  const [status, setStatus] = useState<DeckStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [deck, setDeck] = useState<PptxDeck | null>(null);
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [notesOpen, setNotesOpen] = useState<boolean>(false);
  const [thumbnailsOpen, setThumbnailsOpen] = useState<boolean>(false);
  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [pillVisible, setPillVisible] = useState<boolean>(true);
  const [slideViewportEl, setSlideViewportEl] = useState<HTMLDivElement | null>(null);
  const [activeSlideEl, setActiveSlideEl] = useState<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{
    width: number;
    height: number;
    padX: number;
    padY: number;
  }>({
    width: DEFAULT_STAGE_WIDTH,
    height: DEFAULT_STAGE_HEIGHT,
    padX: 32,
    padY: 40,
  });

  const fullscreenRootRef = useRef<HTMLDivElement | null>(null);
  const slideViewportRef = useRef<HTMLDivElement | null>(null);
  const trackedBlobUrlsRef = useRef<Set<string>>(new Set());

  const setSlideViewportNode = useCallback((node: HTMLDivElement | null) => {
    slideViewportRef.current = node;
    setSlideViewportEl(node);
  }, []);

  const { isStageFullscreen, toggleStageFullscreen } = useStageFullscreen(
    fullscreenRootRef,
    registerEscapeHandler
  );

  const storedBlob = source.kind === 'stored' ? source.blob : null;
  const magicWarning = source.kind === 'stored' ? source.magicWarning : undefined;

  useEffect(() => {
    const trackedUrls = trackedBlobUrlsRef.current;

    const revokeAllTracked = () => {
      for (const url of trackedUrls) {
        URL.revokeObjectURL(url);
      }
      trackedUrls.clear();
    };

    if (!storedBlob) {
      revokeAllTracked();
      setDeck(null);
      setStatus('error');
      setErrorMessage('Slide deck preview is only available for stored .pptx files.');
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    revokeAllTracked();
    setStatus('loading');
    setErrorMessage('');
    setDeck(null);
    setSlideIndex(0);
    setZoomMode('fit');
    setZoomScale(1);

    const loadDeck = async () => {
      try {
        const parsed = await parsePptxArchive(storedBlob, { signal: controller.signal });
        if (cancelled) {
          for (const url of parsed.blobUrls) {
            URL.revokeObjectURL(url);
          }
          return;
        }
        for (const url of parsed.blobUrls) {
          trackedUrls.add(url);
        }
        setDeck(parsed);
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to open this PowerPoint presentation.';
        setErrorMessage(msg);
        setStatus('error');
      }
    };

    void loadDeck();

    return () => {
      cancelled = true;
      controller.abort();
      revokeAllTracked();
    };
  }, [storedBlob]);

  useEffect(() => {
    if (!slideViewportEl) return;
    const measure = () => {
      const w = slideViewportEl.clientWidth;
      const h = slideViewportEl.clientHeight;
      if (w > 0 && h > 0) {
        let computedPadX = 0;
        let computedPadY = 0;
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
          const style = window.getComputedStyle(slideViewportEl);
          const pl = Number.parseFloat(style.paddingLeft);
          const pr = Number.parseFloat(style.paddingRight);
          const pt = Number.parseFloat(style.paddingTop);
          const pb = Number.parseFloat(style.paddingBottom);
          if (Number.isFinite(pl) && Number.isFinite(pr)) computedPadX = pl + pr;
          if (Number.isFinite(pt) && Number.isFinite(pb)) computedPadY = pt + pb;
        }
        const fallbackPadX = isStageFullscreen ? 48 : 32;
        const fallbackPadY = isStageFullscreen ? 96 : 40;
        const padX = Math.max(fallbackPadX, computedPadX > 0 ? Math.ceil(computedPadX) + 4 : 0);
        const padY = Math.max(fallbackPadY, computedPadY > 0 ? Math.ceil(computedPadY) + 4 : 0);
        setViewportSize((prev) =>
          prev.width === w && prev.height === h && prev.padX === padX && prev.padY === padY
            ? prev
            : { width: w, height: h, padX, padY }
        );
      }
    };
    measure();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(slideViewportEl);
    return () => observer.disconnect();
  }, [slideViewportEl, isStageFullscreen]);

  useEffect(() => {
    if (!thumbnailsOpen) return undefined;
    return registerEscapeHandler(() => {
      setThumbnailsOpen(false);
      return true;
    });
  }, [thumbnailsOpen, registerEscapeHandler]);

  const totalSlides = deck?.slides.length ?? 0;

  const goToPrev = useCallback(() => {
    setSlideIndex((idx) => Math.max(0, idx - 1));
  }, []);

  const goToNext = useCallback(() => {
    setSlideIndex((idx) => (totalSlides > 0 ? Math.min(totalSlides - 1, idx + 1) : 0));
  }, [totalSlides]);

  const handleCloseNotes = useCallback(() => {
    setNotesOpen(false);
  }, []);

  useViewerKeyboardScroll({
    enabled: status === 'ready' && totalSlides > 0,
    scrollElement: slideViewportEl,
    onPrevPage: goToPrev,
    onNextPage: goToNext,
    enablePageKeys: true,
  });

  const padX = isStageFullscreen ? Math.max(48, viewportSize.padX) : viewportSize.padX;
  const padY = isStageFullscreen ? Math.max(96, viewportSize.padY) : viewportSize.padY;
  const availW = Math.max(240, viewportSize.width - padX);
  const availH = Math.max(160, viewportSize.height - padY);
  const fitWidthPx = deck ? Math.floor(Math.min(availW, availH * deck.aspectRatio)) : availW;
  const fitScale = deck && deck.virtualWidth > 0 ? fitWidthPx / deck.virtualWidth : 1;
  const effectiveMinZoom = Math.min(MIN_SLIDE_ZOOM, fitScale);
  const effectiveMaxZoom = Math.max(MAX_SLIDE_ZOOM, fitScale);
  const activeScale = zoomMode === 'fit' ? fitScale : zoomScale;

  const handlePinchCommit = useCallback(
    (nextScale: number) => {
      const clamped = Math.min(
        effectiveMaxZoom,
        Math.max(effectiveMinZoom, Math.round(nextScale * 100) / 100)
      );
      setZoomMode('manual');
      setZoomScale(clamped);
    },
    [effectiveMinZoom, effectiveMaxZoom]
  );

  useTouchPinchZoom({
    container: slideViewportEl,
    previewTarget: activeSlideEl,
    zoom: activeScale,
    minZoom: effectiveMinZoom,
    maxZoom: effectiveMaxZoom,
    enabled: status === 'ready' && totalSlides > 0,
    onCommitZoom: handlePinchCommit,
    swipeEnabled: zoomMode === 'fit' && totalSlides > 1,
    onSwipeLeft: goToNext,
    onSwipeRight: goToPrev,
  });

  useEffect(() => {
    if (status !== 'ready' || totalSlides === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === ' ') {
        if (isInteractiveControlTarget(e.target)) return;
        e.preventDefault();
        if (e.shiftKey) {
          goToPrev();
        } else {
          goToNext();
        }
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesOpen((prev) => !prev);
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setThumbnailsOpen((prev) => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleStageFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, totalSlides, goToNext, goToPrev, toggleStageFullscreen]);

  if (source.kind !== 'stored') {
    return (
      errorFallback ?? (
        <ViewerErrorCard
          title="Preview unavailable"
          message="Slide deck preview is only available for stored .pptx files."
        />
      )
    );
  }

  if (status === 'error') {
    return (
      <ViewerErrorCard
        title="Unable to preview PowerPoint deck"
        message={errorMessage}
        onDownload={onDownload}
      />
    );
  }

  if (status === 'loading' || !deck) {
    return <ViewerLoadingState label="Loading slide deck..." />;
  }

  const activeSlide = deck.slides[slideIndex] ?? deck.slides[0];
  const targetWidthPx =
    zoomMode === 'fit'
      ? fitWidthPx
      : Math.max(120, Math.round(deck.virtualWidth * activeScale));

  const clampManualZoom = (value: number) =>
    Math.min(effectiveMaxZoom, Math.max(effectiveMinZoom, Math.round(value * 100) / 100));

  const handleZoomOut = () => {
    setZoomMode('manual');
    setZoomScale(clampManualZoom(activeScale - SLIDE_ZOOM_STEP));
  };

  const handleZoomIn = () => {
    setZoomMode('manual');
    setZoomScale(clampManualZoom(activeScale + SLIDE_ZOOM_STEP));
  };

  const handleResetZoom = () => {
    setZoomMode('manual');
    setZoomScale(1);
  };

  const handleFit = () => {
    setZoomMode('fit');
    setZoomScale(1);
  };

  const zoomLabel = `${Math.round(activeScale * 100)}%`;
  const isResetActive = zoomMode === 'manual' && Math.abs(activeScale - 1) < 0.005;
  const canZoomOut = activeScale > effectiveMinZoom + 0.001;
  const canZoomIn = activeScale < effectiveMaxZoom - 0.001;

  return (
    <div
      ref={fullscreenRootRef}
      data-testid="pptx-stage"
      data-fullscreen={isStageFullscreen}
      className={`relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-inset)] ${
        isStageFullscreen ? 'fixed inset-0 z-50 h-dvh w-screen' : ''
      }`}
    >
      {!isStageFullscreen && (
        <ViewerToolbar
          pageNav={{
            current: slideIndex + 1,
            total: totalSlides,
            onChange: (slideNum) => setSlideIndex(slideNum - 1),
            ariaLabelPrefix: 'Slide',
            counterTestId: 'pptx-slide-counter',
          }}
          zoom={{
            label: zoomLabel,
            onFitWidth: handleFit,
            isFitWidth: zoomMode === 'fit',
            fitWidthLabel: 'Fit',
            onZoomOut: handleZoomOut,
            onZoomIn: handleZoomIn,
            onResetZoom: handleResetZoom,
            isResetActive,
            canZoomOut,
            canZoomIn,
            readoutTestId: 'pptx-zoom-readout',
          }}
          secondaryPaneToggles={[
            {
              active: notesOpen,
              onToggle: () => setNotesOpen((prev) => !prev),
              label: 'Notes',
              ariaLabel: 'Toggle speaker notes (N)',
              title: 'Speaker Notes (N)',
              icon: 'notes',
            },
            {
              active: thumbnailsOpen,
              onToggle: () => setThumbnailsOpen((prev) => !prev),
              label: 'Thumbnails',
              ariaLabel: 'Toggle slide thumbnails (G)',
              title: 'Slide Thumbnails (G)',
              icon: 'thumbnails',
            },
          ]}
          fullscreen={{
            active: isStageFullscreen,
            onToggle: toggleStageFullscreen,
          }}
        />
      )}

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
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div
            ref={setSlideViewportNode}
            data-testid="pptx-slide-viewport"
            className={`relative flex min-h-0 flex-1 items-center justify-center overscroll-none p-3 sm:p-5 ${
              zoomMode === 'fit' ? 'overflow-hidden touch-none' : 'overflow-auto touch-pan-x touch-pan-y'
            }`}
            onClick={(e) => {
              if (isInteractiveControlTarget(e.target)) return;
              const selection = window.getSelection?.()?.toString() ?? '';
              if (selection.length > 0) return;
              if (isStageFullscreen) {
                setPillVisible((prev) => !prev);
              }
            }}
          >
            <div
              ref={setActiveSlideEl}
              data-testid="pptx-active-slide"
              className={`${
                zoomMode === 'fit' ? 'shrink-0' : 'm-auto shrink-0'
              } rounded-lg ring-1 ring-[var(--border-subtle)]`}
            >
              <SlideCanvas
                slide={activeSlide}
                virtualWidth={deck.virtualWidth}
                virtualHeight={deck.virtualHeight}
                targetWidthPx={targetWidthPx}
                interactive
              />
            </div>
          </div>

          {isStageFullscreen && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-2 sm:px-3"
              onClick={(e) => e.stopPropagation()}
            >
              <ViewerFloatingPill visible={pillVisible} ariaLabel="Slide deck controls">
                <ViewerPageNav
                  variant="pill"
                  current={slideIndex + 1}
                  total={totalSlides}
                  onChange={(slideNum) => setSlideIndex(slideNum - 1)}
                  ariaLabelPrefix="Slide"
                  counterTestId="pptx-pill-slide-counter"
                />

                <ViewerToolbarDivider />

                <ViewerZoomControls
                  variant="pill"
                  zoomLabel={zoomLabel}
                  onFitWidth={handleFit}
                  isFitWidth={zoomMode === 'fit'}
                  fitWidthLabel="Fit"
                  onZoomOut={handleZoomOut}
                  onZoomIn={handleZoomIn}
                  onResetZoom={handleResetZoom}
                  isResetActive={isResetActive}
                  canZoomOut={canZoomOut}
                  canZoomIn={canZoomIn}
                  readoutTestId="pptx-pill-zoom-readout"
                />

                <ViewerToolbarDivider />

                <ViewerToolbarButton
                  variant="pill"
                  iconOnly
                  active={notesOpen}
                  aria-pressed={notesOpen}
                  aria-label="Toggle speaker notes (N)"
                  title="Speaker Notes (N)"
                  onClick={() => setNotesOpen((prev) => !prev)}
                >
                  <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
                </ViewerToolbarButton>

                <ViewerToolbarButton
                  variant="pill"
                  iconOnly
                  active={thumbnailsOpen}
                  aria-pressed={thumbnailsOpen}
                  aria-label="Toggle slide thumbnails (G)"
                  title="Slide Thumbnails (G)"
                  onClick={() => setThumbnailsOpen((prev) => !prev)}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                </ViewerToolbarButton>

                <ViewerToolbarButton
                  variant="pill"
                  iconOnly
                  active={isStageFullscreen}
                  onClick={toggleStageFullscreen}
                  aria-pressed={isStageFullscreen}
                  aria-label="Exit fullscreen (F)"
                  title="Exit fullscreen (F)"
                >
                  <Minimize className="h-3.5 w-3.5" aria-hidden="true" />
                </ViewerToolbarButton>
              </ViewerFloatingPill>
            </div>
          )}
        </div>

        <ViewerSidePane
          open={notesOpen}
          side="right"
          title="Speaker Notes"
          subtitle={`Slide ${slideIndex + 1} of ${totalSlides}`}
          icon={<StickyNote className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />}
          closeLabel="Close speaker notes"
          onClose={handleCloseNotes}
          registerEscapeHandler={registerEscapeHandler}
          desktopWidthClassName="w-72"
        >
          <div className="p-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
            {activeSlide.notes.length > 0 ? (
              <div className="space-y-2.5" dir="auto">
                {activeSlide.notes.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            ) : (
              <p className="italic text-[var(--text-muted)]">
                No speaker notes for this slide.
              </p>
            )}
          </div>
        </ViewerSidePane>
      </div>

      <div
        role="region"
        aria-label="Slide thumbnails"
        aria-hidden={!thumbnailsOpen || undefined}
        inert={!thumbnailsOpen}
        className={`flex shrink-0 items-center gap-2.5 overflow-x-auto overflow-y-hidden overscroll-contain bg-[var(--surface-2)] px-3 transition-[max-height,opacity,padding] duration-200 ease-out motion-reduce:transition-none ${
          thumbnailsOpen
            ? 'max-h-40 border-t border-[var(--border-subtle)] py-2.5 opacity-100'
            : 'max-h-0 border-t-0 py-0 opacity-0'
        }`}
      >
        {deck.slides.map((s, idx) => {
          const isActive = idx === slideIndex;
          return (
            <button
              key={s.index}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Go to slide ${idx + 1}: ${s.title}`}
              aria-current={isActive ? 'true' : undefined}
              className={`group relative shrink-0 overflow-hidden rounded-md border-2 p-0.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                isActive
                  ? 'border-[var(--accent-purple)] bg-[var(--accent-purple-soft-bg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-[var(--border-strong)]'
              }`}
            >
              <SlideCanvas
                slide={s}
                virtualWidth={deck.virtualWidth}
                virtualHeight={deck.virtualHeight}
                targetWidthPx={128}
                interactive={false}
              />
              <span className="mt-1 block text-center font-mono text-[10px] font-medium tabular-nums text-[var(--text-secondary)]">
                {idx + 1}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
