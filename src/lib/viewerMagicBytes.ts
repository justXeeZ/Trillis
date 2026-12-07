import { blobToUint8Array } from '@/lib/fileRead';

export type FileMagicKind = 'pdf' | 'zip' | 'unknown';

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // %PDF-

/**
 * Inspects the leading bytes of a Blob to sanity-check binary container types
 * before passing them to heavy client-side parsers.
 */
export async function sniffFileMagic(blob: Blob): Promise<FileMagicKind> {
  try {
    if (blob.size < 4) return 'unknown';
    const header = await blobToUint8Array(blob.slice(0, 8));
    if (header.length >= PDF_MAGIC.length) {
      let isPdf = true;
      for (let i = 0; i < PDF_MAGIC.length; i += 1) {
        if (header[i] !== PDF_MAGIC[i]) {
          isPdf = false;
          break;
        }
      }
      if (isPdf) return 'pdf';
    }
    if (
      header.length >= 4 &&
      header[0] === 0x50 &&
      header[1] === 0x4b &&
      (header[2] === 0x03 || header[2] === 0x05) &&
      (header[3] === 0x04 || header[3] === 0x06)
    ) {
      return 'zip';
    }
  } catch {
    // Fall back gracefully if the slice cannot be read
  }
  return 'unknown';
}
