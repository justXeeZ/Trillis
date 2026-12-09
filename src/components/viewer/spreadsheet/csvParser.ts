export const MAX_SPREADSHEET_ROWS = 10_000;
export const MAX_SPREADSHEET_COLS = 100;

export interface SpreadsheetMerge {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export type SpreadsheetBorderStyle =
  | 'thin'
  | 'medium'
  | 'thick'
  | 'dashed'
  | 'dotted'
  | 'double';

export interface SpreadsheetBorderSide {
  style: SpreadsheetBorderStyle;
  color?: string;
}

export interface SpreadsheetBorders {
  top?: SpreadsheetBorderSide;
  right?: SpreadsheetBorderSide;
  bottom?: SpreadsheetBorderSide;
  left?: SpreadsheetBorderSide;
}

export interface SpreadsheetCellStyle {
  bgColor?: string;
  textColor?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  fontSizePt?: number;
  hAlign?: 'left' | 'center' | 'right';
  vAlign?: 'top' | 'middle' | 'bottom';
  wrapText?: boolean;
  borders?: SpreadsheetBorders;
}

export interface ParsedSheet {
  name: string;
  rows: string[][];
  totalRows: number;
  totalCols: number;
  truncated: boolean;
  merges?: SpreadsheetMerge[];
  cellStyles?: Record<string, SpreadsheetCellStyle>;
  colWidthsPx?: number[];
  rowHeightsPx?: Record<number, number>;
  hasAuthorStyles?: boolean;
}

export interface ParsedWorkbook {
  format: 'csv' | 'tsv' | 'xlsx' | 'ods';
  sheets: ParsedSheet[];
}

export function parseDelimitedText(
  rawText: string,
  delimiter: ',' | '\t',
  sheetName = 'Sheet1'
): ParsedSheet {
  const text = rawText.startsWith('\uFEFF') ? rawText.slice(1) : rawText;
  if (text.length === 0) {
    return {
      name: sheetName,
      rows: [],
      totalRows: 0,
      totalCols: 0,
      truncated: false,
    };
  }

  const rows: string[][] = [];
  let totalRows = 0;
  let totalCols = 0;

  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let fieldStarted = false;
  let colCountInRow = 0;

  const commitField = () => {
    colCountInRow += 1;
    if (totalRows < MAX_SPREADSHEET_ROWS && currentRow.length < MAX_SPREADSHEET_COLS) {
      currentRow.push(currentField);
    }
    currentField = '';
    fieldStarted = false;
  };

  const commitRow = () => {
    totalRows += 1;
    if (colCountInRow > totalCols) {
      totalCols = colCountInRow;
    }
    if (rows.length < MAX_SPREADSHEET_ROWS) {
      rows.push(currentRow);
    }
    currentRow = [];
    colCountInRow = 0;
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      currentField += ch;
      i += 1;
      continue;
    }

    if (ch === '"' && !fieldStarted && currentField.length === 0) {
      inQuotes = true;
      fieldStarted = true;
      i += 1;
      continue;
    }

    if (ch === delimiter) {
      commitField();
      i += 1;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i += 2;
      } else {
        i += 1;
      }
      commitField();
      commitRow();
      continue;
    }

    fieldStarted = true;
    currentField += ch;
    i += 1;
  }

  if (inQuotes || fieldStarted || currentField.length > 0 || colCountInRow > 0) {
    commitField();
    commitRow();
  }

  return {
    name: sheetName,
    rows,
    totalRows,
    totalCols,
    truncated: totalRows > MAX_SPREADSHEET_ROWS || totalCols > MAX_SPREADSHEET_COLS,
  };
}

export function serializeRowsToCsv(rows: readonly (readonly string[])[]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          if (
            cell.includes(',') ||
            cell.includes('"') ||
            cell.includes('\n') ||
            cell.includes('\r')
          ) {
            return `"${cell.replace(/"/g, '""')}"`;
          }
          return cell;
        })
        .join(',')
    )
    .join('\n');
}
