import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  buildImageTransform,
  clampPan,
  formatZoomReadout,
  rotateClockwise,
  stepZoomIn,
  stepZoomOut,
  type ImageZoomMode,
  type Point,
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
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { isTypingTarget } from '@/lib/domEvents';
import { readBlobAsText } from '@/lib/fileRead';
import { SYNTAX_TOKEN_CLASS, tokenizeCodeLines } from '@/lib/syntaxHighlight';
import {
  MAX_TEXT_PREVIEW_BYTES,
  MAX_TEXT_PREVIEW_LINES,
} from '@/lib/viewerFileClassifier';

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  originPan: Point;
  moved: boolean;
}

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
  const dragStateRef = useRef<DragState | null>(null);
  const stageSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  const [svgTab, setSvgTab] = useState<PreviewSourceMode>('preview');
  const [svgWordWrap, setSvgWordWrap] = useState(false);
  const [svgSourceText, setSvgSourceText] = useState<string | null>(null);
  const [svgSourceError, setSvgSourceError] = useState<string | null>(null);
  const [svgSourceTooLarge, setSvgSourceTooLarge] = useState(false);

  const [zoomMode, setZoomMode] = useState<ImageZoomMode>('fit');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [imgError, setImgError] = useState(false);

  const { copied, copy } = useCopyToClipboard(2000);
  const { isStageFullscreen, isNativeFullscreen, toggleStageFullscreen } =
    useStageFullscreen(stageRef, registerEscapeHandler);

  useEffect(() => {
    setZoomMode('fit');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
    setImgError(false);
    setSvgTab('preview');
  }, [srcUrl]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      stageSizeRef.current = { width: rect.width, height: rect.height };
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [svgTab]);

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
    setZoom((prev) => stepZoomIn(prev));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomMode('scale');
    setZoom((prev) => stepZoomOut(prev));
  }, []);

  const handleZoom100 = useCallback(() => {
    setZoomMode('scale');
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleFit = useCallback(() => {
    setZoomMode('fit');
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleRotate = useCallback(() => {
    setRotation((prev) => rotateClockwise(prev));
  }, []);

  const canPan = zoomMode === 'scale';

  const startDrag = useCallback(
    (pointerId: number, clientX: number, clientY: number, button: number, target: EventTarget | null) => {
      if (button !== 0) return;
      const el = target as Element | null;
      if (el?.closest('[role="toolbar"], button')) return;
      dragStateRef.current = {
        pointerId,
        startX: clientX,
        startY: clientY,
        originPan: pan,
        moved: false,
      };
      if (canPan) {
        setIsDragging(true);
      }
    },
    [canPan, pan]
  );

  const moveDrag = useCallback(
    (pointerId: number, clientX: number, clientY: number) => {
      const drag = dragStateRef.current;
      if (!drag || drag.pointerId !== pointerId) return;
      const dx = clientX - drag.startX;
      const dy = clientY - drag.startY;
      if (Math.hypot(dx, dy) > 4) {
        drag.moved = true;
      }
      if (canPan && drag.moved) {
        const { width, height } = stageSizeRef.current;
        setPan(
          clampPan(
            { x: drag.originPan.x + dx, y: drag.originPan.y + dy },
            width,
            height,
            zoom
          )
        );
      }
    },
    [canPan, zoom]
  );

  const endDrag = useCallback((pointerId: number) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== pointerId) return;
    const wasTap = !drag.moved;
    dragStateRef.current = null;
    setIsDragging(false);
    if (wasTap) {
      setControlsVisible((prev) => !prev);
    }
  }, []);

  const cancelDrag = useCallback(() => {
    dragStateRef.current = null;
    setIsDragging(false);
  }, []);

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
      ? 'fixed inset-0 z-50 flex flex-col overflow-hidden viewer-dotted-canvas'
      : 'relative flex min-h-[280px] flex-1 flex-col overflow-hidden viewer-dotted-canvas';

  const supportsPointerEvents =
    typeof window !== 'undefined' && 'PointerEvent' in window;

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
          onWheel={(e) => {
            if (e.deltaY === 0) return;
            if (e.deltaY < 0) {
              handleZoomIn();
            } else {
              handleZoomOut();
            }
          }}
          onPointerDown={(e) => {
            if (supportsPointerEvents) {
              startDrag(e.pointerId, e.clientX, e.clientY, e.button, e.target);
            }
          }}
          onPointerMove={(e) => {
            if (supportsPointerEvents) {
              moveDrag(e.pointerId, e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (supportsPointerEvents) {
              endDrag(e.pointerId);
            }
          }}
          onPointerCancel={() => {
            if (supportsPointerEvents) {
              cancelDrag();
            }
          }}
          onMouseDown={(e) => {
            if (!supportsPointerEvents) {
              startDrag(0, e.clientX, e.clientY, e.button, e.target);
            }
          }}
          onMouseMove={(e) => {
            if (!supportsPointerEvents) {
              moveDrag(0, e.clientX, e.clientY);
            }
          }}
          onMouseUp={() => {
            if (!supportsPointerEvents) {
              endDrag(0);
            }
          }}
          className={`${stageClassName} ${
            canPan ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
          }`}
        >
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 select-none">
            <img
              src={srcUrl}
              alt={title}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setImgError(true)}
              style={{
                transform: buildImageTransform(pan, zoomMode, zoom, rotation),
              }}
              className={`max-h-full max-w-full rounded-sm object-contain ${
                isDragging ? '' : 'transition-transform duration-150 ease-out'
              }`}
            />
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
            <ViewerFloatingPill visible={controlsVisible} ariaLabel="Image controls">
              <ViewerZoomControls
                variant="pill"
                zoomLabel={formatZoomReadout(zoomMode, zoom)}
                onZoomOut={handleZoomOut}
                onZoomIn={handleZoomIn}
                onFitWidth={handleFit}
                isFitWidth={zoomMode === 'fit'}
                fitWidthLabel="Fit"
                readoutTestId="image-zoom-readout"
              />

              <ViewerToolbarButton
                variant="pill"
                active={zoomMode === 'scale' && zoom === 1}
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
