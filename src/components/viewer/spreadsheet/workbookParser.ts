import type { Entry, FileEntry } from '@zip.js/zip.js';
import { isSafeArchiveEntryPath } from '@/lib/courseZip';
import {
  MAX_ARCHIVE_COMPRESSED_BYTES,
  MAX_ARCHIVE_ENTRY_COUNT,
  MAX_ARCHIVE_UNCOMPRESSED_BYTES,
} from '@/lib/viewerFileClassifier';
import { isReservedPrototypeKey } from '@/types/course';
import {
  MAX_SPREADSHEET_COLS,
  MAX_SPREADSHEET_ROWS,
  type ParsedSheet,
  type ParsedWorkbook,
  type SpreadsheetCellStyle,
  type SpreadsheetMerge,
} from '@/components/viewer/spreadsheet/csvParser';
import { parseOdsArchiveXml } from '@/components/viewer/spreadsheet/odsParser';
import { formatXlsxNumber } from '@/components/viewer/spreadsheet/xlsxNumberFormat';
import {
  parseXlsxStyles,
  type XlsxParsedStyles,
} from '@/components/viewer/spreadsheet/xlsxStyles';
import {
  DEFAULT_OOXML_THEME_HEX,
  parseXlsxThemeXml,
} from '@/components/viewer/spreadsheet/xlsxTheme';
import {
  childrenByLocalName,
  descendantsByLocalName,
  firstChildByLocalName,
  getAttr,
  parseXmlDocument,
  WorkbookParseError,
} from '@/components/viewer/spreadsheet/xmlHelpers';

export { WorkbookParseError };

type ZipJsModule = typeof import('@zip.js/zip.js');

let configuredZipModulePromise: Promise<ZipJsModule> | null = null;

async function loadZipJs(): Promise<ZipJsModule> {
  if (!configuredZipModulePromise) {
    configuredZipModulePromise = import('@zip.js/zip.js').then((zip) => {
      zip.configure({ useWebWorkers: false });
      return zip;
    });
  }
  return configuredZipModulePromise;
}

interface DecompressionBudget {
  actualBytesRead: number;
}

function isFileEntry(entry: Entry): entry is FileEntry {
  return !entry.directory;
}

function measureUtf8Bytes(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).byteLength;
  }
  return text.length * 2;
}

async function readZipEntryText(
  entry: FileEntry,
  zip: ZipJsModule,
  budget: DecompressionBudget
): Promise<string> {
  if (entry.encrypted) {
    throw new WorkbookParseError(
      'Encrypted or password-protected workbooks cannot be previewed in-app.'
    );
  }
  if (
    entry.uncompressedSize > MAX_ARCHIVE_UNCOMPRESSED_BYTES ||
    budget.actualBytesRead + entry.uncompressedSize > MAX_ARCHIVE_UNCOMPRESSED_BYTES
  ) {
    throw new WorkbookParseError(
      'Workbook uncompressed contents exceed the 100 MB safety limit.'
    );
  }

  let text: string;
  try {
    text = await entry.getData(new zip.TextWriter());
  } catch (err) {
    if (err instanceof Error && /encrypt|password/i.test(err.message)) {
      throw new WorkbookParseError(
        'Encrypted or password-protected workbooks cannot be previewed in-app.'
      );
    }
    throw new WorkbookParseError(
      'Workbook appears corrupted or unreadable. Download it to open locally.'
    );
  }

  const byteLen = Math.max(measureUtf8Bytes(text), text.length);
  budget.actualBytesRead += byteLen;
  if (budget.actualBytesRead > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
    throw new WorkbookParseError(
      'Workbook uncompressed contents exceed the 100 MB safety limit.'
    );
  }

  return text;
}

function normalizeArchiveTargetPath(baseDir: string, target: string): string | null {
  const trimmed = target.trim().replace(/\\/g, '/');
  if (!trimmed) return null;

  const rawParts = trimmed.startsWith('/')
    ? trimmed.slice(1).split('/')
    : [...(baseDir ? baseDir.split('/') : []), ...trimmed.split('/')];

  const resolved: string[] = [];
  for (const part of rawParts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (resolved.length === 0) return null;
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }

  const joined = resolved.join('/');
  return isSafeArchiveEntryPath(joined) ? joined : null;
}

function columnLettersToIndex(letters: string): number {
  let index = 0;
  for (let i = 0; i < letters.length; i += 1) {
    const code = letters.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    index = index * 26 + (code - 64);
  }
  return index - 1;
}

function parseCellReference(ref: string): { row: number; col: number } | null {
  const match = /^([A-Za-z]+)(\d+)$/.exec(ref.trim());
  if (!match) return null;
  const col = columnLettersToIndex(match[1].toUpperCase());
  const row = Number.parseInt(match[2], 10) - 1;
  if (col < 0 || row < 0 || !Number.isFinite(row)) return null;
  return { row, col };
}

function parseMergeRange(ref: string): SpreadsheetMerge | null {
  const parts = ref.split(':');
  if (parts.length !== 2) return null;
  const start = parseCellReference(parts[0]);
  const end = parseCellReference(parts[1]);
  if (!start || !end) return null;
  return {
    startRow: Math.min(start.row, end.row),
    startCol: Math.min(start.col, end.col),
    endRow: Math.max(start.row, end.row),
    endCol: Math.max(start.col, end.col),
  };
}

function parseSharedStrings(sharedStringsXml: string): string[] {
  const doc = parseXmlDocument(sharedStringsXml);
  const strings: string[] = [];
  for (const si of descendantsByLocalName(doc, 'si')) {
    const runs = childrenByLocalName(si, 'r');
    if (runs.length > 0) {
      let combined = '';
      for (const run of runs) {
        const t = firstChildByLocalName(run, 't');
        if (t?.textContent) combined += t.textContent;
      }
      strings.push(combined);
    } else {
      let combined = '';
      for (const t of childrenByLocalName(si, 't')) {
        if (t.textContent) combined += t.textContent;
      }
      strings.push(combined);
    }
  }
  return strings;
}

function extractInlineString(cellEl: Element): string {
  const isEl = firstChildByLocalName(cellEl, 'is');
  if (!isEl) return '';
  const runs = childrenByLocalName(isEl, 'r');
  if (runs.length > 0) {
    return runs.map((run) => firstChildByLocalName(run, 't')?.textContent ?? '').join('');
  }
  return childrenByLocalName(isEl, 't').map((t) => t.textContent ?? '').join('');
}

function extractXlsxColWidths(doc: Document): number[] | undefined {
  const colsRoot = descendantsByLocalName(doc, 'cols')[0];
  if (!colsRoot) return undefined;
  const widths: number[] = [];
  let hasWidth = false;

  for (const colEl of childrenByLocalName(colsRoot, 'col')) {
    const minRaw = getAttr(colEl, 'min');
    const maxRaw = getAttr(colEl, 'max');
    const widthRaw = getAttr(colEl, 'width');
    if (!minRaw || !maxRaw || !widthRaw) continue;
    const minCol = Number.parseInt(minRaw, 10) - 1;
    const maxCol = Math.min(Number.parseInt(maxRaw, 10) - 1, MAX_SPREADSHEET_COLS - 1);
    const charWidth = Number.parseFloat(widthRaw);
    if (!Number.isFinite(minCol) || !Number.isFinite(maxCol) || !Number.isFinite(charWidth)) {
      continue;
    }
    if (charWidth <= 0) continue;
    const px = Math.max(28, Math.min(480, Math.round(charWidth * 7 + 12)));
    for (let c = Math.max(0, minCol); c <= maxCol; c += 1) {
      widths[c] = px;
      hasWidth = true;
    }
  }

  return hasWidth ? widths : undefined;
}

function parseXlsxWorksheet(
  sheetXml: string,
  sheetName: string,
  sharedStrings: readonly string[],
  styles: XlsxParsedStyles,
  date1904: boolean
): ParsedSheet {
  const doc = parseXmlDocument(sheetXml);
  const colWidthsPx = extractXlsxColWidths(doc);
  const rowCellMaps = new Map<number, Map<number, string>>();
  const cellStyles: Record<string, SpreadsheetCellStyle> = {};
  const rowHeightsPx: Record<number, number> = {};
  let hasAnyCellStyle = false;
  let hasAnyRowHeight = false;
  let maxRowIdx = -1;
  let maxColIdx = -1;

  const sheetDataList = descendantsByLocalName(doc, 'sheetData');
  if (sheetDataList.length > 0) {
    let nextRowIdx = 0;

    for (const rowEl of childrenByLocalName(sheetDataList[0], 'row')) {
      const rowAttr = getAttr(rowEl, 'r');
      const parsedRowIdx = rowAttr !== null ? Number.parseInt(rowAttr, 10) - 1 : nextRowIdx;
      const rowIdx =
        Number.isFinite(parsedRowIdx) && parsedRowIdx >= 0 ? parsedRowIdx : nextRowIdx;
      nextRowIdx = rowIdx + 1;
      if (rowIdx > maxRowIdx) maxRowIdx = rowIdx;

      const htRaw = getAttr(rowEl, 'ht');
      if (htRaw !== null && rowIdx < MAX_SPREADSHEET_ROWS) {
        const htPt = Number.parseFloat(htRaw);
        if (Number.isFinite(htPt) && htPt > 0) {
          rowHeightsPx[rowIdx] = Math.max(18, Math.min(300, Math.round(htPt * (96 / 72))));
          hasAnyRowHeight = true;
        }
      }

      let nextColIdx = 0;
      for (const cellEl of childrenByLocalName(rowEl, 'c')) {
        const refAttr = getAttr(cellEl, 'r');
        const parsedRef = refAttr ? parseCellReference(refAttr) : null;
        const cellRowIdx = parsedRef ? parsedRef.row : rowIdx;
        const cellColIdx = parsedRef ? parsedRef.col : nextColIdx;
        nextColIdx = cellColIdx + 1;

        if (cellRowIdx > maxRowIdx) maxRowIdx = cellRowIdx;
        if (cellColIdx > maxColIdx) maxColIdx = cellColIdx;
        if (cellRowIdx >= MAX_SPREADSHEET_ROWS || cellColIdx >= MAX_SPREADSHEET_COLS) {
          continue;
        }

        const cellType = getAttr(cellEl, 't') ?? 'n';
        const styleAttr = getAttr(cellEl, 's');
        const styleIdx = styleAttr !== null ? Number.parseInt(styleAttr, 10) : null;
        const rawV = firstChildByLocalName(cellEl, 'v')?.textContent ?? '';

        let displayValue = '';
        if (cellType === 's') {
          const strIdx = Number.parseInt(rawV, 10);
          displayValue =
            Number.isFinite(strIdx) && strIdx >= 0 && strIdx < sharedStrings.length
              ? sharedStrings[strIdx]
              : '';
        } else if (cellType === 'inlineStr') {
          displayValue = extractInlineString(cellEl);
        } else if (cellType === 'b') {
          displayValue = rawV.trim() === '1' ? 'TRUE' : rawV.trim() === '0' ? 'FALSE' : '';
        } else if (cellType === 'e' || cellType === 'str') {
          displayValue = rawV;
        } else {
          const trimmed = rawV.trim();
          if (trimmed) {
            const num = Number(trimmed);
            if (!Number.isFinite(num)) {
              displayValue = trimmed;
            } else {
              const numFmtId =
                styleIdx !== null &&
                Number.isFinite(styleIdx) &&
                styleIdx >= 0 &&
                styleIdx < styles.cellXfNumFmtIds.length
                  ? styles.cellXfNumFmtIds[styleIdx]
                  : 0;
              displayValue = formatXlsxNumber(num, numFmtId, styles.customFormats, date1904);
            }
          }
        }

        let rowMap = rowCellMaps.get(cellRowIdx);
        if (!rowMap) {
          rowMap = new Map<number, string>();
          rowCellMaps.set(cellRowIdx, rowMap);
        }
        rowMap.set(cellColIdx, displayValue);

        if (
          styleIdx !== null &&
          Number.isFinite(styleIdx) &&
          styleIdx >= 0 &&
          styleIdx < styles.cellXfStyles.length
        ) {
          const xfStyle = styles.cellXfStyles[styleIdx];
          if (xfStyle) {
            cellStyles[`${cellRowIdx}:${cellColIdx}`] = xfStyle;
            hasAnyCellStyle = true;
          }
        }
      }
    }
  }

  const totalRows = maxRowIdx >= 0 ? maxRowIdx + 1 : 0;
  const totalCols = maxColIdx >= 0 ? maxColIdx + 1 : 0;
  const cappedRows = Math.min(totalRows, MAX_SPREADSHEET_ROWS);
  const cappedCols = Math.min(totalCols, MAX_SPREADSHEET_COLS);

  const rows: string[][] = [];
  for (let r = 0; r < cappedRows; r += 1) {
    const rowMap = rowCellMaps.get(r);
    const rowArr = new Array<string>(cappedCols).fill('');
    if (rowMap) {
      for (const [colIdx, val] of rowMap.entries()) {
        if (colIdx >= 0 && colIdx < cappedCols) {
          rowArr[colIdx] = val;
        }
      }
    }
    rows.push(rowArr);
  }

  const merges: SpreadsheetMerge[] = [];
  for (const mergeEl of descendantsByLocalName(doc, 'mergeCell')) {
    const ref = getAttr(mergeEl, 'ref');
    if (!ref) continue;
    const range = parseMergeRange(ref);
    if (
      range &&
      range.startRow < MAX_SPREADSHEET_ROWS &&
      range.startCol < MAX_SPREADSHEET_COLS
    ) {
      merges.push({
        startRow: range.startRow,
        startCol: range.startCol,
        endRow: Math.min(range.endRow, MAX_SPREADSHEET_ROWS - 1),
        endCol: Math.min(range.endCol, MAX_SPREADSHEET_COLS - 1),
      });
    }
  }

  const trimmedColWidths =
    colWidthsPx && cappedCols > 0 ? colWidthsPx.slice(0, cappedCols) : undefined;

  return {
    name: sheetName,
    rows,
    totalRows,
    totalCols,
    truncated: totalRows > MAX_SPREADSHEET_ROWS || totalCols > MAX_SPREADSHEET_COLS,
    merges: merges.length > 0 ? merges : undefined,
    cellStyles: hasAnyCellStyle ? cellStyles : undefined,
    colWidthsPx:
      trimmedColWidths && trimmedColWidths.some((w) => w > 0)
        ? trimmedColWidths
        : undefined,
    rowHeightsPx: hasAnyRowHeight ? rowHeightsPx : undefined,
    hasAuthorStyles: hasAnyCellStyle || undefined,
  };
}

async function parseXlsxArchive(
  entryMap: Map<string, FileEntry>,
  zip: ZipJsModule,
  budget: DecompressionBudget
): Promise<ParsedWorkbook> {
  const workbookEntry = entryMap.get('xl/workbook.xml');
  if (!workbookEntry) {
    throw new WorkbookParseError('Invalid XLSX file: missing xl/workbook.xml.');
  }

  const workbookXml = await readZipEntryText(workbookEntry, zip, budget);
  const workbookDoc = parseXmlDocument(workbookXml);

  const workbookPr = descendantsByLocalName(workbookDoc, 'workbookPr')[0];
  const date1904 =
    workbookPr !== undefined &&
    (getAttr(workbookPr, 'date1904') === '1' ||
      getAttr(workbookPr, 'date1904') === 'true');

  const relMap = new Map<string, string>();
  let themePath: string | undefined;
  const relsEntry = entryMap.get('xl/_rels/workbook.xml.rels');
  if (relsEntry) {
    const relsXml = await readZipEntryText(relsEntry, zip, budget);
    const relsDoc = parseXmlDocument(relsXml);
    for (const relEl of descendantsByLocalName(relsDoc, 'Relationship')) {
      const id = getAttr(relEl, 'Id');
      const target = getAttr(relEl, 'Target');
      const relType = getAttr(relEl, 'Type') ?? '';
      if (!id || !target || isReservedPrototypeKey(id)) continue;
      const normalized = normalizeArchiveTargetPath('xl', target);
      if (normalized) {
        relMap.set(id, normalized);
        if (!themePath && relType.endsWith('/theme')) {
          themePath = normalized;
        }
      }
    }
  }

  let themeColors: string[] = [...DEFAULT_OOXML_THEME_HEX];
  const themeEntry = entryMap.get(themePath ?? 'xl/theme/theme1.xml');
  if (themeEntry) {
    const themeXml = await readZipEntryText(themeEntry, zip, budget);
    themeColors = parseXlsxThemeXml(themeXml);
  }

  let sharedStrings: string[] = [];
  const sharedStringsEntry = entryMap.get('xl/sharedStrings.xml');
  if (sharedStringsEntry) {
    const sharedStringsXml = await readZipEntryText(sharedStringsEntry, zip, budget);
    sharedStrings = parseSharedStrings(sharedStringsXml);
  }

  let styles: XlsxParsedStyles = {
    customFormats: new Map(),
    cellXfNumFmtIds: [],
    cellXfStyles: [],
  };
  const stylesEntry = entryMap.get('xl/styles.xml');
  if (stylesEntry) {
    const stylesXml = await readZipEntryText(stylesEntry, zip, budget);
    styles = parseXlsxStyles(stylesXml, themeColors);
  }

  const sheetElements = descendantsByLocalName(workbookDoc, 'sheet');
  const sheets: ParsedSheet[] = [];

  for (let i = 0; i < sheetElements.length; i += 1) {
    const sheetEl = sheetElements[i];
    const name = getAttr(sheetEl, 'name') ?? `Sheet${i + 1}`;
    const rId = getAttr(sheetEl, 'id', 'r:id');
    const targetPath =
      (rId ? relMap.get(rId) : undefined) ?? `xl/worksheets/sheet${i + 1}.xml`;

    const sheetEntry = entryMap.get(targetPath);
    if (!sheetEntry) continue;

    const sheetXml = await readZipEntryText(sheetEntry, zip, budget);
    sheets.push(parseXlsxWorksheet(sheetXml, name, sharedStrings, styles, date1904));
  }

  if (sheets.length === 0) {
    throw new WorkbookParseError('No readable worksheets were found in this workbook.');
  }

  return { format: 'xlsx', sheets };
}

export async function parseWorkbookBlob(blob: Blob): Promise<ParsedWorkbook> {
  if (blob.size > MAX_ARCHIVE_COMPRESSED_BYTES) {
    throw new WorkbookParseError(
      'Workbook exceeds the 25 MB compressed preview limit. Download it to open locally.'
    );
  }

  const zip = await loadZipJs();
  const reader = new zip.ZipReader(new zip.BlobReader(blob));

  try {
    let entries: Entry[];
    try {
      entries = await reader.getEntries();
    } catch (err) {
      if (err instanceof Error && /encrypt|password/i.test(err.message)) {
        throw new WorkbookParseError(
          'Encrypted or password-protected workbooks cannot be previewed in-app.'
        );
      }
      throw new WorkbookParseError(
        'Unable to read workbook archive. Ensure the file is a valid .xlsx or .ods file.'
      );
    }

    if (entries.length > MAX_ARCHIVE_ENTRY_COUNT) {
      throw new WorkbookParseError(
        `Workbook contains too many archive entries (limit: ${MAX_ARCHIVE_ENTRY_COUNT.toLocaleString()}).`
      );
    }

    let declaredUncompressedTotal = 0;
    const entryMap = new Map<string, FileEntry>();

    for (const entry of entries) {
      if (!isSafeArchiveEntryPath(entry.filename)) {
        throw new WorkbookParseError('Workbook archive contains an unsafe entry path.');
      }
      if (!isFileEntry(entry)) continue;

      if (entry.uncompressedSize > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
        throw new WorkbookParseError(
          'Workbook uncompressed contents exceed the 100 MB safety limit.'
        );
      }
      declaredUncompressedTotal += entry.uncompressedSize;
      if (declaredUncompressedTotal > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
        throw new WorkbookParseError(
          'Workbook uncompressed contents exceed the 100 MB safety limit.'
        );
      }

      if (!isReservedPrototypeKey(entry.filename)) {
        entryMap.set(entry.filename, entry);
      }
    }

    const budget: DecompressionBudget = { actualBytesRead: 0 };

    if (entryMap.has('xl/workbook.xml')) {
      return await parseXlsxArchive(entryMap, zip, budget);
    }

    const odsContentEntry = entryMap.get('content.xml');
    if (odsContentEntry) {
      const contentXml = await readZipEntryText(odsContentEntry, zip, budget);
      const odsStylesEntry = entryMap.get('styles.xml');
      const stylesXml = odsStylesEntry
        ? await readZipEntryText(odsStylesEntry, zip, budget)
        : undefined;
      return parseOdsArchiveXml(contentXml, stylesXml);
    }

    throw new WorkbookParseError(
      'Unsupported workbook structure. Expected a valid .xlsx or .ods file.'
    );
  } finally {
    await reader.close().catch(() => undefined);
  }
}
