import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as zipJs from '@zip.js/zip.js';
import { DocxViewerView } from '@/components/viewer/document/DocxViewerView';
import type { StoredViewerSource } from '@/components/viewer/viewerTypes';

const renderAsyncMock = vi.fn();

vi.mock('docx-preview', () => ({
  renderAsync: (...args: unknown[]) => renderAsyncMock(...args),
}));

async function buildMinimalDocxBlob(): Promise<Blob> {
  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });
  const blobWriter = new zip.BlobWriter(
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  const writer = new zip.ZipWriter(blobWriter);
  await writer.add('word/document.xml', new zip.TextReader('<w:document><w:body/></w:body>'));
  await writer.close();
  return blobWriter.getData();
}

function makeStoredSource(blob: Blob, magicWarning?: string): StoredViewerSource {
  return {
    kind: 'stored',
    fileId: 'docx-1',
    blob,
    blobUrl: 'blob:docx-1',
    fileName: 'syllabus.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    sizeBytes: blob.size,
    category: 'docx',
    magicWarning,
  };
}

describe('DocxViewerView', () => {
  it('renders sanitized docx content, applies reading tints, adjusts zoom, and guards external links', async () => {
    renderAsyncMock.mockImplementationOnce(async (_blob: Blob, container: HTMLElement) => {
      container.innerHTML = `
        <div class="docx-wrapper">
          <section class="docx">
            <h1>Course Syllabus</h1>
            <script>window.__docxXss = true;</script>
            <p><a href="https://example.org/policy">Course Policy</a></p>
            <p><a href="javascript:alert(1)">Bad Link</a></p>
          </section>
        </div>
      `;
    });

    const blob = await buildMinimalDocxBlob();
    render(
      <DocxViewerView
        source={makeStoredSource(blob)}
        title="Syllabus"
        onDownload={vi.fn()}
        registerEscapeHandler={() => () => undefined}
      />
    );

    await waitFor(() => {
      expect(within(screen.getByTestId('docx-document-host')).getByText('Course Syllabus')).toBeInTheDocument();
    });

    const host = screen.getByTestId('docx-document-host');
    expect(host.querySelector('script')).toBeNull();
    expect(screen.getByText('Bad Link').closest('a')).toHaveAttribute('href', '#');

    // Reading tint toggle
    fireEvent.click(screen.getByRole('button', { name: 'Cream' }));
    expect(host.className).toContain('viewer-tint-cream');

    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(host.className).toContain('viewer-tint-dark');

    // Zoom controls (aligned with PDF 0.25 step + clickable % reset)
    expect(screen.getByTestId('docx-zoom-readout')).toHaveTextContent('100%');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByTestId('docx-zoom-readout')).toHaveTextContent('125%');
    fireEvent.click(screen.getByRole('button', { name: 'Reset zoom to 100%' }));
    expect(screen.getByTestId('docx-zoom-readout')).toHaveTextContent('100%');
    fireEvent.click(screen.getByRole('button', { name: 'Fit Page' }));
    expect(screen.getByTestId('docx-zoom-readout')).toHaveTextContent('100%');

    // External link confirmation
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    fireEvent.click(screen.getByRole('link', { name: 'Course Policy' }));
    expect(screen.getByText('Leaving Trillis?')).toBeInTheDocument();
    expect(openSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Open in new tab' }));
    expect(openSpy).toHaveBeenCalledWith(
      'https://example.org/policy',
      '_blank',
      'noopener,noreferrer'
    );
    openSpy.mockRestore();
  });

  it('supports PageNav, Fit Page, arrow-key scroll + page stepping, and Fit recalculation when Outline resizes viewport', async () => {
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
      renderAsyncMock.mockImplementationOnce(async (_blob: Blob, container: HTMLElement) => {
        container.innerHTML = `
          <div class="docx-wrapper">
            <section class="docx"><h1>Page One</h1><p>First</p></section>
            <section class="docx"><h1>Page Two</h1><p>Second</p></section>
          </div>
        `;
      });

      const blob = await buildMinimalDocxBlob();
      render(
        <DocxViewerView
          source={makeStoredSource(blob)}
          title="Multi-Page Syllabus"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );

      await waitFor(() => {
        expect(within(screen.getByTestId('docx-document-host')).getByText('Page One')).toBeInTheDocument();
      });

      expect(
        screen.getByRole('button', { name: /Current page, 1 of 2/i })
      ).toBeInTheDocument();

      // ArrowDown/ArrowUp scroll viewport
      const scrollContainer = screen.getByTestId('docx-scroll-container');
      Object.defineProperty(scrollContainer, 'clientHeight', { configurable: true, value: 400 });
      Object.defineProperty(scrollContainer, 'scrollHeight', { configurable: true, value: 1200 });
      const scrollBySpy = vi.fn();
      scrollContainer.scrollBy = scrollBySpy;

      fireEvent.keyDown(window, { key: 'ArrowDown' });
      expect(scrollBySpy).toHaveBeenCalledWith(expect.objectContaining({ top: 64 }));
      fireEvent.keyDown(window, { key: 'ArrowUp' });
      expect(scrollBySpy).toHaveBeenCalledWith(expect.objectContaining({ top: -64 }));

      // ArrowRight / ArrowLeft and Next page button step DOCX pages
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(
        screen.getByRole('button', { name: /Current page, 2 of 2/i })
      ).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      expect(
        screen.getByRole('button', { name: /Current page, 1 of 2/i })
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
      expect(
        screen.getByRole('button', { name: /Current page, 2 of 2/i })
      ).toBeInTheDocument();

      // Initial Fit Page calculation with inner padding subtracted
      Object.defineProperty(scrollContainer, 'clientWidth', { configurable: true, value: 640 });
      Object.defineProperty(scrollContainer, 'clientHeight', { configurable: true, value: 540 });
      act(() => {
        for (const cb of resizeCallbacks) cb();
      });
      // Default firstPageHeight = 1056, available height = 540 - 40 = 500 -> 500 / 1056 ≈ 47%
      expect(screen.getByTestId('docx-zoom-readout')).toHaveTextContent('47%');

      // Single cycling Fit toggle: Fit Page -> Fit Width
      fireEvent.click(screen.getByRole('button', { name: /Fit Page \(click for Fit Width\)/i }));
      // Default page width = 816, available width = 640 - 40 = 600 -> floor_3(600 / 816) = 0.735 -> 74%
      expect(screen.getByTestId('docx-zoom-readout')).toHaveTextContent('74%');

      // Toggling Outline open preserves Fit Width calculation for narrower pane
      fireEvent.click(screen.getByRole('button', { name: 'Toggle outline' }));
      Object.defineProperty(scrollContainer, 'clientWidth', { configurable: true, value: 440 });
      act(() => {
        for (const cb of resizeCallbacks) cb();
      });
      // 440 - 40 = 400 -> 400 / 816 ≈ 49%
      expect(screen.getByTestId('docx-zoom-readout')).toHaveTextContent('49%');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('shows ViewerErrorCard with Download CTA on corrupt docx archive', async () => {
    const onDownload = vi.fn();
    const corruptBlob = new Blob([new Uint8Array([1, 2, 3, 4])]);

    render(
      <DocxViewerView
        source={makeStoredSource(corruptBlob)}
        title="Broken"
        onDownload={onDownload}
        registerEscapeHandler={() => () => undefined}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('closes ZipReader and avoids stale DOM updates or unhandled rejections on mid-load unmount and rapid switch', async () => {
    renderAsyncMock.mockClear();
    const closeSpy = vi.spyOn(zipJs.ZipReader.prototype, 'close');
    const unhandledRejections: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandledRejections.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);

    try {
      const blobA = await buildMinimalDocxBlob();
      const blobB = await buildMinimalDocxBlob();

      let resolveFirstRender!: () => void;
      renderAsyncMock.mockImplementationOnce(
        (_blob: Blob, container: HTMLElement) =>
          new Promise<void>((res) => {
            container.innerHTML = '<div class="docx-wrapper"><section class="docx"><p>Stale A</p></section></div>';
            resolveFirstRender = res;
          })
      );

      // 1. Unmount mid-load while renderAsync is pending
      const { unmount } = render(
        <DocxViewerView
          source={makeStoredSource(blobA)}
          title="Doc A"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );

      await waitFor(() => {
        expect(renderAsyncMock).toHaveBeenCalledTimes(1);
      });
      expect(closeSpy).toHaveBeenCalledTimes(1);
      unmount();

      await act(async () => {
        resolveFirstRender();
        await Promise.resolve();
      });
      expect(screen.queryByText('Stale A')).not.toBeInTheDocument();

      // 2. Rapid switch mid-load from Doc A (rejects late) to Doc B (succeeds)
      let rejectStale!: (err: Error) => void;
      renderAsyncMock
        .mockImplementationOnce(
          () =>
            new Promise<void>((_res, rej) => {
              rejectStale = rej;
            })
        )
        .mockImplementationOnce(async (_blob: Blob, container: HTMLElement) => {
          container.innerHTML =
            '<div class="docx-wrapper"><section class="docx"><h1>Fresh Doc B</h1></section></div>';
        });

      const view = render(
        <DocxViewerView
          source={{ ...makeStoredSource(blobA), fileId: 'docx-a', blobUrl: 'blob:docx-a' }}
          title="Doc A"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );

      await waitFor(() => {
        expect(renderAsyncMock).toHaveBeenCalledTimes(2);
      });

      view.rerender(
        <DocxViewerView
          source={{ ...makeStoredSource(blobB), fileId: 'docx-b', blobUrl: 'blob:docx-b' }}
          title="Doc B"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );

      await waitFor(() => {
        expect(within(screen.getByTestId('docx-document-host')).getByText('Fresh Doc B')).toBeInTheDocument();
      });

      await act(async () => {
        rejectStale(new Error('Stale DOCX failure'));
        await Promise.resolve();
      });

      expect(within(screen.getByTestId('docx-document-host')).getByText('Fresh Doc B')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(closeSpy).toHaveBeenCalledTimes(3);
      expect(unhandledRejections).toEqual([]);
      view.unmount();
    } finally {
      process.off('unhandledRejection', onUnhandled);
      closeSpy.mockRestore();
    }
  });
});
