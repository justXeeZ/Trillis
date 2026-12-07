import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Layers,
  Search,
  WrapText,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import {
  parseDelimitedText,
  serializeRowsToCsv,
  type ParsedSheet,
  type ParsedWorkbook,
} from '@/components/viewer/spreadsheet/csvParser';
import {
  WorkbookParseError,
  parseWorkbookBlob,
} from '@/components/viewer/spreadsheet/workbookParser';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { readBlobAsText } from '@/lib/fileRead';
import { extractExtension } from '@/lib/materialValidation';
import { MAX_TEXT_PREVIEW_BYTES } from '@/lib/viewerFileClassifier';

const WINDOW_THRESHOLD = 200;
const ESTIMATED_ROW_HEIGHT_PX = 34;
const OVERSCAN_ROWS = 15;

interface SortState {
  colIdx: number;
  direction: 'asc' | 'desc';
}

interface IndexedRow {
  rowNumber: number;
  cells: string[];
}

function indexToColumnLetter(index: number): string {
  let n = index + 1;
  let label = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    n = Math.floor((n - 1) / 26);
  }
  return label;
}

function detectSpreadsheetFormat(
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

function compareCellValues(a: string, b: string, direction: 'asc' | 'desc'): number {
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

function buildMergeMaps(sheet: ParsedSheet): {
  spanMap: Map<string, { rowSpan: number; colSpan: number }>;
  coveredSet: Set<string>;
} {
  const spanMap = new Map<string, { rowSpan: number; colSpan: number }>();
  const coveredSet = new Set<string>();
  if (!sheet.merges) {
    return { spanMap, coveredSet };
  }

  for (const merge of sheet.merges) {
    const rowSpan = merge.endRow - merge.startRow + 1;
    const colSpan = merge.endCol - merge.startCol + 1;
    if (rowSpan <= 1 && colSpan <= 1) continue;
    spanMap.set(`${merge.startRow}:${merge.startCol}`, { rowSpan, colSpan });
    for (let r = merge.startRow; r <= merge.endRow; r += 1) {
      for (let c = merge.startCol; c <= merge.endCol; c += 1) {
        if (r !== merge.startRow || c !== merge.startCol) {
          coveredSet.add(`${r}:${c}`);
        }
      }
    }
  }

  return { spanMap, coveredSet };
}

export function SpreadsheetViewerView({
  source,
  onDownload,
  errorFallback,
}: ViewerRenderProps) {
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [wrapCells, setWrapCells] = useState(false);
  const [sortState, setSortState] = useState<SortState | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(600);

  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const { copied, copy } = useCopyToClipboard();

  const storedSource = source.kind === 'stored' ? source : null;

  useEffect(() => {
    setWorkbook(null);
    setLoadError(null);
    setActiveSheetIdx(0);
    setSearchQuery('');
    setSortState(null);
    setScrollTop(0);

    if (!storedSource) return;

    const format = detectSpreadsheetFormat(storedSource.fileName, storedSource.mimeType);

    if (format === 'csv' || format === 'tsv') {
      if (storedSource.textTooLarge) return;

      const delimiter = format === 'tsv' ? '\t' : ',';
      if (storedSource.textContent !== undefined) {
        const sheet = parseDelimitedText(storedSource.textContent, delimiter);
        setWorkbook({ format, sheets: [sheet] });
        return;
      }

      if (storedSource.blob.size > MAX_TEXT_PREVIEW_BYTES) {
        return;
      }

      let cancelled = false;
      readBlobAsText(storedSource.blob)
        .then((text) => {
          if (!cancelled) {
            const sheet = parseDelimitedText(text, delimiter);
            setWorkbook({ format, sheets: [sheet] });
          }
        })
        .catch(() => {
          if (!cancelled) {
            setLoadError(`Unable to read "${storedSource.fileName}".`);
          }
        });

      return () => {
        cancelled = true;
      };
    }

    let cancelled = false;
    parseWorkbookBlob(storedSource.blob)
      .then((parsed) => {
        if (!cancelled) {
          setWorkbook(parsed);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof WorkbookParseError) {
            setLoadError(err.message);
          } else {
            setLoadError(
              `Unable to parse "${storedSource.fileName}". Download it to open locally.`
            );
          }
        }
      });

    return () => {
      cancelled = true;
    };
  }, [storedSource]);

  useEffect(() => {
    const container = tableContainerRef.current;
    if (!container) return;

    const updateHeight = () => {
      if (container.clientHeight > 0) {
        setViewportHeight(container.clientHeight);
      }
    };
    updateHeight();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(container);
    return () => observer.disconnect();
  }, [workbook, activeSheetIdx]);

  const activeSheet = workbook?.sheets[activeSheetIdx] ?? workbook?.sheets[0] ?? null;

  const colCount = useMemo(() => {
    if (!activeSheet) return 0;
    let maxLen = activeSheet.totalCols > 0 ? Math.min(activeSheet.totalCols, 100) : 0;
    for (const row of activeSheet.rows) {
      if (row.length > maxLen) maxLen = row.length;
    }
    return maxLen;
  }, [activeSheet]);

  const columnLetters = useMemo(
    () => Array.from({ length: colCount }, (_, idx) => indexToColumnLetter(idx)),
    [colCount]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const processedRows = useMemo<IndexedRow[]>(() => {
    if (!activeSheet) return [];
    const indexed: IndexedRow[] = [];
    for (let i = 0; i < activeSheet.rows.length; i += 1) {
      const row = activeSheet.rows[i];
      if (normalizedQuery) {
        const matches = row.some((cell) => cell.toLowerCase().includes(normalizedQuery));
        if (!matches) continue;
      }
      indexed.push({ rowNumber: i + 1, cells: row });
    }

    if (sortState) {
      const { colIdx, direction } = sortState;
      indexed.sort((a, b) =>
        compareCellValues(a.cells[colIdx] ?? '', b.cells[colIdx] ?? '', direction)
      );
    }

    return indexed;
  }, [activeSheet, normalizedQuery, sortState]);

  const canApplyMerges = !normalizedQuery && sortState === null;

  const { spanMap, coveredSet } = useMemo(() => {
    if (!activeSheet || !canApplyMerges) {
      return {
        spanMap: new Map<string, { rowSpan: number; colSpan: number }>(),
        coveredSet: new Set<string>(),
      };
    }
    return buildMergeMaps(activeSheet);
  }, [activeSheet, canApplyMerges]);

  if (!storedSource) {
    return (
      <>
        {errorFallback ?? (
          <ViewerErrorCard
            title="Preview unavailable"
            message="Spreadsheet preview is only supported for stored course files."
          />
        )}
      </>
    );
  }

  const format = detectSpreadsheetFormat(storedSource.fileName, storedSource.mimeType);
  const isDelimitedTooLarge =
    (format === 'csv' || format === 'tsv') &&
    (storedSource.textTooLarge ||
      (storedSource.textContent === undefined &&
        storedSource.blob.size > MAX_TEXT_PREVIEW_BYTES));

  if (isDelimitedTooLarge) {
    return (
      <ViewerErrorCard
        title="File exceeds 2 MB preview limit"
        message={`"${storedSource.fileName}" is too large for inline spreadsheet preview. Download it to open locally.`}
        onDownload={onDownload}
      />
    );
  }

  if (loadError) {
    return (
      <ViewerErrorCard
        title="Unable to preview spreadsheet"
        message={loadError}
        onDownload={onDownload}
      />
    );
  }

  if (!workbook || !activeSheet) {
    return <ViewerLoadingState label="Loading spreadsheet..." />;
  }

  const handleSortColumn = (colIdx: number) => {
    setSortState((prev) => {
      if (!prev || prev.colIdx !== colIdx) {
        return { colIdx, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { colIdx, direction: 'desc' };
      }
      return null;
    });
  };

  const handleSelectSheet = (idx: number) => {
    setActiveSheetIdx(idx);
    setSortState(null);
    setScrollTop(0);
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  };

  const shouldWindow = processedRows.length > WINDOW_THRESHOLD && !wrapCells;
  let startRowIdx = 0;
  let endRowIdx = processedRows.length;
  let topSpacerPx = 0;
  let bottomSpacerPx = 0;

  if (shouldWindow) {
    const visibleCount = Math.max(
      1,
      Math.ceil(viewportHeight / ESTIMATED_ROW_HEIGHT_PX)
    );
    startRowIdx = Math.max(
      0,
      Math.floor(scrollTop / ESTIMATED_ROW_HEIGHT_PX) - OVERSCAN_ROWS
    );
    endRowIdx = Math.min(
      processedRows.length,
      startRowIdx + visibleCount + OVERSCAN_ROWS * 2
    );
    topSpacerPx = startRowIdx * ESTIMATED_ROW_HEIGHT_PX;
    bottomSpacerPx = (processedRows.length - endRowIdx) * ESTIMATED_ROW_HEIGHT_PX;
  }

  const visibleRows = processedRows.slice(startRowIdx, endRowIdx);
  const csvExportText = serializeRowsToCsv(processedRows.map((row) => row.cells));

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-1)]">
      <ViewerToolbar
        left={
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setScrollTop(0);
                }}
                placeholder="Filter rows..."
                aria-label="Filter spreadsheet rows"
                className="h-7 w-40 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] pl-7 pr-6 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-focus)] focus:outline-none sm:w-52"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear filter"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1.5 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
              {normalizedQuery
                ? `${processedRows.length.toLocaleString()} / ${activeSheet.rows.length.toLocaleString()} rows`
                : `${activeSheet.totalRows.toLocaleString()} × ${activeSheet.totalCols.toLocaleString()}`}
            </span>

            {activeSheet.truncated && (
              <span
                role="status"
                className="rounded border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warning-text)]"
              >
                Capped at 10,000 × 100
              </span>
            )}
          </div>
        }
        right={
          <>
            <ViewerToolbarButton
              active={wrapCells}
              aria-pressed={wrapCells}
              onClick={() => setWrapCells((prev) => !prev)}
            >
              <WrapText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Wrap</span>
            </ViewerToolbarButton>
            <Button
              variant="secondary"
              size="xs"
              touchTarget44
              onClick={() => void copy(csvExportText)}
              className="gap-1 px-2.5"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span role="status" aria-live="polite">
                {copied ? 'Copied' : 'Copy CSV'}
              </span>
            </Button>
          </>
        }
      />

      <div
        ref={tableContainerRef}
        onScroll={(e) => {
          if (shouldWindow) {
            setScrollTop(e.currentTarget.scrollTop);
          }
        }}
        className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[var(--surface-1)]"
      >
        {processedRows.length === 0 || colCount === 0 ? (
          <div className="flex h-full min-h-[240px] items-center justify-center p-6 text-xs text-[var(--text-muted)]">
            {normalizedQuery
              ? 'No matching rows found.'
              : 'This worksheet is empty.'}
          </div>
        ) : (
          <table className="w-max min-w-full border-collapse text-xs text-[var(--text-primary)]">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-30 w-12 min-w-12 border-b border-r border-[var(--border-subtle)] bg-[var(--surface-2)] px-2 py-1.5 text-center font-mono text-[11px] font-semibold text-[var(--text-muted)]"
                >
                  #
                </th>
                {columnLetters.map((letter, colIdx) => {
                  const isSorted = sortState?.colIdx === colIdx;
                  const ariaSort = isSorted
                    ? sortState.direction === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none';
                  return (
                    <th
                      key={letter}
                      scope="col"
                      aria-sort={ariaSort}
                      className="sticky top-0 z-20 border-b border-r border-[var(--border-subtle)] bg-[var(--surface-2)] p-0 font-mono text-[11px] font-semibold text-[var(--text-secondary)]"
                    >
                      <button
                        type="button"
                        onClick={() => handleSortColumn(colIdx)}
                        aria-label={`Sort column ${letter}`}
                        className={`${TOUCH_TARGET_44_CLASS} flex w-full items-center justify-between gap-1.5 px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--border-focus)]`}
                      >
                        <span>{letter}</span>
                        {isSorted ? (
                          sortState.direction === 'asc' ? (
                            <ArrowUp
                              className="h-3 w-3 shrink-0 text-[var(--accent-purple)]"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowDown
                              className="h-3 w-3 shrink-0 text-[var(--accent-purple)]"
                              aria-hidden="true"
                            />
                          )
                        ) : (
                          <ArrowUpDown
                            className="h-3 w-3 shrink-0 opacity-40"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {topSpacerPx > 0 && (
                <tr aria-hidden="true" style={{ height: `${topSpacerPx}px` }}>
                  <td colSpan={colCount + 1} className="p-0" />
                </tr>
              )}

              {visibleRows.map((row) => {
                const zeroRowIdx = row.rowNumber - 1;
                const isHeaderRow = zeroRowIdx === 0 && !normalizedQuery && sortState === null;
                return (
                  <tr
                    key={row.rowNumber}
                    className={
                      isHeaderRow
                        ? 'bg-[var(--surface-2)]/70 font-semibold'
                        : 'hover:bg-[var(--surface-hover)]/45'
                    }
                  >
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-b border-r border-[var(--border-subtle)] bg-[var(--surface-2)] px-2 py-1.5 text-right font-mono text-[11px] font-medium tabular-nums text-[var(--text-muted)]"
                    >
                      {row.rowNumber}
                    </th>

                    {columnLetters.map((_, colIdx) => {
                      const cellKey = `${zeroRowIdx}:${colIdx}`;
                      if (coveredSet.has(cellKey)) {
                        return null;
                      }
                      const span = spanMap.get(cellKey);
                      const cellText = row.cells[colIdx] ?? '';
                      const cellStyle = activeSheet.cellStyles?.[cellKey];
                      let resolvedTextColor = cellStyle?.textColor;
                      if (cellStyle?.bgColor && !resolvedTextColor) {
                        const hex = cellStyle.bgColor.slice(1);
                        const r = Number.parseInt(hex.slice(0, 2), 16);
                        const g = Number.parseInt(hex.slice(2, 4), 16);
                        const b = Number.parseInt(hex.slice(4, 6), 16);
                        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                        resolvedTextColor = luminance > 0.6 ? '#18171f' : '#f8fafc';
                      }
                      return (
                        <td
                          key={colIdx}
                          dir="auto"
                          rowSpan={span?.rowSpan}
                          colSpan={span?.colSpan}
                          style={
                            cellStyle
                              ? {
                                  backgroundColor: cellStyle.bgColor,
                                  color: resolvedTextColor,
                                  fontWeight: cellStyle.bold ? 700 : undefined,
                                  fontStyle: cellStyle.italic ? 'italic' : undefined,
                                }
                              : undefined
                          }
                          className={`border-b border-r border-[var(--border-subtle)] px-2.5 py-1.5 align-top ${
                            wrapCells
                              ? 'max-w-[280px] whitespace-pre-wrap break-words'
                              : 'max-w-[320px] truncate whitespace-nowrap'
                          }`}
                          title={cellText || undefined}
                        >
                          {cellText}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {bottomSpacerPx > 0 && (
                <tr aria-hidden="true" style={{ height: `${bottomSpacerPx}px` }}>
                  <td colSpan={colCount + 1} className="p-0" />
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {workbook.sheets.length > 1 && (
        <div
          role="tablist"
          aria-label="Workbook sheets"
          className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-1.5"
        >
          <span className="mr-1 inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Sheets</span>
          </span>
          {workbook.sheets.map((sheet, idx) => {
            const active = idx === activeSheetIdx;
            return (
              <button
                key={`${sheet.name}-${idx}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectSheet(idx)}
                className={`${TOUCH_TARGET_44_CLASS} shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                  active
                    ? 'border-b-2 border-[var(--accent-purple)] bg-[var(--accent-purple-soft-bg)] text-[var(--accent-purple-text)] font-semibold'
                    : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                {sheet.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
