import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render as renderView, screen, waitFor } from '@testing-library/react';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import { PdfViewerView } from '@/components/viewer/pdf/PdfViewerView';
import { createPdfCanvasPool } from '@/components/viewer/pdf/usePdfDocument';
import type { RegisterEscapeHandler, StoredViewerSource, ExternalDirectViewerSource } from '@/components/viewer/viewerTypes';

vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({
  default: '/assets/pdf.worker.min.mock.mjs',
}));

vi.mock('pdfjs-dist', () => {
  class PasswordExceptionMock extends Error {
    code: number;
    constructor(message: string, code: number) {
      super(message);
      this.name = 'PasswordException';
      this.code = code;
    }
  }

  class RenderingCancelledExceptionMock extends Error {
    constructor(message = 'Rendering cancelled') {
      super(message);
      this.name = 'RenderingCancelledException';
    }
  }

  class TextLayerMock {
    container: HTMLElement;
    constructor(params: { container: HTMLElement; textContentSource: { items: Array<{ str?: string }> } }) {
      this.container = params.container;
      for (const item of params.textContentSource.items) {
        if (typeof item.str === 'string') {
          const span = document.createElement('span');
          span.textContent = item.str;
          this.container.appendChild(span);
        }
      }
    }
    render = vi.fn().mockResolvedValue(undefined);
    cancel = vi.fn();
  }

  return {
    GlobalWorkerOptions: { workerSrc: '' },
    getDocument: vi.fn(),
    TextLayer: TextLayerMock,
    PasswordException: PasswordExceptionMock,
    PasswordResponses: {
      NEED_PASSWORD: 1,
      INCORRECT_PASSWORD: 2,
    },
    RenderingCancelledException: RenderingCancelledExceptionMock,
    AnnotationType: {
      LINK: 2,
    },
  };
});

class MockPasswordException extends Error {
  code: number;
  constructor(message: string, code: number) {
    super(message);
    this.name = 'PasswordException';
    this.code = code;
  }
}

const mockGetDocument = vi.mocked(getDocument);

interface MockPageSpec {
  textItems?: string[];
  annotations?: Array<Record<string, unknown>>;
  width?: number;
  height?: number;
}

function createMockPdfDoc(
  pages: MockPageSpec[],
  options: {
    outline?: Array<Record<string, unknown>>;
    destinations?: Record<string, Array<{ num: number; gen: number }>>;
  } = {}
) {
  const cleanupDoc = vi.fn().mockResolvedValue(undefined);
  const pageObjects = pages.map((spec, idx) => {
    const renderCancel = vi.fn();
    const cleanup = vi.fn();
    const renderPage = vi.fn().mockImplementation(() => ({
      promise: Promise.resolve(),
      cancel: renderCancel,
    }));
    const w = spec.width ?? 600;
    const h = spec.height ?? 800;
    return {
      pageNumber: idx + 1,
      rotate: 0,
      getViewport: vi.fn(({ scale }: { scale: number }) => ({
        scale,
        width: w * scale,
        height: h * scale,
        convertToViewportPoint: (x: number, y: number) => [x * scale, (h - y) * scale],
      })),
      render: renderPage,
      getTextContent: vi.fn().mockResolvedValue({
        items: (spec.textItems ?? [`Page ${idx + 1} content`]).map((str) => ({ str })),
        styles: {},
        lang: null,
      }),
      getAnnotations: vi.fn().mockResolvedValue(spec.annotations ?? []),
      cleanup,
      _renderCancel: renderCancel,
    };
  });

  const doc = {
    numPages: pages.length,
    getPage: vi.fn(async (pageNum: number) => pageObjects[pageNum - 1]),
    getOutline: vi.fn().mockResolvedValue(options.outline ?? []),
    getDestination: vi.fn(async (id: string) => options.destinations?.[id] ?? null),
    getPageIndex: vi.fn(async (ref: { num: number; gen: number }) => ref.num),
    cleanup: cleanupDoc,
    _pages: pageObjects,
  };

  return doc;
}

function createStoredPdfSource(overrides: Partial<StoredViewerSource> = {}): StoredViewerSource {
  const blob = new Blob(['%PDF-1.4 mock'], { type: 'application/pdf' });
  return {
    kind: 'stored',
    fileId: 'pdf-1',
    blob,
    blobUrl: 'blob:mock-pdf',
    fileName: 'algorithms.pdf',
    mimeType: 'application/pdf',
    sizeBytes: blob.size,
    category: 'pdf',
    ...overrides,
  };
}

function createExternalPdfSource(url = 'https://cdn.example.org/notes.pdf'): ExternalDirectViewerSource {
  return {
    kind: 'external-direct',
    url,
    category: 'pdf',
    providerLabel: 'Direct PDF',
  };
}

const noopRegisterEscape: RegisterEscapeHandler = () => () => {};

describe('PdfViewerView & PDF utilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('configures local worker URL and passes enableXfa: false without isEvalSupported', async () => {
    const mockDoc = createMockPdfDoc([{ textItems: ['Hello PDF world'] }]);
    const loadingTaskDestroy = vi.fn().mockResolvedValue(undefined);
    mockGetDocument.mockReturnValue({
      promise: Promise.resolve(mockDoc as never),
      destroy: loadingTaskDestroy,
    } as never);

    const source = createStoredPdfSource({ magicWarning: 'Extension mismatch notice' });
    const { unmount } = renderView(
      <PdfViewerView
        source={source}
        title="Algorithms"
        onDownload={vi.fn()}
        registerEscapeHandler={noopRegisterEscape}
      />
    );

    expect(GlobalWorkerOptions.workerSrc).toBe('/assets/pdf.worker.min.mock.mjs');

    await waitFor(() => {
      expect(screen.getByTestId('pdf-page-1')).toBeInTheDocument();
      expect(mockDoc._pages[0].getAnnotations).toHaveBeenCalled();
    });
    await act(async () => {
      await Promise.resolve();
    });

    const callParams = mockGetDocument.mock.calls[0][0] as Record<string, unknown>;
    expect(callParams.enableXfa).toBe(false);
    expect('isEvalSupported' in callParams).toBe(false);
    expect(callParams.data).toBeInstanceOf(Uint8Array);

    expect(screen.getByText('Extension mismatch notice')).toBeInTheDocument();

    const pageEl = screen.getByTestId('pdf-page-1');
    await waitFor(() => {
      expect(pageEl.style.getPropertyValue('--total-scale-factor')).not.toBe('');
    });

    unmount();
    expect(loadingTaskDestroy).toHaveBeenCalled();
    expect(mockDoc.cleanup).toHaveBeenCalled();
  });

  it('handles PasswordException with inline in-memory prompt and unlocks on valid password', async () => {
    const mockDoc = createMockPdfDoc([{ textItems: ['Secret syllabus'] }]);
    mockGetDocument
      .mockImplementationOnce(() => ({
        promise: Promise.resolve().then(() => {
          throw new MockPasswordException('Need pw', 1);
        }),
        destroy: vi.fn(),
      }) as never)
      .mockImplementationOnce(() => ({
        promise: Promise.resolve().then(() => {
          throw new MockPasswordException('Wrong pw', 2);
        }),
        destroy: vi.fn(),
      }) as never)
      .mockImplementationOnce(() => ({
        promise: Promise.resolve(mockDoc as never),
        destroy: vi.fn(),
      }) as never);

    const onDownload = vi.fn();
    renderView(
      <PdfViewerView
        source={createStoredPdfSource()}
        title="Protected PDF"
        onDownload={onDownload}
        registerEscapeHandler={noopRegisterEscape}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText('PDF password')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('PDF password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Unlock PDF' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Incorrect password/i);
    });

    fireEvent.change(screen.getByLabelText('PDF password'), { target: { value: 'correct' } });
    fireEvent.click(screen.getByRole('button', { name: 'Unlock PDF' }));

    await waitFor(() => {
      expect(screen.getByTestId('pdf-page-1')).toBeInTheDocument();
      expect(mockDoc._pages[0].getAnnotations).toHaveBeenCalled();
    });
    await act(async () => {
      await Promise.resolve();
    });
  });

  it('renders CORS fallback for external-direct PDF fetch failures', async () => {
    mockGetDocument.mockImplementationOnce(() => ({
      promise: Promise.resolve().then(() => {
        throw new TypeError('Failed to fetch');
      }),
      destroy: vi.fn(),
    }) as never);

    const { rerender } = renderView(
      <PdfViewerView
        source={createExternalPdfSource('https://blocked.example.com/file.pdf')}
        title="External PDF"
        registerEscapeHandler={noopRegisterEscape}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('This PDF host restricts in-app preview')).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Open in new tab/i })).toHaveAttribute(
      'href',
      'https://blocked.example.com/file.pdf'
    );

    rerender(
      <PdfViewerView
        source={createExternalPdfSource('https://blocked.example.com/other.pdf')}
        title="External PDF"
        registerEscapeHandler={noopRegisterEscape}
        errorFallback={<div>Custom external fallback</div>}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Custom external fallback')).toBeInTheDocument();
    });
  });

  it('sanitizes PDF link annotations (blocks javascript:/file:, confirms http(s), scrolls internal dest)', async () => {
    const windowOpenSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    const mockDoc = createMockPdfDoc(
      [
        {
          textItems: ['Links page'],
          annotations: [
            {
              id: 'safe-ext',
              subtype: 'Link',
              rect: [10, 700, 110, 720],
              url: 'https://trillis.edu/syllabus',
            },
            {
              id: 'xss-js',
              subtype: 'Link',
              rect: [10, 650, 110, 670],
              url: 'javascript:alert(1)',
            },
            {
              id: 'local-file',
              subtype: 'Link',
              rect: [10, 600, 110, 620],
              url: 'file:///etc/passwd',
            },
            {
              id: 'internal-sec',
              subtype: 'Link',
              rect: [10, 550, 110, 570],
              dest: 'chapter-2',
            },
          ],
        },
        {
          textItems: ['Chapter 2 page'],
        },
      ],
      {
        destinations: {
          'chapter-2': [{ num: 1, gen: 0 }],
        },
      }
    );

    mockGetDocument.mockReturnValue({
      promise: Promise.resolve(mockDoc as never),
      destroy: vi.fn(),
    } as never);

    renderView(
      <PdfViewerView
        source={createStoredPdfSource()}
        title="Links Test"
        registerEscapeHandler={noopRegisterEscape}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText('External link to https://trillis.edu/syllabus')).toBeInTheDocument();
    });

    // Unsafe URLs must not appear in DOM
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(document.querySelector('a[href^="file:"]')).toBeNull();

    // External safe link opens ConfirmDialog
    fireEvent.click(screen.getByLabelText('External link to https://trillis.edu/syllabus'));
    expect(screen.getByText(/Leaving Trillis\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open in new tab' }));
    expect(windowOpenSpy).toHaveBeenCalledWith(
      'https://trillis.edu/syllabus',
      '_blank',
      'noopener,noreferrer'
    );

    // Internal link navigates to page 2
    fireEvent.click(screen.getByRole('button', { name: 'Go to linked section' }));
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Current page, 2 of/i })
      ).toBeInTheDocument();
    });
  });

  it('supports Outline drawer navigation and Escape handler on mobile', async () => {
    const registeredHandlers: Array<() => boolean> = [];
    const registerEscape: RegisterEscapeHandler = (handler) => {
      registeredHandlers.push(handler);
      return () => {
        const idx = registeredHandlers.lastIndexOf(handler);
        if (idx !== -1) registeredHandlers.splice(idx, 1);
      };
    };

    const mockDoc = createMockPdfDoc(
      [{ textItems: ['Intro'] }, { textItems: ['Deep Dive'] }],
      {
        outline: [
          {
            title: 'Chapter 1',
            dest: [{ num: 0, gen: 0 }],
            url: null,
            items: [
              {
                title: 'Section 1.1',
                dest: 'sec-1-1',
                url: null,
                items: [],
              },
            ],
          },
        ],
        destinations: {
          'sec-1-1': [{ num: 1, gen: 0 }],
        },
      }
    );

    mockGetDocument.mockReturnValue({
      promise: Promise.resolve(mockDoc as never),
      destroy: vi.fn(),
    } as never);

    renderView(
      <PdfViewerView
        source={createStoredPdfSource()}
        title="Outline PDF"
        registerEscapeHandler={registerEscape}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('pdf-page-1')).toBeInTheDocument();
      expect(mockDoc._pages[0].getAnnotations).toHaveBeenCalled();
    });
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Toggle outline' }));
    expect(screen.getAllByText('Chapter 1').length).toBeGreaterThan(0);

    // Expand nested section and navigate
    const expandBtns = screen.getAllByRole('button', { name: 'Expand Chapter 1' });
    fireEvent.click(expandBtns[0]);
    const sectionBtns = screen.getAllByText('Section 1.1');
    fireEvent.click(sectionBtns[0]);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Current page, 2 of/i })
      ).toBeInTheDocument();
    });

    // Re-open and test mobile Escape handler consumes Escape
    if (screen.getByRole('button', { name: 'Toggle outline' }).getAttribute('aria-pressed') === 'false') {
      fireEvent.click(screen.getByRole('button', { name: 'Toggle outline' }));
    }
    expect(registeredHandlers.length).toBeGreaterThan(0);
    act(() => {
      const consumed = registeredHandlers[registeredHandlers.length - 1]();
      expect(consumed).toBe(true);
    });
    expect(screen.getByRole('button', { name: 'Toggle outline' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('supports search-in-document, zoom, rotate, and ReadingTintToggle', async () => {
    const mockDoc = createMockPdfDoc([
      { textItems: ['Binary search is fast'] },
      { textItems: ['Graph search algorithms'] },
    ]);

    mockGetDocument.mockReturnValue({
      promise: Promise.resolve(mockDoc as never),
      destroy: vi.fn(),
    } as never);

    renderView(
      <PdfViewerView
        source={createStoredPdfSource()}
        title="Search PDF"
        registerEscapeHandler={noopRegisterEscape}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('pdf-page-1')).toBeInTheDocument();
      expect(mockDoc._pages[0].getAnnotations).toHaveBeenCalled();
    });
    await act(async () => {
      await Promise.resolve();
    });

    // Search
    fireEvent.click(screen.getByRole('button', { name: 'Search in document' }));
    const searchInput = screen.getByLabelText('Search in PDF');
    fireEvent.change(searchInput, { target: { value: 'search' } });

    await waitFor(() => {
      expect(screen.getByTestId('pdf-search-count')).toHaveTextContent('1/2');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next match' }));
    expect(screen.getByTestId('pdf-search-count')).toHaveTextContent('2/2');
    expect(
      screen.getByRole('button', { name: /Current page, 2 of/i })
    ).toBeInTheDocument();

    // Zoom & Rotate
    const initialZoom = screen.getByTestId('pdf-zoom-readout').textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByTestId('pdf-zoom-readout').textContent).not.toBe(initialZoom);

    fireEvent.click(screen.getByRole('button', { name: 'Rotate clockwise' }));
    await waitFor(() => {
      expect(mockDoc._pages[0].getViewport).toHaveBeenCalledWith(
        expect.objectContaining({ rotation: 90 })
      );
    });

    // Reading tint
    fireEvent.click(screen.getByRole('button', { name: 'Cream' }));
    expect(screen.getByTestId('pdf-page-1')).toHaveClass('viewer-tint-cream');

    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(screen.getByTestId('pdf-page-1')).toHaveClass('viewer-tint-dark');
  });

  it('evicts oldest rendered canvases via LRU pool when exceeding capacity (max 7)', () => {
    const pool = createPdfCanvasPool(7);
    const evicted: number[] = [];

    for (let page = 1; page <= 9; page += 1) {
      pool.touch(page, () => {
        evicted.push(page);
      });
    }

    expect(pool.size()).toBe(7);
    expect(evicted).toEqual([1, 2]);

    // Touch page 3 to make it MRU, then add page 10 -> page 4 should be evicted next
    pool.touch(3, () => {
      evicted.push(3);
    });
    pool.touch(10, () => {
      evicted.push(10);
    });
    expect(evicted).toEqual([1, 2, 4]);

    pool.clear();
    expect(pool.size()).toBe(0);
  });

  it('virtualizes pages via IntersectionObserver and releases canvas bitmaps when off-screen', async () => {
    const callbacks = new Map<Element, (entries: IntersectionObserverEntry[]) => void>();
    class MockIntersectionObserver {
      private cb: (entries: IntersectionObserverEntry[]) => void;
      constructor(cb: (entries: IntersectionObserverEntry[]) => void) {
        this.cb = cb;
      }
      observe = vi.fn((el: Element) => {
        callbacks.set(el, this.cb);
      });
      unobserve = vi.fn();
      disconnect = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = '';
      thresholds = [];
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

    try {
      const mockDoc = createMockPdfDoc([
        { textItems: ['Page one'] },
        { textItems: ['Page two'] },
      ]);
      mockGetDocument.mockReturnValue({
        promise: Promise.resolve(mockDoc as never),
        destroy: vi.fn(),
      } as never);

      renderView(
        <PdfViewerView
          source={createStoredPdfSource()}
          title="Virtualized PDF"
          registerEscapeHandler={noopRegisterEscape}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('pdf-page-1')).toBeInTheDocument();
      });

      const page1El = screen.getByTestId('pdf-page-1');
      const cb = callbacks.get(page1El);
      expect(cb).toBeDefined();

      // Enter viewport -> renders canvas and text layer
      act(() => {
        const entry: Partial<IntersectionObserverEntry> = {
          target: page1El,
          isIntersecting: true,
        };
        cb?.([entry as IntersectionObserverEntry]);
      });

      await waitFor(() => {
        expect(page1El).toHaveAttribute('data-rendered', 'true');
        expect(mockDoc._pages[0].render).toHaveBeenCalled();
      });

      // Leave viewport -> zeroes canvas dimensions and cleans up page
      act(() => {
        const entry: Partial<IntersectionObserverEntry> = {
          target: page1El,
          isIntersecting: false,
        };
        cb?.([entry as IntersectionObserverEntry]);
      });

      await waitFor(() => {
        expect(page1El).toHaveAttribute('data-rendered', 'false');
        const canvas = page1El.querySelector('canvas');
        expect(canvas?.width).toBe(0);
        expect(canvas?.height).toBe(0);
        expect(mockDoc._pages[0].cleanup).toHaveBeenCalled();
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('destroys previous loading task when switching sources mid-load', async () => {
    let resolveFirst!: (doc: unknown) => void;
    const firstPromise = new Promise((res) => {
      resolveFirst = res;
    });
    const firstTaskDestroy = vi.fn().mockResolvedValue(undefined);
    const firstDoc = createMockPdfDoc([{ textItems: ['Stale A'] }]);
    const secondDoc = createMockPdfDoc([{ textItems: ['Fresh B'] }]);
    const secondTaskDestroy = vi.fn().mockResolvedValue(undefined);

    mockGetDocument
      .mockReturnValueOnce({
        promise: firstPromise,
        destroy: firstTaskDestroy,
      } as never)
      .mockReturnValueOnce({
        promise: Promise.resolve(secondDoc as never),
        destroy: secondTaskDestroy,
      } as never);

    const { rerender } = renderView(
      <PdfViewerView
        source={createStoredPdfSource({ fileId: 'a', fileName: 'a.pdf' })}
        title="Doc A"
        registerEscapeHandler={noopRegisterEscape}
      />
    );

    await waitFor(() => {
      expect(mockGetDocument).toHaveBeenCalledTimes(1);
    });

    // Switch to Doc B while Doc A is still pending
    rerender(
      <PdfViewerView
        source={createStoredPdfSource({ fileId: 'b', fileName: 'b.pdf' })}
        title="Doc B"
        registerEscapeHandler={noopRegisterEscape}
      />
    );

    await waitFor(() => {
      expect(firstTaskDestroy).toHaveBeenCalled();
      expect(screen.getByTestId('pdf-page-1')).toBeInTheDocument();
    });

    // Late resolution of Doc A must clean up Doc A immediately
    await act(async () => {
      resolveFirst(firstDoc);
      await Promise.resolve();
    });
    expect(firstDoc.cleanup).toHaveBeenCalled();
  });

  it('destroys loadingTask with zero unhandled rejections on mid-load unmount (pending promise & pending getOutline)', async () => {
    const unhandledRejections: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandledRejections.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    try {
      // Case 1: unmount while loadingTask.promise is pending, then loadingTask.promise rejects (like pdf.js destroy abort)
      let rejectPending!: (err: Error) => void;
      const pendingPromise = new Promise((_res, rej) => {
        rejectPending = rej;
      });
      const destroyMock1 = vi.fn().mockResolvedValue(undefined);
      mockGetDocument.mockReturnValueOnce({
        promise: pendingPromise,
        destroy: destroyMock1,
      } as never);

      const view1 = renderView(
        <PdfViewerView
          source={createStoredPdfSource({ fileId: 'pdf-mid-1', fileName: 'mid1.pdf' })}
          title="Mid Unmount 1"
          registerEscapeHandler={noopRegisterEscape}
        />
      );

      await waitFor(() => {
        expect(mockGetDocument).toHaveBeenCalledTimes(1);
      });

      view1.unmount();
      expect(destroyMock1).toHaveBeenCalledTimes(1);

      await act(async () => {
        rejectPending(new Error('Loading aborted on destroy'));
        await Promise.resolve();
      });

      // Case 2: unmount while doc.getOutline() is still pending -> doc.cleanup() & loadingTask.destroy() called
      let resolveOutline!: (outline: unknown[]) => void;
      const docWithSlowOutline = createMockPdfDoc([{ textItems: ['Outline wait'] }]);
      docWithSlowOutline.getOutline.mockImplementationOnce(
        () =>
          new Promise((res) => {
            resolveOutline = res;
          })
      );
      const destroyMock2 = vi.fn().mockResolvedValue(undefined);
      mockGetDocument.mockReturnValueOnce({
        promise: Promise.resolve(docWithSlowOutline as never),
        destroy: destroyMock2,
      } as never);

      const view2 = renderView(
        <PdfViewerView
          source={createStoredPdfSource({ fileId: 'pdf-mid-2', fileName: 'mid2.pdf' })}
          title="Mid Unmount 2"
          registerEscapeHandler={noopRegisterEscape}
        />
      );

      await waitFor(() => {
        expect(docWithSlowOutline.getOutline).toHaveBeenCalledTimes(1);
      });

      view2.unmount();
      await act(async () => {
        resolveOutline([]);
        await Promise.resolve();
      });

      expect(destroyMock2).toHaveBeenCalled();
      expect(docWithSlowOutline.cleanup).toHaveBeenCalled();
      expect(unhandledRejections).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('evicts oldest rendered page canvas in PdfViewerView when > 7 pages are intersecting (zeroes canvas & calls page.cleanup())', async () => {
    const callbacks = new Map<Element, (entries: IntersectionObserverEntry[]) => void>();
    class MockIntersectionObserver {
      private cb: (entries: IntersectionObserverEntry[]) => void;
      constructor(cb: (entries: IntersectionObserverEntry[]) => void) {
        this.cb = cb;
      }
      observe = vi.fn((el: Element) => {
        callbacks.set(el, this.cb);
      });
      unobserve = vi.fn();
      disconnect = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = '';
      thresholds = [];
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

    const createMockIntersectionEntry = (
      target: Element,
      isIntersecting: boolean
    ): IntersectionObserverEntry => ({
      target,
      isIntersecting,
      intersectionRatio: isIntersecting ? 1 : 0,
      boundingClientRect: target.getBoundingClientRect(),
      intersectionRect: target.getBoundingClientRect(),
      rootBounds: null,
      time: 0,
    });

    try {
      const mockDoc = createMockPdfDoc(
        Array.from({ length: 9 }, (_, i) => ({ textItems: [`Page ${i + 1}`] }))
      );
      mockGetDocument.mockReturnValue({
        promise: Promise.resolve(mockDoc as never),
        destroy: vi.fn().mockResolvedValue(undefined),
      } as never);

      renderView(
        <PdfViewerView
          source={createStoredPdfSource()}
          title="Nine Page PDF"
          registerEscapeHandler={noopRegisterEscape}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('pdf-page-9')).toBeInTheDocument();
      });

      // Navigate currentPage to 8 so page 1 is eligible for LRU eviction when 8 pages become active
      fireEvent.click(screen.getByRole('button', { name: /Current page, 1 of/i }));
      const pageInput = screen.getByLabelText('Current page');
      fireEvent.change(pageInput, { target: { value: '8' } });
      fireEvent.submit(pageInput.closest('form') as HTMLFormElement);

      // Activate pages 1..7 first
      for (let p = 1; p <= 7; p += 1) {
        const pageEl = screen.getByTestId(`pdf-page-${p}`);
        act(() => {
          callbacks.get(pageEl)?.([createMockIntersectionEntry(pageEl, true)]);
        });
      }

      await waitFor(() => {
        expect(screen.getByTestId('pdf-page-1')).toHaveAttribute('data-rendered', 'true');
        expect(screen.getByTestId('pdf-page-7')).toHaveAttribute('data-rendered', 'true');
      });

      // Page 1 should have non-zero backing canvas before eviction
      const page1Canvas = screen.getByTestId('pdf-page-1').querySelector('canvas');
      expect(page1Canvas?.width).toBeGreaterThan(0);
      expect(page1Canvas?.height).toBeGreaterThan(0);

      // Activate pages 8 and 9 -> exceeds 7-page LRU pool, evicting pages 1 and 2
      for (const p of [8, 9]) {
        const pageEl = screen.getByTestId(`pdf-page-${p}`);
        act(() => {
          callbacks.get(pageEl)?.([createMockIntersectionEntry(pageEl, true)]);
        });
      }

      await waitFor(() => {
        expect(screen.getByTestId('pdf-page-8')).toHaveAttribute('data-rendered', 'true');
        expect(screen.getByTestId('pdf-page-9')).toHaveAttribute('data-rendered', 'true');
        expect(screen.getByTestId('pdf-page-1')).toHaveAttribute('data-rendered', 'false');
        expect(screen.getByTestId('pdf-page-2')).toHaveAttribute('data-rendered', 'false');
      });

      const evictedCanvas1 = screen.getByTestId('pdf-page-1').querySelector('canvas');
      const evictedCanvas2 = screen.getByTestId('pdf-page-2').querySelector('canvas');
      expect(evictedCanvas1?.width).toBe(0);
      expect(evictedCanvas1?.height).toBe(0);
      expect(evictedCanvas2?.width).toBe(0);
      expect(evictedCanvas2?.height).toBe(0);
      expect(mockDoc._pages[0].cleanup).toHaveBeenCalled();
      expect(mockDoc._pages[1].cleanup).toHaveBeenCalled();

      const renderedCount = Array.from({ length: 9 }, (_, i) =>
        screen.getByTestId(`pdf-page-${i + 1}`).getAttribute('data-rendered')
      ).filter((v) => v === 'true').length;
      expect(renderedCount).toBe(7);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('blocks unsafeUrl annotations and javascript:/file: outline items without opening ConfirmDialog or window.open', async () => {
    const windowOpenSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const mockDoc = createMockPdfDoc(
      [
        {
          textItems: ['Probe page'],
          annotations: [
            {
              id: 'unsafe-js',
              subtype: 'Link',
              rect: [10, 700, 110, 720],
              unsafeUrl: 'javascript:alert(1)',
            },
            {
              id: 'unsafe-file',
              subtype: 'Link',
              rect: [10, 650, 110, 670],
              unsafeUrl: 'file:///etc/passwd',
            },
          ],
        },
      ],
      {
        outline: [
          { title: 'Evil JS Bookmark', dest: null, url: 'javascript:alert(1)', items: [] },
          { title: 'Evil File Bookmark', dest: null, url: 'file:///etc/passwd', items: [] },
        ],
      }
    );

    mockGetDocument.mockReturnValue({
      promise: Promise.resolve(mockDoc as never),
      destroy: vi.fn(),
    } as never);

    renderView(
      <PdfViewerView
        source={createStoredPdfSource()}
        title="Unsafe URLs PDF"
        registerEscapeHandler={noopRegisterEscape}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('pdf-page-1')).toBeInTheDocument();
      expect(mockDoc._pages[0].getAnnotations).toHaveBeenCalled();
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(document.querySelector('a[href^="javascript:"]')).toBeNull();
    expect(document.querySelector('a[href^="file:"]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Toggle outline' }));
    fireEvent.click(screen.getAllByText('Evil JS Bookmark')[0]);
    fireEvent.click(screen.getAllByText('Evil File Bookmark')[0]);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(windowOpenSpy).not.toHaveBeenCalled();
    windowOpenSpy.mockRestore();
  });

  it('supports clickable % zoom reset to 100%, arrow-key scroll + page stepping, and debounced Fit recalculation on resize', async () => {
    const resizeCallbacks: Array<() => void> = [];
    class MockResizeObserver {
      constructor(cb: () => void) {
        resizeCallbacks.push(cb);
      }
      observe = vi.fn();
      disconnect = vi.fn();
      unobserve = vi.fn();
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    try {
      const mockDoc = createMockPdfDoc([
        { textItems: ['Page 1'], width: 600, height: 800 },
        { textItems: ['Page 2'], width: 600, height: 800 },
      ]);
      mockGetDocument.mockReturnValue({
        promise: Promise.resolve(mockDoc as never),
        destroy: vi.fn(),
      } as never);

      renderView(
        <PdfViewerView
          source={createStoredPdfSource()}
          title="Keyboard & Fit PDF"
          registerEscapeHandler={noopRegisterEscape}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('pdf-page-1')).toBeInTheDocument();
      });

      const scrollContainer = screen.getByTestId('pdf-scroll-container');
      Object.defineProperty(scrollContainer, 'clientHeight', { configurable: true, value: 400 });
      Object.defineProperty(scrollContainer, 'scrollHeight', { configurable: true, value: 1600 });
      const scrollBySpy = vi.fn();
      scrollContainer.scrollBy = scrollBySpy;

      // ArrowDown / ArrowUp scroll vertically
      fireEvent.keyDown(window, { key: 'ArrowDown' });
      expect(scrollBySpy).toHaveBeenCalledWith(expect.objectContaining({ top: 64 }));
      fireEvent.keyDown(window, { key: 'ArrowUp' });
      expect(scrollBySpy).toHaveBeenCalledWith(expect.objectContaining({ top: -64 }));

      // ArrowRight / ArrowLeft step pages
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(
        screen.getByRole('button', { name: /Current page, 2 of/i })
      ).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      expect(
        screen.getByRole('button', { name: /Current page, 1 of/i })
      ).toBeInTheDocument();

      // Zoom in then click % readout to reset to 100%
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
      expect(screen.getByTestId('pdf-zoom-readout')).not.toHaveTextContent('100%');
      fireEvent.click(screen.getByRole('button', { name: 'Reset zoom to 100%' }));
      expect(screen.getByTestId('pdf-zoom-readout')).toHaveTextContent('100%');

      // Debounced Fit recalculation on ResizeObserver (Fit starts on Fit Page, second click enters Fit Width)
      vi.useFakeTimers();
      fireEvent.click(screen.getByRole('button', { name: 'Fit Page' }));
      fireEvent.click(screen.getByRole('button', { name: 'Fit Page (click for Fit Width)' }));
      Object.defineProperty(scrollContainer, 'clientWidth', { configurable: true, value: 432 });
      act(() => {
        for (const cb of resizeCallbacks) cb();
      });
      // Not committed mid-animation before 120ms debounce
      expect(screen.getByTestId('pdf-zoom-readout')).toHaveTextContent('131%');
      act(() => {
        vi.advanceTimersByTime(140);
      });
      // Viewport = 432 - 32 = 400, (400 - 16) / 600 = 0.64 -> 64%
      expect(screen.getByTestId('pdf-zoom-readout')).toHaveTextContent('64%');
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });
});
