import { describe, expect, it, vi } from 'vitest';
import { BlobWriter, TextReader, ZipReader, ZipWriter, configure } from '@zip.js/zip.js';
import {
  MAX_SPREADSHEET_COLS,
  MAX_SPREADSHEET_ROWS,
} from '@/components/viewer/spreadsheet/csvParser';
import {
  WorkbookParseError,
  parseWorkbookBlob,
} from '@/components/viewer/spreadsheet/workbookParser';
import {
  MAX_ARCHIVE_COMPRESSED_BYTES,
  MAX_ARCHIVE_ENTRY_COUNT,
} from '@/lib/viewerFileClassifier';

configure({ useWebWorkers: false });

async function buildZipBlob(entries: Record<string, string>): Promise<Blob> {
  const writer = new BlobWriter('application/zip');
  const zipWriter = new ZipWriter(writer);
  for (const [path, content] of Object.entries(entries)) {
    await zipWriter.add(path, new TextReader(content), { level: 6 });
  }
  await zipWriter.close();
  return writer.getData();
}

describe('workbookParser', () => {
  it('parses multi-sheet XLSX with sharedStrings, rich text, styles, formulas, booleans, errors, dates, and merges', async () => {
    const blob = await buildZipBlob({
      'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <sheets>
            <sheet name="Grades" sheetId="1" r:id="rId1"/>
            <sheet name="Schedule" sheetId="2" r:id="rId2"/>
          </sheets>
        </workbook>`,
      'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Target="/xl/worksheets/sheet1.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/>
          <Relationship Id="rId2" Target="worksheets/sheet2.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/>
        </Relationships>`,
      'xl/sharedStrings.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <si><t>Student</t></si>
          <si><r><t>Rich </t></r><r><t>Name</t></r></si>
        </sst>`,
      'xl/styles.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <numFmts count="2">
            <numFmt numFmtId="164" formatCode="0.0%"/>
            <numFmt numFmtId="165" formatCode="yyyy-mm-dd"/>
          </numFmts>
          <cellXfs count="3">
            <xf numFmtId="0"/>
            <xf numFmtId="164"/>
            <xf numFmtId="165"/>
          </cellXfs>
        </styleSheet>`,
      'xl/worksheets/sheet1.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData>
            <row r="1">
              <c r="A1" t="s"><v>0</v></c>
              <c r="B1" t="inlineStr"><is><t>Score</t></is></c>
              <c r="C1" t="inlineStr"><is><t>Passed</t></is></c>
              <c r="D1" t="inlineStr"><is><t>Formula</t></is></c>
            </row>
            <row r="2">
              <c r="A2" t="s"><v>1</v></c>
              <c r="B2" s="1" t="n"><v>0.94</v></c>
              <c r="C2" t="b"><v>1</v></c>
              <c r="D2"><f>B2*100</f><v>94</v></c>
            </row>
            <row r="3">
              <c r="A3" t="e"><v>#DIV/0!</v></c>
              <c r="B3" s="2" t="n"><v>46272</v></c>
              <c r="C3" t="b"><v>0</v></c>
            </row>
          </sheetData>
          <mergeCells count="1"><mergeCell ref="A1:B1"/></mergeCells>
        </worksheet>`,
      'xl/worksheets/sheet2.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData>
            <row r="1"><c r="A1" t="inlineStr"><is><t>Session</t></is></c></row>
            <row r="2"><c r="A2" t="inlineStr"><is><t>Lecture 1</t></is></c></row>
          </sheetData>
        </worksheet>`,
    });

    const parsed = await parseWorkbookBlob(blob);
    expect(parsed.format).toBe('xlsx');
    expect(parsed.sheets).toHaveLength(2);
    expect(parsed.sheets[0].name).toBe('Grades');
    expect(parsed.sheets[0].rows).toEqual([
      ['Student', 'Score', 'Passed', 'Formula'],
      ['Rich Name', '94.0%', 'TRUE', '94'],
      ['#DIV/0!', '2026-09-07', 'FALSE', ''],
    ]);
    expect(parsed.sheets[0].merges).toEqual([
      { startRow: 0, startCol: 0, endRow: 0, endCol: 1 },
    ]);
    expect(parsed.sheets[1].name).toBe('Schedule');
    expect(parsed.sheets[1].rows).toEqual([['Session'], ['Lecture 1']]);
  });

  it('parses ODS and trims trailing empty repeated rows and columns before applying caps', async () => {
    const blob = await buildZipBlob({
      'content.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <office:document-content
          xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
          xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"
          xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">
          <office:body>
            <office:spreadsheet>
              <table:table table:name="Grades">
                <table:table-row>
                  <table:table-cell office:value-type="string"><text:p>Name</text:p></table:table-cell>
                  <table:table-cell office:value-type="string"><text:p>Score</text:p></table:table-cell>
                  <table:table-cell table:number-columns-repeated="16382"/>
                </table:table-row>
                <table:table-row>
                  <table:table-cell office:value-type="string"><text:p>Müller</text:p></table:table-cell>
                  <table:table-cell office:value-type="percentage" office:value="0.92"><text:p>92.0%</text:p></table:table-cell>
                  <table:table-cell table:number-columns-repeated="16382"/>
                </table:table-row>
                <table:table-row table:number-rows-repeated="1048574">
                  <table:table-cell table:number-columns-repeated="16384"/>
                </table:table-row>
              </table:table>
              <table:table table:name="MidRepeat">
                <table:table-row>
                  <table:table-cell office:value-type="string"><text:p>Top</text:p></table:table-cell>
                </table:table-row>
                <table:table-row table:number-rows-repeated="12000">
                  <table:table-cell/>
                </table:table-row>
                <table:table-row>
                  <table:table-cell office:value-type="string"><text:p>Bottom</text:p></table:table-cell>
                </table:table-row>
              </table:table>
            </office:spreadsheet>
          </office:body>
        </office:document-content>`,
    });

    const parsed = await parseWorkbookBlob(blob);
    expect(parsed.format).toBe('ods');
    expect(parsed.sheets).toHaveLength(2);
    expect(parsed.sheets[0].totalRows).toBe(2);
    expect(parsed.sheets[0].totalCols).toBe(2);
    expect(parsed.sheets[0].truncated).toBe(false);
    expect(parsed.sheets[0].rows).toEqual([
      ['Name', 'Score'],
      ['Müller', '92.0%'],
    ]);

    expect(parsed.sheets[1].rows.length).toBe(MAX_SPREADSHEET_ROWS);
    expect(parsed.sheets[1].totalRows).toBe(12002);
    expect(parsed.sheets[1].truncated).toBe(true);
    expect(MAX_SPREADSHEET_COLS).toBe(100);
  });

  it('rejects zip-slip entry paths', async () => {
    const writer = new BlobWriter('application/zip');
    const zipWriter = new ZipWriter(writer);
    await zipWriter.add('../evil.xml', new TextReader('<evil/>'));
    await zipWriter.add('xl/workbook.xml', new TextReader('<workbook/>'));
    await zipWriter.close();
    const blob = await writer.getData();

    await expect(parseWorkbookBlob(blob)).rejects.toThrow(WorkbookParseError);
  });

  it('rejects archives exceeding 25 MB compressed limit', async () => {
    const oversizedBlob = {
      size: MAX_ARCHIVE_COMPRESSED_BYTES + 1,
    } as Blob;
    await expect(parseWorkbookBlob(oversizedBlob)).rejects.toThrow(/25 MB/i);
  });

  it('rejects archives exceeding 2,000 entries', async () => {
    const writer = new BlobWriter('application/zip');
    const zipWriter = new ZipWriter(writer);
    for (let i = 0; i <= MAX_ARCHIVE_ENTRY_COUNT; i += 1) {
      await zipWriter.add(`entries/e${i}.txt`, new TextReader('a'), { level: 0 });
    }
    await zipWriter.close();
    const blob = await writer.getData();

    await expect(parseWorkbookBlob(blob)).rejects.toThrow(/2,000/);
  });

  it('rejects corrupt non-zip blobs gracefully', async () => {
    const corrupt = new Blob(['not a zip file'], { type: 'application/octet-stream' });
    await expect(parseWorkbookBlob(corrupt)).rejects.toThrow(WorkbookParseError);
  });

  it('trims trailing 1,048,576 empty ODS rows and safely caps mid-sheet 1,048,576 x 16,384 sparse repeat without OOM', async () => {
    const blob = await buildZipBlob({
      'content.xml': `<?xml version="1.0" encoding="UTF-8"?>
        <office:document-content
          xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
          xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"
          xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">
          <office:body>
            <office:spreadsheet>
              <table:table table:name="TrailingEmpty">
                <table:table-row>
                  <table:table-cell office:value-type="string"><text:p>OnlyRow</text:p></table:table-cell>
                </table:table-row>
                <table:table-row table:number-rows-repeated="1048576"/>
              </table:table>
              <table:table table:name="SparseMid">
                <table:table-row>
                  <table:table-cell office:value-type="string"><text:p>A1</text:p></table:table-cell>
                  <table:table-cell table:number-columns-repeated="16384"/>
                  <table:table-cell office:value-type="string"><text:p>FarCol</text:p></table:table-cell>
                </table:table-row>
                <table:table-row table:number-rows-repeated="1048576">
                  <table:table-cell table:number-columns-repeated="16384"/>
                </table:table-row>
                <table:table-row>
                  <table:table-cell office:value-type="string"><text:p>Bottom</text:p></table:table-cell>
                </table:table-row>
              </table:table>
            </office:spreadsheet>
          </office:body>
        </office:document-content>`,
    });

    const parsed = await parseWorkbookBlob(blob);
    expect(parsed.format).toBe('ods');
    expect(parsed.sheets).toHaveLength(2);

    // Trailing 1,048,576 empty rows must be trimmed completely (not padded to 10,000)
    expect(parsed.sheets[0].rows).toEqual([['OnlyRow']]);
    expect(parsed.sheets[0].totalRows).toBe(1);
    expect(parsed.sheets[0].totalCols).toBe(1);
    expect(parsed.sheets[0].truncated).toBe(false);

    // Mid-sheet sparse repeat must cap safely at 10,000 rows x 100 cols
    expect(parsed.sheets[1].rows.length).toBe(MAX_SPREADSHEET_ROWS);
    expect(parsed.sheets[1].rows[0].length).toBe(MAX_SPREADSHEET_COLS);
    expect(parsed.sheets[1].rows[0][0]).toBe('A1');
    expect(parsed.sheets[1].totalRows).toBe(1048578);
    expect(parsed.sheets[1].totalCols).toBe(16386);
    expect(parsed.sheets[1].truncated).toBe(true);
  });

  it('rejects Windows drive-letter zip-slip paths (C:\\evil.xml) and closes ZipReader', async () => {
    const closeSpy = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const writer = new BlobWriter('application/zip');
      const zipWriter = new ZipWriter(writer);
      await zipWriter.add('C:\\evil.xml', new TextReader('<evil/>'));
      await zipWriter.add('xl/workbook.xml', new TextReader('<workbook/>'));
      await zipWriter.close();
      const blob = await writer.getData();

      await expect(parseWorkbookBlob(blob)).rejects.toThrow(WorkbookParseError);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    } finally {
      closeSpy.mockRestore();
    }
  });

  it('rejects spoofed uncompressedSize headers and closes ZipReader on rejection', async () => {
    const closeSpy = vi.spyOn(ZipReader.prototype, 'close');
    try {
      const writer = new BlobWriter('application/zip');
      const zipWriter = new ZipWriter(writer);
      await zipWriter.add('xl/workbook.xml', new TextReader('<workbook/>'), {
        level: 9,
        dataDescriptor: false,
      });
      await zipWriter.add(
        'xl/worksheets/sheet1.xml',
        new TextReader(
          `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>${'A'.repeat(4096)}</t></is></c></row></sheetData></worksheet>`
        ),
        { level: 9, dataDescriptor: false }
      );
      await zipWriter.close();
      const rawBuf = new Uint8Array(await (await writer.getData()).arrayBuffer());
      const view = new DataView(rawBuf.buffer);
      for (let i = 0; i < rawBuf.length - 30; i += 1) {
        if (view.getUint32(i, true) === 0x04034b50 && i > 0) {
          view.setUint32(i + 22, 100, true);
        }
        if (view.getUint32(i, true) === 0x02014b50) {
          const nameLen = view.getUint16(i + 28, true);
          const name = new TextDecoder().decode(rawBuf.subarray(i + 46, i + 46 + nameLen));
          if (name.includes('sheet1.xml')) {
            view.setUint32(i + 24, 100, true);
          }
        }
      }

      await expect(parseWorkbookBlob(new Blob([rawBuf]))).rejects.toThrow(WorkbookParseError);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    } finally {
      closeSpy.mockRestore();
    }
  });

  it('enforces 100 MB cumulative uncompressed byte accounting even when entry.uncompressedSize headers lie', async () => {
    const closeSpy = vi.spyOn(ZipReader.prototype, 'close').mockResolvedValue(undefined);
    const pad = 'A'.repeat(55 * 1024 * 1024);
    const sharedStringsXml = `<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>${pad}</t></si></sst>`;
    const sheetXml = `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>${pad}</t></is></c></row></sheetData></worksheet>`;
    const workbookXml = `<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheets><sheet name="S1" sheetId="1"/></sheets></workbook>`;
    const getEntriesSpy = vi.spyOn(ZipReader.prototype, 'getEntries').mockResolvedValue([
      {
        filename: 'xl/workbook.xml',
        directory: false,
        encrypted: false,
        uncompressedSize: workbookXml.length,
        getData: async () => workbookXml,
      },
      {
        filename: 'xl/sharedStrings.xml',
        directory: false,
        encrypted: false,
        uncompressedSize: 100,
        getData: async () => sharedStringsXml,
      },
      {
        filename: 'xl/worksheets/sheet1.xml',
        directory: false,
        encrypted: false,
        uncompressedSize: 100,
        getData: async () => sheetXml,
      },
    ] as never);

    try {
      const dummyBlob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]);
      await expect(parseWorkbookBlob(dummyBlob)).rejects.toThrow(/100 MB/i);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    } finally {
      getEntriesSpy.mockRestore();
      closeSpy.mockRestore();
    }
  }, 15_000);

  it('prevents prototype pollution from __proto__, constructor, and prototype keys in XLSX and ODS', async () => {
    const xlsxBlob = await buildZipBlob({
      'xl/workbook.xml': `<?xml version="1.0"?>
        <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <sheets>
            <sheet name="__proto__" sheetId="1" r:id="__proto__"/>
            <sheet name="constructor" sheetId="2" r:id="rId2"/>
            <sheet name="prototype" sheetId="3" r:id="prototype"/>
          </sheets>
        </workbook>`,
      'xl/_rels/workbook.xml.rels': `<?xml version="1.0"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="__proto__" Target="worksheets/sheet1.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/>
          <Relationship Id="rId2" Target="worksheets/sheet2.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/>
          <Relationship Id="prototype" Target="worksheets/sheet3.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/>
        </Relationships>`,
      'xl/worksheets/sheet1.xml': `<?xml version="1.0"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData>
            <row r="1">
              <c r="__proto__" t="inlineStr"><is><t>v1</t></is></c>
              <c r="constructor" t="inlineStr"><is><t>v2</t></is></c>
            </row>
          </sheetData>
        </worksheet>`,
      'xl/worksheets/sheet2.xml': `<?xml version="1.0"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>ok</t></is></c></row></sheetData>
        </worksheet>`,
      'xl/worksheets/sheet3.xml': `<?xml version="1.0"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>ok3</t></is></c></row></sheetData>
        </worksheet>`,
    });

    const parsedXlsx = await parseWorkbookBlob(xlsxBlob);
    expect(parsedXlsx.sheets.map((s) => s.name)).toEqual(['__proto__', 'constructor', 'prototype']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(parsedXlsx)).toBe(Object.prototype);

    const odsBlob = await buildZipBlob({
      'content.xml': `<?xml version="1.0"?>
        <office:document-content
          xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
          xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"
          xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">
          <office:body><office:spreadsheet>
            <table:table table:name="__proto__">
              <table:table-row><table:table-cell office:value-type="string"><text:p>safe</text:p></table:table-cell></table:table-row>
            </table:table>
            <table:table table:name="constructor">
              <table:table-row><table:table-cell office:value-type="string"><text:p>safe2</text:p></table:table-cell></table:table-row>
            </table:table>
          </office:spreadsheet></office:body>
        </office:document-content>`,
    });

    const parsedOds = await parseWorkbookBlob(odsBlob);
    expect(parsedOds.sheets.map((s) => s.name)).toEqual(['__proto__', 'constructor']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('extracts validated cell fill/text colors and bold/italic styles from XLSX and ODS while rejecting unsafe CSS', async () => {
    const xlsxBlob = await buildZipBlob({
      'xl/workbook.xml': `<?xml version="1.0"?>
        <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <sheets><sheet name="Styled" sheetId="1" r:id="rId1"/></sheets>
        </workbook>`,
      'xl/_rels/workbook.xml.rels': `<?xml version="1.0"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
        </Relationships>`,
      'xl/styles.xml': `<?xml version="1.0"?>
        <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <fonts count="2">
            <font/>
            <font><b/><i/><color rgb="FF1E293B"/></font>
          </fonts>
          <fills count="3">
            <fill><patternFill patternType="none"/></fill>
            <fill><patternFill patternType="solid"><fgColor rgb="00FFFFFF"/></patternFill></fill>
            <fill><patternFill patternType="solid"><fgColor rgb="FFFDE68A"/></patternFill></fill>
          </fills>
          <cellXfs count="2">
            <xf fontId="0" fillId="0"/>
            <xf fontId="1" fillId="2"/>
          </cellXfs>
        </styleSheet>`,
      'xl/worksheets/sheet1.xml': `<?xml version="1.0"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData>
            <row r="1"><c r="A1" s="1" t="inlineStr"><is><t>Alert</t></is></c></row>
          </sheetData>
        </worksheet>`,
    });

    const parsedXlsx = await parseWorkbookBlob(xlsxBlob);
    expect(parsedXlsx.sheets[0].cellStyles?.['0:0']).toEqual({
      bgColor: '#fde68a',
      textColor: '#1e293b',
      bold: true,
      italic: true,
    });

    const odsBlob = await buildZipBlob({
      'content.xml': `<?xml version="1.0"?>
        <office:document-content
          xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
          xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
          xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"
          xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"
          xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">
          <office:automatic-styles>
            <style:style style:name="ce1" style:family="table-cell">
              <style:table-cell-properties fo:background-color="#DCFCE7"/>
              <style:text-properties fo:color="#14532D" fo:font-weight="bold"/>
            </style:style>
            <style:style style:name="ceBad" style:family="table-cell">
              <style:table-cell-properties fo:background-color="url(https://evil.test/x.png)"/>
              <style:text-properties fo:color="expression(alert(1))"/>
            </style:style>
          </office:automatic-styles>
          <office:body><office:spreadsheet>
            <table:table table:name="ODSStyled">
              <table:table-row>
                <table:table-cell table:style-name="ce1" office:value-type="string"><text:p>Pass</text:p></table:table-cell>
                <table:table-cell table:style-name="ceBad" office:value-type="string"><text:p>Raw</text:p></table:table-cell>
              </table:table-row>
            </table:table>
          </office:spreadsheet></office:body>
        </office:document-content>`,
    });

    const parsedOds = await parseWorkbookBlob(odsBlob);
    expect(parsedOds.sheets[0].cellStyles?.['0:0']).toEqual({
      bgColor: '#dcfce7',
      textColor: '#14532d',
      bold: true,
      italic: undefined,
    });
    expect(parsedOds.sheets[0].cellStyles?.['0:1']).toBeUndefined();
  });

  it('resolves XLSX theme1.xml colors, HSL tints, indexed colors, cellStyleXfs inheritance, borders, alignment, and column/row sizing', async () => {
    const xlsxBlob = await buildZipBlob({
      'xl/workbook.xml': `<?xml version="1.0"?>
        <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <sheets><sheet name="Themed" sheetId="1" r:id="rId1"/></sheets>
        </workbook>`,
      'xl/_rels/workbook.xml.rels': `<?xml version="1.0"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
          <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
        </Relationships>`,
      'xl/theme/theme1.xml': `<?xml version="1.0"?>
        <a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:themeElements>
            <a:clrScheme name="Custom">
              <a:dk1><a:sysClr val="windowText" lastClr="111827"/></a:dk1>
              <a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>
              <a:dk2><a:srgbClr val="1F2937"/></a:dk2>
              <a:lt2><a:srgbClr val="F3F4F6"/></a:lt2>
              <a:accent1><a:srgbClr val="2563EB"/></a:accent1>
              <a:accent2><a:srgbClr val="DC2626"/></a:accent2>
              <a:accent3><a:srgbClr val="16A34A"/></a:accent3>
              <a:accent4><a:srgbClr val="D97706"/></a:accent4>
              <a:accent5><a:srgbClr val="7C3AED"/></a:accent5>
              <a:accent6><a:srgbClr val="0D9488"/></a:accent6>
              <a:hlink><a:srgbClr val="0563C1"/></a:hlink>
              <a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
            </a:clrScheme>
          </a:themeElements>
        </a:theme>`,
      'xl/styles.xml': `<?xml version="1.0"?>
        <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <fonts count="2">
            <font><sz val="11"/><color theme="1"/></font>
            <font><sz val="14"/><b/><u/><strike/><color indexed="10"/></font>
          </fonts>
          <fills count="3">
            <fill><patternFill patternType="none"/></fill>
            <fill><patternFill patternType="gray125"/></fill>
            <fill><patternFill patternType="solid"><fgColor theme="4" tint="0.8"/></patternFill></fill>
          </fills>
          <borders count="2">
            <border/>
            <border>
              <top style="medium"><color theme="4"/></top>
              <bottom style="dashed"><color indexed="23"/></bottom>
            </border>
          </borders>
          <cellStyleXfs count="1">
            <xf numFmtId="0" fontId="1" fillId="2" borderId="1">
              <alignment horizontal="center" vertical="center" wrapText="1"/>
            </xf>
          </cellStyleXfs>
          <cellXfs count="2">
            <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
            <xf xfId="0" applyFont="0" applyFill="1" applyBorder="1" applyAlignment="1"/>
          </cellXfs>
        </styleSheet>`,
      'xl/worksheets/sheet1.xml': `<?xml version="1.0"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <cols>
            <col min="1" max="1" width="20"/>
          </cols>
          <sheetData>
            <row r="1" ht="24" customHeight="1">
              <c r="A1" s="1" t="inlineStr"><is><t>Header</t></is></c>
            </row>
          </sheetData>
        </worksheet>`,
    });

    const parsed = await parseWorkbookBlob(xlsxBlob);
    const sheet = parsed.sheets[0];
    expect(sheet.hasAuthorStyles).toBe(true);
    expect(sheet.colWidthsPx).toEqual([152]);
    expect(sheet.rowHeightsPx).toEqual({ 0: 32 });

    const style = sheet.cellStyles?.['0:0'];
    expect(style?.bold).toBe(true);
    expect(style?.underline).toBe(true);
    expect(style?.strike).toBe(true);
    expect(style?.fontSizePt).toBe(14);
    expect(style?.textColor).toBe('#ff0000'); // indexed="10"
    expect(style?.bgColor).toMatch(/^#[0-9a-f]{6}$/);
    expect(style?.bgColor).not.toBe('#2563eb'); // lightened by tint="0.8"
    expect(style?.hAlign).toBe('center');
    expect(style?.vAlign).toBe('middle');
    expect(style?.wrapText).toBe(true);
    expect(style?.borders).toEqual({
      top: { style: 'medium', color: '#2563eb' },
      bottom: { style: 'dashed', color: '#808080' },
    });
  });

  it('formats XLSX currency, thousands, negative parentheses, scientific, and date patterns', async () => {
    const xlsxBlob = await buildZipBlob({
      'xl/workbook.xml': `<?xml version="1.0"?>
        <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <sheets><sheet name="Formats" sheetId="1" r:id="rId1"/></sheets>
        </workbook>`,
      'xl/_rels/workbook.xml.rels': `<?xml version="1.0"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
        </Relationships>`,
      'xl/styles.xml': `<?xml version="1.0"?>
        <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <numFmts count="5">
            <numFmt numFmtId="164" formatCode="$#,##0.00;($#,##0.00)"/>
            <numFmt numFmtId="165" formatCode="€#,##0"/>
            <numFmt numFmtId="166" formatCode="0.00E+00"/>
            <numFmt numFmtId="167" formatCode="mm/dd/yyyy"/>
            <numFmt numFmtId="168" formatCode="dd/mm/yyyy"/>
          </numFmts>
          <cellXfs count="6">
            <xf numFmtId="0"/>
            <xf numFmtId="164"/>
            <xf numFmtId="165"/>
            <xf numFmtId="166"/>
            <xf numFmtId="167"/>
            <xf numFmtId="168"/>
          </cellXfs>
        </styleSheet>`,
      'xl/worksheets/sheet1.xml': `<?xml version="1.0"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData>
            <row r="1">
              <c r="A1" s="1"><v>1234.5</v></c>
              <c r="B1" s="1"><v>-1234.56</v></c>
              <c r="C1" s="2"><v>9800</v></c>
              <c r="D1" s="3"><v>12345</v></c>
              <c r="E1" s="4"><v>46272</v></c>
              <c r="F1" s="5"><v>46272</v></c>
            </row>
          </sheetData>
        </worksheet>`,
    });

    const parsed = await parseWorkbookBlob(xlsxBlob);
    expect(parsed.sheets[0].rows[0]).toEqual([
      '$1,234.50',
      '($1,234.56)',
      '€9,800',
      '1.23E+4',
      '09/07/2026',
      '07/09/2026',
    ]);
  });

  it('parses ODS styles.xml with parent-style-name inheritance, borders, alignment, wrap, and dimensions', async () => {
    const odsBlob = await buildZipBlob({
      'styles.xml': `<?xml version="1.0"?>
        <office:document-styles
          xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
          xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
          xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0">
          <office:styles>
            <style:style style:name="BaseHeader" style:family="table-cell">
              <style:table-cell-properties fo:background-color="#E0E7FF" fo:border="1px solid #4338CA" fo:wrap-option="wrap"/>
              <style:text-properties fo:color="#1E1B4B" fo:font-weight="bold" fo:font-size="12pt"/>
              <style:paragraph-properties fo:text-align="center"/>
            </style:style>
          </office:styles>
        </office:document-styles>`,
      'content.xml': `<?xml version="1.0"?>
        <office:document-content
          xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
          xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
          xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"
          xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"
          xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">
          <office:automatic-styles>
            <style:style style:name="co1" style:family="table-column">
              <style:table-column-properties style:column-width="120px"/>
            </style:style>
            <style:style style:name="ro1" style:family="table-row">
              <style:table-row-properties style:row-height="30pt"/>
            </style:style>
            <style:style style:name="ceChild" style:family="table-cell" style:parent-style-name="BaseHeader">
              <style:table-cell-properties style:vertical-align="middle"/>
              <style:text-properties fo:font-style="italic" style:text-underline-style="solid"/>
            </style:style>
          </office:automatic-styles>
          <office:body><office:spreadsheet>
            <table:table table:name="Inherited">
              <table:table-column table:style-name="co1"/>
              <table:table-row table:style-name="ro1">
                <table:table-cell table:style-name="ceChild" office:value-type="string"><text:p>Title</text:p></table:table-cell>
              </table:table-row>
            </table:table>
          </office:spreadsheet></office:body>
        </office:document-content>`,
    });

    const parsed = await parseWorkbookBlob(odsBlob);
    const sheet = parsed.sheets[0];
    expect(sheet.hasAuthorStyles).toBe(true);
    expect(sheet.colWidthsPx).toEqual([120]);
    expect(sheet.rowHeightsPx).toEqual({ 0: 40 });
    expect(sheet.cellStyles?.['0:0']).toEqual({
      bgColor: '#e0e7ff',
      textColor: '#1e1b4b',
      bold: true,
      italic: true,
      underline: true,
      fontSizePt: 12,
      hAlign: 'center',
      vAlign: 'middle',
      wrapText: true,
      borders: {
        top: { style: 'thin', color: '#4338ca' },
        right: { style: 'thin', color: '#4338ca' },
        bottom: { style: 'thin', color: '#4338ca' },
        left: { style: 'thin', color: '#4338ca' },
      },
    });
  });
});
