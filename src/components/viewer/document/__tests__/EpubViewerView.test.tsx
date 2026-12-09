import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as zipJs from '@zip.js/zip.js';
import * as epubParser from '@/components/viewer/document/epubParser';
import { EpubViewerView } from '@/components/viewer/document/EpubViewerView';
import type { StoredViewerSource } from '@/components/viewer/viewerTypes';

const ONE_BY_ONE_PNG = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6,
  0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0, 0, 5, 0, 1,
  13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

async function buildSampleEpubBlob(titleSuffix = 'A'): Promise<Blob> {
  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });
  const blobWriter = new zip.BlobWriter('application/epub+zip');
  const writer = new zip.ZipWriter(blobWriter);

  await writer.add(
    'META-INF/container.xml',
    new zip.TextReader(
      `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
    )
  );
  await writer.add(
    'OEBPS/content.opf',
    new zip.TextReader(
      `<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
        <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Book ${titleSuffix}</dc:title></metadata>
        <manifest>
          <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
          <item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
          <item id="ch2" href="ch2.xhtml" media-type="application/xhtml+xml"/>
          <item id="img1" href="fig.png" media-type="image/png"/>
        </manifest>
        <spine><itemref idref="ch1"/><itemref idref="ch2"/></spine>
      </package>`
    )
  );
  await writer.add(
    'OEBPS/nav.xhtml',
    new zip.TextReader(
      `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
        <body><nav epub:type="toc"><ol><li><a href="ch1.xhtml">Ch 1 ${titleSuffix}</a></li><li><a href="ch2.xhtml">Ch 2 ${titleSuffix}</a></li></ol></nav></body>
      </html>`
    )
  );
  await writer.add(
    'OEBPS/ch1.xhtml',
    new zip.TextReader(
      `<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Chapter 1 ${titleSuffix}</h1><img src="fig.png" alt="Figure" /><p><a href="ch2.xhtml">Next Section Link</a></p><p><a href="https://example.org/ext">External Site</a></p></body></html>`
    )
  );
  await writer.add(
    'OEBPS/ch2.xhtml',
    new zip.TextReader(
      `<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Chapter 2 ${titleSuffix}</h1><p>Second chapter body.</p></body></html>`
    )
  );
  await writer.add('OEBPS/fig.png', new zip.Uint8ArrayReader(ONE_BY_ONE_PNG));
  await writer.close();
  return blobWriter.getData();
}

function makeSource(blob: Blob, fileId = 'epub-1'): StoredViewerSource {
  return {
    kind: 'stored',
    fileId,
    blob,
    blobUrl: `blob:${fileId}`,
    fileName: `${fileId}.epub`,
    mimeType: 'application/epub+zip',
    sizeBytes: blob.size,
    category: 'epub',
  };
}

describe('EpubViewerView', () => {
  it('supports TOC drawer + Escape, chapter navigation, font scaling, reading tints, external link confirmation, and Blob URL revocation', async () => {
    const createdUrls: string[] = [];
    const revokedUrls: string[] = [];
    let counter = 0;

    const createSpy = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      counter += 1;
      const url = `blob:epub-img-${counter}`;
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

    const blobA = await buildSampleEpubBlob('A');
    const blobB = await buildSampleEpubBlob('B');

    const { rerender, unmount } = render(
      <EpubViewerView
        source={makeSource(blobA, 'a')}
        title="Book A"
        onDownload={vi.fn()}
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Chapter 1 A')).toBeInTheDocument();
    });
    expect(screen.getByTestId('epub-chapter-indicator')).toHaveTextContent('1 / 2');
    expect(createdUrls.length).toBeGreaterThanOrEqual(1);

    // Font size scaler + clickable reset to 16px
    fireEvent.click(screen.getByRole('button', { name: 'Increase font size' }));
    expect(screen.getByTestId('epub-chapter-prose')).toHaveStyle({ fontSize: '18px' });
    fireEvent.click(screen.getByRole('button', { name: 'Reset font size to 16px' }));
    expect(screen.getByTestId('epub-chapter-prose')).toHaveStyle({ fontSize: '16px' });

    // Reading tint toggle
    fireEvent.click(screen.getByRole('button', { name: 'Cream' }));
    expect(screen.getByTestId('epub-chapter-prose').parentElement?.parentElement).toHaveAttribute(
      'data-reading-tint',
      'cream'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(screen.getByTestId('epub-chapter-prose').parentElement?.parentElement).toHaveAttribute(
      'data-reading-tint',
      'dark'
    );

    // TOC Drawer toggle + Escape handler
    fireEvent.click(screen.getByRole('button', { name: 'Toggle table of contents' }));
    expect(screen.getByRole('complementary', { name: 'Table of Contents' })).toBeInTheDocument();
    expect(escapeStack.length).toBeGreaterThan(0);
    let consumed = false;
    act(() => {
      consumed = escapeStack[escapeStack.length - 1]();
    });
    expect(consumed).toBe(true);
    await waitFor(() => {
      expect(screen.queryByRole('complementary', { name: 'Table of Contents' })).not.toBeInTheDocument();
    });

    // External link confirmation
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    fireEvent.click(screen.getByRole('link', { name: 'External Site' }));
    expect(screen.getByText('Leaving Trillis?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(openSpy).not.toHaveBeenCalled();
    openSpy.mockRestore();

    // Intra-EPUB link navigates to chapter 2
    fireEvent.click(screen.getByRole('link', { name: 'Next Section Link' }));
    await waitFor(() => {
      expect(screen.getByText('Chapter 2 A')).toBeInTheDocument();
    });
    expect(screen.getByTestId('epub-chapter-indicator')).toHaveTextContent('2 / 2');

    // Toolbar Previous chapter button
    const prevButtons = screen.getAllByRole('button', { name: 'Previous chapter' });
    expect(prevButtons.length).toBe(2);
    fireEvent.click(prevButtons[0]);
    await waitFor(() => {
      expect(screen.getByText('Chapter 1 A')).toBeInTheDocument();
    });

    // ArrowRight / ArrowLeft step chapters, ArrowUp/ArrowDown scroll chapter container
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await waitFor(() => {
      expect(screen.getByText('Chapter 2 A')).toBeInTheDocument();
    });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    await waitFor(() => {
      expect(screen.getByText('Chapter 1 A')).toBeInTheDocument();
    });

    const scrollContainer = screen.getByTestId('epub-chapter-prose').parentElement?.parentElement as HTMLElement;
    Object.defineProperty(scrollContainer, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(scrollContainer, 'scrollHeight', { configurable: true, value: 1000 });
    const scrollBySpy = vi.fn();
    scrollContainer.scrollBy = scrollBySpy;
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(scrollBySpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ top: 64 }));
    expect(scrollBySpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ top: -64 }));

    // Footer Previous chapter button
    fireEvent.click(screen.getAllByRole('button', { name: 'Next chapter' })[0]);
    await waitFor(() => {
      expect(screen.getByText('Chapter 2 A')).toBeInTheDocument();
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Previous chapter' })[1]);
    await waitFor(() => {
      expect(screen.getByText('Chapter 1 A')).toBeInTheDocument();
    });

    // Switching books revokes prior Blob URLs
    const urlsBeforeSwitch = [...createdUrls];
    rerender(
      <EpubViewerView
        source={makeSource(blobB, 'b')}
        title="Book B"
        onDownload={vi.fn()}
        registerEscapeHandler={registerEscapeHandler}
      />
    );
    await waitFor(() => {
      expect(screen.getByText('Chapter 1 B')).toBeInTheDocument();
    });
    for (const u of urlsBeforeSwitch) {
      expect(revokedUrls).toContain(u);
    }

    // Unmount revokes remaining Blob URLs
    unmount();
    for (const u of createdUrls) {
      expect(revokedUrls).toContain(u);
    }
    expect(createdUrls.length).toBe(revokedUrls.length);

    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  it('closes ZipReader, revokes any created Blob URLs, and avoids unhandled rejections on mid-load unmount and rapid switch', async () => {
    const createdUrls: string[] = [];
    const revokedUrls: string[] = [];
    let counter = 0;

    const createSpy = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      counter += 1;
      const url = `blob:epub-mid-${counter}`;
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
      const blobA = await buildSampleEpubBlob('MidA');
      const blobB = await buildSampleEpubBlob('MidB');

      // 1. Real parseEpubArchive aborted mid-flight after image Blob URL creation closes ZipReader and revokes Blob URLs
      const abortController = new AbortController();
      const origCreate = createSpy.getMockImplementation();
      createSpy.mockImplementationOnce((obj: Blob | MediaSource) => {
        const url = origCreate ? origCreate(obj) : 'blob:epub-mid-abort';
        abortController.abort();
        return url;
      });
      await expect(
        epubParser.parseEpubArchive(blobA, { signal: abortController.signal })
      ).rejects.toThrow(/cancelled/i);
      expect(closeSpy).toHaveBeenCalled();
      expect(revokedUrls).toEqual(createdUrls);

      // 2. Unmount EpubViewerView mid-load while parseEpubArchive is pending (resolves late + rejects late)
      let resolvePending!: (book: epubParser.ParsedEpubBook) => void;
      const parseSpy = vi.spyOn(epubParser, 'parseEpubArchive').mockImplementationOnce(
        () =>
          new Promise<epubParser.ParsedEpubBook>((res) => {
            resolvePending = res;
          })
      );

      const { unmount } = render(
        <EpubViewerView
          source={makeSource(blobA, 'mid-a')}
          title="Mid A"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );
      expect(screen.getByRole('status')).toBeInTheDocument();
      unmount();

      const lateUrl = 'blob:epub-late-unmount';
      await act(async () => {
        resolvePending({
          metadata: { title: 'Late Book' },
          chapters: [{ index: 0, id: 'c1', path: 'c1.xhtml', title: 'Late', html: '<p>Late</p>' }],
          toc: [],
          blobUrls: [lateUrl],
        });
        await Promise.resolve();
      });
      expect(revokedUrls).toContain(lateUrl);

      // 3. Rapid switch mid-load from Book A (pending, later rejects) to Book B (real parse)
      let rejectStale!: (err: Error) => void;
      parseSpy.mockImplementationOnce(
        () =>
          new Promise<epubParser.ParsedEpubBook>((_res, rej) => {
            rejectStale = rej;
          })
      );

      const view = render(
        <EpubViewerView
          source={makeSource(blobA, 'switch-a')}
          title="Switch A"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );
      view.rerender(
        <EpubViewerView
          source={makeSource(blobB, 'switch-b')}
          title="Switch B"
          onDownload={vi.fn()}
          registerEscapeHandler={() => () => false}
        />
      );

      await act(async () => {
        rejectStale(new Error('Stale EPUB failure'));
        await Promise.resolve();
      });

      await waitFor(() => {
        expect(screen.getByText('Chapter 1 MidB')).toBeInTheDocument();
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
});
