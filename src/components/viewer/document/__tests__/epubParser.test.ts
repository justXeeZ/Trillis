import { describe, expect, it, vi } from 'vitest';
import { ZipReader } from '@zip.js/zip.js';
import {
  EpubParseError,
  parseEpubArchive,
  resolveEpubArchivePath,
} from '@/components/viewer/document/epubParser';
import { MAX_ARCHIVE_ENTRY_COUNT } from '@/lib/viewerFileClassifier';

const ONE_BY_ONE_PNG = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6,
  0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0, 0, 5, 0, 1,
  13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

async function buildZipBlob(entries: Array<{ name: string; content: string | Uint8Array }>): Promise<Blob> {
  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });
  const blobWriter = new zip.BlobWriter('application/epub+zip');
  const writer = new zip.ZipWriter(blobWriter);
  for (const entry of entries) {
    if (typeof entry.content === 'string') {
      await writer.add(entry.name, new zip.TextReader(entry.content));
    } else {
      await writer.add(entry.name, new zip.Uint8ArrayReader(entry.content));
    }
  }
  await writer.close();
  return blobWriter.getData();
}

describe('epubParser', () => {
  it('resolves archive paths safely without allowing root escape', () => {
    expect(resolveEpubArchivePath('OEBPS/text/', '../images/fig.png')).toBe('OEBPS/images/fig.png');
    expect(resolveEpubArchivePath('OEBPS/', 'ch1.xhtml#sec1')).toBe('OEBPS/ch1.xhtml');
    expect(resolveEpubArchivePath('OEBPS/', '../../outside.txt')).toBeNull();
  });

  it('parses EPUB 3 nav.xhtml, converts SVG cover images, resolves chapter images, and sanitizes XSS/links', async () => {
    const epubBlob = await buildZipBlob([
      {
        name: 'META-INF/container.xml',
        content: `<?xml version="1.0"?>
          <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
            <rootfiles>
              <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
            </rootfiles>
          </container>`,
      },
      {
        name: 'OEBPS/content.opf',
        content: `<?xml version="1.0"?>
          <package xmlns="http://www.idpf.org/2007/opf" version="3.0">
            <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
              <dc:title>Algorithms Mini Book</dc:title>
              <dc:creator>Ada Lovelace</dc:creator>
            </metadata>
            <manifest>
              <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
              <item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>
              <item id="ch1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/>
              <item id="ch2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/>
              <item id="cover-img" href="images/cover.png" media-type="image/png"/>
            </manifest>
            <spine>
              <itemref idref="cover"/>
              <itemref idref="ch1"/>
              <itemref idref="ch2"/>
            </spine>
          </package>`,
      },
      {
        name: 'OEBPS/nav.xhtml',
        content: `<?xml version="1.0"?>
          <html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
            <body>
              <nav epub:type="toc">
                <ol>
                  <li><a href="cover.xhtml">Cover</a></li>
                  <li><a href="text/ch1.xhtml">Chapter 1</a></li>
                  <li><a href="text/ch2.xhtml#part2">Chapter 2</a></li>
                </ol>
              </nav>
            </body>
          </html>`,
      },
      {
        name: 'OEBPS/cover.xhtml',
        content: `<?xml version="1.0"?>
          <html xmlns="http://www.w3.org/1999/xhtml" xmlns:xlink="http://www.w3.org/1999/xlink">
            <body>
              <svg viewBox="0 0 100 100"><image xlink:href="images/cover.png" /></svg>
            </body>
          </html>`,
      },
      {
        name: 'OEBPS/text/ch1.xhtml',
        content: `<?xml version="1.0"?>
          <html xmlns="http://www.w3.org/1999/xhtml">
            <head><style>@import "https://evil.test/s.css";</style></head>
            <body>
              <h1 onclick="alert(1)">Chapter One</h1>
              <p style="background: url(https://evil.test/p.png)">Intro</p>
              <img src="../images/cover.png" alt="Diagram" />
              <a href="ch2.xhtml#part2">Go to Ch2</a>
              <a href="https://example.org/ref">External Ref</a>
              <a href="javascript:alert(1)">Bad Link</a>
              <script>window.__epubXss = true;</script>
            </body>
          </html>`,
      },
      {
        name: 'OEBPS/text/ch2.xhtml',
        content: `<?xml version="1.0"?>
          <html xmlns="http://www.w3.org/1999/xhtml">
            <body><h1 id="part2">Chapter Two</h1><p>Done.</p></body>
          </html>`,
      },
      { name: 'OEBPS/images/cover.png', content: ONE_BY_ONE_PNG },
    ]);

    const book = await parseEpubArchive(epubBlob);
    expect(book.metadata.title).toBe('Algorithms Mini Book');
    expect(book.metadata.creator).toBe('Ada Lovelace');
    expect(book.chapters).toHaveLength(3);
    expect(book.toc).toHaveLength(3);
    expect(book.toc[2].chapterIndex).toBe(2);
    expect(book.toc[2].fragment).toBe('part2');
    expect(book.blobUrls.length).toBe(1);

    // SVG cover converted to <img> with blob URL
    expect(book.chapters[0].html).toContain('<img');
    expect(book.chapters[0].html).toContain('blob:');
    expect(book.chapters[0].html).not.toContain('<svg');

    // Chapter 1 sanitization & intra-EPUB link rewriting
    const ch1Html = book.chapters[1].html;
    expect(ch1Html).not.toContain('<script');
    expect(ch1Html).not.toContain('onclick');
    expect(ch1Html).not.toContain('evil.test');
    expect(ch1Html).toContain('href="#epub-chapter-2::part2"');
    expect(ch1Html).toContain('href="https://example.org/ref"');
    expect(ch1Html).not.toContain('javascript:');

    for (const url of book.blobUrls) {
      URL.revokeObjectURL(url);
    }
  });

  it('parses EPUB 2 toc.ncx when EPUB 3 nav is absent and rejects zip-slip archives', async () => {
    const epub2Blob = await buildZipBlob([
      {
        name: 'META-INF/container.xml',
        content: `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0">
          <rootfiles><rootfile full-path="content.opf" media-type="application/oebps-package+xml"/></rootfiles>
        </container>`,
      },
      {
        name: 'content.opf',
        content: `<package xmlns="http://www.idpf.org/2007/opf" version="2.0">
          <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>EPUB2 Book</dc:title></metadata>
          <manifest>
            <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
            <item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/>
          </manifest>
          <spine toc="ncx"><itemref idref="c1"/></spine>
        </package>`,
      },
      {
        name: 'toc.ncx',
        content: `<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/">
          <navMap>
            <navPoint id="n1"><navLabel><text>First Section</text></navLabel><content src="c1.xhtml"/></navPoint>
          </navMap>
        </ncx>`,
      },
      {
        name: 'c1.xhtml',
        content: `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Hello EPUB 2</p></body></html>`,
      },
    ]);

    const book = await parseEpubArchive(epub2Blob);
    expect(book.toc).toHaveLength(1);
    expect(book.toc[0].label).toBe('First Section');
    expect(book.toc[0].chapterIndex).toBe(0);

    const zipSlipBlob = await buildZipBlob([
      { name: '../bad.xml', content: '<x/>' },
    ]);
    await expect(parseEpubArchive(zipSlipBlob)).rejects.toBeInstanceOf(EpubParseError);
  });

  it('rejects >2,000 entries, C:\\evil zip-slip, spoofed uncompressedSize, and >100 MB streams while closing ZipReader', async () => {
    const zip = await import('@zip.js/zip.js');
    zip.configure({ useWebWorkers: false });

    const closeSpyCount = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const bw = new zip.BlobWriter('application/epub+zip');
      const writer = new zip.ZipWriter(bw);
      for (let i = 0; i <= MAX_ARCHIVE_ENTRY_COUNT; i += 1) {
        await writer.add(`OEBPS/f${i}.txt`, new zip.TextReader('a'), { level: 0 });
      }
      await writer.close();
      await expect(parseEpubArchive(await bw.getData())).rejects.toThrow(/too many entries/i);
      expect(closeSpyCount).toHaveBeenCalledTimes(1);
    } finally {
      closeSpyCount.mockRestore();
    }

    const closeSpyWin = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const winBlob = await buildZipBlob([{ name: 'C:\\evil.xml', content: '<x/>' }]);
      await expect(parseEpubArchive(winBlob)).rejects.toThrow(/unsafe file path/i);
      expect(closeSpyWin).toHaveBeenCalledTimes(1);
    } finally {
      closeSpyWin.mockRestore();
    }

    const closeSpySpoof = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const bw = new zip.BlobWriter('application/epub+zip');
      const writer = new zip.ZipWriter(bw);
      await writer.add('META-INF/container.xml', new zip.TextReader('A'.repeat(4096)), {
        level: 9,
        dataDescriptor: false,
      });
      await writer.close();
      const rawBuf = new Uint8Array(await (await bw.getData()).arrayBuffer());
      const view = new DataView(rawBuf.buffer);
      view.setUint32(22, 100, true);
      for (let i = 0; i < rawBuf.length - 4; i += 1) {
        if (view.getUint32(i, true) === 0x02014b50) {
          view.setUint32(i + 24, 100, true);
          break;
        }
      }
      await expect(parseEpubArchive(new Blob([rawBuf]))).rejects.toBeInstanceOf(EpubParseError);
      expect(closeSpySpoof).toHaveBeenCalledTimes(1);
    } finally {
      closeSpySpoof.mockRestore();
    }

    // Cumulative >100 MB stream check when entry.uncompressedSize lies (100 bytes)
    const closeSpyStream = vi.spyOn(ZipReader.prototype, 'close').mockResolvedValue(undefined);
    const enc = new TextEncoder();
    const containerBytes = enc.encode(
      `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
    );
    const opfBytes = enc.encode(
      `<package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Bomb</dc:title></metadata><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>`
    );
    const ch1Bytes = enc.encode(
      `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>${'A'.repeat(55 * 1024 * 1024)}</p></body></html>`
    );
    const getEntriesSpy = vi.spyOn(ZipReader.prototype, 'getEntries').mockResolvedValue([
      {
        filename: 'META-INF/container.xml',
        directory: false,
        uncompressedSize: 100,
        getData: async () => containerBytes,
      },
      {
        filename: 'content.opf',
        directory: false,
        uncompressedSize: 100,
        getData: async () => opfBytes,
      },
      {
        filename: 'c1.xhtml',
        directory: false,
        uncompressedSize: 100,
        getData: async () => ch1Bytes,
      },
      {
        filename: 'extra.bin',
        directory: false,
        uncompressedSize: 100,
        getData: async (stream: WritableStream<Uint8Array>) => {
          const w = stream.getWriter();
          await w.write(new Uint8Array(55 * 1024 * 1024));
          await w.close();
        },
      },
    ] as never);
    try {
      await expect(
        parseEpubArchive(new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]))
      ).rejects.toThrow(/100 MB/i);
      expect(closeSpyStream).toHaveBeenCalledTimes(1);
    } finally {
      getEntriesSpy.mockRestore();
      closeSpyStream.mockRestore();
    }
  });

  it('prevents prototype pollution via OPF IDs and neutralizes traversal/SVG/scheme injections in chapter XHTML', async () => {
    const epubBlob = await buildZipBlob([
      {
        name: 'META-INF/container.xml',
        content: `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0">
          <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
        </container>`,
      },
      {
        name: 'OEBPS/content.opf',
        content: `<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
          <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Security Probe</dc:title></metadata>
          <manifest>
            <item id="__proto__" href="evil.xhtml" media-type="application/xhtml+xml"/>
            <item id="constructor" href="evil.xhtml" media-type="application/xhtml+xml"/>
            <item id="prototype" href="evil.xhtml" media-type="application/xhtml+xml"/>
            <item id="ch1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/>
            <item id="svg1" href="images/evil.svg" media-type="image/svg+xml"/>
          </manifest>
          <spine toc="__proto__">
            <itemref idref="__proto__"/>
            <itemref idref="constructor"/>
            <itemref idref="ch1"/>
          </spine>
        </package>`,
      },
      {
        name: 'OEBPS/evil.xhtml',
        content: `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Should not load</p></body></html>`,
      },
      {
        name: 'OEBPS/images/evil.svg',
        content: `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script></svg>`,
      },
      {
        name: 'OEBPS/text/ch1.xhtml',
        content: `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:xlink="http://www.w3.org/1999/xlink">
          <body>
            <style>body { background: url(https://evil.test/bg.png); }</style>
            <p style="background: url(https://evil.test/inline.png)" onclick="alert(1)">Text</p>
            <img id="trav" src="../../../etc/passwd" alt="trav" />
            <img id="svgimg" src="../images/evil.svg" alt="svg" />
            <img id="svgdata" src="data:image/svg+xml;base64,PHN2Zy8+" alt="svgdata" />
            <svg onload="alert(1)"><image xlink:href="../images/evil.svg" /><script>alert(2)</script></svg>
            <a id="travlink" href="../../outside.xhtml">Escape</a>
            <a id="tabjs" href="java&#x09;script:alert(1)">TabJS</a>
          </body>
        </html>`,
      },
    ]);

    const book = await parseEpubArchive(epubBlob);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(book.chapters).toHaveLength(1);
    expect(book.blobUrls).toHaveLength(0);

    const html = book.chapters[0].html;
    expect(html).not.toContain('evil.test');
    expect(html).not.toContain('onclick');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('etc/passwd');
    expect(html).not.toContain('image/svg+xml');
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toMatch(/java\s*script:/i);
  });
});
