import { describe, expect, it } from 'vitest';
import { sniffFileMagic } from '@/lib/viewerMagicBytes';

describe('sniffFileMagic', () => {
  it('detects PDF and ZIP signatures and handles short/unknown blobs safely', async () => {
    const pdfBlob = new Blob([new TextEncoder().encode('%PDF-1.7\n')]);
    expect(await sniffFileMagic(pdfBlob)).toBe('pdf');

    const zipBlob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00])]);
    expect(await sniffFileMagic(zipBlob)).toBe('zip');

    const emptyBlob = new Blob([]);
    expect(await sniffFileMagic(emptyBlob)).toBe('unknown');

    const textBlob = new Blob(['hello world']);
    expect(await sniffFileMagic(textBlob)).toBe('unknown');
  });
});
