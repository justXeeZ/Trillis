import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Maximize,
  Minimize,
  RotateCw,
  WrapText,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  computeImageFitScale,
  formatZoomReadout,
  MAX_IMAGE_ZOOM,
  MIN_IMAGE_ZOOM,
  rotateClockwise,
  stepZoomIn,
  stepZoomOut,
  type ImageZoomMode,
  type Point,
  type Size,
} from '@/components/viewer/image/imageTransform';
import {
  PreviewSourceTabs,
  type PreviewSourceMode,
} from '@/components/viewer/shared/PreviewSourceTabs';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerFloatingPill } from '@/components/viewer/shared/ViewerFloatingPill';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import { ViewerZoomControls } from '@/components/viewer/shared/ViewerZoomControls';
import { useStageFullscreen } from '@/components/viewer/shared/useStageFullscreen';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { useCanvasViewport } from '@/hooks/useCanvasViewport';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { isTypingTarget } from '@/lib/domEvents';
import { readBlobAsText } from '@/lib/fileRead';
import { SYNTAX_TOKEN_CLASS, tokenizeCodeLines } from '@/lib/syntaxHighlight';
import {
  MAX_TEXT_PREVIEW_BYTES,
  MAX_TEXT_PREVIEW_LINES,
} from '@/lib/viewerFileClassifier';

export function ImageViewerView({
  source,
  title,
  onDownload,
  registerEscapeHandler,
  errorFallback,
}: ViewerRenderProps) {
  const isSvg = source.kind === 'stored' && Boolean(source.isSvg);
  const srcUrl = source.kind === 'stored' ? source.blobUrl : source.url;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [svgTab, setSvgTab] = useState<PreviewSourceMode>('preview');
  const [svgWordWrap, setSvgWordWrap] = useState(false);
  const [svgSourceText, setSvgSourceText] = useState<string | null>(null);
  const [svgSourceError, setSvgSourceError] = useState<string | null>(null);
  const [svgSourceTooLarge, setSvgSourceTooLarge] = useState(false);

  const [zoomMode, setZoomMode] = useState<ImageZoomMode>('fit');
  const [rotation, setRotation] = useState(0);
  const [naturalSize, setNaturalSize] = useState<Size | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [imgError, setImgError] = useState(false);

  const { copied, copy } = useCopyToClipboard(2000);
  const { isStageFullscreen, isNativeFullscreen, toggleStageFullscreen } =
    useStageFullscreen(stageRef, registerEscapeHandler);

  const fitScaleRef = useRef(1);
  const zoomModeRef = useRef<ImageZoomMode>('fit');

  const contentSizeFallback = useMemo<Size>(() => ({ width: 0, height: 0 }), []);
  const [effectiveBounds, setEffectiveBounds] = useState<{ min: number; max: number }>({
    min: MIN_IMAGE_ZOOM,
    max: MAX_IMAGE_ZOOM,
  });

  const handleTap = useCallback(() => {
    setControlsVisible((prev) => !prev);
  }, []);

  const handleDoubleTapRef = useRef<(tapPoint: Point) => void>(() => {});
  const onDoubleTap = useCallback((tapPoint: Point) => {
    handleDoubleTapRef.current(tapPoint);
  }, []);

  const handleZoomGesture = useCallback(() => {
    setZoomMode('scale');
  }, []);

  const {
    zoom,
    viewportSize,
    isDragging,
    isInteracting,
    transform,
    measureViewport,
    setViewportTransform,
    zoomTo,
    reclampCurrentPan,
    handlers,
  } = useCanvasViewport({
    viewportRef: stageRef,
    contentRef: imgRef,
    contentSize: naturalSize ?? contentSizeFallback,
    originMode: 'center',
    minZoom: effectiveBounds.min,
    maxZoom: effectiveBounds.max,
    rotation,
    wheelBehavior: 'zoom',
    ignoreDragSelector: '[role="toolbar"], button',
    attachKey: `${svgTab}:${imgError ? 'err' : 'ok'}:${srcUrl}`,
    onZoomGesture: handleZoomGesture,
    onTap: handleTap,
    onDoubleTap,
  });

  const fitScale = useMemo(() => {
    if (!naturalSize || viewportSize.width <= 0 || viewportSize.height <= 0) {
      return 1;
    }
    return computeImageFitScale(viewportSize, naturalSize, rotation);
  }, [naturalSize, viewportSize, rotation]);

  useEffect(() => {
    const nextMin = Math.min(MIN_IMAGE_ZOOM, fitScale);
    const nextMax = Math.max(MAX_IMAGE_ZOOM, fitScale);
    setEffectiveBounds((prev) =>
      prev.min === nextMin && prev.max === nextMax ? prev : { min: nextMin, max: nextMax }
    );
  }, [fitScale]);

  // Reset state when image source changes
  useEffect(() => {
    setZoomMode('fit');
    setRotation(0);
    setNaturalSize(null);
    setImgError(false);
    setSvgTab('preview');
    setViewportTransform(1, { x: 0, y: 0 }, false, 0);
  }, [srcUrl, setViewportTransform]);

  // Keep image fitted when in Fit mode and stage/natural size/rotation updates
  useEffect(() => {
    if (zoomMode !== 'fit') return;
    setViewportTransform(fitScale, { x: 0, y: 0 }, false, rotation);
  }, [zoomMode, fitScale, rotation, setViewportTransform]);

  useEffect(() => {
    if (!isSvg || svgTab !== 'source' || source.kind !== 'stored') {
      return;
    }

    if (source.textContent !== undefined) {
      setSvgSourceText(source.textContent);
      setSvgSourceError(null);
      setSvgSourceTooLarge(false);
      return;
    }

    if (source.textTooLarge || source.sizeBytes > MAX_TEXT_PREVIEW_BYTES) {
      setSvgSourceText(null);
      setSvgSourceError(null);
      setSvgSourceTooLarge(true);
      return;
    }

    let cancelled = false;
    setSvgSourceText(null);
    setSvgSourceError(null);
    setSvgSourceTooLarge(false);

    readBlobAsText(source.blob)
      .then((text) => {
        if (!cancelled) {
          setSvgSourceText(text);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSvgSourceError('Unable to read SVG source text.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isSvg, svgTab, source]);

  const handleZoomIn = useCallback(() => {
    setZoomMode('scale');
    zoomTo(stepZoomIn(zoom, effectiveBounds.min, effectiveBounds.max));
  }, [effectiveBounds.max, effectiveBounds.min, zoom, zoomTo]);

  const handleZoomOut = useCallback(() => {
    setZoomMode('scale');
    zoomTo(stepZoomOut(zoom, effectiveBounds.min, effectiveBounds.max));
  }, [effectiveBounds.max, effectiveBounds.min, zoom, zoomTo]);

  const handleZoom100 = useCallback(() => {
    setZoomMode('scale');
    setViewportTransform(1, { x: 0, y: 0 }, false, rotation);
  }, [rotation, setViewportTransform]);

  const handleFit = useCallback(() => {
    setZoomMode('fit');
    const vp = measureViewport();
    const nextFit =
      naturalSize && vp.width > 0 && vp.height > 0
        ? computeImageFitScale(vp, naturalSize, rotation)
        : 1;
    setViewportTransform(nextFit, { x: 0, y: 0 }, false, rotation);
  }, [measureViewport, naturalSize, rotation, setViewportTransform]);

  const handleRotate = useCallback(() => {
    const nextRot = rotateClockwise(rotation);
    setRotation(nextRot);
    if (zoomModeRef.current === 'fit') {
      const vp = measureViewport();
      const nextFit =
        naturalSize && vp.width > 0 && vp.height > 0
          ? computeImageFitScale(vp, naturalSize, nextRot)
          : 1;
      setViewportTransform(nextFit, { x: 0, y: 0 }, false, nextRot);
    } else {
      reclampCurrentPan(nextRot);
    }
  }, [measureViewport, naturalSize, reclampCurrentPan, rotation, setViewportTransform]);

  useLayoutEffect(() => {
    zoomModeRef.current = zoomMode;
    fitScaleRef.current = fitScale;
    handleDoubleTapRef.current = (tapPoint: Point) => {
      if (zoomMode === 'fit') {
        const targetZoom =
          Math.abs(fitScale - 1) < 0.15
            ? Math.min(effectiveBounds.max, Number((fitScale * 2).toFixed(2)))
            : 1;
        setZoomMode('scale');
        zoomTo(targetZoom, tapPoint);
      } else {
        handleFit();
      }
    };
  }, [zoomMode, fitScale, effectiveBounds.max, zoomTo, handleFit]);

  useEffect(() => {
    if (isSvg && svgTab !== 'preview') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRotate();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleStageFullscreen();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleFit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isSvg,
    svgTab,
    handleRotate,
    toggleStageFullscreen,
    handleZoomIn,
    handleZoomOut,
    handleFit,
  ]);

  const svgLines = useMemo(() => {
    if (svgSourceText === null) return [];
    return svgSourceText.replace(/\r\n/g, '\n').split('\n');
  }, [svgSourceText]);

  const svgLineTruncated = svgLines.length > MAX_TEXT_PREVIEW_LINES;

  const visibleSvgLines = useMemo(
    () => (svgLineTruncated ? svgLines.slice(0, MAX_TEXT_PREVIEW_LINES) : svgLines),
    [svgLines, svgLineTruncated]
  );

  const tokenizedSvgLines = useMemo(
    () => tokenizeCodeLines(visibleSvgLines, 'markup'),
    [visibleSvgLines]
  );

  const stageClassName =
    isStageFullscreen && !isNativeFullscreen
      ? 'fixed inset-0 z-50 flex flex-col overflow-hidden touch-none viewer-dotted-canvas'
      : 'relative flex min-h-[280px] flex-1 flex-col overflow-hidden touch-none viewer-dotted-canvas';

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {isSvg && (
        <ViewerToolbar
          left={<PreviewSourceTabs mode={svgTab} onChange={setSvgTab} />}
          right={
            svgTab === 'source' && svgSourceText !== null ? (
              <>
                <ViewerToolbarButton
                  active={svgWordWrap}
                  aria-pressed={svgWordWrap}
                  onClick={() => setSvgWordWrap((prev) => !prev)}
                >
                  <WrapText className="h-3.5 w-3.5" aria-hidden="true" />
                  Wrap
                </ViewerToolbarButton>
                <Button
                  variant="secondary"
                  size="xs"
                  touchTarget44
                  onClick={() => {
                    void copy(svgSourceText);
                  }}
                  className="gap-1 px-2.5"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span role="status" aria-live="polite">
                    {copied ? 'Copied' : 'Copy'}
                  </span>
                </Button>
              </>
            ) : null
          }
        />
      )}

      {isSvg && svgTab === 'source' ? (
        svgSourceTooLarge ? (
          <ViewerErrorCard
            title={title}
            message="This SVG source exceeds the 2 MB text preview limit. Download it to inspect locally."
            onDownload={onDownload}
          />
        ) : svgSourceError ? (
          <ViewerErrorCard
            title={title}
            message={svgSourceError}
            onDownload={onDownload}
          />
        ) : svgSourceText === null ? (
          <ViewerLoadingState label="Loading SVG source..." />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {svgLineTruncated && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-2 text-xs text-[var(--status-warning-text)]">
                <span>
                  Showing first {MAX_TEXT_PREVIEW_LINES.toLocaleString()} of{' '}
                  {svgLines.length.toLocaleString()} lines. Download for the full file.
                </span>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[var(--surface-inset)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
              {visibleSvgLines.map((line, idx) => (
                <div key={idx} className="flex gap-3">
                  <span className="w-10 shrink-0 select-none text-right tabular-nums text-[var(--text-muted)]">
                    {idx + 1}
                  </span>
                  <span
                    className={
                      svgWordWrap
                        ? 'min-w-0 flex-1 whitespace-pre-wrap break-words'
                        : 'whitespace-pre'
                    }
                  >
                    {line.length > 0
                      ? tokenizedSvgLines[idx].map((token, tokenIdx) => {
                          const tokenClass = SYNTAX_TOKEN_CLASS[token.type];
                          return tokenClass ? (
                            <span key={tokenIdx} className={tokenClass}>
                              {token.text}
                            </span>
                          ) : (
                            <Fragment key={tokenIdx}>{token.text}</Fragment>
                          );
                        })
                      : ' '}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )
      ) : imgError ? (
        errorFallback ? (
          <>{errorFallback}</>
        ) : (
          <ViewerErrorCard
            title={title}
            message="Unable to display this image."
            onDownload={onDownload}
            externalUrl={source.kind === 'external-direct' ? source.url : undefined}
          />
        )
      ) : (
        <div
          ref={stageRef}
          data-testid="image-stage"
          {...handlers}
          className={`${stageClassName} ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 select-none">
            <img
              ref={imgRef}
              src={srcUrl}
              alt={title}
              referrerPolicy="no-referrer"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                  setNaturalSize({ width: el.naturalWidth, height: el.naturalHeight });
                }
              }}
              onError={() => setImgError(true)}
              style={
                naturalSize
                  ? {
                      width: `${naturalSize.width}px`,
                      height: `${naturalSize.height}px`,
                      maxWidth: 'none',
                      maxHeight: 'none',
                      transformOrigin: 'center center',
                      transform,
                    }
                  : {
                      transformOrigin: 'center center',
                      transform,
                    }
              }
              className={`${
                naturalSize
                  ? 'shrink-0 rounded-sm'
                  : 'max-h-full max-w-full rounded-sm object-contain'
              } ${isInteracting ? '' : 'transition-transform duration-150 ease-out'}`}
            />
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
            <ViewerFloatingPill visible={controlsVisible} ariaLabel="Image controls">
              <ViewerZoomControls
                variant="pill"
                zoomLabel={formatZoomReadout(zoom)}
                onZoomOut={handleZoomOut}
                onZoomIn={handleZoomIn}
                canZoomOut={zoom > effectiveBounds.min + 0.001}
                canZoomIn={zoom < effectiveBounds.max - 0.001}
                onFitWidth={handleFit}
                isFitWidth={zoomMode === 'fit'}
                fitWidthLabel="Fit"
                readoutTestId="image-zoom-readout"
              />

              <ViewerToolbarButton
                variant="pill"
                active={zoomMode === 'scale' && Math.abs(zoom - 1) < 0.005}
                onClick={handleZoom100}
                className="font-mono"
              >
                100%
              </ViewerToolbarButton>

              <span
                aria-hidden="true"
                className="mx-0.5 h-4 w-px bg-[var(--border-subtle)]"
              />

              <ViewerToolbarButton
                variant="pill"
                iconOnly
                aria-label="Rotate 90 degrees"
                title="Rotate 90° (R)"
                onClick={handleRotate}
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              </ViewerToolbarButton>

              <ViewerToolbarButton
                variant="pill"
                iconOnly
                active={isStageFullscreen}
                aria-pressed={isStageFullscreen}
                aria-label={isStageFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={isStageFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
                onClick={toggleStageFullscreen}
              >
                {isStageFullscreen ? (
                  <Minimize className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </ViewerToolbarButton>
            </ViewerFloatingPill>
          </div>
        </div>
      )}
    </div>
  );
}
