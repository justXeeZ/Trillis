import { isSafeArchiveEntryPath } from '@/lib/courseZip';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import {
  MAX_ARCHIVE_COMPRESSED_BYTES,
  MAX_ARCHIVE_ENTRY_COUNT,
  MAX_ARCHIVE_UNCOMPRESSED_BYTES,
} from '@/lib/viewerFileClassifier';

const FORBIDDEN_DOCX_SELECTOR =
  'script, iframe, object, embed, form, meta, link, base, foreignObject';

const SAFE_RASTER_DATA_URI_RE =
  /^data:image\/(?:png|jpeg|jpg|webp|gif|bmp);base64,[a-z0-9+/=\s]+$/i;

const UNSAFE_CSS_AT_IMPORT_RE = /@import\b[^;]*(?:;|$)/gi;
const CSS_URL_RE = /url\(\s*(['"]?)([\s\S]*?)\1\s*\)/gi;
const CSS_EXPRESSION_RE = /expression\s*\([^)]*\)/gi;

export interface DocxValidationResult {
  ok: true;
  entryCount: number;
  totalUncompressedBytes: number;
}

export class DocxValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DocxValidationError';
  }
}

function isSafeCssUrlTarget(rawTarget: string): boolean {
  const target = rawTarget.trim();
  if (!target || target.startsWith('#')) {
    return true;
  }
  return SAFE_RASTER_DATA_URI_RE.test(target);
}

/**
 * Strips `@import` rules, `expression(...)`, and external or scriptable `url(...)`
 * references from `<style>` blocks or inline `style` attributes.
 */
export function sanitizeDocxCssText(cssText: string): string {
  return cssText
    .replace(UNSAFE_CSS_AT_IMPORT_RE, '')
    .replace(CSS_EXPRESSION_RE, '')
    .replace(CSS_URL_RE, (fullMatch, _quote: string, inner: string) => {
      return isSafeCssUrlTarget(inner) ? fullMatch : 'none';
    });
}

function isAllowedDocxImageSrc(rawSrc: string): boolean {
  const trimmed = rawSrc.trim();
  if (!trimmed) return false;
  if (SAFE_RASTER_DATA_URI_RE.test(trimmed)) return true;
  if (/^blob:/i.test(trimmed)) {
    try {
      return new URL(trimmed).protocol === 'blob:';
    } catch {
      return false;
    }
  }
  return normalizeSafeHttpUrl(trimmed) !== null;
}

/**
 * Validates compressed size, entry count, entry paths (zip-slip), and both header
 * and actual decompressed byte totals (zip-bomb) for a `.docx` archive before
 * passing it to `docx-preview`.
 */
export async function validateDocxArchive(blob: Blob): Promise<DocxValidationResult> {
  if (!Number.isFinite(blob.size) || blob.size <= 0) {
    throw new DocxValidationError('This Word document is empty and cannot be previewed.');
  }
  if (blob.size > MAX_ARCHIVE_COMPRESSED_BYTES) {
    throw new DocxValidationError(
      'This Word document exceeds the 25 MB preview limit. Download it to open locally.'
    );
  }

  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });

  const reader = new zip.ZipReader(new zip.BlobReader(blob));
  let totalActualBytes = 0;

  try {
    const entries = await reader.getEntries();
    if (entries.length === 0) {
      throw new DocxValidationError('This Word document archive contains no entries.');
    }
    if (entries.length > MAX_ARCHIVE_ENTRY_COUNT) {
      throw new DocxValidationError(
        'This Word document contains too many archive entries to preview safely.'
      );
    }

    let totalHeaderBytes = 0;
    let hasWordDocument = false;

    for (const entry of entries) {
      if (!isSafeArchiveEntryPath(entry.filename)) {
        throw new DocxValidationError('Word document archive contains an unsafe file path.');
      }
      if (entry.filename === 'word/document.xml') {
        hasWordDocument = true;
      }
      totalHeaderBytes += entry.uncompressedSize ?? 0;
      if (totalHeaderBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
        throw new DocxValidationError(
          'This Word document exceeds the 100 MB uncompressed archive limit.'
        );
      }
    }

    if (!hasWordDocument) {
      throw new DocxValidationError(
        'This file does not appear to be a valid .docx document (missing word/document.xml).'
      );
    }

    for (const entry of entries) {
      if (entry.directory) continue;
      const countingStream = new WritableStream<Uint8Array>({
        write(chunk) {
          totalActualBytes += chunk.byteLength;
          if (totalActualBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
            throw new DocxValidationError(
              'This Word document exceeds the 100 MB uncompressed archive limit.'
            );
          }
        },
      });
      await entry.getData(countingStream);
    }

    return {
      ok: true,
      entryCount: entries.length,
      totalUncompressedBytes: totalActualBytes,
    };
  } catch (err) {
    if (err instanceof DocxValidationError) {
      throw err;
    }
    if (err instanceof Error && /unsafe filename/i.test(err.message)) {
      throw new DocxValidationError('Word document archive contains an unsafe file path.');
    }
    throw new DocxValidationError(
      'Unable to read this Word document. The file may be corrupted or encrypted.'
    );
  } finally {
    await reader.close().catch(() => undefined);
  }
}

/**
 * Post-renders sanitization on a detached `docx-preview` container before it is
 * attached to the visible DOM.
 */
export function sanitizeDocxContainer(container: HTMLElement): void {
  const forbiddenNodes = container.querySelectorAll(FORBIDDEN_DOCX_SELECTOR);
  forbiddenNodes.forEach((node) => node.remove());

  const allElements = [container, ...Array.from(container.querySelectorAll('*'))];

  for (const el of allElements) {
    const attrNames = el.getAttributeNames();
    for (const name of attrNames) {
      const lower = name.toLowerCase();
      if (lower.startsWith('on') || lower === 'srcdoc' || lower === 'formaction') {
        el.removeAttribute(name);
      }
    }

    if (el.hasAttribute('style')) {
      const rawStyle = el.getAttribute('style') ?? '';
      const cleanStyle = sanitizeDocxCssText(rawStyle);
      if (cleanStyle !== rawStyle) {
        el.setAttribute('style', cleanStyle);
      }
    }

    const tagName = el.tagName.toUpperCase();

    if (tagName === 'STYLE') {
      el.textContent = sanitizeDocxCssText(el.textContent ?? '');
    } else if (tagName === 'A') {
      const rawHref = el.getAttribute('href') ?? '';
      const trimmedHref = rawHref.trim();
      if (trimmedHref.startsWith('#')) {
        el.setAttribute('href', trimmedHref);
      } else {
        const safeHttp = normalizeSafeHttpUrl(trimmedHref);
        if (safeHttp) {
          el.setAttribute('href', safeHttp);
        } else {
          el.setAttribute('href', '#');
          el.removeAttribute('target');
        }
      }
      const rawXlinkHref =
        el.getAttribute('xlink:href') ??
        el.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (rawXlinkHref !== null) {
        const trimmedXlink = rawXlinkHref.trim();
        const isSafeXlink =
          trimmedXlink.startsWith('#') || normalizeSafeHttpUrl(trimmedXlink) !== null;
        if (!isSafeXlink) {
          el.removeAttribute('xlink:href');
          el.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
        }
      }
      el.setAttribute('rel', 'noopener noreferrer');
    } else if (tagName === 'IMG') {
      const rawSrc = el.getAttribute('src') ?? '';
      if (!isAllowedDocxImageSrc(rawSrc)) {
        el.removeAttribute('src');
      } else {
        el.setAttribute('src', rawSrc.trim());
      }
      el.setAttribute('referrerpolicy', 'no-referrer');
    } else if (tagName === 'IMAGE') {
      // Defensive scrub for SVG <image> elements inside docx drawings
      for (const attr of ['href', 'xlink:href']) {
        const val = el.getAttribute(attr);
        if (val !== null && !isAllowedDocxImageSrc(val)) {
          el.removeAttribute(attr);
        }
      }
      const nsHref = el.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (nsHref !== null && !isAllowedDocxImageSrc(nsHref)) {
        el.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
      }
    } else {
      const rawXlink =
        el.getAttribute('xlink:href') ??
        el.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (rawXlink !== null && /^(?:javascript|vbscript|data):/i.test(rawXlink.trim())) {
        el.removeAttribute('xlink:href');
        el.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
      }
    }
  }
}
