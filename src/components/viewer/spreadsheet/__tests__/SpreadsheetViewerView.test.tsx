import { describe, expect, it, vi } from 'vitest';
import { BlobWriter, TextReader, ZipWriter, configure } from '@zip.js/zip.js';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SpreadsheetViewerView } from '@/components/viewer/spreadsheet/SpreadsheetViewerView';
import type { StoredViewerSource } from '@/components/viewer/viewerTypes';

configure({ useWebWorkers: false });

function makeCsvSource(
  text: string,
  overrides: Partial<StoredViewerSource> = {}
): StoredViewerSource {
  return {
    kind: 'stored',
    fileId: 'file-csv-1',
    blob: new Blob([text], { type: 'text/csv' }),
    blobUrl: 'blob:csv-1',
    fileName: 'grades.csv',
    mimeType: 'text/csv',
    sizeBytes: text.length,
    category: 'spreadsheet',
    textContent: text,
    ...overrides,
  };
}

async function buildTwoSheetXlsxBlob(): Promise<Blob> {
  const writer = new BlobWriter('application/zip');
  const zipWriter = new ZipWriter(writer);
  await zipWriter.add(
    'xl/workbook.xml',
    new TextReader(`<?xml version="1.0" encoding="UTF-8"?>
      <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <sheets>
          <sheet name="Grades" sheetId="1" r:id="rId1"/>
          <sheet name="Schedule" sheetId="2" r:id="rId2"/>
        </sheets>
      </workbook>`)
  );
  await zipWriter.add(
    'xl/_rels/workbook.xml.rels',
    new TextReader(`<?xml version="1.0" encoding="UTF-8"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId1" Target="/xl/worksheets/sheet1.xml"/>
        <Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/>
      </Relationships>`)
  );
  await zipWriter.add(
    'xl/worksheets/sheet1.xml',
    new TextReader(`<?xml version="1.0" encoding="UTF-8"?>
      <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
        <sheetData>
          <row r="1"><c r="A1" t="inlineStr"><is><t>Student</t></is></c></row>
          <row r="2"><c r="A2" t="inlineStr"><is><t>Layla</t></is></c></row>
        </sheetData>
      </worksheet>`)
  );
  await zipWriter.add(
    'xl/worksheets/sheet2.xml',
    new TextReader(`<?xml version="1.0" encoding="UTF-8"?>
      <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
        <sheetData>
          <row r="1"><c r="A1" t="inlineStr"><is><t>Topic</t></is></c></row>
          <row r="2"><c r="A2" t="inlineStr"><is><t>Master Theorem</t></is></c></row>
        </sheetData>
      </worksheet>`)
  );
  await zipWriter.close();
  return writer.getData();
}

describe('SpreadsheetViewerView', () => {
  it('renders CSV rows with column letters, search filter, wrap toggle, and column sorting', () => {
    const csv = 'Alice,90\nCharlie,70\nBob,80\n';
    render(
      <SpreadsheetViewerView
        source={makeCsvSource(csv)}
        title="Grades"
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.getByText('3 × 2')).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Charlie')).toBeInTheDocument();

    // Filter rows via ViewerSearchBar pill
    fireEvent.click(screen.getByRole('button', { name: 'Filter rows' }));
    fireEvent.change(screen.getByLabelText('Filter spreadsheet rows'), {
      target: { value: 'bob' },
    });
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
    expect(screen.getByText('1/3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close search' }));
    expect(screen.getByText('Alice')).toBeInTheDocument();

    // Toggle Wrap
    const wrapBtn = screen.getByRole('button', { name: 'Wrap' });
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(wrapBtn);
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'true');

    // Sort column A ascending
    fireEvent.click(screen.getByRole('button', { name: 'Sort column A' }));
    const rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Alice');
    expect(rows[2]).toHaveTextContent('Bob');
    expect(rows[3]).toHaveTextContent('Charlie');
  });

  it('renders multi-sheet XLSX and switches between bottom sheet tabs', async () => {
    const xlsxBlob = await buildTwoSheetXlsxBlob();
    render(
      <SpreadsheetViewerView
        source={{
          kind: 'stored',
          fileId: 'file-xlsx-1',
          blob: xlsxBlob,
          blobUrl: 'blob:xlsx-1',
          fileName: 'gradebook.xlsx',
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          sizeBytes: xlsxBlob.size,
          category: 'spreadsheet',
        }}
        title="Gradebook"
        registerEscapeHandler={() => () => undefined}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Layla')).toBeInTheDocument();
    });

    const gradesTab = screen.getByRole('tab', { name: 'Grades' });
    expect(gradesTab.className).toContain('bg-[var(--accent-purple-soft-bg)]');
    expect(gradesTab.className).not.toContain('border-b-2');

    const scheduleTab = screen.getByRole('tab', { name: 'Schedule' });
    fireEvent.click(scheduleTab);
    expect(scheduleTab.className).toContain('bg-[var(--accent-purple-soft-bg)]');
    expect(scheduleTab.className).not.toContain('border-b-2');
    expect(screen.getByText('Master Theorem')).toBeInTheDocument();
    expect(screen.queryByText('Layla')).not.toBeInTheDocument();
  });

  it('handles source.textTooLarge (> 2 MB CSV/TSV) with ViewerErrorCard and Download CTA', () => {
    const onDownload = vi.fn();
    const { rerender } = render(
      <SpreadsheetViewerView
        source={makeCsvSource('', { textTooLarge: true, textContent: undefined })}
        title="Large CSV"
        onDownload={onDownload}
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);

    rerender(
      <SpreadsheetViewerView
        source={makeCsvSource('', {
          fileName: 'large.tsv',
          mimeType: 'text/tab-separated-values',
          textTooLarge: true,
          textContent: undefined,
        })}
        title="Large TSV"
        onDownload={onDownload}
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/large\.tsv/);
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(2);
  });

  it('renders CSV with UTF-8 BOM, quoted commas, embedded CRLF newlines, and escaped quotes', () => {
    const csv =
      '\uFEFF"Student, Name","Notes"\r\n' +
      '"Al-Mansoor, Layla","Line 1\r\n""Quoted"""\r\n';
    render(
      <SpreadsheetViewerView
        source={makeCsvSource(csv)}
        title="Complex CSV"
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.getByText('2 × 2')).toBeInTheDocument();
    expect(screen.getByText('Student, Name')).toBeInTheDocument();
    expect(screen.getByText('Al-Mansoor, Layla')).toBeInTheDocument();
    expect(
      screen.getByText((_, el) => el?.tagName === 'TD' && el.textContent === 'Line 1\r\n"Quoted"')
    ).toBeInTheDocument();
  });

  it('renders on faithful white sheet canvas tokens, preserves authored XLSX cell styles without forced Row 0 header, and supports zoom reset', async () => {
    const writer = new BlobWriter('application/zip');
    const zipWriter = new ZipWriter(writer);
    await zipWriter.add(
      'xl/workbook.xml',
      new TextReader(`<?xml version="1.0"?>
        <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <sheets><sheet name="Styled" sheetId="1" r:id="rId1"/></sheets>
        </workbook>`)
    );
    await zipWriter.add(
      'xl/_rels/workbook.xml.rels',
      new TextReader(`<?xml version="1.0"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Target="/xl/worksheets/sheet1.xml"/>
        </Relationships>`)
    );
    await zipWriter.add(
      'xl/styles.xml',
      new TextReader(`<?xml version="1.0"?>
        <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <fonts count="2">
            <font/>
            <font><color rgb="FF1E293B"/></font>
          </fonts>
          <fills count="3">
            <fill><patternFill patternType="none"/></fill>
            <fill><patternFill patternType="gray125"/></fill>
            <fill><patternFill patternType="solid"><fgColor rgb="FFFEF08A"/></patternFill></fill>
          </fills>
          <borders count="2">
            <border/>
            <border><bottom style="medium"><color rgb="FF4F46E5"/></bottom></border>
          </borders>
          <cellXfs count="2">
            <xf/>
            <xf fontId="1" fillId="2" borderId="1"><alignment horizontal="right" wrapText="1"/></xf>
          </cellXfs>
        </styleSheet>`)
    );
    await zipWriter.add(
      'xl/worksheets/sheet1.xml',
      new TextReader(`<?xml version="1.0"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData>
            <row r="1">
              <c r="A1" t="inlineStr"><is><t>Plain</t></is></c>
              <c r="B1" s="1" t="inlineStr"><is><t>Accented</t></is></c>
            </row>
          </sheetData>
        </worksheet>`)
    );
    await zipWriter.close();
    const blob = await writer.getData();

    render(
      <SpreadsheetViewerView
        source={{
          kind: 'stored',
          fileId: 'file-xlsx-styled',
          blob,
          blobUrl: 'blob:xlsx-styled',
          fileName: 'styled.xlsx',
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          sizeBytes: blob.size,
          category: 'spreadsheet',
        }}
        title="Styled"
        registerEscapeHandler={() => () => undefined}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Accented')).toBeInTheDocument();
    });

    const canvas = screen.getByTestId('spreadsheet-sheet-canvas');
    expect(canvas.className).toContain('bg-[var(--viewer-sheet-bg)]');
    expect(canvas.className).toContain('text-[var(--viewer-sheet-ink)]');

    // No forced Row 0 header background on XLSX
    const rows = screen.getAllByRole('row');
    expect(rows[1].className).not.toContain('font-semibold');

    const accentedCell = screen.getByText('Accented');
    expect(accentedCell).toHaveStyle({
      backgroundColor: '#fef08a',
      color: '#1e293b',
      textAlign: 'right',
    });
    expect(accentedCell.style.borderBottom).toContain('2px solid');
    expect(accentedCell.className).toContain('whitespace-pre-wrap');

    // Zoom controls (50% - 200% in 25% steps) + clickable % reset
    expect(screen.getByRole('button', { name: 'Reset zoom to 100%' })).toHaveTextContent('100%');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByRole('button', { name: 'Reset zoom to 100%' })).toHaveTextContent('125%');
    fireEvent.click(screen.getByRole('button', { name: 'Reset zoom to 100%' }));
    expect(screen.getByRole('button', { name: 'Reset zoom to 100%' })).toHaveTextContent('100%');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(screen.getByRole('button', { name: 'Reset zoom to 100%' })).toHaveTextContent('75%');
  });

  it('supports 4-way arrow-key cell navigation (including merged cells), click focus, and Escape clear', async () => {
    const writer = new BlobWriter('application/zip');
    const zipWriter = new ZipWriter(writer);
    await zipWriter.add(
      'xl/workbook.xml',
      new TextReader(`<?xml version="1.0"?>
        <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <sheets><sheet name="Nav" sheetId="1" r:id="rId1"/></sheets>
        </workbook>`)
    );
    await zipWriter.add(
      'xl/_rels/workbook.xml.rels',
      new TextReader(`<?xml version="1.0"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Target="/xl/worksheets/sheet1.xml"/>
        </Relationships>`)
    );
    await zipWriter.add(
      'xl/worksheets/sheet1.xml',
      new TextReader(`<?xml version="1.0"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData>
            <row r="1">
              <c r="A1" t="inlineStr"><is><t>MergedA1</t></is></c>
              <c r="C1" t="inlineStr"><is><t>C1</t></is></c>
            </row>
            <row r="2">
              <c r="A2" t="inlineStr"><is><t>A2</t></is></c>
              <c r="B2" t="inlineStr"><is><t>B2</t></is></c>
              <c r="C2" t="inlineStr"><is><t>C2</t></is></c>
            </row>
          </sheetData>
          <mergeCells count="1"><mergeCell ref="A1:B1"/></mergeCells>
        </worksheet>`)
    );
    await zipWriter.close();
    const blob = await writer.getData();

    let escapeCallback: (() => boolean) | null = null;
    const registerEscapeHandler = vi.fn((cb: () => boolean) => {
      escapeCallback = cb;
      return () => {
        escapeCallback = null;
      };
    });

    render(
      <SpreadsheetViewerView
        source={{
          kind: 'stored',
          fileId: 'file-xlsx-nav',
          blob,
          blobUrl: 'blob:xlsx-nav',
          fileName: 'nav.xlsx',
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          sizeBytes: blob.size,
          category: 'spreadsheet',
        }}
        title="Nav"
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('MergedA1')).toBeInTheDocument();
    });

    // First arrow press focuses A1 (0:0)
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(screen.getByText('MergedA1')).toHaveAttribute('data-focused', 'true');

    // ArrowRight from merged A1:B1 jumps cleanly to C1 (0:2)
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('C1')).toHaveAttribute('data-focused', 'true');

    // ArrowDown -> C2 (1:2), ArrowLeft -> B2 (1:1), ArrowUp -> snaps to MergedA1 anchor (0:0)
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(screen.getByText('C2')).toHaveAttribute('data-focused', 'true');

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText('B2')).toHaveAttribute('data-focused', 'true');

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(screen.getByText('MergedA1')).toHaveAttribute('data-focused', 'true');

    // End -> C1, Home -> MergedA1
    fireEvent.keyDown(window, { key: 'End' });
    expect(screen.getByText('C1')).toHaveAttribute('data-focused', 'true');
    fireEvent.keyDown(window, { key: 'Home' });
    expect(screen.getByText('MergedA1')).toHaveAttribute('data-focused', 'true');

    // Escape handler clears focus
    expect(escapeCallback).not.toBeNull();
    let handled = false;
    act(() => {
      handled = escapeCallback?.() ?? false;
    });
    expect(handled).toBe(true);
    await waitFor(() => {
      expect(screen.getByText('MergedA1')).not.toHaveAttribute('data-focused');
    });

    // Clicking a cell focuses it
    fireEvent.click(screen.getByText('B2'));
    expect(screen.getByText('B2')).toHaveAttribute('data-focused', 'true');
  });
});
