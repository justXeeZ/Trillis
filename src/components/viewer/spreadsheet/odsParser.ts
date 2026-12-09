import { isReservedPrototypeKey } from '@/types/course';
import {
  MAX_SPREADSHEET_COLS,
  MAX_SPREADSHEET_ROWS,
  type ParsedSheet,
  type ParsedWorkbook,
  type SpreadsheetBorders,
  type SpreadsheetBorderSide,
  type SpreadsheetBorderStyle,
  type SpreadsheetCellStyle,
  type SpreadsheetMerge,
} from '@/components/viewer/spreadsheet/csvParser';
import { normalizeSafeHexColor } from '@/components/viewer/spreadsheet/xlsxTheme';
import {
  childrenByLocalName,
  descendantsByLocalName,
  firstChildByLocalName,
  getAttr,
  matchesLocalName,
  parsePositiveIntAttr,
  parseXmlDocument,
  WorkbookParseError,
} from '@/components/viewer/spreadsheet/xmlHelpers';

interface OdsStyleEntry {
  family: string;
  parentName?: string;
  cellStyle?: SpreadsheetCellStyle;
  colWidthPx?: number;
  rowHeightPx?: number;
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
  heightPx?: number;
}

function parseOdsLengthToPx(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const match = /^(\d+(?:\.\d+)?)\s*(cm|mm|in|pt|pc|px)$/i.exec(raw.trim());
  if (!match) return undefined;
  const val = Number.parseFloat(match[1]);
  if (!Number.isFinite(val) || val <= 0) return undefined;
  const unit = match[2].toLowerCase();
  switch (unit) {
    case 'px':
      return val;
    case 'pt':
      return val * (96 / 72);
    case 'pc':
      return val * 16;
    case 'in':
      return val * 96;
    case 'cm':
      return val * (96 / 2.54);
    case 'mm':
      return val * (96 / 25.4);
    default:
      return undefined;
  }
}

function parseOdsBorderSide(raw: string | null): SpreadsheetBorderSide | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === 'none') return undefined;

  const tokens = trimmed.split(/\s+/);
  let style: SpreadsheetBorderStyle = 'thin';
  let color: string | undefined;

  for (const tok of tokens) {
    const lower = tok.toLowerCase();
    if (lower === 'none') return undefined;
    if (lower === 'dashed') style = 'dashed';
    else if (lower === 'dotted') style = 'dotted';
    else if (lower === 'double') style = 'double';
    else if (lower === 'solid') {
      if (style === 'thin') style = 'thin';
    } else {
      const lenPx = parseOdsLengthToPx(tok);
      if (lenPx !== undefined) {
        if (lenPx >= 3) style = 'thick';
        else if (lenPx >= 1.8) style = 'medium';
      } else {
        const hex = normalizeSafeHexColor(tok);
        if (hex) color = hex;
      }
    }
  }

  return color ? { style, color } : { style };
}

function parseOdsBorders(cellProps: Element): SpreadsheetBorders | undefined {
  const allSide = parseOdsBorderSide(getAttr(cellProps, 'border', 'fo:border'));
  const top = parseOdsBorderSide(getAttr(cellProps, 'border-top', 'fo:border-top')) ?? allSide;
  const right =
    parseOdsBorderSide(getAttr(cellProps, 'border-right', 'fo:border-right')) ?? allSide;
  const bottom =
    parseOdsBorderSide(getAttr(cellProps, 'border-bottom', 'fo:border-bottom')) ?? allSide;
  const left =
    parseOdsBorderSide(getAttr(cellProps, 'border-left', 'fo:border-left')) ?? allSide;

  if (!top && !right && !bottom && !left) return undefined;
  return {
    ...(top ? { top } : {}),
    ...(right ? { right } : {}),
    ...(bottom ? { bottom } : {}),
    ...(left ? { left } : {}),
  };
}

function parseRawCellStyleFromEl(styleEl: Element): SpreadsheetCellStyle | undefined {
  const cellProps = firstChildByLocalName(styleEl, 'table-cell-properties');
  const textProps = firstChildByLocalName(styleEl, 'text-properties');
  const paraProps = firstChildByLocalName(styleEl, 'paragraph-properties');

  const style: SpreadsheetCellStyle = {};
  let hasAny = false;

  const bgColor = normalizeSafeHexColor(
    cellProps ? getAttr(cellProps, 'background-color', 'fo:background-color') : null
  );
  if (bgColor) {
    style.bgColor = bgColor;
    hasAny = true;
  }

  const textColor = normalizeSafeHexColor(
    textProps ? getAttr(textProps, 'color', 'fo:color') : null
  );
  if (textColor) {
    style.textColor = textColor;
    hasAny = true;
  }

  if (textProps) {
    if (getAttr(textProps, 'font-weight', 'fo:font-weight') === 'bold') {
      style.bold = true;
      hasAny = true;
    }
    if (getAttr(textProps, 'font-style', 'fo:font-style') === 'italic') {
      style.italic = true;
      hasAny = true;
    }
    const underline = getAttr(textProps, 'text-underline-style', 'style:text-underline-style');
    if (underline && underline !== 'none') {
      style.underline = true;
      hasAny = true;
    }
    const strike = getAttr(
      textProps,
      'text-line-through-style',
      'style:text-line-through-style'
    );
    if (strike && strike !== 'none') {
      style.strike = true;
      hasAny = true;
    }
    const fontSizeRaw = getAttr(textProps, 'font-size', 'fo:font-size');
    const ptMatch = fontSizeRaw ? /^(\d+(?:\.\d+)?)pt$/i.exec(fontSizeRaw.trim()) : null;
    if (ptMatch) {
      const pt = Number.parseFloat(ptMatch[1]);
      if (Number.isFinite(pt) && pt >= 6 && pt <= 48) {
        style.fontSizePt = pt;
        hasAny = true;
      }
    }
  }

  if (paraProps) {
    const align = getAttr(paraProps, 'text-align', 'fo:text-align');
    if (align === 'start' || align === 'left') {
      style.hAlign = 'left';
      hasAny = true;
    } else if (align === 'center') {
      style.hAlign = 'center';
      hasAny = true;
    } else if (align === 'end' || align === 'right') {
      style.hAlign = 'right';
      hasAny = true;
    }
  }

  if (cellProps) {
    const vAlign = getAttr(cellProps, 'vertical-align', 'style:vertical-align');
    if (vAlign === 'top' || vAlign === 'middle' || vAlign === 'bottom') {
      style.vAlign = vAlign;
      hasAny = true;
    }
    if (getAttr(cellProps, 'wrap-option', 'fo:wrap-option') === 'wrap') {
      style.wrapText = true;
      hasAny = true;
    }
    const borders = parseOdsBorders(cellProps);
    if (borders) {
      style.borders = borders;
      hasAny = true;
    }
  }

  return hasAny ? style : undefined;
}

function collectStyleEntries(doc: Document, target: Map<string, OdsStyleEntry>): void {
  for (const styleEl of descendantsByLocalName(doc, 'style')) {
    const name = getAttr(styleEl, 'name', 'style:name');
    const family = getAttr(styleEl, 'family', 'style:family') ?? 'table-cell';
    if (!name || isReservedPrototypeKey(name)) continue;

    const parentNameRaw = getAttr(styleEl, 'parent-style-name', 'style:parent-style-name');
    const parentName =
      parentNameRaw && !isReservedPrototypeKey(parentNameRaw) ? parentNameRaw : undefined;

    if (family === 'table-cell') {
      target.set(name, {
        family,
        parentName,
        cellStyle: parseRawCellStyleFromEl(styleEl),
      });
    } else if (family === 'table-column') {
      const colProps = firstChildByLocalName(styleEl, 'table-column-properties');
      const px = parseOdsLengthToPx(
        colProps ? getAttr(colProps, 'column-width', 'style:column-width') : null
      );
      target.set(name, {
        family,
        parentName,
        colWidthPx: px !== undefined ? Math.max(28, Math.min(480, Math.round(px))) : undefined,
      });
    } else if (family === 'table-row') {
      const rowProps = firstChildByLocalName(styleEl, 'table-row-properties');
      const px = parseOdsLengthToPx(
        rowProps ? getAttr(rowProps, 'row-height', 'style:row-height') : null
      );
      target.set(name, {
        family,
        parentName,
        rowHeightPx: px !== undefined ? Math.max(18, Math.min(300, Math.round(px))) : undefined,
      });
    }
  }
}

function resolveInheritedCellStyle(
  name: string,
  entries: ReadonlyMap<string, OdsStyleEntry>,
  cache: Map<string, SpreadsheetCellStyle | undefined>
): SpreadsheetCellStyle | undefined {
  if (cache.has(name)) return cache.get(name);
  const visited = new Set<string>();
  const chain: OdsStyleEntry[] = [];
  let cur: string | undefined = name;

  while (cur && !visited.has(cur)) {
    visited.add(cur);
    const entry = entries.get(cur);
    if (!entry) break;
    chain.unshift(entry);
    cur = entry.parentName;
  }

  const merged: SpreadsheetCellStyle = {};
  let hasAny = false;
  for (const item of chain) {
    if (!item.cellStyle) continue;
    Object.assign(merged, item.cellStyle);
    if (item.cellStyle.borders) {
      merged.borders = { ...merged.borders, ...item.cellStyle.borders };
    }
    hasAny = true;
  }

  const result = hasAny ? merged : undefined;
  cache.set(name, result);
  return result;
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

function extractOdsColumnWidths(
  tableEl: Element,
  entries: ReadonlyMap<string, OdsStyleEntry>
): number[] | undefined {
  const widths: number[] = [];
  let hasCustomWidth = false;

  for (const colEl of childrenByLocalName(tableEl, 'table-column')) {
    const repeat = parsePositiveIntAttr(
      getAttr(colEl, 'number-columns-repeated', 'table:number-columns-repeated'),
      1
    );
    const styleName = getAttr(colEl, 'style-name', 'table:style-name');
    const widthPx =
      styleName && !isReservedPrototypeKey(styleName)
        ? entries.get(styleName)?.colWidthPx
        : undefined;

    const remaining = MAX_SPREADSHEET_COLS - widths.length;
    if (remaining <= 0) break;
    const count = Math.min(repeat, remaining);
    if (widthPx !== undefined) {
      hasCustomWidth = true;
    }
    for (let i = 0; i < count; i += 1) {
      widths.push(widthPx ?? 0);
    }
  }

  return hasCustomWidth ? widths : undefined;
}

export function parseOdsArchiveXml(contentXml: string, stylesXml?: string): ParsedWorkbook {
  const entries = new Map<string, OdsStyleEntry>();
  if (stylesXml) {
    collectStyleEntries(parseXmlDocument(stylesXml), entries);
  }
  const contentDoc = parseXmlDocument(contentXml);
  collectStyleEntries(contentDoc, entries);

  const cellStyleCache = new Map<string, SpreadsheetCellStyle | undefined>();
  const tableElements = descendantsByLocalName(contentDoc, 'table');
  const sheets: ParsedSheet[] = [];

  for (let tableIdx = 0; tableIdx < tableElements.length; tableIdx += 1) {
    const tableEl = tableElements[tableIdx];
    const sheetName = getAttr(tableEl, 'name', 'table:name') ?? `Sheet${tableIdx + 1}`;
    const colWidthsPx = extractOdsColumnWidths(tableEl, entries);
    const rowElements = childrenByLocalName(tableEl, 'table-row');

    const rowRuns: OdsRowRun[] = [];
    const merges: SpreadsheetMerge[] = [];
    let currentRowCursor = 0;

    for (const rowEl of rowElements) {
      const rowRepeat = parsePositiveIntAttr(
        getAttr(rowEl, 'number-rows-repeated', 'table:number-rows-repeated'),
        1
      );
      const rowStyleName = getAttr(rowEl, 'style-name', 'table:style-name');
      const rowHeightPx =
        rowStyleName && !isReservedPrototypeKey(rowStyleName)
          ? entries.get(rowStyleName)?.rowHeightPx
          : undefined;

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
          styleName && !isReservedPrototypeKey(styleName)
            ? resolveInheritedCellStyle(styleName, entries, cellStyleCache)
            : undefined;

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
              endCol: Math.min(colCursorForMerge + colSpan - 1, MAX_SPREADSHEET_COLS - 1),
            });
          }
        }

        colCursorForMerge += colRepeat;
        colRuns.push({ value, repeat: colRepeat, style: cellStyle });
      }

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

      rowRuns.push({
        cells,
        styles: rowCellStyles,
        totalColsInRow,
        repeat: rowRepeat,
        isEmpty: cells.length === 0,
        heightPx: rowHeightPx,
      });
      currentRowCursor += rowRepeat;
    }

    while (rowRuns.length > 0 && rowRuns[rowRuns.length - 1].isEmpty) {
      rowRuns.pop();
    }

    let totalRows = 0;
    let totalCols = 0;
    const rows: string[][] = [];
    const cellStyles: Record<string, SpreadsheetCellStyle> = {};
    const rowHeightsPx: Record<number, number> = {};
    let hasAnyCellStyle = false;
    let hasAnyRowHeight = false;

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
          if (run.heightPx !== undefined) {
            rowHeightsPx[rowIdx] = run.heightPx;
            hasAnyRowHeight = true;
          }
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

    const trimmedColWidths =
      colWidthsPx && cappedCols > 0 ? colWidthsPx.slice(0, cappedCols) : undefined;

    sheets.push({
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
