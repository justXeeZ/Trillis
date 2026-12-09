import type { CSSProperties } from 'react';
import type {
  ParsedSheet,
  SpreadsheetBorderSide,
  SpreadsheetCellStyle,
  SpreadsheetMerge,
} from '@/components/viewer/spreadsheet/csvParser';
import { extractExtension } from '@/lib/materialValidation';

export interface SortState {
  colIdx: number;
  direction: 'asc' | 'desc';
}

export interface IndexedRow {
  rowNumber: number;
  cells: string[];
}

export interface FocusedCellCoord {
  rowIdx: number;
  colIdx: number;
}

export function indexToColumnLetter(index: number): string {
  let n = index + 1;
  let label = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    n = Math.floor((n - 1) / 26);
  }
  return label;
}

export function detectSpreadsheetFormat(
  fileName: string,
  mimeType: string
): 'csv' | 'tsv' | 'xlsx' | 'ods' {
  const ext = extractExtension(fileName);
  const mime = mimeType.split(';')[0].trim().toLowerCase();
  if (ext === '.tsv' || mime === 'text/tab-separated-values') return 'tsv';
  if (ext === '.csv' || mime === 'text/csv' || mime === 'application/csv') return 'csv';
  if (ext === '.ods' || mime === 'application/vnd.oasis.opendocument.spreadsheet') {
    return 'ods';
  }
  return 'xlsx';
}

export function compareCellValues(a: string, b: string, direction: 'asc' | 'desc'): number {
  const aTrim = a.trim();
  const bTrim = b.trim();
  if (!aTrim && !bTrim) return 0;
  if (!aTrim) return 1;
  if (!bTrim) return -1;

  const aNum = Number(aTrim.replace(/%$/, ''));
  const bNum = Number(bTrim.replace(/%$/, ''));
  const aIsPct = aTrim.endsWith('%');
  const bIsPct = bTrim.endsWith('%');

  let cmp: number;
  if (Number.isFinite(aNum) && Number.isFinite(bNum) && aIsPct === bIsPct) {
    cmp = aNum - bNum;
  } else {
    cmp = aTrim.localeCompare(bTrim, undefined, { numeric: true, sensitivity: 'base' });
  }

  return direction === 'asc' ? cmp : -cmp;
}

export function buildMergeMaps(sheet: ParsedSheet): {
  spanMap: Map<string, { rowSpan: number; colSpan: number }>;
  coveredSet: Set<string>;
  mergeAnchorMap: Map<string, SpreadsheetMerge>;
} {
  const spanMap = new Map<string, { rowSpan: number; colSpan: number }>();
  const coveredSet = new Set<string>();
  const mergeAnchorMap = new Map<string, SpreadsheetMerge>();

  if (!sheet.merges) {
    return { spanMap, coveredSet, mergeAnchorMap };
  }

  for (const merge of sheet.merges) {
    const rowSpan = merge.endRow - merge.startRow + 1;
    const colSpan = merge.endCol - merge.startCol + 1;
    if (rowSpan <= 1 && colSpan <= 1) continue;
    spanMap.set(`${merge.startRow}:${merge.startCol}`, { rowSpan, colSpan });
    for (let r = merge.startRow; r <= merge.endRow; r += 1) {
      for (let c = merge.startCol; c <= merge.endCol; c += 1) {
        const key = `${r}:${c}`;
        mergeAnchorMap.set(key, merge);
        if (r !== merge.startRow || c !== merge.startCol) {
          coveredSet.add(key);
        }
      }
    }
  }

  return { spanMap, coveredSet, mergeAnchorMap };
}

function formatBorderCss(side: SpreadsheetBorderSide | undefined): string | undefined {
  if (!side) return undefined;
  const color = side.color ?? 'var(--viewer-sheet-ink)';
  switch (side.style) {
    case 'thin':
      return `1px solid ${color}`;
    case 'medium':
      return `2px solid ${color}`;
    case 'thick':
      return `3px solid ${color}`;
    case 'dashed':
      return `1px dashed ${color}`;
    case 'dotted':
      return `1px dotted ${color}`;
    case 'double':
      return `3px double ${color}`;
    default:
      return `1px solid ${color}`;
  }
}

export function buildCellInlineStyle(
  cellStyle: SpreadsheetCellStyle | undefined,
  zoom: number,
  padX: number,
  padY: number
): CSSProperties {
  const style: CSSProperties = {
    paddingLeft: `${padX}px`,
    paddingRight: `${padX}px`,
    paddingTop: `${padY}px`,
    paddingBottom: `${padY}px`,
  };

  if (!cellStyle) return style;

  if (cellStyle.bgColor) style.backgroundColor = cellStyle.bgColor;
  if (cellStyle.textColor) style.color = cellStyle.textColor;
  if (cellStyle.bold) style.fontWeight = 700;
  if (cellStyle.italic) style.fontStyle = 'italic';

  if (cellStyle.underline || cellStyle.strike) {
    const parts: string[] = [];
    if (cellStyle.underline) parts.push('underline');
    if (cellStyle.strike) parts.push('line-through');
    style.textDecoration = parts.join(' ');
  }

  if (cellStyle.fontSizePt !== undefined) {
    const px = Math.round(cellStyle.fontSizePt * (96 / 72) * zoom * 10) / 10;
    style.fontSize = `${px}px`;
  }

  if (cellStyle.hAlign) style.textAlign = cellStyle.hAlign;
  if (cellStyle.vAlign) style.verticalAlign = cellStyle.vAlign;

  if (cellStyle.borders) {
    const top = formatBorderCss(cellStyle.borders.top);
    const right = formatBorderCss(cellStyle.borders.right);
    const bottom = formatBorderCss(cellStyle.borders.bottom);
    const left = formatBorderCss(cellStyle.borders.left);
    if (top) style.borderTop = top;
    if (right) style.borderRight = right;
    if (bottom) style.borderBottom = bottom;
    if (left) style.borderLeft = left;
  }

  return style;
}

export type CellNavigationKey =
  | 'ArrowUp'
  | 'ArrowDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'Home'
  | 'End';

export function resolveNextFocusedCell(params: {
  current: FocusedCellCoord | null;
  key: CellNavigationKey;
  rowCount: number;
  colCount: number;
  canApplyMerges: boolean;
  mergeAnchorMap: ReadonlyMap<string, SpreadsheetMerge>;
}): FocusedCellCoord | null {
  const { current, key, rowCount, colCount, canApplyMerges, mergeAnchorMap } = params;
  if (rowCount <= 0 || colCount <= 0) return null;
  if (!current) {
    return { rowIdx: 0, colIdx: 0 };
  }

  const clampRow = (r: number) => Math.max(0, Math.min(rowCount - 1, r));
  const clampCol = (c: number) => Math.max(0, Math.min(colCount - 1, c));

  if (!canApplyMerges) {
    switch (key) {
      case 'ArrowUp':
        return { rowIdx: clampRow(current.rowIdx - 1), colIdx: clampCol(current.colIdx) };
      case 'ArrowDown':
        return { rowIdx: clampRow(current.rowIdx + 1), colIdx: clampCol(current.colIdx) };
      case 'ArrowLeft':
        return { rowIdx: clampRow(current.rowIdx), colIdx: clampCol(current.colIdx - 1) };
      case 'ArrowRight':
        return { rowIdx: clampRow(current.rowIdx), colIdx: clampCol(current.colIdx + 1) };
      case 'Home':
        return { rowIdx: clampRow(current.rowIdx), colIdx: 0 };
      case 'End':
        return { rowIdx: clampRow(current.rowIdx), colIdx: colCount - 1 };
    }
  }

  const curMerge = mergeAnchorMap.get(`${current.rowIdx}:${current.colIdx}`);
  const startRow = curMerge ? curMerge.startRow : current.rowIdx;
  const endRow = curMerge ? curMerge.endRow : current.rowIdx;
  const startCol = curMerge ? curMerge.startCol : current.colIdx;
  const endCol = curMerge ? curMerge.endCol : current.colIdx;

  let targetRow = startRow;
  let targetCol = startCol;

  switch (key) {
    case 'ArrowUp':
      if (startRow <= 0) return { rowIdx: startRow, colIdx: startCol };
      targetRow = startRow - 1;
      targetCol = startCol;
      break;
    case 'ArrowDown':
      if (endRow >= rowCount - 1) return { rowIdx: startRow, colIdx: startCol };
      targetRow = endRow + 1;
      targetCol = startCol;
      break;
    case 'ArrowLeft':
      if (startCol <= 0) return { rowIdx: startRow, colIdx: startCol };
      targetRow = startRow;
      targetCol = startCol - 1;
      break;
    case 'ArrowRight':
      if (endCol >= colCount - 1) return { rowIdx: startRow, colIdx: startCol };
      targetRow = startRow;
      targetCol = endCol + 1;
      break;
    case 'Home':
      targetRow = startRow;
      targetCol = 0;
      break;
    case 'End':
      targetRow = startRow;
      targetCol = colCount - 1;
      break;
  }

  targetRow = clampRow(targetRow);
  targetCol = clampCol(targetCol);

  const landedMerge = mergeAnchorMap.get(`${targetRow}:${targetCol}`);
  if (landedMerge) {
    return {
      rowIdx: clampRow(landedMerge.startRow),
      colIdx: clampCol(landedMerge.startCol),
    };
  }
  return { rowIdx: targetRow, colIdx: targetCol };
}
