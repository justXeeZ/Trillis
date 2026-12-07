import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  AnnotationType,
  RenderingCancelledException,
  TextLayer,
  type PDFDocumentProxy,
  type PDFPageProxy,
  type PageViewport,
  type RenderTask,
} from 'pdfjs-dist';
import type { ReadingTint } from '@/components/viewer/viewerTypes';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import { resolvePdfDestinationToPage, type PdfCanvasPool } from './usePdfDocument';
import './pdfTextLayer.css';

interface ResolvedLinkOverlay {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  safeUrl: string | null;
  dest: string | Array<unknown> | null;
}

export interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotation: number;
  defaultPageSize: { width: number; height: number };
  currentPage: number;
  tint: ReadingTint;
  canvasPool: PdfCanvasPool;
  scrollRoot: HTMLDivElement | null;
  searchQuery: string;
  activeMatchOnPageIndex: number | null;
  onExternalLinkClick: (url: string) => void;
  onInternalLinkClick: (pageNumber: number) => void;
  registerPageElement: (pageNumber: number, el: HTMLDivElement | null) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRectTuple(value: unknown): value is [number, number, number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 4 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number' &&
    typeof value[2] === 'number' &&
    typeof value[3] === 'number'
  );
}

function extractLinkOverlay(
  raw: unknown,
  viewport: PageViewport,
  index: number
): ResolvedLinkOverlay | null {
  if (!isRecord(raw)) return null;
  const subtype = raw.subtype;
  const annotationType = raw.annotationType;
  if (subtype !== 'Link' && annotationType !== AnnotationType.LINK) {
    return null;
  }
  if (!isRectTuple(raw.rect)) return null;

  const p1 = viewport.convertToViewportPoint(raw.rect[0], raw.rect[1]);
  const p2 = viewport.convertToViewportPoint(raw.rect[2], raw.rect[3]);
  const x1 = typeof p1[0] === 'number' ? p1[0] : 0;
  const y1 = typeof p1[1] === 'number' ? p1[1] : 0;
  const x2 = typeof p2[0] === 'number' ? p2[0] : 0;
  const y2 = typeof p2[1] === 'number' ? p2[1] : 0;

  const left = Math.min(x1, x2);
  const top = Math.min(y1, y2);
  const width = Math.max(0, Math.abs(x2 - x1));
  const height = Math.max(0, Math.abs(y2 - y1));

  if (width <= 0 || height <= 0) return null;

  const rawId = typeof raw.id === 'string' ? raw.id : `link-${index}`;
  const rawUrl = typeof raw.url === 'string' ? raw.url : undefined;
  const rawUnsafeUrl = typeof raw.unsafeUrl === 'string' ? raw.unsafeUrl : undefined;

  if (rawUrl !== undefined && rawUrl.trim().length > 0) {
    const safeUrl = normalizeSafeHttpUrl(rawUrl);
    if (!safeUrl) return null;
    return { id: rawId, left, top, width, height, safeUrl, dest: null };
  }

  if (rawUnsafeUrl !== undefined && rawUnsafeUrl.trim().length > 0 && !raw.dest) {
    const safeUrl = normalizeSafeHttpUrl(rawUnsafeUrl);
    if (!safeUrl) return null;
    return { id: rawId, left, top, width, height, safeUrl, dest: null };
  }

  if (typeof raw.dest === 'string' || Array.isArray(raw.dest)) {
    return { id: rawId, left, top, width, height, safeUrl: null, dest: raw.dest };
  }

  return null;
}

function unwrapSearchMarks(container: HTMLElement): void {
  const marks = container.querySelectorAll('mark.pdf-search-match');
  for (const mark of marks) {
    const parent = mark.parentNode;
    if (!parent) continue;
    parent.replaceChild(document.createTextNode(mark.textContent ?? ''), mark);
    parent.normalize();
  }
}

function highlightTextLayerMatches(
  container: HTMLElement,
  query: string,
  activeMatchIndex: number | null
): void {
  unwrapSearchMarks(container);
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return;

  const spans = container.querySelectorAll('span');
  let matchCounter = 0;
  let activeMark: HTMLElement | null = null;

  for (const span of spans) {
    if (span.childElementCount > 0) continue;
    const text = span.textContent ?? '';
    if (!text) continue;

    const lowerText = text.toLowerCase();
    let idx = lowerText.indexOf(trimmed);
    if (idx === -1) continue;

    const fragment = document.createDocumentFragment();
    let cursor = 0;

    while (idx !== -1) {
      if (idx > cursor) {
        fragment.appendChild(document.createTextNode(text.slice(cursor, idx)));
      }
      const mark = document.createElement('mark');
      const isCurrent = activeMatchIndex !== null && matchCounter === activeMatchIndex;
      mark.className = isCurrent
        ? 'pdf-search-match pdf-search-match-active'
        : 'pdf-search-match';
      mark.textContent = text.slice(idx, idx + trimmed.length);
      if (isCurrent) {
        activeMark = mark;
      }
      fragment.appendChild(mark);
      matchCounter += 1;
      cursor = idx + trimmed.length;
      idx = lowerText.indexOf(trimmed, cursor);
    }

    if (cursor < text.length) {
      fragment.appendChild(document.createTextNode(text.slice(cursor)));
    }

    span.replaceChildren(fragment);
  }

  if (activeMark && typeof activeMark.scrollIntoView === 'function') {
    activeMark.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function isCancelledRenderError(err: unknown): boolean {
  if (err instanceof RenderingCancelledException) return true;
  return (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    err.name === 'RenderingCancelledException'
  );
}

export function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  scale,
  rotation,
  defaultPageSize,
  currentPage,
  tint,
  canvasPool,
  scrollRoot,
  searchQuery,
  activeMatchOnPageIndex,
  onExternalLinkClick,
  onInternalLinkClick,
  registerPageElement,
}: PdfPageCanvasProps) {
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);

  const hasIntersectionObserver = typeof IntersectionObserver !== 'undefined';
  const [observedVisible, setObservedVisible] = useState<boolean>(
    () => !hasIntersectionObserver && Math.abs(pageNumber - currentPage) <= 3
  );
  const [isEvicted, setIsEvicted] = useState(false);

  const isRotatedQuarterTurn = rotation === 90 || rotation === 270;
  const fallbackWidth = Math.max(
    1,
    Math.floor((isRotatedQuarterTurn ? defaultPageSize.height : defaultPageSize.width) * scale)
  );
  const fallbackHeight = Math.max(
    1,
    Math.floor((isRotatedQuarterTurn ? defaultPageSize.width : defaultPageSize.height) * scale)
  );

  const [measuredSize, setMeasuredSize] = useState<{ width: number; height: number } | null>(null);
  const [viewportScale, setViewportScale] = useState(scale);
  const [linkOverlays, setLinkOverlays] = useState<ResolvedLinkOverlay[]>([]);
  const [textLayerVersion, setTextLayerVersion] = useState(0);

  const handleContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      setContainerEl(node);
      registerPageElement(pageNumber, node);
    },
    [pageNumber, registerPageElement]
  );

  useEffect(() => {
    if (!hasIntersectionObserver) return;
    if (!containerEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === containerEl) {
            setObservedVisible(entry.isIntersecting);
            if (entry.isIntersecting) {
              setIsEvicted(false);
            }
          }
        }
      },
      {
        root: scrollRoot,
        rootMargin: '300px 0px',
        threshold: 0,
      }
    );

    observer.observe(containerEl);
    return () => {
      observer.disconnect();
    };
  }, [hasIntersectionObserver, containerEl, scrollRoot]);

  // Ensure the active page is never stuck evicted when navigating via toolbar/outline/search
  useEffect(() => {
    if (pageNumber === currentPage && isEvicted) {
      setIsEvicted(false);
    }
  }, [pageNumber, currentPage, isEvicted]);

  const isVisible = hasIntersectionObserver
    ? observedVisible
    : Math.abs(pageNumber - currentPage) <= 3;

  const shouldRender = isVisible && !isEvicted;

  useEffect(() => {
    const canvas = canvasRef.current;
    const textLayerEl = textLayerRef.current;
    if (!shouldRender || !canvas || !textLayerEl) {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (textLayerEl) {
        textLayerEl.replaceChildren();
      }
      setLinkOverlays([]);
      canvasPool.release(pageNumber);
      return;
    }

    let cancelled = false;
    let activePage: PDFPageProxy | null = null;
    let renderTask: RenderTask | null = null;
    let textLayer: TextLayer | null = null;

    const teardown = () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore cancellation failures
        }
        renderTask = null;
      }
      if (textLayer) {
        try {
          textLayer.cancel();
        } catch {
          // ignore cancellation failures
        }
        textLayer = null;
      }
      if (activePage) {
        try {
          activePage.cleanup();
        } catch {
          // ignore cleanup failures
        }
        activePage = null;
      }
      canvas.width = 0;
      canvas.height = 0;
      textLayerEl.replaceChildren();
    };

    canvasPool.touch(pageNumber, () => {
      teardown();
      setLinkOverlays([]);
      setIsEvicted(true);
    });

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) {
          page.cleanup();
          return;
        }
        activePage = page;

        const effectiveRotation = (((page.rotate || 0) + rotation) % 360 + 360) % 360;
        const viewport = page.getViewport({ scale, rotation: effectiveRotation });
        const cssWidth = Math.max(1, Math.floor(viewport.width));
        const cssHeight = Math.max(1, Math.floor(viewport.height));

        setMeasuredSize({ width: cssWidth, height: cssHeight });
        setViewportScale(viewport.scale);

        const dpr =
          typeof window !== 'undefined' ? Math.min(Math.max(window.devicePixelRatio || 1, 1), 3) : 1;
        canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
        canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;

        const ctx = canvas.getContext('2d') ?? undefined;
        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        });

        try {
          await renderTask.promise;
        } catch (err) {
          if (!isCancelledRenderError(err)) {
            // Non-fatal in headless/jsdom environments where 2D canvas context is unavailable
          }
        }
        if (cancelled) return;

        // Render selectable text layer
        textLayerEl.replaceChildren();
        const textContent = await page.getTextContent();
        if (cancelled) return;

        textLayer = new TextLayer({
          textContentSource: textContent,
          container: textLayerEl,
          viewport,
        });
        await textLayer.render().catch(() => undefined);
        if (cancelled) return;
        setTextLayerVersion((v) => v + 1);

        // Extract and sanitize clickable link annotations
        const annotations = await page.getAnnotations({ intent: 'display' }).catch(() => []);
        if (cancelled) return;

        const links: ResolvedLinkOverlay[] = [];
        for (let i = 0; i < annotations.length; i += 1) {
          const overlay = extractLinkOverlay(annotations[i], viewport, i);
          if (overlay) {
            links.push(overlay);
          }
        }
        setLinkOverlays(links);
      } catch {
        // Page render errors are non-fatal so remaining pages stay functional
      }
    };

    void renderPage();

    return () => {
      teardown();
      canvasPool.release(pageNumber);
    };
  }, [shouldRender, pdfDoc, pageNumber, scale, rotation, canvasPool]);

  // Apply search highlights separately so search typing does not trigger full canvas re-renders
  useEffect(() => {
    const textLayerEl = textLayerRef.current;
    if (!textLayerEl) return;
    highlightTextLayerMatches(textLayerEl, searchQuery, activeMatchOnPageIndex);
  }, [textLayerVersion, searchQuery, activeMatchOnPageIndex]);

  const pageWidth = measuredSize ? measuredSize.width : fallbackWidth;
  const pageHeight = measuredSize ? measuredSize.height : fallbackHeight;

  const tintClass =
    tint === 'cream' ? 'viewer-tint-cream' : tint === 'dark' ? 'viewer-tint-dark' : '';

  const containerStyle = {
    width: `${pageWidth}px`,
    height: `${pageHeight}px`,
    '--total-scale-factor': String(viewportScale),
  } as CSSProperties;

  return (
    <div
      ref={handleContainerRef}
      data-testid={`pdf-page-${pageNumber}`}
      data-page-number={pageNumber}
      data-rendered={shouldRender ? 'true' : 'false'}
      style={containerStyle}
      className={`pdf-page-container relative mx-auto shrink-0 overflow-hidden rounded-sm bg-white shadow-md ring-1 ring-[var(--border-subtle)] ${tintClass}`.trim()}
    >
      <canvas
        ref={canvasRef}
        aria-label={`PDF page ${pageNumber}`}
        className="block h-full w-full"
      />
      <div ref={textLayerRef} className="textLayer" />

      {linkOverlays.length > 0 && (
        <div className="pdf-annotation-layer" aria-label={`Page ${pageNumber} links`}>
          {linkOverlays.map((link) => {
            const boxStyle: CSSProperties = {
              left: `${link.left}px`,
              top: `${link.top}px`,
              width: `${link.width}px`,
              height: `${link.height}px`,
            };

            if (link.safeUrl) {
              const targetUrl = link.safeUrl;
              return (
                <a
                  key={link.id}
                  href={targetUrl}
                  style={boxStyle}
                  aria-label={`External link to ${targetUrl}`}
                  title={targetUrl}
                  onClick={(e) => {
                    e.preventDefault();
                    onExternalLinkClick(targetUrl);
                  }}
                  className="absolute block rounded-xs transition-colors hover:bg-[var(--accent-purple)]/15 focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]"
                />
              );
            }

            return (
              <button
                key={link.id}
                type="button"
                style={boxStyle}
                aria-label="Go to linked section"
                onClick={() => {
                  void resolvePdfDestinationToPage(pdfDoc, link.dest).then((targetPage) => {
                    if (targetPage !== null) {
                      onInternalLinkClick(targetPage);
                    }
                  });
                }}
                className="absolute block cursor-pointer rounded-xs transition-colors hover:bg-[var(--accent-purple)]/15 focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]"
              />
            );
          })}
        </div>
      )}

      {!shouldRender && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[var(--text-muted)]">
          Page {pageNumber}
        </div>
      )}
    </div>
  );
}
