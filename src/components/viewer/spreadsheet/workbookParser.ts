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

export class WorkbookParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkbookParseError';
  }
}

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

function parseXmlDocument(xmlText: string): Document {
  if (typeof DOMParser === 'undefined') {
    throw new WorkbookParseError('XML parser is unavailable in this environment.');
  }
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const parserErrors = doc.getElementsByTagName('parsererror');
  if (parserErrors.length > 0) {
    throw new WorkbookParseError(
      'Workbook contains malformed XML and could not be parsed.'
    );
  }
  return doc;
}

function matchesLocalName(node: Element, localName: string): boolean {
  if (node.localName === localName) return true;
  if (node.nodeName === localName) return true;
  return node.nodeName.endsWith(`:${localName}`);
}

function childrenByLocalName(parent: Element, localName: string): Element[] {
  const result: Element[] = [];
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (matchesLocalName(child, localName)) {
      result.push(child);
    }
  }
  return result;
}

function firstChildByLocalName(parent: Element, localName: string): Element | null {
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (matchesLocalName(child, localName)) {
      return child;
    }
  }
  return null;
}

function descendantsByLocalName(root: Document | Element, localName: string): Element[] {
  const all = root.getElementsByTagName('*');
  const result: Element[] = [];
  for (let i = 0; i < all.length; i += 1) {
    const el = all[i];
    if (matchesLocalName(el, localName)) {
      result.push(el);
    }
  }
  return result;
}

function getAttr(el: Element, localName: string, ...qualifiedNames: string[]): string | null {
  for (const qName of qualifiedNames) {
    const direct = el.getAttribute(qName);
    if (direct !== null) return direct;
  }
  const byLocal = el.getAttribute(localName);
  if (byLocal !== null) return byLocal;
  for (let i = 0; i < el.attributes.length; i += 1) {
    const attr = el.attributes[i];
    if (attr.localName === localName || attr.name.endsWith(`:${localName}`)) {
      return attr.value;
    }
  }
  return null;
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

interface XlsxStyles {
  cellXfFormatKinds: Array<'general' | 'date' | 'percentage'>;
  cellXfPercentDecimals: Array<number>;
  cellXfStyles: Array<SpreadsheetCellStyle | undefined>;
}

const DEFAULT_OOXML_THEME_HEX: readonly string[] = [
  '#ffffff',
  '#000000',
  '#e7e6e6',
  '#44546a',
  '#4472c4',
  '#ed7d31',
  '#a5a5a5',
  '#ffc000',
  '#5b9bd5',
  '#70ad47',
];

const SAFE_HEX6_RE = /^#[0-9a-f]{6}$/i;

function normalizeSafeHexColor(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (SAFE_HEX6_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^[0-9a-f]{6}$/i.test(trimmed)) {
    return `#${trimmed.toLowerCase()}`;
  }
  if (/^[0-9a-f]{8}$/i.test(trimmed)) {
    const alpha = trimmed.slice(0, 2).toLowerCase();
    if (alpha === '00') return undefined;
    return `#${trimmed.slice(2).toLowerCase()}`;
  }
  return undefined;
}

function resolveXlsxColorElement(el: Element | null | undefined): string | undefined {
  if (!el) return undefined;
  const rgb = normalizeSafeHexColor(getAttr(el, 'rgb'));
  if (rgb) return rgb;
  const themeRaw = getAttr(el, 'theme');
  if (themeRaw !== null) {
    const themeIdx = Number.parseInt(themeRaw, 10);
    if (Number.isFinite(themeIdx) && themeIdx >= 0 && themeIdx < DEFAULT_OOXML_THEME_HEX.length) {
      return DEFAULT_OOXML_THEME_HEX[themeIdx];
    }
  }
  return undefined;
}

const BUILTIN_DATE_FMT_IDS = new Set<number>([
  14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46,
  47, 50, 51, 52, 53, 54, 55, 56, 57, 58,
]);

function stripQuotedAndBracketedTokens(formatCode: string): string {
  return formatCode
    .replace(/"[^"]*"/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\\./g, '');
}

function classifyFormatCode(
  numFmtId: number,
  customFormats: Map<number, string>
): { kind: 'general' | 'date' | 'percentage'; percentDecimals: number } {
  if (numFmtId === 9) return { kind: 'percentage', percentDecimals: 0 };
  if (numFmtId === 10) return { kind: 'percentage', percentDecimals: 2 };
  if (BUILTIN_DATE_FMT_IDS.has(numFmtId)) {
    return { kind: 'date', percentDecimals: 0 };
  }

  const code = customFormats.get(numFmtId);
  if (!code) return { kind: 'general', percentDecimals: 0 };

  const cleaned = stripQuotedAndBracketedTokens(code);
  if (cleaned.includes('%')) {
    const dotMatch = /\.([0#]+)/.exec(cleaned);
    const decimals = dotMatch ? dotMatch[1].length : 0;
    return { kind: 'percentage', percentDecimals: decimals };
  }

  if (/[ymdhis]/i.test(cleaned) && !/[#?0]\.0*[eE]/.test(cleaned)) {
    return { kind: 'date', percentDecimals: 0 };
  }

  return { kind: 'general', percentDecimals: 0 };
}

function parseXlsxStyles(stylesXml: string): XlsxStyles {
  const doc = parseXmlDocument(stylesXml);
  const customFormats = new Map<number, string>();

  for (const numFmt of descendantsByLocalName(doc, 'numFmt')) {
    const idRaw = getAttr(numFmt, 'numFmtId');
    const code = getAttr(numFmt, 'formatCode');
    if (idRaw !== null && code !== null) {
      const id = Number.parseInt(idRaw, 10);
      if (Number.isFinite(id)) {
        customFormats.set(id, code);
      }
    }
  }

  const parsedFonts: Array<{ color?: string; bold?: boolean; italic?: boolean }> = [];
  const fontsRoot = descendantsByLocalName(doc, 'fonts')[0];
  if (fontsRoot) {
    for (const fontEl of childrenByLocalName(fontsRoot, 'font')) {
      const boldEl = firstChildByLocalName(fontEl, 'b');
      const italicEl = firstChildByLocalName(fontEl, 'i');
      const colorEl = firstChildByLocalName(fontEl, 'color');
      const bold =
        boldEl !== null && getAttr(boldEl, 'val') !== '0' && getAttr(boldEl, 'val') !== 'false';
      const italic =
        italicEl !== null &&
        getAttr(italicEl, 'val') !== '0' &&
        getAttr(italicEl, 'val') !== 'false';
      const color = resolveXlsxColorElement(colorEl);
      parsedFonts.push({
        color,
        bold: bold || undefined,
        italic: italic || undefined,
      });
    }
  }

  const parsedFills: Array<string | undefined> = [];
  const fillsRoot = descendantsByLocalName(doc, 'fills')[0];
  if (fillsRoot) {
    for (const fillEl of childrenByLocalName(fillsRoot, 'fill')) {
      const patternFill = firstChildByLocalName(fillEl, 'patternFill');
      const patternType = patternFill ? getAttr(patternFill, 'patternType') : null;
      if (patternFill && patternType === 'solid') {
        const fgColor = firstChildByLocalName(patternFill, 'fgColor');
        parsedFills.push(resolveXlsxColorElement(fgColor));
      } else {
        parsedFills.push(undefined);
      }
    }
  }

  const cellXfFormatKinds: Array<'general' | 'date' | 'percentage'> = [];
  const cellXfPercentDecimals: number[] = [];
  const cellXfStyles: Array<SpreadsheetCellStyle | undefined> = [];

  const cellXfsList = descendantsByLocalName(doc, 'cellXfs');
  if (cellXfsList.length > 0) {
    const xfs = childrenByLocalName(cellXfsList[0], 'xf');
    for (const xf of xfs) {
      const numFmtIdRaw = getAttr(xf, 'numFmtId');
      const numFmtId = numFmtIdRaw !== null ? Number.parseInt(numFmtIdRaw, 10) : 0;
      const classified = classifyFormatCode(
        Number.isFinite(numFmtId) ? numFmtId : 0,
        customFormats
      );
      cellXfFormatKinds.push(classified.kind);
      cellXfPercentDecimals.push(classified.percentDecimals);

      const fontIdRaw = getAttr(xf, 'fontId');
      const fillIdRaw = getAttr(xf, 'fillId');
      const fontIdx = fontIdRaw !== null ? Number.parseInt(fontIdRaw, 10) : -1;
      const fillIdx = fillIdRaw !== null ? Number.parseInt(fillIdRaw, 10) : -1;
      const font = fontIdx >= 0 && fontIdx < parsedFonts.length ? parsedFonts[fontIdx] : undefined;
      const bgColor = fillIdx >= 0 && fillIdx < parsedFills.length ? parsedFills[fillIdx] : undefined;

      if (bgColor || font?.color || font?.bold || font?.italic) {
        cellXfStyles.push({
          bgColor,
          textColor: font?.color,
          bold: font?.bold,
          italic: font?.italic,
        });
      } else {
        cellXfStyles.push(undefined);
      }
    }
  }

  return { cellXfFormatKinds, cellXfPercentDecimals, cellXfStyles };
}

function parseSharedStrings(sharedStringsXml: string): string[] {
  const doc = parseXmlDocument(sharedStringsXml);
  const strings: string[] = [];
  const siNodes = descendantsByLocalName(doc, 'si');

  for (const si of siNodes) {
    const runs = childrenByLocalName(si, 'r');
    if (runs.length > 0) {
      let combined = '';
      for (const run of runs) {
        const t = firstChildByLocalName(run, 't');
        if (t?.textContent) {
          combined += t.textContent;
        }
      }
      strings.push(combined);
    } else {
      const tNodes = childrenByLocalName(si, 't');
      let combined = '';
      for (const t of tNodes) {
        if (t.textContent) {
          combined += t.textContent;
        }
      }
      strings.push(combined);
    }
  }

  return strings;
}

function formatExcelSerialDate(serial: number, date1904: boolean): string {
  if (!Number.isFinite(serial)) return '';
  if (serial < 0) return String(serial);

  const wholeDays = Math.floor(serial);
  const fracDay = serial - wholeDays;

  let baseUtcMs: number;
  if (date1904) {
    baseUtcMs = Date.UTC(1904, 0, 1) + wholeDays * 86_400_000;
  } else {
    // Excel 1900 epoch treats 1900 as a leap year (serial 60 = Feb 29, 1900).
    const adjustedDays = wholeDays > 60 ? wholeDays : wholeDays + 1;
    baseUtcMs = Date.UTC(1899, 11, 30) + adjustedDays * 86_400_000;
  }

  const totalSeconds = Math.round(fracDay * 86_400);
  const dateObj = new Date(baseUtcMs + totalSeconds * 1000);
  const yyyy = dateObj.getUTCFullYear();
  const mm = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getUTCDate()).padStart(2, '0');

  if (totalSeconds <= 0) {
    return `${yyyy}-${mm}-${dd}`;
  }
  const hh = String(dateObj.getUTCHours()).padStart(2, '0');
  const min = String(dateObj.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function formatNumericValue(
  rawValue: string,
  styleIdx: number | null,
  styles: XlsxStyles,
  date1904: boolean
): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return trimmed;

  if (styleIdx !== null && styleIdx >= 0 && styleIdx < styles.cellXfFormatKinds.length) {
    const kind = styles.cellXfFormatKinds[styleIdx];
    if (kind === 'date') {
      return formatExcelSerialDate(num, date1904);
    }
    if (kind === 'percentage') {
      const decimals = styles.cellXfPercentDecimals[styleIdx] ?? 1;
      const pct = Number((num * 100).toPrecision(12));
      return `${pct.toFixed(decimals)}%`;
    }
  }

  const clean = Number(num.toPrecision(12));
  return String(clean);
}

function extractInlineString(cellEl: Element): string {
  const isEl = firstChildByLocalName(cellEl, 'is');
  if (!isEl) return '';
  const runs = childrenByLocalName(isEl, 'r');
  if (runs.length > 0) {
    return runs
      .map((run) => firstChildByLocalName(run, 't')?.textContent ?? '')
      .join('');
  }
  return childrenByLocalName(isEl, 't')
    .map((t) => t.textContent ?? '')
    .join('');
}

function parseXlsxWorksheet(
  sheetXml: string,
  sheetName: string,
  sharedStrings: readonly string[],
  styles: XlsxStyles,
  date1904: boolean
): ParsedSheet {
  const doc = parseXmlDocument(sheetXml);
  const rowCellMaps = new Map<number, Map<number, string>>();
  const cellStyles: Record<string, SpreadsheetCellStyle> = {};
  let hasAnyCellStyle = false;
  let maxRowIdx = -1;
  let maxColIdx = -1;

  const sheetDataList = descendantsByLocalName(doc, 'sheetData');
  if (sheetDataList.length > 0) {
    const rowElements = childrenByLocalName(sheetDataList[0], 'row');
    let nextRowIdx = 0;

    for (const rowEl of rowElements) {
      const rowAttr = getAttr(rowEl, 'r');
      const parsedRowIdx =
        rowAttr !== null ? Number.parseInt(rowAttr, 10) - 1 : nextRowIdx;
      const rowIdx =
        Number.isFinite(parsedRowIdx) && parsedRowIdx >= 0 ? parsedRowIdx : nextRowIdx;
      nextRowIdx = rowIdx + 1;

      if (rowIdx > maxRowIdx) maxRowIdx = rowIdx;

      const cellElements = childrenByLocalName(rowEl, 'c');
      let nextColIdx = 0;

      for (const cellEl of cellElements) {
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
        const vEl = firstChildByLocalName(cellEl, 'v');
        const rawV = vEl?.textContent ?? '';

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
          displayValue = formatNumericValue(rawV, styleIdx, styles, date1904);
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
          styleIdx < styles.cellXfStyles.length &&
          cellRowIdx < MAX_SPREADSHEET_ROWS &&
          cellColIdx < MAX_SPREADSHEET_COLS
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

  return {
    name: sheetName,
    rows,
    totalRows,
    totalCols,
    truncated: totalRows > MAX_SPREADSHEET_ROWS || totalCols > MAX_SPREADSHEET_COLS,
    merges: merges.length > 0 ? merges : undefined,
    cellStyles: hasAnyCellStyle ? cellStyles : undefined,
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
  const relsEntry = entryMap.get('xl/_rels/workbook.xml.rels');
  if (relsEntry) {
    const relsXml = await readZipEntryText(relsEntry, zip, budget);
    const relsDoc = parseXmlDocument(relsXml);
    for (const relEl of descendantsByLocalName(relsDoc, 'Relationship')) {
      const id = getAttr(relEl, 'Id');
      const target = getAttr(relEl, 'Target');
      if (!id || !target || isReservedPrototypeKey(id)) continue;
      const normalized = normalizeArchiveTargetPath('xl', target);
      if (normalized) {
        relMap.set(id, normalized);
      }
    }
  }

  let sharedStrings: string[] = [];
  const sharedStringsEntry = entryMap.get('xl/sharedStrings.xml');
  if (sharedStringsEntry) {
    const sharedStringsXml = await readZipEntryText(sharedStringsEntry, zip, budget);
    sharedStrings = parseSharedStrings(sharedStringsXml);
  }

  let styles: XlsxStyles = { cellXfFormatKinds: [], cellXfPercentDecimals: [], cellXfStyles: [] };
  const stylesEntry = entryMap.get('xl/styles.xml');
  if (stylesEntry) {
    const stylesXml = await readZipEntryText(stylesEntry, zip, budget);
    styles = parseXlsxStyles(stylesXml);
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

  return {
    format: 'xlsx',
    sheets,
  };
}

function parsePositiveIntAttr(raw: string | null, fallback = 1): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

function extractOdsCellText(cellEl: Element): string {
  const paragraphs = descendantsByLocalName(cellEl, 'p');
  if (paragraphs.length > 0) {
    return paragraphs.map((p) => p.textContent ?? '').join('\n');
  }

  const valueType = getAttr(cellEl, 'value-type', 'office:value-type');
  if (valueType === 'percentage') {
    const rawVal = getAttr(cellEl, 'value', 'office:value');
    const num = rawVal !== null ? Number(rawVal) : Number.NaN;
    if (Number.isFinite(num)) {
      return `${Number((num * 100).toPrecision(12))}%`;
    }
  } else if (valueType === 'date') {
    const dateVal = getAttr(cellEl, 'date-value', 'office:date-value');
    if (dateVal) return dateVal;
  } else if (valueType === 'boolean') {
    const boolVal = getAttr(cellEl, 'boolean-value', 'office:boolean-value');
    if (boolVal) return boolVal.toUpperCase();
  } else if (valueType === 'float' || valueType === 'currency') {
    const rawVal = getAttr(cellEl, 'value', 'office:value');
    if (rawVal !== null) return rawVal;
  }

  return '';
}

interface OdsColRun {
  value: string;
  repeat: number;
  style?: SpreadsheetCellStyle;
}

interface OdsRowRun {
  cells: string[];
  styles: Array<SpreadsheetCellStyle | undefined>;
  totalColsInRow: number;
  repeat: number;
  isEmpty: boolean;
}

function parseOdsCellStyles(doc: Document): Map<string, SpreadsheetCellStyle> {
  const styleMap = new Map<string, SpreadsheetCellStyle>();
  for (const styleEl of descendantsByLocalName(doc, 'style')) {
    const name = getAttr(styleEl, 'name', 'style:name');
    const family = getAttr(styleEl, 'family', 'style:family');
    if (!name || isReservedPrototypeKey(name) || (family && family !== 'table-cell')) {
      continue;
    }
    const cellProps = firstChildByLocalName(styleEl, 'table-cell-properties');
    const textProps = firstChildByLocalName(styleEl, 'text-properties');
    const bgColor = normalizeSafeHexColor(
      cellProps ? getAttr(cellProps, 'background-color', 'fo:background-color') : null
    );
    const textColor = normalizeSafeHexColor(
      textProps ? getAttr(textProps, 'color', 'fo:color') : null
    );
    const fontWeight = textProps ? getAttr(textProps, 'font-weight', 'fo:font-weight') : null;
    const fontStyle = textProps ? getAttr(textProps, 'font-style', 'fo:font-style') : null;
    const bold = fontWeight === 'bold' ? true : undefined;
    const italic = fontStyle === 'italic' ? true : undefined;

    if (bgColor || textColor || bold || italic) {
      styleMap.set(name, { bgColor, textColor, bold, italic });
    }
  }
  return styleMap;
}

function parseOdsContentXml(contentXml: string): ParsedWorkbook {
  const doc = parseXmlDocument(contentXml);
  const odsStyleMap = parseOdsCellStyles(doc);
  const tableElements = descendantsByLocalName(doc, 'table');
  const sheets: ParsedSheet[] = [];

  for (let tableIdx = 0; tableIdx < tableElements.length; tableIdx += 1) {
    const tableEl = tableElements[tableIdx];
    const sheetName = getAttr(tableEl, 'name', 'table:name') ?? `Sheet${tableIdx + 1}`;
    const rowElements = childrenByLocalName(tableEl, 'table-row');

    const rowRuns: OdsRowRun[] = [];
    const merges: SpreadsheetMerge[] = [];
    let currentRowCursor = 0;

    for (const rowEl of rowElements) {
      const rowRepeat = parsePositiveIntAttr(
        getAttr(rowEl, 'number-rows-repeated', 'table:number-rows-repeated'),
        1
      );

      const colRuns: OdsColRun[] = [];
      let colCursorForMerge = 0;
      for (let i = 0; i < rowEl.children.length; i += 1) {
        const cellEl = rowEl.children[i];
        const isCell = matchesLocalName(cellEl, 'table-cell');
        const isCovered = matchesLocalName(cellEl, 'covered-table-cell');
        if (!isCell && !isCovered) continue;

        const colRepeat = parsePositiveIntAttr(
          getAttr(cellEl, 'number-columns-repeated', 'table:number-columns-repeated'),
          1
        );
        const value = isCell ? extractOdsCellText(cellEl) : '';
        const styleName = isCell ? getAttr(cellEl, 'style-name', 'table:style-name') : null;
        const cellStyle =
          styleName && !isReservedPrototypeKey(styleName) ? odsStyleMap.get(styleName) : undefined;

        if (isCell) {
          const colSpan = parsePositiveIntAttr(
            getAttr(cellEl, 'number-columns-spanned', 'table:number-columns-spanned'),
            1
          );
          const rowSpan = parsePositiveIntAttr(
            getAttr(cellEl, 'number-rows-spanned', 'table:number-rows-spanned'),
            1
          );
          if (
            (colSpan > 1 || rowSpan > 1) &&
            currentRowCursor < MAX_SPREADSHEET_ROWS &&
            colCursorForMerge < MAX_SPREADSHEET_COLS
          ) {
            merges.push({
              startRow: currentRowCursor,
              startCol: colCursorForMerge,
              endRow: Math.min(currentRowCursor + rowSpan - 1, MAX_SPREADSHEET_ROWS - 1),
              endCol: Math.min(
                colCursorForMerge + colSpan - 1,
                MAX_SPREADSHEET_COLS - 1
              ),
            });
          }
        }

        colCursorForMerge += colRepeat;
        colRuns.push({ value, repeat: colRepeat, style: cellStyle });
      }

      // Trim trailing empty repeated columns before applying MAX_SPREADSHEET_COLS.
      while (
        colRuns.length > 0 &&
        colRuns[colRuns.length - 1].value === '' &&
        !colRuns[colRuns.length - 1].style
      ) {
        colRuns.pop();
      }

      let totalColsInRow = 0;
      const cells: string[] = [];
      const rowCellStyles: Array<SpreadsheetCellStyle | undefined> = [];
      for (const run of colRuns) {
        totalColsInRow += run.repeat;
        const remainingCapacity = MAX_SPREADSHEET_COLS - cells.length;
        if (remainingCapacity > 0) {
          const countToPush = Math.min(run.repeat, remainingCapacity);
          for (let c = 0; c < countToPush; c += 1) {
            cells.push(run.value);
            rowCellStyles.push(run.style);
          }
        }
      }

      const isEmpty = cells.length === 0;
      rowRuns.push({
        cells,
        styles: rowCellStyles,
        totalColsInRow,
        repeat: rowRepeat,
        isEmpty,
      });
      currentRowCursor += rowRepeat;
    }

    // Trim trailing empty repeated rows before applying MAX_SPREADSHEET_ROWS.
    while (rowRuns.length > 0 && rowRuns[rowRuns.length - 1].isEmpty) {
      rowRuns.pop();
    }

    let totalRows = 0;
    let totalCols = 0;
    const rows: string[][] = [];
    const cellStyles: Record<string, SpreadsheetCellStyle> = {};
    let hasAnyCellStyle = false;

    for (const run of rowRuns) {
      totalRows += run.repeat;
      if (run.totalColsInRow > totalCols) {
        totalCols = run.totalColsInRow;
      }
      const remainingRowCap = MAX_SPREADSHEET_ROWS - rows.length;
      if (remainingRowCap > 0) {
        const countToPush = Math.min(run.repeat, remainingRowCap);
        for (let r = 0; r < countToPush; r += 1) {
          const rowIdx = rows.length;
          rows.push([...run.cells]);
          run.styles.forEach((st, colIdx) => {
            if (st) {
              cellStyles[`${rowIdx}:${colIdx}`] = st;
              hasAnyCellStyle = true;
            }
          });
        }
      }
    }

    const cappedCols = Math.min(totalCols, MAX_SPREADSHEET_COLS);
    for (const row of rows) {
      while (row.length < cappedCols) {
        row.push('');
      }
    }

    sheets.push({
      name: sheetName,
      rows,
      totalRows,
      totalCols,
      truncated: totalRows > MAX_SPREADSHEET_ROWS || totalCols > MAX_SPREADSHEET_COLS,
      merges: merges.length > 0 ? merges : undefined,
      cellStyles: hasAnyCellStyle ? cellStyles : undefined,
    });
  }

  if (sheets.length === 0) {
    throw new WorkbookParseError('No worksheets were found in this ODS file.');
  }

  return {
    format: 'ods',
    sheets,
  };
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
      return parseOdsContentXml(contentXml);
    }

    throw new WorkbookParseError(
      'Unsupported workbook structure. Expected a valid .xlsx or .ods file.'
    );
  } finally {
    await reader.close().catch(() => undefined);
  }
}
