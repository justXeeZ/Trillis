import { describe, expect, it, vi } from 'vitest';
import { BlobWriter, TextReader, ZipWriter, configure } from '@zip.js/zip.js';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

    // Filter rows
    fireEvent.change(screen.getByLabelText('Filter spreadsheet rows'), {
      target: { value: 'bob' },
    });
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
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
});
