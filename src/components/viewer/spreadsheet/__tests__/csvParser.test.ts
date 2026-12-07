import { describe, expect, it } from 'vitest';
import {
  MAX_SPREADSHEET_COLS,
  MAX_SPREADSHEET_ROWS,
  parseDelimitedText,
  serializeRowsToCsv,
} from '@/components/viewer/spreadsheet/csvParser';

describe('csvParser', () => {
  it('parses RFC 4180 CSV with BOM, quoted commas, escaped quotes, and embedded newlines', () => {
    const csv =
      '\uFEFFid,name,notes\r\n' +
      '1,"Al-Mansoor, Layla","Passed 12/12 ✓\nComplexity: ""O(n log n)"""\r\n' +
      '2,"Müller, Lukas","Line A\r\nLine B"\r\n';

    const parsed = parseDelimitedText(csv, ',');
    expect(parsed.totalRows).toBe(3);
    expect(parsed.totalCols).toBe(3);
    expect(parsed.truncated).toBe(false);
    expect(parsed.rows).toEqual([
      ['id', 'name', 'notes'],
      ['1', 'Al-Mansoor, Layla', 'Passed 12/12 ✓\nComplexity: "O(n log n)"'],
      ['2', 'Müller, Lukas', 'Line A\r\nLine B'],
    ]);
  });

  it('parses TSV with embedded newlines and Unicode graphemes', () => {
    const tsv =
      'id\tstudent\tnotes\n' +
      '1\t田中 健太\t"First line\nSecond line"\n' +
      '2\tSørensen\tO(n²)\n';

    const parsed = parseDelimitedText(tsv, '\t');
    expect(parsed.totalRows).toBe(3);
    expect(parsed.totalCols).toBe(3);
    expect(parsed.rows[1]).toEqual(['1', '田中 健太', 'First line\nSecond line']);
    expect(parsed.rows[2]).toEqual(['2', 'Sørensen', 'O(n²)']);
  });

  it('returns empty sheet for empty input', () => {
    const parsed = parseDelimitedText('\uFEFF', ',');
    expect(parsed.rows).toEqual([]);
    expect(parsed.totalRows).toBe(0);
    expect(parsed.totalCols).toBe(0);
    expect(parsed.truncated).toBe(false);
  });

  it('caps rows at MAX_SPREADSHEET_ROWS and columns at MAX_SPREADSHEET_COLS', () => {
    const wideHeader = Array.from({ length: MAX_SPREADSHEET_COLS + 5 }, (_, i) => `C${i}`).join(
      ','
    );
    const lines = [wideHeader];
    for (let r = 0; r < MAX_SPREADSHEET_ROWS + 10; r += 1) {
      lines.push(`v${r},b`);
    }
    const parsed = parseDelimitedText(lines.join('\n'), ',');
    expect(parsed.rows.length).toBe(MAX_SPREADSHEET_ROWS);
    expect(parsed.rows[0].length).toBe(MAX_SPREADSHEET_COLS);
    expect(parsed.totalRows).toBe(MAX_SPREADSHEET_ROWS + 11);
    expect(parsed.totalCols).toBe(MAX_SPREADSHEET_COLS + 5);
    expect(parsed.truncated).toBe(true);
  });

  it('serializes rows back to RFC 4180 CSV', () => {
    const csv = serializeRowsToCsv([
      ['A,B', 'Quote "hi"', 'Multi\nLine'],
      ['plain', '123', 'ok'],
    ]);
    expect(csv).toBe('"A,B","Quote ""hi""","Multi\nLine"\nplain,123,ok');
  });
});
