import type { Entry, FileEntry } from '@zip.js/zip.js';
import { isSafeArchiveEntryPath } from '@/lib/courseZip';
import { sanitizeViewerHtml } from '@/lib/htmlSanitize';
import { isAllowedRasterImage, normalizeSafeHttpUrl } from '@/lib/materialValidation';
import {
  MAX_ARCHIVE_COMPRESSED_BYTES,
  MAX_ARCHIVE_ENTRY_COUNT,
  MAX_ARCHIVE_UNCOMPRESSED_BYTES,
} from '@/lib/viewerFileClassifier';
import { isReservedPrototypeKey } from '@/types/course';

export interface EpubMetadata {
  title: string;
  creator?: string;
  language?: string;
}

export interface EpubTocItem {
  id: string;
  label: string;
  href: string;
  chapterIndex: number;
  fragment?: string;
  children: EpubTocItem[];
}

export interface EpubChapter {
  index: number;
  id: string;
  path: string;
  title: string;
  html: string;
}

export interface ParsedEpubBook {
  metadata: EpubMetadata;
  chapters: EpubChapter[];
  toc: EpubTocItem[];
  blobUrls: string[];
}

export class EpubParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EpubParseError';
  }
}

export interface ParseEpubOptions {
  signal?: AbortSignal;
}

interface ManifestItem {
  id: string;
  path: string;
  mediaType: string;
  properties: string[];
}

const SAFE_RASTER_DATA_URI_RE =
  /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i;
const UNSAFE_CSS_AT_IMPORT_RE = /@import\b[^;]*(?:;|$)/gi;
const CSS_URL_RE = /url\(\s*(['"]?)([\s\S]*?)\1\s*\)/gi;
const CSS_EXPRESSION_RE = /expression\s*\([^)]*\)/gi;

function isFileEntry(entry: Entry): entry is FileEntry {
  return !entry.directory;
}

function getDirname(filePath: string): string {
  const slash = filePath.lastIndexOf('/');
  return slash >= 0 ? filePath.slice(0, slash + 1) : '';
}

function safeDecodeUriComponent(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * Resolves a relative archive href against a base directory inside the archive
 * without permitting `..` traversal past archive root.
 */
export function resolveEpubArchivePath(baseDir: string, relativeHref: string): string | null {
  const cleanHref = relativeHref.split('#')[0]?.split('?')[0]?.trim() ?? '';
  if (!cleanHref) return null;

  const decodedHref = safeDecodeUriComponent(cleanHref);
  if (decodedHref.includes('\\')) return null;

  const combined = decodedHref.startsWith('/')
    ? decodedHref.slice(1)
    : `${baseDir}${decodedHref}`;

  const resolvedSegments: string[] = [];
  for (const segment of combined.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (resolvedSegments.length === 0) {
        return null;
      }
      resolvedSegments.pop();
    } else {
      resolvedSegments.push(segment);
    }
  }

  const resolved = resolvedSegments.join('/');
  if (!resolved || !isSafeArchiveEntryPath(resolved)) {
    return null;
  }
  return resolved;
}

function sanitizeInlineStyleText(cssText: string): string {
  return cssText
    .replace(UNSAFE_CSS_AT_IMPORT_RE, '')
    .replace(CSS_EXPRESSION_RE, '')
    .replace(CSS_URL_RE, (fullMatch, _quote: string, inner: string) => {
      const target = inner.trim();
      if (target.startsWith('#') || SAFE_RASTER_DATA_URI_RE.test(target)) {
        return fullMatch;
      }
      return 'none';
    });
}

function parseXmlDocument(xmlText: string, mimeType: 'application/xml' | 'application/xhtml+xml'): Document {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, mimeType);
  if (doc.querySelector('parsererror')) {
    if (mimeType === 'application/xhtml+xml') {
      return parser.parseFromString(xmlText, 'text/html');
    }
    throw new EpubParseError('Unable to parse EPUB XML metadata.');
  }
  return doc;
}

function findElementsByLocalName(root: Document | Element, localName: string): Element[] {
  const result: Element[] = [];
  const all = root.getElementsByTagName('*');
  for (let i = 0; i < all.length; i += 1) {
    const el = all.item(i);
    if (el && (el.localName === localName || el.tagName.toLowerCase().endsWith(`:${localName}`))) {
      result.push(el);
    }
  }
  return result;
}

function getTextContentByLocalName(root: Document | Element, localName: string): string {
  const matches = findElementsByLocalName(root, localName);
  const first = matches[0];
  return first?.textContent?.trim() ?? '';
}

function inferImageMimeType(path: string, declaredMime?: string): string {
  const normalized = (declaredMime || '').split(';')[0].trim().toLowerCase();
  if (normalized.startsWith('image/') && normalized !== 'image/svg+xml') {
    return normalized;
  }
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  if (lower.endsWith('.avif')) return 'image/avif';
  return 'application/octet-stream';
}

function parseNavXhtmlToc(
  navDoc: Document,
  navDir: string,
  chapterIndexByPath: Map<string, number>
): EpubTocItem[] {
  const navElements = Array.from(navDoc.querySelectorAll('nav'));
  const tocNav =
    navElements.find((nav) => {
      const epubType =
        nav.getAttribute('epub:type') ??
        nav.getAttributeNS('http://www.idpf.org/2007/ops', 'type') ??
        '';
      const role = nav.getAttribute('role') ?? '';
      return epubType.split(/\s+/).includes('toc') || role === 'doc-toc';
    }) ?? navElements[0];

  if (!tocNav) return [];

  let nextId = 0;

  const parseList = (olEl: Element): EpubTocItem[] => {
    const items: EpubTocItem[] = [];
    for (const child of Array.from(olEl.children)) {
      if (child.localName.toLowerCase() !== 'li') continue;
      const anchor = Array.from(child.children).find((c) => c.localName.toLowerCase() === 'a');
      const span = Array.from(child.children).find((c) => c.localName.toLowerCase() === 'span');
      const nestedOl = Array.from(child.children).find(
        (c) => c.localName.toLowerCase() === 'ol' || c.localName.toLowerCase() === 'ul'
      );

      const rawHref = anchor?.getAttribute('href')?.trim() ?? '';
      const label = (anchor?.textContent ?? span?.textContent ?? '').trim();
      const [hrefPath, fragment] = rawHref.split('#');
      const resolvedPath = hrefPath ? resolveEpubArchivePath(navDir, hrefPath) : null;
      const chapterIndex =
        resolvedPath !== null ? (chapterIndexByPath.get(resolvedPath) ?? -1) : -1;

      const children = nestedOl ? parseList(nestedOl) : [];

      if (label && (chapterIndex >= 0 || children.length > 0)) {
        nextId += 1;
        items.push({
          id: `toc-${nextId}`,
          label,
          href: rawHref,
          chapterIndex: chapterIndex >= 0 ? chapterIndex : 0,
          fragment: fragment || undefined,
          children,
        });
      }
    }
    return items;
  };

  const rootList = tocNav.querySelector('ol, ul');
  return rootList ? parseList(rootList) : [];
}

function parseNcxToc(
  ncxDoc: Document,
  ncxDir: string,
  chapterIndexByPath: Map<string, number>
): EpubTocItem[] {
  const navMap = findElementsByLocalName(ncxDoc, 'navMap')[0];
  if (!navMap) return [];

  let nextId = 0;

  const parsePoints = (parent: Element): EpubTocItem[] => {
    const items: EpubTocItem[] = [];
    for (const child of Array.from(parent.children)) {
      if (child.localName !== 'navPoint') continue;
      const labelEl = Array.from(child.children).find((c) => c.localName === 'navLabel');
      const textEl = labelEl ? findElementsByLocalName(labelEl, 'text')[0] : undefined;
      const contentEl = Array.from(child.children).find((c) => c.localName === 'content');
      const rawSrc = contentEl?.getAttribute('src')?.trim() ?? '';
      const label = textEl?.textContent?.trim() ?? '';

      const [srcPath, fragment] = rawSrc.split('#');
      const resolvedPath = srcPath ? resolveEpubArchivePath(ncxDir, srcPath) : null;
      const chapterIndex =
        resolvedPath !== null ? (chapterIndexByPath.get(resolvedPath) ?? -1) : -1;

      const children = parsePoints(child);
      if (label && (chapterIndex >= 0 || children.length > 0)) {
        nextId += 1;
        items.push({
          id: child.getAttribute('id') ?? `ncx-${nextId}`,
          label,
          href: rawSrc,
          chapterIndex: chapterIndex >= 0 ? chapterIndex : 0,
          fragment: fragment || undefined,
          children,
        });
      }
    }
    return items;
  };

  return parsePoints(navMap);
}

/**
 * Parses and sanitizes an EPUB 2/3 archive into chapters, TOC, metadata, and tracked Blob URLs.
 */
export async function parseEpubArchive(
  blob: Blob,
  options: ParseEpubOptions = {}
): Promise<ParsedEpubBook> {
  const { signal } = options;
  if (!Number.isFinite(blob.size) || blob.size <= 0) {
    throw new EpubParseError('This EPUB file is empty and cannot be previewed.');
  }
  if (blob.size > MAX_ARCHIVE_COMPRESSED_BYTES) {
    throw new EpubParseError(
      'This EPUB book exceeds the 25 MB preview limit. Download it to open in an e-reader.'
    );
  }

  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });

  const reader = new zip.ZipReader(new zip.BlobReader(blob));
  const createdBlobUrls: string[] = [];
  const blobUrlByPath = new Map<string, string>();
  let totalActualBytes = 0;

  const assertNotAborted = () => {
    if (signal?.aborted) {
      throw new EpubParseError('EPUB loading was cancelled.');
    }
  };

  const trackActualBytes = (delta: number) => {
    totalActualBytes += delta;
    if (totalActualBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
      throw new EpubParseError('This EPUB book exceeds the 100 MB uncompressed archive limit.');
    }
  };

  const readEntryText = async (entry: FileEntry): Promise<string> => {
    const data = await entry.getData(new zip.Uint8ArrayWriter());
    return new TextDecoder('utf-8').decode(data);
  };

  const readEntryBlob = async (entry: FileEntry, mimeType: string): Promise<Blob> => {
    const data = await entry.getData(new zip.Uint8ArrayWriter());
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    return new Blob([copy], { type: mimeType });
  };

  try {
    const entries = await reader.getEntries();
    assertNotAborted();

    if (entries.length === 0) {
      throw new EpubParseError('This EPUB archive contains no files.');
    }
    if (entries.length > MAX_ARCHIVE_ENTRY_COUNT) {
      throw new EpubParseError('This EPUB archive contains too many entries to preview safely.');
    }

    const entriesByPath = new Map<string, FileEntry>();
    let totalHeaderBytes = 0;

    for (const entry of entries) {
      if (!isSafeArchiveEntryPath(entry.filename)) {
        throw new EpubParseError('EPUB archive contains an unsafe file path.');
      }
      totalHeaderBytes += entry.uncompressedSize ?? 0;
      if (totalHeaderBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
        throw new EpubParseError('This EPUB book exceeds the 100 MB uncompressed archive limit.');
      }
      if (isFileEntry(entry) && !isReservedPrototypeKey(entry.filename)) {
        entriesByPath.set(entry.filename, entry);
      }
    }

    // Stream-verify all entries up front before any DOMParser/DOMPurify work so spoofed uncompressedSize headers cannot bypass 100 MB cap
    for (const entry of entriesByPath.values()) {
      let streamedBytes = 0;
      const maybeResult: unknown = await entry.getData(
        new WritableStream<Uint8Array>({
          write(chunk) {
            streamedBytes += chunk.byteLength;
            trackActualBytes(chunk.byteLength);
          },
        })
      );
      if (streamedBytes === 0 && ArrayBuffer.isView(maybeResult)) {
        trackActualBytes(maybeResult.byteLength);
      }
      assertNotAborted();
    }

    const containerEntry = entriesByPath.get('META-INF/container.xml');
    if (!containerEntry) {
      throw new EpubParseError('Invalid EPUB: missing META-INF/container.xml.');
    }

    const containerXml = await readEntryText(containerEntry);
    assertNotAborted();
    const containerDoc = parseXmlDocument(containerXml, 'application/xml');
    const rootfileEl = findElementsByLocalName(containerDoc, 'rootfile')[0];
    const rawOpfPath = rootfileEl?.getAttribute('full-path')?.trim() ?? '';
    const opfPath = resolveEpubArchivePath('', rawOpfPath);
    if (!opfPath) {
      throw new EpubParseError('Invalid EPUB: missing OPF rootfile path.');
    }

    const opfEntry = entriesByPath.get(opfPath);
    if (!opfEntry) {
      throw new EpubParseError('Invalid EPUB: OPF package file could not be found.');
    }

    const opfXml = await readEntryText(opfEntry);
    assertNotAborted();
    const opfDoc = parseXmlDocument(opfXml, 'application/xml');
    const opfDir = getDirname(opfPath);

    const metadata: EpubMetadata = {
      title: getTextContentByLocalName(opfDoc, 'title') || 'Untitled EPUB',
      creator: getTextContentByLocalName(opfDoc, 'creator') || undefined,
      language: getTextContentByLocalName(opfDoc, 'language') || undefined,
    };

    const manifestById = new Map<string, ManifestItem>();
    const manifestByPath = new Map<string, ManifestItem>();
    let navItem: ManifestItem | null = null;
    let ncxItem: ManifestItem | null = null;

    for (const itemEl of findElementsByLocalName(opfDoc, 'item')) {
      const id = itemEl.getAttribute('id')?.trim() ?? '';
      const rawHref = itemEl.getAttribute('href')?.trim() ?? '';
      const mediaType = itemEl.getAttribute('media-type')?.trim().toLowerCase() ?? '';
      const propsAttr = itemEl.getAttribute('properties')?.trim() ?? '';
      const properties = propsAttr ? propsAttr.split(/\s+/) : [];

      if (!id || isReservedPrototypeKey(id) || !rawHref) continue;
      const resolvedPath = resolveEpubArchivePath(opfDir, rawHref);
      if (!resolvedPath) continue;

      const item: ManifestItem = { id, path: resolvedPath, mediaType, properties };
      manifestById.set(id, item);
      manifestByPath.set(resolvedPath, item);

      if (properties.includes('nav')) {
        navItem = item;
      }
      if (mediaType === 'application/x-dtbncx+xml') {
        ncxItem = item;
      }
    }

    const spineEl = findElementsByLocalName(opfDoc, 'spine')[0];
    const spineTocId = spineEl?.getAttribute('toc')?.trim() ?? '';
    if (spineTocId && !isReservedPrototypeKey(spineTocId)) {
      ncxItem = manifestById.get(spineTocId) ?? ncxItem;
    }

    const spineItems: ManifestItem[] = [];
    if (spineEl) {
      for (const itemref of findElementsByLocalName(spineEl, 'itemref')) {
        const idref = itemref.getAttribute('idref')?.trim() ?? '';
        if (!idref || isReservedPrototypeKey(idref)) continue;
        const manifestItem = manifestById.get(idref);
        if (manifestItem && entriesByPath.has(manifestItem.path)) {
          spineItems.push(manifestItem);
        }
      }
    }

    if (spineItems.length === 0) {
      throw new EpubParseError('This EPUB has no readable chapters in its spine.');
    }

    const chapterIndexByPath = new Map<string, number>();
    spineItems.forEach((item, idx) => {
      chapterIndexByPath.set(item.path, idx);
    });

    const getOrCreateImageBlobUrl = async (archivePath: string): Promise<string | null> => {
      const existing = blobUrlByPath.get(archivePath);
      if (existing) return existing;

      const entry = entriesByPath.get(archivePath);
      if (!entry) return null;

      const manifestItem = manifestByPath.get(archivePath);
      const mimeType = inferImageMimeType(archivePath, manifestItem?.mediaType);
      if (!isAllowedRasterImage(archivePath, mimeType)) {
        return null;
      }

      const imgBlob = await readEntryBlob(entry, mimeType);
      assertNotAborted();
      const url = URL.createObjectURL(imgBlob);
      createdBlobUrls.push(url);
      blobUrlByPath.set(archivePath, url);
      return url;
    };

    const chapters: EpubChapter[] = [];

    for (let idx = 0; idx < spineItems.length; idx += 1) {
      const spineItem = spineItems[idx];
      const entry = entriesByPath.get(spineItem.path);
      if (!entry) continue;

      const rawXhtml = await readEntryText(entry);
      assertNotAborted();
      const chapterDir = getDirname(spineItem.path);
      const doc = parseXmlDocument(rawXhtml, 'application/xhtml+xml');

      // 1. Convert raster <svg><image> covers into standard <img> tags BEFORE DOMPurify
      const svgCreatedBlobUrls = new Set<string>();
      const svgElements = Array.from(doc.querySelectorAll('svg'));
      for (const svg of svgElements) {
        const imageEls = Array.from(svg.querySelectorAll('image'));
        if (imageEls.length === 0) continue;

        const replacementImgs: HTMLImageElement[] = [];
        for (const svgImg of imageEls) {
          const rawHref =
            svgImg.getAttribute('href') ??
            svgImg.getAttribute('xlink:href') ??
            svgImg.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ??
            '';
          const resolvedImgPath = resolveEpubArchivePath(chapterDir, rawHref);
          if (!resolvedImgPath) continue;

          const blobUrl = await getOrCreateImageBlobUrl(resolvedImgPath);
          if (!blobUrl) continue;

          svgCreatedBlobUrls.add(blobUrl);
          const img = doc.createElement('img');
          img.setAttribute('src', blobUrl);
          img.setAttribute(
            'alt',
            svgImg.getAttribute('aria-label') ??
              svg.getAttribute('aria-label') ??
              metadata.title
          );
          replacementImgs.push(img);
        }

        if (replacementImgs.length > 0 && svg.parentNode) {
          for (const img of replacementImgs) {
            svg.parentNode.insertBefore(img, svg);
          }
          svg.parentNode.removeChild(svg);
        }
      }

      // 2. Resolve relative <img src> to tracked in-archive blob: URLs
      const imgElements = Array.from(doc.querySelectorAll('img'));
      for (const img of imgElements) {
        const rawSrc = (img.getAttribute('src') ?? '').trim();
        if (!rawSrc) {
          img.removeAttribute('src');
          continue;
        }
        if (svgCreatedBlobUrls.has(rawSrc)) {
          continue;
        }
        if (/^(?:https?:|data:|blob:|javascript:|file:|vbscript:)/i.test(rawSrc)) {
          if (SAFE_RASTER_DATA_URI_RE.test(rawSrc) || normalizeSafeHttpUrl(rawSrc)) {
            continue;
          }
          img.removeAttribute('src');
          continue;
        }
        const resolvedImgPath = resolveEpubArchivePath(chapterDir, rawSrc);
        if (!resolvedImgPath) {
          img.removeAttribute('src');
          continue;
        }
        const blobUrl = await getOrCreateImageBlobUrl(resolvedImgPath);
        if (blobUrl) {
          img.setAttribute('src', blobUrl);
        } else {
          img.removeAttribute('src');
        }
      }

      // 3. Strip CSS @import / external url(...) from inline styles & <style> blocks
      for (const styleEl of Array.from(doc.querySelectorAll('style'))) {
        styleEl.remove();
      }
      for (const styledEl of Array.from(doc.querySelectorAll('[style]'))) {
        const rawStyle = styledEl.getAttribute('style') ?? '';
        const cleaned = sanitizeInlineStyleText(rawStyle);
        if (cleaned !== rawStyle) {
          styledEl.setAttribute('style', cleaned);
        }
      }

      // 4. Rewrite intra-EPUB <a href> links to #epub-chapter-<index> internal anchors
      for (const anchor of Array.from(doc.querySelectorAll('a'))) {
        const rawHref = (anchor.getAttribute('href') ?? '').trim();
        if (!rawHref) continue;

        if (rawHref.startsWith('#')) {
          continue;
        }

        if (/^(?:https?:|mailto:)/i.test(rawHref)) {
          if (/^mailto:/i.test(rawHref)) continue;
          const safeHttp = normalizeSafeHttpUrl(rawHref);
          if (safeHttp) {
            anchor.setAttribute('href', safeHttp);
          } else {
            anchor.setAttribute('href', '#');
          }
          continue;
        }

        if (/^(?:javascript:|data:|vbscript:|file:)/i.test(rawHref)) {
          anchor.setAttribute('href', '#');
          continue;
        }

        const [hrefPath, fragment] = rawHref.split('#');
        const resolvedTarget = hrefPath
          ? resolveEpubArchivePath(chapterDir, hrefPath)
          : spineItem.path;
        const targetIndex =
          resolvedTarget !== null ? chapterIndexByPath.get(resolvedTarget) : undefined;

        if (targetIndex !== undefined) {
          const encodedFrag = fragment ? `::${encodeURIComponent(fragment)}` : '';
          anchor.setAttribute('href', `#epub-chapter-${targetIndex}${encodedFrag}`);
        } else {
          anchor.setAttribute('href', '#');
        }
      }

      const rawBodyHtml = doc.body ? doc.body.innerHTML : doc.documentElement?.innerHTML ?? '';
      const cleanHtml = sanitizeViewerHtml(rawBodyHtml, {
        allowTables: true,
        allowImages: true,
      });

      const docTitle =
        doc.querySelector('h1, h2')?.textContent?.trim() ||
        doc.querySelector('title')?.textContent?.trim() ||
        `Section ${idx + 1}`;

      chapters.push({
        index: idx,
        id: spineItem.id,
        path: spineItem.path,
        title: docTitle,
        html: cleanHtml,
      });
    }

    // Parse TOC: EPUB 3 nav.xhtml first, then EPUB 2 toc.ncx fallback
    let toc: EpubTocItem[] = [];
    if (navItem) {
      const navEntry = entriesByPath.get(navItem.path);
      if (navEntry) {
        const navText = await readEntryText(navEntry);
        assertNotAborted();
        const navDoc = parseXmlDocument(navText, 'application/xhtml+xml');
        toc = parseNavXhtmlToc(navDoc, getDirname(navItem.path), chapterIndexByPath);
      }
    }

    if (toc.length === 0 && ncxItem) {
      const ncxEntry = entriesByPath.get(ncxItem.path);
      if (ncxEntry) {
        const ncxText = await readEntryText(ncxEntry);
        assertNotAborted();
        const ncxDoc = parseXmlDocument(ncxText, 'application/xml');
        toc = parseNcxToc(ncxDoc, getDirname(ncxItem.path), chapterIndexByPath);
      }
    }

    if (toc.length === 0) {
      toc = chapters.map((ch) => ({
        id: `spine-${ch.index}`,
        label: ch.title,
        href: ch.path,
        chapterIndex: ch.index,
        children: [],
      }));
    }

    return {
      metadata,
      chapters,
      toc,
      blobUrls: createdBlobUrls,
    };
  } catch (err) {
    for (const url of createdBlobUrls) {
      URL.revokeObjectURL(url);
    }
    if (err instanceof EpubParseError) {
      throw err;
    }
    if (err instanceof Error && /unsafe filename/i.test(err.message)) {
      throw new EpubParseError('EPUB archive contains an unsafe file path.');
    }
    throw new EpubParseError(
      'Unable to open this EPUB book. The archive may be corrupted or DRM-protected.'
    );
  } finally {
    await reader.close().catch(() => undefined);
  }
}
