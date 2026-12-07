import { describe, expect, it, vi } from 'vitest';
import { ZipReader } from '@zip.js/zip.js';
import { PptxParseError, parsePptxArchive } from '@/components/viewer/slides/pptxParser';
import { MAX_ARCHIVE_ENTRY_COUNT } from '@/lib/viewerFileClassifier';

const ONE_BY_ONE_PNG = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6,
  0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0, 0, 5, 0, 1,
  13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

async function buildPptxBlob(entries: Array<{ name: string; content: string | Uint8Array }>): Promise<Blob> {
  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });
  const blobWriter = new zip.BlobWriter(
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  );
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

describe('pptxParser', () => {
  it('parses presentation dimensions, theme colors, shapes, bullets, tables, images, and speaker notes', async () => {
    const pptxBlob = await buildPptxBlob([
      {
        name: 'ppt/presentation.xml',
        content: `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
          <p:sldIdLst><p:sldId id="256" r:id="rId1"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst>
          <p:sldSz cx="12192000" cy="6858000" type="screen16x9"/>
        </p:presentation>`,
      },
      {
        name: 'ppt/_rels/presentation.xml.rels',
        content: `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
          <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/>
          <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
        </Relationships>`,
      },
      {
        name: 'ppt/theme/theme1.xml',
        content: `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:themeElements>
            <a:clrScheme name="Custom">
              <a:dk1><a:srgbClr val="111827"/></a:dk1>
              <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
              <a:dk2><a:srgbClr val="1E3A8A"/></a:dk2>
              <a:lt2><a:srgbClr val="F1F5F9"/></a:lt2>
              <a:accent1><a:srgbClr val="7C3AED"/></a:accent1>
            </a:clrScheme>
          </a:themeElements>
        </a:theme>`,
      },
      {
        name: 'ppt/slides/slide1.xml',
        content: `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <p:cSld>
            <p:bg><p:bgPr><a:solidFill><a:schemeClr val="accent1"><a:lumMod val="75000"/></a:schemeClr></a:solidFill></p:bgPr></p:bg>
            <p:spTree>
              <p:sp>
                <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
                <p:spPr>
                  <a:xfrm><a:off x="914400" y="914400"/><a:ext cx="9144000" cy="1828800"/></a:xfrm>
                  <a:prstGeom prst="roundRect"/>
                  <a:solidFill><a:srgbClr val="1E293B"/></a:solidFill>
                </p:spPr>
                <p:txBody>
                  <a:bodyPr anchor="ctr"/>
                  <a:p><a:pPr algn="ctr"><a:defRPr sz="3200" b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:defRPr></a:pPr><a:r><a:t>Binary Trees</a:t></a:r></a:p>
                  <a:p><a:pPr><a:buChar char="•"/><a:defRPr sz="1800"><a:srgbClr val="CBD5E1"/></a:defRPr></a:pPr><a:r><a:t>Balanced lookup</a:t></a:r></a:p>
                </p:txBody>
              </p:sp>
            </p:spTree>
          </p:cSld>
        </p:sld>`,
      },
      {
        name: 'ppt/slides/_rels/slide1.xml.rels',
        content: `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide1.xml"/>
        </Relationships>`,
      },
      {
        name: 'ppt/notesSlides/notesSlide1.xml',
        content: `<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
          <p:cSld><p:spTree>
            <p:sp><p:nvSpPr><p:cNvPr id="2" name="Notes"/><p:cNvSpPr/><p:nvPr><p:ph type="body"/></p:nvPr></p:nvSpPr>
              <p:txBody><a:bodyPr/><a:p><a:r><a:t>Explain AVL balance factor.</a:t></a:r></a:p></p:txBody>
            </p:sp>
          </p:spTree></p:cSld>
        </p:notes>`,
      },
      {
        name: 'ppt/slides/slide2.xml',
        content: `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <p:cSld><p:spTree>
            <p:pic>
              <p:nvPicPr><p:cNvPr id="3" name="Diagram"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
              <p:blipFill><a:blip r:embed="rId1"/></p:blipFill>
              <p:spPr><a:xfrm><a:off x="457200" y="914400"/><a:ext cx="3657600" cy="2743200"/></a:xfrm></p:spPr>
            </p:pic>
            <p:graphicFrame>
              <p:nvGraphicFramePr><p:cNvPr id="4" name="Table"/><p:cNvGraphicFramePr/><p:nvPr/></p:nvGraphicFramePr>
              <p:xfrm><a:off x="4572000" y="914400"/><a:ext cx="4572000" cy="1828800"/></p:xfrm>
              <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table">
                <a:tbl>
                  <a:tblPr firstRow="1" bandRow="1"/>
                  <a:tblGrid><a:gridCol w="2286000"/><a:gridCol w="2286000"/></a:tblGrid>
                  <a:tr h="914400">
                    <a:tc><a:txBody><a:bodyPr/><a:p><a:r><a:t>Op</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc>
                    <a:tc><a:txBody><a:bodyPr/><a:p><a:r><a:t>Cost</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc>
                  </a:tr>
                  <a:tr h="914400">
                    <a:tc><a:txBody><a:bodyPr/><a:p><a:r><a:t>Search</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc>
                    <a:tc><a:txBody><a:bodyPr/><a:p><a:r><a:t>O(log n)</a:t></a:r></a:p></a:txBody><a:tcPr/></a:tc>
                  </a:tr>
                </a:tbl>
              </a:graphicData></a:graphic>
            </p:graphicFrame>
          </p:spTree></p:cSld>
        </p:sld>`,
      },
      {
        name: 'ppt/slides/_rels/slide2.xml.rels',
        content: `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/diagram.png"/>
        </Relationships>`,
      },
      { name: 'ppt/media/diagram.png', content: ONE_BY_ONE_PNG },
    ]);

    const deck = await parsePptxArchive(pptxBlob);
    expect(deck.aspectRatio).toBeCloseTo(16 / 9, 2);
    expect(deck.slides).toHaveLength(2);
    expect(deck.blobUrls).toHaveLength(1);

    const s1 = deck.slides[0];
    expect(s1.title).toBe('Binary Trees');
    expect(s1.background.kind).toBe('solid');
    expect(s1.notes).toEqual(['Explain AVL balance factor.']);
    expect(s1.elements[0].kind).toBe('shape');
    if (s1.elements[0].kind === 'shape') {
      expect(s1.elements[0].geometry).toBe('roundRect');
      expect(s1.elements[0].text?.paragraphs[1].bulletText).toBe('•');
    }

    const s2 = deck.slides[1];
    expect(s2.elements.some((e) => e.kind === 'picture')).toBe(true);
    const tbl = s2.elements.find((e) => e.kind === 'table');
    expect(tbl).toBeDefined();
    if (tbl && tbl.kind === 'table') {
      expect(tbl.rows).toHaveLength(2);
      expect(tbl.rows[1].cells[1].text.paragraphs[0].runs[0].text).toBe('O(log n)');
    }

    for (const url of deck.blobUrls) {
      URL.revokeObjectURL(url);
    }
  });

  it('rejects zip-slip paths and invalid archives', async () => {
    const zipSlipBlob = await buildPptxBlob([
      { name: '../../escape.xml', content: '<x/>' },
    ]);
    await expect(parsePptxArchive(zipSlipBlob)).rejects.toBeInstanceOf(PptxParseError);
    await expect(parsePptxArchive(new Blob([]))).rejects.toBeInstanceOf(PptxParseError);
  });

  it('rejects >2,000 entries, C:\\evil zip-slip, spoofed uncompressedSize, and >100 MB streams while closing ZipReader', async () => {
    const zip = await import('@zip.js/zip.js');
    zip.configure({ useWebWorkers: false });

    const closeSpyCount = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const bw = new zip.BlobWriter('application/zip');
      const writer = new zip.ZipWriter(bw);
      for (let i = 0; i <= MAX_ARCHIVE_ENTRY_COUNT; i += 1) {
        await writer.add(`ppt/e${i}.xml`, new zip.TextReader('a'), { level: 0 });
      }
      await writer.close();
      await expect(parsePptxArchive(await bw.getData())).rejects.toThrow(/too many entries/i);
      expect(closeSpyCount).toHaveBeenCalledTimes(1);
    } finally {
      closeSpyCount.mockRestore();
    }

    const closeSpyWin = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const winBlob = await buildPptxBlob([{ name: 'C:\\evil.xml', content: '<x/>' }]);
      await expect(parsePptxArchive(winBlob)).rejects.toThrow(/unsafe file path/i);
      expect(closeSpyWin).toHaveBeenCalledTimes(1);
    } finally {
      closeSpyWin.mockRestore();
    }

    const closeSpySpoof = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const bw = new zip.BlobWriter('application/zip');
      const writer = new zip.ZipWriter(bw);
      await writer.add('ppt/presentation.xml', new zip.TextReader('A'.repeat(4096)), {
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
      await expect(parsePptxArchive(new Blob([rawBuf]))).rejects.toBeInstanceOf(PptxParseError);
      expect(closeSpySpoof).toHaveBeenCalledTimes(1);
    } finally {
      closeSpySpoof.mockRestore();
    }

    const closeSpyStream = vi.spyOn(ZipReader.prototype, 'close').mockResolvedValue(undefined);
    const enc = new TextEncoder();
    const presBytes = enc.encode(
      `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst></p:presentation>`
    );
    const presRelsBytes = enc.encode(
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/></Relationships>`
    );
    const slideBytes = enc.encode(
      `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree/></p:cSld><!-- ${'A'.repeat(55 * 1024 * 1024)} --></p:sld>`
    );
    const getEntriesSpy = vi.spyOn(ZipReader.prototype, 'getEntries').mockResolvedValue([
      {
        filename: 'ppt/presentation.xml',
        directory: false,
        uncompressedSize: 100,
        getData: async () => presBytes,
      },
      {
        filename: 'ppt/_rels/presentation.xml.rels',
        directory: false,
        uncompressedSize: 100,
        getData: async () => presRelsBytes,
      },
      {
        filename: 'ppt/slides/slide1.xml',
        directory: false,
        uncompressedSize: 100,
        getData: async () => slideBytes,
      },
      {
        filename: 'ppt/media/blob.bin',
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
        parsePptxArchive(new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]))
      ).rejects.toThrow(/100 MB/i);
      expect(closeSpyStream).toHaveBeenCalledTimes(1);
    } finally {
      getEntriesSpy.mockRestore();
      closeSpyStream.mockRestore();
    }
  });

  it('prevents prototype pollution via slide rels/theme keys and blocks SVG media blobs', async () => {
    const pptxBlob = await buildPptxBlob([
      {
        name: 'ppt/presentation.xml',
        content: `<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
          <p:sldIdLst>
            <p:sldId id="256" r:id="__proto__"/>
            <p:sldId id="257" r:id="rId1"/>
          </p:sldIdLst>
        </p:presentation>`,
      },
      {
        name: 'ppt/_rels/presentation.xml.rels',
        content: `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="__proto__" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
          <Relationship Id="constructor" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
          <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
        </Relationships>`,
      },
      {
        name: 'ppt/theme/theme1.xml',
        content: `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:themeElements><a:clrScheme name="P"><a:__proto__><a:srgbClr val="FF0000"/></a:__proto__><a:dk1><a:srgbClr val="111827"/></a:dk1></a:clrScheme></a:themeElements>
        </a:theme>`,
      },
      {
        name: 'ppt/slides/slide1.xml',
        content: `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <p:cSld><p:spTree>
            <p:pic>
              <p:nvPicPr><p:cNvPr id="3" name="EvilSvg"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
              <p:blipFill><a:blip r:embed="rSvg"/></p:blipFill>
              <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="914400" cy="914400"/></a:xfrm></p:spPr>
            </p:pic>
            <p:pic>
              <p:nvPicPr><p:cNvPr id="4" name="ProtoPic"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
              <p:blipFill><a:blip r:embed="__proto__"/></p:blipFill>
              <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="914400" cy="914400"/></a:xfrm></p:spPr>
            </p:pic>
            <p:sp>
              <p:nvSpPr><p:cNvPr id="5" name="SafeText"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
              <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="914400" cy="914400"/></a:xfrm></p:spPr>
              <p:txBody><a:bodyPr/><a:p><a:r><a:t>Safe Slide</a:t></a:r></a:p></p:txBody>
            </p:sp>
          </p:spTree></p:cSld>
        </p:sld>`,
      },
      {
        name: 'ppt/slides/_rels/slide1.xml.rels',
        content: `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rSvg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/evil.svg"/>
          <Relationship Id="__proto__" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/ok.png"/>
        </Relationships>`,
      },
      { name: 'ppt/media/evil.svg', content: '<svg onload="alert(1)"/>' },
      { name: 'ppt/media/ok.png', content: ONE_BY_ONE_PNG },
    ]);

    const deck = await parsePptxArchive(pptxBlob);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(deck.slides).toHaveLength(1);
    expect(deck.blobUrls).toHaveLength(0);
    expect(deck.slides[0].elements.some((el) => el.kind === 'picture')).toBe(false);
    expect(deck.slides[0].title).toBe('Safe Slide');
  });
});
