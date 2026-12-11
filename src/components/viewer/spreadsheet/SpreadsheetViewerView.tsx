import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Layers,
} from 'lucide-react';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import {
  parseDelimitedText,
  serializeRowsToCsv,
  type ParsedWorkbook,
} from '@/components/viewer/spreadsheet/csvParser';
import {
  buildCellInlineStyle,
  buildMergeMaps,
  compareCellValues,
  detectSpreadsheetFormat,
  indexToColumnLetter,
  resolveNextFocusedCell,
  type CellNavigationKey,
  type FocusedCellCoord,
  type IndexedRow,
  type SortState,
} from '@/components/viewer/spreadsheet/spreadsheetViewHelpers';
import {
  WorkbookParseError,
  parseWorkbookBlob,
} from '@/components/viewer/spreadsheet/workbookParser';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useTouchPinchZoom } from '@/hooks/useTouchPinchZoom';
import { isTypingTarget } from '@/lib/domEvents';
import { readBlobAsText } from '@/lib/fileRead';
import { MAX_TEXT_PREVIEW_BYTES } from '@/lib/viewerFileClassifier';

const WINDOW_THRESHOLD = 200;
const ESTIMATED_ROW_HEIGHT_PX = 34;
const OVERSCAN_ROWS = 15;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.0;
const ZOOM_STEP = 0.25;

export function SpreadsheetViewerView({
  source,
  onDownload,
  errorFallback,
  registerEscapeHandler,
}: ViewerRenderProps) {
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [wrapCells, setWrapCells] = useState(false);
  const [sortState, setSortState] = useState<SortState | null>(null);
  const [zoom, setZoom] = useState(1);
  const [focusedCell, setFocusedCell] = useState<FocusedCellCoord | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(600);

  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const [tableContainerEl, setTableContainerEl] = useState<HTMLDivElement | null>(null);
  const shouldScrollFocusRef = useRef(false);
  const { copied, copy } = useCopyToClipboard();

  const setTableContainerNode = useCallback((node: HTMLDivElement | null) => {
    tableContainerRef.current = node;
    setTableContainerEl(node);
  }, []);

  const handlePinchCommit = useCallback((nextZoom: number) => {
    setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(nextZoom * 100) / 100)));
  }, []);

  useTouchPinchZoom({
    container: tableContainerEl,
    liveZoom: true,
    zoom,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    enabled: Boolean(workbook),
    onCommitZoom: handlePinchCommit,
  });

  const storedSource = source.kind === 'stored' ? source : null;

  useEffect(() => {
    setWorkbook(null);
    setLoadError(null);
    setActiveSheetIdx(0);
    setFilterOpen(false);
    setSearchQuery('');
    setSortState(null);
    setZoom(1);
    setFocusedCell(null);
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

  const { spanMap, coveredSet, mergeAnchorMap } = useMemo(() => {
    if (!activeSheet || !canApplyMerges) {
      return {
        spanMap: new Map<string, { rowSpan: number; colSpan: number }>(),
        coveredSet: new Set<string>(),
        mergeAnchorMap: new Map(),
      };
    }
    return buildMergeMaps(activeSheet);
  }, [activeSheet, canApplyMerges]);

  useEffect(() => {
    if (!focusedCell) return;
    return registerEscapeHandler(() => {
      setFocusedCell(null);
      return true;
    });
  }, [focusedCell, registerEscapeHandler]);

  const scaledEstimatedRowHeight = Math.round(ESTIMATED_ROW_HEIGHT_PX * zoom);
  const shouldWindow = processedRows.length > WINDOW_THRESHOLD && !wrapCells;

  useEffect(() => {
    if (!workbook || !activeSheet || processedRows.length === 0 || colCount === 0) {
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;

      const key = e.key;
      if (
        key !== 'ArrowUp' &&
        key !== 'ArrowDown' &&
        key !== 'ArrowLeft' &&
        key !== 'ArrowRight' &&
        key !== 'Home' &&
        key !== 'End'
      ) {
        return;
      }

      e.preventDefault();
      shouldScrollFocusRef.current = true;
      setFocusedCell((prev) =>
        resolveNextFocusedCell({
          current: prev,
          key: key as CellNavigationKey,
          rowCount: processedRows.length,
          colCount,
          canApplyMerges,
          mergeAnchorMap,
        })
      );
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [workbook, activeSheet, processedRows.length, colCount, canApplyMerges, mergeAnchorMap]);

  useEffect(() => {
    if (!focusedCell || !shouldScrollFocusRef.current) return;
    shouldScrollFocusRef.current = false;

    const container = tableContainerRef.current;
    if (!container) return;

    if (shouldWindow) {
      const targetTop = focusedCell.rowIdx * scaledEstimatedRowHeight;
      const targetBottom = targetTop + scaledEstimatedRowHeight;
      if (targetTop < container.scrollTop + scaledEstimatedRowHeight) {
        const nextTop = Math.max(0, targetTop - scaledEstimatedRowHeight);
        container.scrollTop = nextTop;
        setScrollTop(nextTop);
      } else if (targetBottom > container.scrollTop + viewportHeight) {
        const nextTop = Math.max(0, targetBottom - viewportHeight + scaledEstimatedRowHeight);
        container.scrollTop = nextTop;
        setScrollTop(nextTop);
      }
    }

    const cellEl = container.querySelector(
      `[data-cell-coord="${focusedCell.rowIdx}:${focusedCell.colIdx}"]`
    ) as HTMLElement | null;
    if (cellEl && typeof cellEl.scrollIntoView === 'function') {
      cellEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [focusedCell, shouldWindow, scaledEstimatedRowHeight, viewportHeight]);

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
    setFocusedCell(null);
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
    setFocusedCell(null);
    setScrollTop(0);
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  };

  let startRowIdx = 0;
  let endRowIdx = processedRows.length;
  let topSpacerPx = 0;
  let bottomSpacerPx = 0;

  if (shouldWindow) {
    const visibleCount = Math.max(
      1,
      Math.ceil(viewportHeight / scaledEstimatedRowHeight)
    );
    startRowIdx = Math.max(
      0,
      Math.floor(scrollTop / scaledEstimatedRowHeight) - OVERSCAN_ROWS
    );
    endRowIdx = Math.min(
      processedRows.length,
      startRowIdx + visibleCount + OVERSCAN_ROWS * 2
    );
    topSpacerPx = startRowIdx * scaledEstimatedRowHeight;
    bottomSpacerPx = (processedRows.length - endRowIdx) * scaledEstimatedRowHeight;
  }

  const visibleRows = processedRows.slice(startRowIdx, endRowIdx);
  const csvExportText = serializeRowsToCsv(processedRows.map((row) => row.cells));

  const scaledFontSizePx = Math.round(12 * zoom * 10) / 10;
  const scaledPadX = Math.round(10 * zoom);
  const scaledPadY = Math.round(6 * zoom);
  const scaledRowNumWidth = Math.round(48 * zoom);
  const isUnstyledDelimited =
    (workbook.format === 'csv' || workbook.format === 'tsv') && !activeSheet.hasAuthorStyles;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-1)]">
      <ViewerToolbar
        meta={[
          {
            key: 'dimensions',
            content: (
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                {normalizedQuery
                  ? `${processedRows.length.toLocaleString()} / ${activeSheet.rows.length.toLocaleString()} rows`
                  : `${activeSheet.totalRows.toLocaleString()} × ${activeSheet.totalCols.toLocaleString()}`}
              </span>
            ),
          },
          ...(activeSheet.truncated
            ? [
                {
                  key: 'truncated',
                  content: (
                    <span
                      role="status"
                      className="rounded border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warning-text)]"
                    >
                      Capped at 10,000 × 100
                    </span>
                  ),
                },
              ]
            : []),
        ]}
        zoom={{
          label: `${Math.round(zoom * 100)}%`,
          onZoomOut: () =>
            setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - ZOOM_STEP) * 100) / 100)),
          onZoomIn: () =>
            setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + ZOOM_STEP) * 100) / 100)),
          onResetZoom: () => setZoom(1),
          isResetActive: Math.abs(zoom - 1) < 0.001,
          canZoomOut: zoom > MIN_ZOOM,
          canZoomIn: zoom < MAX_ZOOM,
        }}
        search={{
          open: filterOpen,
          onOpenChange: setFilterOpen,
          query: searchQuery,
          onQueryChange: (next) => {
            setSearchQuery(next);
            setFocusedCell(null);
            setScrollTop(0);
          },
          matchCount: processedRows.length,
          activeMatchIndex: 0,
          onStepMatch: () => {},
          hideStepControls: true,
          countLabel: `${processedRows.length.toLocaleString()}/${activeSheet.rows.length.toLocaleString()}`,
          placeholder: 'Filter rows...',
          ariaLabel: 'Filter spreadsheet rows',
          buttonLabel: 'Filter',
          buttonAriaLabel: 'Filter rows',
          registerEscapeHandler,
        }}
        wrap={{
          active: wrapCells,
          onToggle: () => setWrapCells((prev) => !prev),
        }}
        copy={{
          copied,
          onCopy: () => {
            void copy(csvExportText);
          },
          label: 'Copy CSV',
        }}
      />

      <div
        ref={setTableContainerNode}
        data-testid="spreadsheet-sheet-canvas"
        onScroll={(e) => {
          if (shouldWindow) {
            setScrollTop(e.currentTarget.scrollTop);
          }
        }}
        className={`min-h-0 flex-1 overflow-auto overscroll-none touch-pan-x touch-pan-y bg-[var(--viewer-sheet-bg)] text-[var(--viewer-sheet-ink)] ${
          filterOpen ? 'scroll-pt-14' : ''
        }`.trim()}
      >
        {processedRows.length === 0 || colCount === 0 ? (
          <div className="flex h-full min-h-[240px] items-center justify-center p-6 text-xs text-[var(--viewer-sheet-header-ink)]">
            {normalizedQuery
              ? 'No matching rows found.'
              : 'This worksheet is empty.'}
          </div>
        ) : (
          <table
            className="w-max min-w-full border-collapse bg-[var(--viewer-sheet-bg)] text-[var(--viewer-sheet-ink)]"
            style={{ fontSize: `${scaledFontSizePx}px` }}
          >
            {activeSheet.colWidthsPx && (
              <colgroup>
                <col style={{ width: `${scaledRowNumWidth}px` }} />
                {columnLetters.map((letter, colIdx) => {
                  const baseWidth = activeSheet.colWidthsPx?.[colIdx];
                  return (
                    <col
                      key={letter}
                      style={
                        baseWidth && baseWidth > 0
                          ? { width: `${Math.round(baseWidth * zoom)}px` }
                          : undefined
                      }
                    />
                  );
                })}
              </colgroup>
            )}

            <thead>
              <tr>
                <th
                  scope="col"
                  style={{ width: `${scaledRowNumWidth}px`, minWidth: `${scaledRowNumWidth}px` }}
                  className="sticky left-0 top-0 z-30 border-b border-r border-[var(--viewer-sheet-grid)] bg-[var(--viewer-sheet-header-bg)] px-2 py-1.5 text-center font-mono text-[11px] font-semibold text-[var(--viewer-sheet-header-ink)]"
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
                      className="sticky top-0 z-20 border-b border-r border-[var(--viewer-sheet-grid)] bg-[var(--viewer-sheet-header-bg)] p-0 font-mono text-[11px] font-semibold text-[var(--viewer-sheet-header-ink)]"
                    >
                      <button
                        type="button"
                        onClick={() => handleSortColumn(colIdx)}
                        aria-label={`Sort column ${letter}`}
                        className={`${TOUCH_TARGET_44_CLASS} flex w-full items-center justify-between gap-1.5 px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--viewer-sheet-grid)]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--border-focus)]`}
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

              {visibleRows.map((row, localIdx) => {
                const displayRowIdx = startRowIdx + localIdx;
                const zeroRowIdx = row.rowNumber - 1;
                const isCsvHeaderRow =
                  isUnstyledDelimited &&
                  zeroRowIdx === 0 &&
                  !normalizedQuery &&
                  sortState === null;
                const rowHeight = activeSheet.rowHeightsPx?.[zeroRowIdx];

                return (
                  <tr
                    key={row.rowNumber}
                    style={
                      rowHeight !== undefined && !wrapCells
                        ? { height: `${Math.round(rowHeight * zoom)}px` }
                        : undefined
                    }
                    className={
                      isCsvHeaderRow
                        ? 'bg-[var(--viewer-sheet-header-bg)]/60 font-semibold'
                        : undefined
                    }
                  >
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-b border-r border-[var(--viewer-sheet-grid)] bg-[var(--viewer-sheet-header-bg)] px-2 py-1.5 text-right font-mono text-[11px] font-medium tabular-nums text-[var(--viewer-sheet-header-ink)]"
                    >
                      {row.rowNumber}
                    </th>

                    {columnLetters.map((_, colIdx) => {
                      const sheetCellKey = `${zeroRowIdx}:${colIdx}`;
                      if (canApplyMerges && coveredSet.has(sheetCellKey)) {
                        return null;
                      }
                      const span = canApplyMerges ? spanMap.get(sheetCellKey) : undefined;
                      const cellText = row.cells[colIdx] ?? '';
                      const cellStyle = activeSheet.cellStyles?.[sheetCellKey];
                      const effectiveWrap = wrapCells || Boolean(cellStyle?.wrapText);
                      const isFocused =
                        focusedCell !== null &&
                        focusedCell.rowIdx === displayRowIdx &&
                        focusedCell.colIdx === colIdx;
                      const maxCellWidthPx = Math.round((effectiveWrap ? 280 : 320) * zoom);
                      const inlineStyle = buildCellInlineStyle(
                        cellStyle,
                        zoom,
                        scaledPadX,
                        scaledPadY
                      );
                      if (!activeSheet.colWidthsPx?.[colIdx]) {
                        inlineStyle.maxWidth = `${maxCellWidthPx}px`;
                      }

                      return (
                        <td
                          key={colIdx}
                          dir="auto"
                          data-cell-coord={`${displayRowIdx}:${colIdx}`}
                          data-focused={isFocused ? 'true' : undefined}
                          onClick={() => setFocusedCell({ rowIdx: displayRowIdx, colIdx })}
                          rowSpan={span?.rowSpan}
                          colSpan={span?.colSpan}
                          style={inlineStyle}
                          className={`border-b border-r border-[var(--viewer-sheet-grid)] align-top ${
                            effectiveWrap
                              ? 'whitespace-pre-wrap break-words'
                              : 'truncate whitespace-nowrap'
                          } ${
                            isFocused
                              ? 'relative z-[1] ring-2 ring-inset ring-[var(--accent-purple)]'
                              : ''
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
                    ? 'border border-transparent bg-[var(--accent-purple-soft-bg)] font-semibold text-[var(--accent-purple-text)]'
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
