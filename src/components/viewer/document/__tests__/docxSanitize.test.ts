import { describe, expect, it, vi } from 'vitest';
import { ZipReader } from '@zip.js/zip.js';
import {
  DocxValidationError,
  sanitizeDocxContainer,
  sanitizeDocxCssText,
  validateDocxArchive,
} from '@/components/viewer/document/docxSanitize';
import {
  MAX_ARCHIVE_COMPRESSED_BYTES,
  MAX_ARCHIVE_ENTRY_COUNT,
} from '@/lib/viewerFileClassifier';

async function buildZipBlob(entries: Array<{ name: string; content: string | Uint8Array }>): Promise<Blob> {
  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });
  const blobWriter = new zip.BlobWriter('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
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

describe('docxSanitize', () => {
  it('strips @import, expression(), and external url() from CSS while keeping safe data/local URLs', () => {
    const dirtyCss = `
      @import url("https://evil.example/track.css");
      .page { background-image: url("https://evil.example/beacon.png"); width: expression(alert(1)); }
      .ok { background-image: url("data:image/png;base64,iVBORw0KGgo="); clip-path: url(#clip1); }
    `;
    const clean = sanitizeDocxCssText(dirtyCss);
    expect(clean).not.toContain('@import');
    expect(clean).not.toContain('evil.example');
    expect(clean).not.toContain('expression(');
    expect(clean).toContain('data:image/png;base64,iVBORw0KGgo=');
    expect(clean).toContain('url(#clip1)');
  });

  it('strips dangerous tags, event handlers, unsafe links/images, and style injections from rendered container', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <style>
        @import "https://tracker.invalid/x.css";
        .box { background: url(https://tracker.invalid/pixel.png); color: red; }
      </style>
      <script>window.__xss = true;</script>
      <iframe src="https://evil.example"></iframe>
      <object data="https://evil.example"></object>
      <embed src="https://evil.example" />
      <form action="https://evil.example"><button formaction="https://evil.example">Go</button></form>
      <p onclick="alert(1)" style="background: url(http://tracker.invalid/p.png)">Hello</p>
      <a id="ext" href="https://example.org/docs" onmouseover="alert(1)">External</a>
      <a id="jslink" href="javascript:alert(1)">Bad JS</a>
      <a id="bookmark" href="#section-2">Bookmark</a>
      <img id="goodimg" src="data:image/png;base64,AAAA" alt="ok" />
      <img id="svgdata" src="data:image/svg+xml;base64,AAAA" alt="bad svg" />
      <img id="jsimg" src="javascript:alert(1)" alt="bad js" />
    `;

    sanitizeDocxContainer(container);

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('object')).toBeNull();
    expect(container.querySelector('embed')).toBeNull();
    expect(container.querySelector('form')).toBeNull();

    const styleText = container.querySelector('style')?.textContent ?? '';
    expect(styleText).not.toContain('@import');
    expect(styleText).not.toContain('tracker.invalid');
    expect(styleText).toContain('color: red');

    const para = container.querySelector('p');
    expect(para?.hasAttribute('onclick')).toBe(false);
    expect(para?.getAttribute('style')).not.toContain('tracker.invalid');

    const ext = container.querySelector('#ext');
    expect(ext?.getAttribute('href')).toBe('https://example.org/docs');
    expect(ext?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(ext?.hasAttribute('onmouseover')).toBe(false);

    const jsLink = container.querySelector('#jslink');
    expect(jsLink?.getAttribute('href')).toBe('#');
    expect(jsLink?.getAttribute('rel')).toBe('noopener noreferrer');

    const bookmark = container.querySelector('#bookmark');
    expect(bookmark?.getAttribute('href')).toBe('#section-2');

    const goodImg = container.querySelector('#goodimg');
    expect(goodImg?.getAttribute('src')).toBe('data:image/png;base64,AAAA');
    expect(goodImg?.getAttribute('referrerpolicy')).toBe('no-referrer');

    expect(container.querySelector('#svgdata')?.hasAttribute('src')).toBe(false);
    expect(container.querySelector('#jsimg')?.hasAttribute('src')).toBe(false);
  });

  it('validates valid docx ZIP archives and rejects oversized, corrupt, or zip-slip archives', async () => {
    const validDocx = await buildZipBlob([
      { name: 'word/document.xml', content: '<w:document><w:body/></w:document>' },
    ]);
    const validRes = await validateDocxArchive(validDocx);
    expect(validRes.ok).toBe(true);
    expect(validRes.entryCount).toBe(1);

    await expect(validateDocxArchive(new Blob([]))).rejects.toBeInstanceOf(DocxValidationError);

    const oversizedBlob = { size: MAX_ARCHIVE_COMPRESSED_BYTES + 1 } as Blob;
    await expect(validateDocxArchive(oversizedBlob)).rejects.toThrow(/25 MB/);

    const missingDocXml = await buildZipBlob([
      { name: '[Content_Types].xml', content: '<Types/>' },
    ]);
    await expect(validateDocxArchive(missingDocXml)).rejects.toThrow(/word\/document\.xml/);

    const zipSlipBlob = await buildZipBlob([
      { name: 'word/document.xml', content: '<w:document/>' },
      { name: '../evil.txt', content: 'oops' },
    ]);
    await expect(validateDocxArchive(zipSlipBlob)).rejects.toThrow(/unsafe file path/i);
  });

  it('rejects >2,000 entries, C:\\evil zip-slip, spoofed uncompressedSize, and >100 MB streams while closing ZipReader', async () => {
    const zip = await import('@zip.js/zip.js');
    zip.configure({ useWebWorkers: false });

    // >2,000 entries
    const closeSpy = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const bw = new zip.BlobWriter('application/zip');
      const writer = new zip.ZipWriter(bw);
      await writer.add('word/document.xml', new zip.TextReader('<w:document/>'), { level: 0 });
      for (let i = 0; i < MAX_ARCHIVE_ENTRY_COUNT; i += 1) {
        await writer.add(`word/e${i}.xml`, new zip.TextReader('x'), { level: 0 });
      }
      await writer.close();
      const tooManyBlob = await bw.getData();
      await expect(validateDocxArchive(tooManyBlob)).rejects.toThrow(/too many archive entries/i);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    } finally {
      closeSpy.mockRestore();
    }

    // C:\evil zip-slip
    const closeSpyWin = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const winBlob = await buildZipBlob([
        { name: 'word/document.xml', content: '<w:document/>' },
        { name: 'C:\\evil.xml', content: '<evil/>' },
      ]);
      await expect(validateDocxArchive(winBlob)).rejects.toThrow(/unsafe file path/i);
      expect(closeSpyWin).toHaveBeenCalledTimes(1);
    } finally {
      closeSpyWin.mockRestore();
    }

    // Spoofed uncompressedSize header in real ZIP
    const closeSpySpoof = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const bw = new zip.BlobWriter('application/zip');
      const writer = new zip.ZipWriter(bw);
      await writer.add('word/document.xml', new zip.TextReader('A'.repeat(4096)), {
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
      await expect(validateDocxArchive(new Blob([rawBuf]))).rejects.toBeInstanceOf(
        DocxValidationError
      );
      expect(closeSpySpoof).toHaveBeenCalledTimes(1);
    } finally {
      closeSpySpoof.mockRestore();
    }

    // Cumulative >100 MB stream check when entry.uncompressedSize lies (100 bytes)
    const closeSpyStream = vi.spyOn(ZipReader.prototype, 'close').mockResolvedValue(undefined);
    const getEntriesSpy = vi.spyOn(ZipReader.prototype, 'getEntries').mockResolvedValue([
      {
        filename: 'word/document.xml',
        directory: false,
        encrypted: false,
        uncompressedSize: 100,
        getData: async (stream: WritableStream<Uint8Array>) => {
          const w = stream.getWriter();
          const chunk = new Uint8Array(20 * 1024 * 1024);
          for (let i = 0; i < 6; i += 1) {
            await w.write(chunk);
          }
          await w.close();
        },
      },
    ] as never);
    try {
      await expect(
        validateDocxArchive(new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]))
      ).rejects.toThrow(/100 MB/i);
      expect(closeSpyStream).toHaveBeenCalledTimes(1);
    } finally {
      getEntriesSpy.mockRestore();
      closeSpyStream.mockRestore();
    }
  });

  it('strips iframe srcdoc, un-semicoloned @import, and SVG xlink:href="javascript:..." in sanitizeDocxContainer', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <style>@import url(https://evil.test)</style>
      <iframe srcdoc="<script>alert(1)</script>"></iframe>
      <div style="background:url(https://evil.test)">Styled</div>
      <img id="svg-img" src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=" alt="svg" />
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
        <a id="svg-js-link" xlink:href="javascript:alert(1)"><text x="0" y="10">Click</text></a>
      </svg>
    `;

    sanitizeDocxContainer(container);

    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('style')?.textContent ?? '').not.toContain('evil.test');
    expect(container.querySelector('div')?.getAttribute('style') ?? '').not.toContain('evil.test');
    expect(container.querySelector('#svg-img')?.hasAttribute('src')).toBe(false);
    const svgAnchor = container.querySelector('#svg-js-link');
    expect(svgAnchor?.getAttribute('xlink:href') ?? '').not.toMatch(/javascript:/i);
  });
});
