import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as zipJs from '@zip.js/zip.js';
import * as pptxParser from '@/components/viewer/slides/pptxParser';
import type { PptxDeck } from '@/components/viewer/slides/pptxTypes';
import { SlideDeckViewerView } from '@/components/viewer/slides/SlideDeckViewerView';
import type { StoredViewerSource } from '@/components/viewer/viewerTypes';

const ONE_BY_ONE_PNG = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6,
  0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0, 0, 5, 0, 1,
  13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

async function buildDeckBlob(deckLabel = 'Deck A'): Promise<Blob> {
  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });
  const blobWriter = new zip.BlobWriter(
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  );
  const writer = new zip.ZipWriter(blobWriter);

  await writer.add(
    'ppt/presentation.xml',
    new zip.TextReader(
      `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
        <p:sldIdLst><p:sldId id="256" r:id="rId1"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst>
        <p:sldSz cx="12192000" cy="6858000"/>
      </p:presentation>`
    )
  );
  await writer.add(
    'ppt/_rels/presentation.xml.rels',
    new zip.TextReader(
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
        <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/>
      </Relationships>`
    )
  );
  await writer.add(
    'ppt/slides/slide1.xml',
    new zip.TextReader(
      `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <p:cSld><p:spTree>
          <p:sp><p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
            <p:spPr><a:xfrm><a:off x="914400" y="914400"/><a:ext cx="6400800" cy="1371600"/></a:xfrm></p:spPr>
            <p:txBody><a:bodyPr/><a:p><a:r><a:t>${deckLabel} Slide One</a:t></a:r></a:p></p:txBody>
          </p:sp>
          <p:pic><p:nvPicPr><p:cNvPr id="3" name="Img"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
            <p:blipFill><a:blip r:embed="rId2"/></p:blipFill>
            <p:spPr><a:xfrm><a:off x="914400" y="2743200"/><a:ext cx="1828800" cy="1828800"/></a:xfrm></p:spPr>
          </p:pic>
        </p:spTree></p:cSld>
      </p:sld>`
    )
  );
  await writer.add(
    'ppt/slides/_rels/slide1.xml.rels',
    new zip.TextReader(
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide1.xml"/>
        <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/img.png"/>
      </Relationships>`
    )
  );
  await writer.add(
    'ppt/notesSlides/notesSlide1.xml',
    new zip.TextReader(
      `<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
        <p:cSld><p:spTree><p:sp>
          <p:nvSpPr><p:cNvPr id="2" name="Notes"/><p:cNvSpPr/><p:nvPr><p:ph type="body"/></p:nvPr></p:nvSpPr>
          <p:txBody><a:bodyPr/><a:p><a:r><a:t>Speaker note for ${deckLabel}</a:t></a:r></a:p></p:txBody>
        </p:sp></p:spTree></p:cSld>
      </p:notes>`
    )
  );
  await writer.add(
    'ppt/slides/slide2.xml',
    new zip.TextReader(
      `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
        <p:cSld><p:spTree>
          <p:sp><p:nvSpPr><p:cNvPr id="2" name="Title2"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
            <p:spPr><a:xfrm><a:off x="914400" y="914400"/><a:ext cx="6400800" cy="1371600"/></a:xfrm></p:spPr>
            <p:txBody><a:bodyPr/><a:p><a:r><a:t>${deckLabel} Slide Two</a:t></a:r></a:p></p:txBody>
          </p:sp>
        </p:spTree></p:cSld>
      </p:sld>`
    )
  );
  await writer.add('ppt/media/img.png', new zip.Uint8ArrayReader(ONE_BY_ONE_PNG));
  await writer.close();
  return blobWriter.getData();
}

function makeSource(blob: Blob, fileId = 'pptx-1'): StoredViewerSource {
  return {
    kind: 'stored',
    fileId,
    blob,
    blobUrl: `blob:${fileId}`,
    fileName: `${fileId}.pptx`,
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    sizeBytes: blob.size,
    category: 'pptx',
  };
}

describe('SlideDeckViewerView', () => {
  it('supports keyboard/pill navigation, speaker notes (N), thumbnails (G), fullscreen (F), Escape layering, and Blob URL cleanup', async () => {
    const createdUrls: string[] = [];
    const revokedUrls: string[] = [];
    let counter = 0;

    const createSpy = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      counter += 1;
      const url = `blob:pptx-img-${counter}`;
      createdUrls.push(url);
      return url;
    });
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url: string) => {
      revokedUrls.push(url);
    });

    const escapeStack: Array<() => boolean> = [];
    const registerEscapeHandler = (handler: () => boolean) => {
      escapeStack.push(handler);
      return () => {
        const idx = escapeStack.indexOf(handler);
        if (idx >= 0) escapeStack.splice(idx, 1);
      };
    };

    const blobA = await buildDeckBlob('Deck A');
    const blobB = await buildDeckBlob('Deck B');

    const { rerender, unmount } = render(
      <SlideDeckViewerView
        source={makeSource(blobA, 'deck-a')}
        title="Lecture 4"
        onDownload={vi.fn()}
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    await waitFor(() => {
      expect(within(screen.getByTestId('pptx-slide-viewport')).getByText('Deck A Slide One')).toBeInTheDocument();
    });
    expect(screen.getByTestId('pptx-slide-counter')).toHaveTextContent('1 / 2');
    expect(createdUrls.length).toBe(1);

    // Keyboard ArrowRight / ArrowLeft / Space navigation
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(within(screen.getByTestId('pptx-slide-viewport')).getByText('Deck A Slide Two')).toBeInTheDocument();
    expect(screen.getByTestId('pptx-slide-counter')).toHaveTextContent('2 / 2');

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(within(screen.getByTestId('pptx-slide-viewport')).getByText('Deck A Slide One')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: ' ' });
    expect(within(screen.getByTestId('pptx-slide-viewport')).getByText('Deck A Slide Two')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(within(screen.getByTestId('pptx-slide-viewport')).getByText('Deck A Slide One')).toBeInTheDocument();

    // Speaker Notes (N) + Escape closes Notes
    fireEvent.keyDown(window, { key: 'n' });
    expect(screen.getByRole('complementary', { name: 'Speaker Notes' })).toBeInTheDocument();
    expect(screen.getAllByText('Speaker note for Deck A').length).toBeGreaterThanOrEqual(1);

    let consumedNotes = false;
    act(() => {
      consumedNotes = escapeStack[escapeStack.length - 1]();
    });
    expect(consumedNotes).toBe(true);
    await waitFor(() => {
      expect(screen.queryByRole('complementary', { name: 'Speaker Notes' })).not.toBeInTheDocument();
    });

    // Thumbnail strip (G) + click thumbnail + Escape closes strip
    fireEvent.keyDown(window, { key: 'g' });
    const thumbRegion = screen.getByRole('region', { name: 'Slide thumbnails' });
    expect(thumbRegion).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Go to slide 2/i }));
    expect(screen.getByTestId('pptx-slide-counter')).toHaveTextContent('2 / 2');

    let consumedThumbs = false;
    act(() => {
      consumedThumbs = escapeStack[escapeStack.length - 1]();
    });
    expect(consumedThumbs).toBe(true);
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Slide thumbnails' })).not.toBeInTheDocument();
    });

    // 4-corner fullscreen (F) + Escape exits fullscreen
    fireEvent.keyDown(window, { key: 'f' });
    expect(screen.getByTestId('pptx-stage')).toHaveAttribute('data-fullscreen', 'true');
    let consumedFs = false;
    act(() => {
      consumedFs = escapeStack[escapeStack.length - 1]();
    });
    expect(consumedFs).toBe(true);
    await waitFor(() => {
      expect(screen.getByTestId('pptx-stage')).toHaveAttribute('data-fullscreen', 'false');
    });

    // Switching deck revokes prior Blob URLs
    const priorUrls = [...createdUrls];
    rerender(
      <SlideDeckViewerView
        source={makeSource(blobB, 'deck-b')}
        title="Lecture 5"
        onDownload={vi.fn()}
        registerEscapeHandler={registerEscapeHandler}
      />
    );
    await waitFor(() => {
      expect(within(screen.getByTestId('pptx-slide-viewport')).getByText('Deck B Slide One')).toBeInTheDocument();
    });
    for (const u of priorUrls) {
      expect(revokedUrls).toContain(u);
    }

    // Unmount revokes remaining Blob URLs
    unmount();
    for (const u of createdUrls) {
      expect(revokedUrls).toContain(u);
    }

    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  it('closes ZipReader, revokes any created Blob URLs, and avoids unhandled rejections on mid-load unmount and rapid switch', async () => {
    const createdUrls: string[] = [];
    const revokedUrls: string[] = [];
    let counter = 0;

    const createSpy = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      counter += 1;
      const url = `blob:pptx-mid-${counter}`;
      createdUrls.push(url);
      return url;
    });
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url: string) => {
      revokedUrls.push(url);
    });
    const closeSpy = vi.spyOn(zipJs.ZipReader.prototype, 'close');

    const unhandledRejections: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandledRejections.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    try {
      const blobA = await buildDeckBlob('MidDeckA');
      const blobB = await buildDeckBlob('MidDeckB');

      // 1. Real parsePptxArchive aborted mid-flight after media Blob URL creation closes ZipReader and revokes Blob URLs
      const abortController = new AbortController();
      const origCreate = createSpy.getMockImplementation();
      createSpy.mockImplementationOnce((obj: Blob | MediaSource) => {
        const url = origCreate ? origCreate(obj) : 'blob:pptx-mid-abort';
        abortController.abort();
        return url;
      });
      await expect(
        pptxParser.parsePptxArchive(blobA, { signal: abortController.signal })
      ).rejects.toThrow(/cancelled/i);
      expect(closeSpy).toHaveBeenCalled();
      expect(revokedUrls).toEqual(createdUrls);

      // 2. Unmount SlideDeckViewerView mid-load while parsePptxArchive is pending
      let resolvePending!: (deck: PptxDeck) => void;
      const parseSpy = vi.spyOn(pptxParser, 'parsePptxArchive').mockImplementationOnce(
        () =>
          new Promise<PptxDeck>((res) => {
            resolvePending = res;
          })
      );

      const { unmount } = render(
        <SlideDeckViewerView
          source={makeSource(blobA, 'mid-pptx-a')}
          title="Mid PPTX A"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );
      expect(screen.getByRole('status')).toBeInTheDocument();
      unmount();

      const lateUrl = 'blob:pptx-late-unmount';
      await act(async () => {
        resolvePending({
          virtualWidth: 960,
          virtualHeight: 540,
          aspectRatio: 16 / 9,
          slides: [
            {
              index: 0,
              title: 'Late Slide',
              background: { kind: 'solid', color: '#ffffff' },
              elements: [],
              notes: [],
            },
          ],
          blobUrls: [lateUrl],
        });
        await Promise.resolve();
      });
      expect(revokedUrls).toContain(lateUrl);

      // 3. Rapid switch mid-load from Deck A (pending, later rejects) to Deck B (real parse)
      let rejectStale!: (err: Error) => void;
      parseSpy.mockImplementationOnce(
        () =>
          new Promise<PptxDeck>((_res, rej) => {
            rejectStale = rej;
          })
      );

      const view = render(
        <SlideDeckViewerView
          source={makeSource(blobA, 'switch-pptx-a')}
          title="Switch PPTX A"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );
      view.rerender(
        <SlideDeckViewerView
          source={makeSource(blobB, 'switch-pptx-b')}
          title="Switch PPTX B"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );

      await act(async () => {
        rejectStale(new Error('Stale PPTX error'));
        await Promise.resolve();
      });

      await waitFor(() => {
        expect(within(screen.getByTestId('pptx-slide-viewport')).getByText('MidDeckB Slide One')).toBeInTheDocument();
      });

      view.unmount();
      expect(unhandledRejections).toEqual([]);
      expect(revokeSpy).toHaveBeenCalled();
      expect(new Set(revokedUrls).size).toBe(new Set([...createdUrls, lateUrl]).size);
    } finally {
      process.off('unhandledRejection', onUnhandled);
      vi.restoreAllMocks();
    }
  });

  it('recalculates Fit on inner viewport resize, shows clickable % readout, anchors fullscreen pill with all controls, animates Thumbnails inert state, and scrolls zoomed slides with Up/Down arrows', async () => {
    const observedElements: Element[] = [];
    const resizeCallbacks: Array<() => void> = [];
    class MockResizeObserver {
      constructor(cb: () => void) {
        resizeCallbacks.push(cb);
      }
      observe = vi.fn((el: Element) => {
        observedElements.push(el);
      });
      disconnect = vi.fn();
      unobserve = vi.fn();
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    try {
      const blob = await buildDeckBlob('ZoomDeck');
      render(
        <SlideDeckViewerView
          source={makeSource(blob, 'zoom-deck')}
          title="Zoom Lecture"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );

      await waitFor(() => {
        expect(within(screen.getByTestId('pptx-slide-viewport')).getByText('ZoomDeck Slide One')).toBeInTheDocument();
      });

      const slideViewport = screen.getByTestId('pptx-slide-viewport');
      const outerStage = screen.getByTestId('pptx-stage');
      expect(observedElements).toContain(slideViewport);
      expect(observedElements).not.toContain(outerStage);
      expect(slideViewport.className).toContain('overflow-hidden');

      // Default zoom readout displays actual percentage (not "Fit")
      const zoomReadout = screen.getByTestId('pptx-zoom-readout');
      expect(zoomReadout.textContent).toMatch(/^\d+%$/);

      // Resize inner viewport (simulating Notes pane opening) updates Fit width smoothly
      Object.defineProperty(slideViewport, 'clientWidth', { configurable: true, value: 512 });
      Object.defineProperty(slideViewport, 'clientHeight', { configurable: true, value: 480 });
      act(() => {
        for (const cb of resizeCallbacks) cb();
      });
      // availW = 480, deck.virtualWidth = 1280 -> fitScale = 480 / 1280 = 0.375 -> 38%
      expect(screen.getByTestId('pptx-zoom-readout')).toHaveTextContent('38%');
      expect(slideViewport.className).toContain('overflow-hidden');

      // Zoom in switches to manual mode with overflow-auto, then click % readout to reset to 100%
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
      expect(slideViewport.className).toContain('overflow-auto');
      expect(screen.getByTestId('pptx-zoom-readout')).toHaveTextContent('63%');
      fireEvent.click(screen.getByRole('button', { name: 'Reset zoom to 100%' }));
      expect(screen.getByTestId('pptx-zoom-readout')).toHaveTextContent('100%');

      // Up/Down arrows scroll zoomed slide viewport
      Object.defineProperty(slideViewport, 'scrollHeight', { configurable: true, value: 1000 });
      const scrollBySpy = vi.fn();
      slideViewport.scrollBy = scrollBySpy;
      fireEvent.keyDown(window, { key: 'ArrowDown' });
      fireEvent.keyDown(window, { key: 'ArrowUp' });
      expect(scrollBySpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ top: 64 }));
      expect(scrollBySpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ top: -64 }));

      // Thumbnails strip starts inert/aria-hidden when closed
      const closedThumbStrip = screen.getByLabelText('Slide thumbnails');
      expect(closedThumbStrip).toHaveAttribute('aria-hidden', 'true');
      expect(closedThumbStrip).toHaveAttribute('inert');

      // Enter fullscreen -> pill renders outside slideViewport with Slide Nav, Zoom, Notes, Thumbnails, Exit Fullscreen
      fireEvent.click(screen.getByRole('button', { name: 'Enter fullscreen (F)' }));
      const pill = screen.getByRole('toolbar', { name: 'Slide deck controls' });
      expect(slideViewport.contains(pill)).toBe(false);
      expect(screen.getByTestId('pptx-pill-slide-counter')).toHaveTextContent('1 / 2');
      expect(screen.getByTestId('pptx-pill-zoom-readout')).toHaveTextContent('100%');
      expect(screen.getByRole('button', { name: 'Toggle speaker notes (N)' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Toggle slide thumbnails (G)' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Exit fullscreen (F)' })).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
