import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Maximize,
  Minimize,
  StickyNote,
} from 'lucide-react';
import { useStageFullscreen } from '@/components/viewer/shared/useStageFullscreen';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerFloatingPill } from '@/components/viewer/shared/ViewerFloatingPill';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerSidePane } from '@/components/viewer/shared/ViewerSidePane';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import { ViewerZoomControls } from '@/components/viewer/shared/ViewerZoomControls';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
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

function clampSlideZoom(value: number): number {
  return Math.min(MAX_SLIDE_ZOOM, Math.max(MIN_SLIDE_ZOOM, Math.round(value * 100) / 100));
}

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
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: DEFAULT_STAGE_WIDTH,
    height: DEFAULT_STAGE_HEIGHT,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const trackedBlobUrlsRef = useRef<Set<string>>(new Set());

  const setStageNode = useCallback((node: HTMLDivElement | null) => {
    stageRef.current = node;
    setStageEl(node);
  }, []);

  const { isStageFullscreen, toggleStageFullscreen } = useStageFullscreen(
    stageRef,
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
    if (!stageEl) return;
    const measure = () => {
      const w = stageEl.clientWidth;
      const h = stageEl.clientHeight;
      if (w > 0 && h > 0) {
        setStageSize({ width: w, height: h });
      }
    };
    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(stageEl);
    return () => observer.disconnect();
  }, [stageEl]);

  useEffect(() => {
    if (!notesOpen) return;
    return registerEscapeHandler(() => {
      setNotesOpen(false);
      return true;
    });
  }, [notesOpen, registerEscapeHandler]);

  useEffect(() => {
    if (!thumbnailsOpen) return;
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

  useEffect(() => {
    if (status !== 'ready' || totalSlides === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goToNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToPrev();
      } else if (e.key === ' ') {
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
  const padX = isStageFullscreen ? 48 : 32;
  const padY = isStageFullscreen ? 96 : 36;
  const availW = Math.max(240, stageSize.width - padX);
  const availH = Math.max(160, stageSize.height - padY);
  const fitWidthPx = Math.floor(Math.min(availW, availH * deck.aspectRatio));
  const effectiveZoom = zoomMode === 'fit' ? 1 : zoomScale;
  const targetWidthPx = Math.round(fitWidthPx * effectiveZoom);

  const handleZoomOut = () => {
    setZoomMode('manual');
    setZoomScale((prev) => clampSlideZoom((zoomMode === 'fit' ? 1 : prev) - SLIDE_ZOOM_STEP));
  };

  const handleZoomIn = () => {
    setZoomMode('manual');
    setZoomScale((prev) => clampSlideZoom((zoomMode === 'fit' ? 1 : prev) + SLIDE_ZOOM_STEP));
  };

  const handleFit = () => {
    setZoomMode('fit');
    setZoomScale(1);
  };

  return (
    <div
      ref={setStageNode}
      data-testid="pptx-stage"
      data-fullscreen={isStageFullscreen}
      className={`relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-inset)] ${
        isStageFullscreen ? 'fixed inset-0 z-50 h-dvh w-screen' : ''
      }`}
    >
      {!isStageFullscreen && (
        <ViewerToolbar
          left={
            <div className="flex items-center gap-1">
              <ViewerToolbarButton
                iconOnly
                onClick={goToPrev}
                disabled={slideIndex <= 0}
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </ViewerToolbarButton>
              <span
                data-testid="pptx-slide-counter"
                className="min-w-[3.5rem] px-1 text-center font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]"
              >
                {slideIndex + 1} / {totalSlides}
              </span>
              <ViewerToolbarButton
                iconOnly
                onClick={goToNext}
                disabled={slideIndex >= totalSlides - 1}
                aria-label="Next slide"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </ViewerToolbarButton>
            </div>
          }
          center={
            <ViewerZoomControls
              zoomLabel={zoomMode === 'fit' ? 'Fit' : `${Math.round(effectiveZoom * 100)}%`}
              onFitWidth={handleFit}
              isFitWidth={zoomMode === 'fit'}
              fitWidthLabel="Fit"
              onZoomOut={handleZoomOut}
              onZoomIn={handleZoomIn}
              canZoomOut={effectiveZoom > MIN_SLIDE_ZOOM}
              canZoomIn={effectiveZoom < MAX_SLIDE_ZOOM}
              readoutTestId="pptx-zoom-readout"
            />
          }
          right={
            <div className="flex flex-wrap items-center gap-1.5">
              <ViewerToolbarButton
                active={notesOpen}
                onClick={() => setNotesOpen((prev) => !prev)}
                aria-pressed={notesOpen}
                aria-label="Toggle speaker notes (N)"
              >
                <StickyNote className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Notes</span>
              </ViewerToolbarButton>

              <ViewerToolbarButton
                active={thumbnailsOpen}
                onClick={() => setThumbnailsOpen((prev) => !prev)}
                aria-pressed={thumbnailsOpen}
                aria-label="Toggle slide thumbnails (G)"
              >
                <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Thumbnails</span>
              </ViewerToolbarButton>

              <ViewerToolbarButton
                iconOnly
                active={isStageFullscreen}
                onClick={toggleStageFullscreen}
                aria-pressed={isStageFullscreen}
                aria-label={isStageFullscreen ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)'}
                title={isStageFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
              >
                {isStageFullscreen ? (
                  <Minimize className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </ViewerToolbarButton>
            </div>
          }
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
        <div
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto overscroll-contain p-3 sm:p-5"
          onClick={(e) => {
            if (isInteractiveControlTarget(e.target)) return;
            const selection = window.getSelection?.()?.toString() ?? '';
            if (selection.length > 0) return;
            if (isStageFullscreen) {
              setPillVisible((prev) => !prev);
            }
          }}
        >
          <div data-testid="pptx-active-slide" className="m-auto shrink-0 rounded-lg ring-1 ring-[var(--border-subtle)]">
            <SlideCanvas
              slide={activeSlide}
              virtualWidth={deck.virtualWidth}
              virtualHeight={deck.virtualHeight}
              targetWidthPx={targetWidthPx}
              interactive
            />
          </div>

          {isStageFullscreen && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3"
              onClick={(e) => e.stopPropagation()}
            >
              <ViewerFloatingPill visible={pillVisible} ariaLabel="Slide deck controls">
                <ViewerToolbarButton
                  variant="pill"
                  iconOnly
                  onClick={goToPrev}
                  disabled={slideIndex <= 0}
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </ViewerToolbarButton>

                <span className="min-w-[3.5rem] px-1 text-center font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                  {slideIndex + 1} / {totalSlides}
                </span>

                <ViewerToolbarButton
                  variant="pill"
                  iconOnly
                  onClick={goToNext}
                  disabled={slideIndex >= totalSlides - 1}
                  aria-label="Next slide"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </ViewerToolbarButton>

                <span className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

                <ViewerToolbarButton
                  variant="pill"
                  iconOnly
                  active={isStageFullscreen}
                  onClick={toggleStageFullscreen}
                  aria-pressed={isStageFullscreen}
                  aria-label="Exit fullscreen (F)"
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
          onClose={() => setNotesOpen(false)}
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

      {thumbnailsOpen && (
        <div
          role="region"
          aria-label="Slide thumbnails"
          className="flex shrink-0 items-center gap-2.5 overflow-x-auto overscroll-contain border-t border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2.5"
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
      )}
    </div>
  );
}
