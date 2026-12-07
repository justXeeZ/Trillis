import type { Entry, FileEntry } from '@zip.js/zip.js';
import { isSafeArchiveEntryPath } from '@/lib/courseZip';
import { isAllowedRasterImage } from '@/lib/materialValidation';
import {
  MAX_ARCHIVE_COMPRESSED_BYTES,
  MAX_ARCHIVE_ENTRY_COUNT,
  MAX_ARCHIVE_UNCOMPRESSED_BYTES,
} from '@/lib/viewerFileClassifier';
import { isReservedPrototypeKey } from '@/types/course';
import type {
  PptxAlign,
  PptxBox,
  PptxDeck,
  PptxElement,
  PptxFill,
  PptxParagraph,
  PptxRun,
  PptxShapeGeometry,
  PptxSlide,
  PptxStroke,
  PptxTableCell,
  PptxTableRow,
  PptxTextFrame,
  PptxVerticalAnchor,
} from './pptxTypes';

export class PptxParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PptxParseError';
  }
}

export interface ParsePptxOptions {
  signal?: AbortSignal;
}

const EMU_PER_PX = 9525;
const DEFAULT_SLIDE_CX = 12_192_000;
const DEFAULT_SLIDE_CY = 6_858_000;

interface RelsEntry {
  id: string;
  type: string;
  target: string;
}

interface ParsedTheme {
  colors: Map<string, string>;
  majorFont?: string;
  minorFont?: string;
  bgFills: Element[];
  fillStyles: Element[];
  lineStyles: Element[];
}

interface PlaceholderStyle {
  box?: PptxBox;
  defaultFontSizePx?: number;
  defaultColor?: string;
  defaultBold?: boolean;
  defaultAlign?: PptxAlign;
}

interface ParsedLayoutOrMaster {
  doc: Document;
  dir: string;
  rels: Map<string, RelsEntry>;
  clrMap: Map<string, string>;
  placeholdersByType: Map<string, PlaceholderStyle>;
  placeholdersByIdx: Map<string, PlaceholderStyle>;
}

const DEFAULT_CLR_MAP_ENTRIES: ReadonlyArray<[string, string]> = [
  ['bg1', 'lt1'],
  ['tx1', 'dk1'],
  ['bg2', 'lt2'],
  ['tx2', 'dk2'],
  ['accent1', 'accent1'],
  ['accent2', 'accent2'],
  ['accent3', 'accent3'],
  ['accent4', 'accent4'],
  ['accent5', 'accent5'],
  ['accent6', 'accent6'],
  ['hlink', 'hlink'],
  ['folHlink', 'folHlink'],
];

const PRESET_COLOR_HEX = new Map<string, string>([
  ['black', '#000000'],
  ['white', '#ffffff'],
  ['red', '#ff0000'],
  ['green', '#008000'],
  ['blue', '#0000ff'],
  ['yellow', '#ffff00'],
  ['cyan', '#00ffff'],
  ['magenta', '#ff00ff'],
  ['gray', '#808080'],
  ['grey', '#808080'],
  ['ltGray', '#d3d3d3'],
  ['dkGray', '#a9a9a9'],
  ['orange', '#ffa500'],
  ['navy', '#000080'],
  ['teal', '#008080'],
  ['purple', '#800080'],
]);

function isFileEntry(entry: Entry): entry is FileEntry {
  return !entry.directory;
}

function getDirname(path: string): string {
  const slash = path.lastIndexOf('/');
  return slash >= 0 ? path.slice(0, slash + 1) : '';
}

function getFilename(path: string): string {
  const slash = path.lastIndexOf('/');
  return slash >= 0 ? path.slice(slash + 1) : path;
}

function getRelsPathForPart(partPath: string): string {
  return `${getDirname(partPath)}_rels/${getFilename(partPath)}.rels`;
}

function resolveArchivePath(baseDir: string, rawTarget: string): string | null {
  const clean = rawTarget.split('#')[0]?.trim() ?? '';
  if (!clean || clean.includes('\\')) return null;

  const combined = clean.startsWith('/') ? clean.slice(1) : `${baseDir}${clean}`;
  const out: string[] = [];
  for (const seg of combined.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (out.length === 0) return null;
      out.pop();
    } else {
      out.push(seg);
    }
  }
  const resolved = out.join('/');
  return resolved && isSafeArchiveEntryPath(resolved) ? resolved : null;
}

function emuToPx(emuRaw: string | null | undefined, fallback = 0): number {
  if (!emuRaw) return fallback;
  const num = Number(emuRaw);
  return Number.isFinite(num) ? num / EMU_PER_PX : fallback;
}

function parseXml(xmlText: string): Document {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new PptxParseError('Invalid XML inside PowerPoint presentation.');
  }
  return doc;
}

function childElements(parent: Element | Document, localName?: string): Element[] {
  const result: Element[] = [];
  const children = parent instanceof Document ? (parent.documentElement ? [parent.documentElement] : []) : Array.from(parent.children);
  for (const child of children) {
    if (!localName || child.localName === localName) {
      result.push(child);
    }
  }
  return result;
}

function firstChild(parent: Element | null | undefined, localName: string): Element | null {
  if (!parent) return null;
  for (const child of Array.from(parent.children)) {
    if (child.localName === localName) return child;
  }
  return null;
}

function findAllByLocalName(root: Document | Element, localName: string): Element[] {
  const out: Element[] = [];
  const list = root.getElementsByTagName('*');
  for (let i = 0; i < list.length; i += 1) {
    const el = list.item(i);
    if (el && el.localName === localName) {
      out.push(el);
    }
  }
  return out;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0, 0, 0];
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r : 0,
    Number.isFinite(g) ? g : 0,
    Number.isFinite(b) ? b : 0,
  ];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = clampByte(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, tRaw: number): number => {
    let t = tRaw;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    clampByte(hue2rgb(p, q, h + 1 / 3) * 255),
    clampByte(hue2rgb(p, q, h) * 255),
    clampByte(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function applyColorTransforms(baseHex: string, colorEl: Element): string {
  let [r, g, b] = hexToRgb(baseHex);
  let alpha = 1;

  for (const mod of Array.from(colorEl.children)) {
    const rawVal = Number(mod.getAttribute('val') ?? '');
    if (!Number.isFinite(rawVal)) continue;
    const frac = rawVal / 100_000;

    switch (mod.localName) {
      case 'lumMod': {
        const [h, s, l] = rgbToHsl(r, g, b);
        [r, g, b] = hslToRgb(h, s, Math.max(0, Math.min(1, l * frac)));
        break;
      }
      case 'lumOff': {
        const [h, s, l] = rgbToHsl(r, g, b);
        [r, g, b] = hslToRgb(h, s, Math.max(0, Math.min(1, l + frac)));
        break;
      }
      case 'tint': {
        r = clampByte(r * frac + 255 * (1 - frac));
        g = clampByte(g * frac + 255 * (1 - frac));
        b = clampByte(b * frac + 255 * (1 - frac));
        break;
      }
      case 'shade': {
        r = clampByte(r * frac);
        g = clampByte(g * frac);
        b = clampByte(b * frac);
        break;
      }
      case 'alpha': {
        alpha = Math.max(0, Math.min(1, frac));
        break;
      }
      default:
        break;
    }
  }

  if (alpha < 1) {
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  }
  return rgbToHex(r, g, b);
}

function resolveColorElement(
  parentWithColor: Element | null | undefined,
  theme: ParsedTheme,
  clrMap: Map<string, string>,
  phClr?: string
): string | undefined {
  if (!parentWithColor) return undefined;

  for (const child of Array.from(parentWithColor.children)) {
    if (child.localName === 'srgbClr') {
      const hex = child.getAttribute('val')?.trim();
      if (hex && /^[0-9a-fA-F]{6}$/.test(hex)) {
        return applyColorTransforms(`#${hex}`, child);
      }
    } else if (child.localName === 'sysClr') {
      const lastClr = child.getAttribute('lastClr')?.trim();
      if (lastClr && /^[0-9a-fA-F]{6}$/.test(lastClr)) {
        return applyColorTransforms(`#${lastClr}`, child);
      }
      const val = child.getAttribute('val')?.trim();
      if (val === 'windowText') return applyColorTransforms('#000000', child);
      if (val === 'window') return applyColorTransforms('#ffffff', child);
    } else if (child.localName === 'schemeClr') {
      const key = child.getAttribute('val')?.trim() ?? '';
      if (key === 'phClr' && phClr) {
        return applyColorTransforms(phClr, child);
      }
      const mapped = clrMap.get(key) ?? key;
      const baseHex = theme.colors.get(mapped) ?? theme.colors.get(key);
      if (baseHex) {
        return applyColorTransforms(baseHex, child);
      }
    } else if (child.localName === 'prstClr') {
      const key = child.getAttribute('val')?.trim() ?? '';
      const hex = PRESET_COLOR_HEX.get(key);
      if (hex) {
        return applyColorTransforms(hex, child);
      }
    }
  }
  return undefined;
}

function parseRelationships(relsDoc: Document, partDir: string): Map<string, RelsEntry> {
  const map = new Map<string, RelsEntry>();
  for (const rel of findAllByLocalName(relsDoc, 'Relationship')) {
    const id = rel.getAttribute('Id')?.trim() ?? '';
    const type = rel.getAttribute('Type')?.trim() ?? '';
    const targetRaw = rel.getAttribute('Target')?.trim() ?? '';
    const targetMode = rel.getAttribute('TargetMode')?.trim() ?? '';
    if (!id || isReservedPrototypeKey(id) || targetMode === 'External') continue;
    const resolved = resolveArchivePath(partDir, targetRaw);
    if (!resolved) continue;
    map.set(id, { id, type, target: resolved });
  }
  return map;
}

function parseTheme(themeDoc: Document): ParsedTheme {
  const colors = new Map<string, string>();
  const clrScheme = findAllByLocalName(themeDoc, 'clrScheme')[0];
  if (clrScheme) {
    for (const child of Array.from(clrScheme.children)) {
      const name = child.localName;
      if (!name || isReservedPrototypeKey(name)) continue;
      const srgb = firstChild(child, 'srgbClr');
      const sys = firstChild(child, 'sysClr');
      const raw = srgb?.getAttribute('val') ?? sys?.getAttribute('lastClr') ?? '';
      if (/^[0-9a-fA-F]{6}$/.test(raw)) {
        colors.set(name, `#${raw}`);
      } else if (sys?.getAttribute('val') === 'windowText') {
        colors.set(name, '#000000');
      } else if (sys?.getAttribute('val') === 'window') {
        colors.set(name, '#ffffff');
      }
    }
  }

  const majorLatin = findAllByLocalName(themeDoc, 'majorFont')[0];
  const minorLatin = findAllByLocalName(themeDoc, 'minorFont')[0];
  const majorFont = firstChild(majorLatin, 'latin')?.getAttribute('typeface') || undefined;
  const minorFont = firstChild(minorLatin, 'latin')?.getAttribute('typeface') || undefined;

  const fmtScheme = findAllByLocalName(themeDoc, 'fmtScheme')[0];
  const fillStyleLst = firstChild(fmtScheme, 'fillStyleLst');
  const lnStyleLst = firstChild(fmtScheme, 'lnStyleLst');
  const bgFillStyleLst = firstChild(fmtScheme, 'bgFillStyleLst');
  const fillStyles = fillStyleLst ? childElements(fillStyleLst) : [];
  const lineStyles = lnStyleLst ? childElements(lnStyleLst) : [];
  const bgFills = bgFillStyleLst ? childElements(bgFillStyleLst) : [];

  return {
    colors,
    majorFont,
    minorFont,
    bgFills,
    fillStyles,
    lineStyles,
  };
}

function parseClrMap(el: Element | null | undefined, baseMap?: Map<string, string>): Map<string, string> {
  const map = new Map<string, string>(baseMap ?? DEFAULT_CLR_MAP_ENTRIES);
  if (!el) return map;
  for (const [key] of DEFAULT_CLR_MAP_ENTRIES) {
    const val = el.getAttribute(key)?.trim();
    if (val && !isReservedPrototypeKey(val)) {
      map.set(key, val);
    }
  }
  return map;
}

function parseBox(xfrm: Element | null | undefined): PptxBox | null {
  if (!xfrm) return null;
  const off = firstChild(xfrm, 'off');
  const ext = firstChild(xfrm, 'ext');
  if (!off || !ext) return null;

  const x = emuToPx(off.getAttribute('x'));
  const y = emuToPx(off.getAttribute('y'));
  const width = emuToPx(ext.getAttribute('cx'));
  const height = emuToPx(ext.getAttribute('cy'));
  const rotRaw = Number(xfrm.getAttribute('rot') ?? '0');
  const rotationDeg = Number.isFinite(rotRaw) && rotRaw !== 0 ? rotRaw / 60_000 : undefined;
  const flipH = xfrm.getAttribute('flipH') === '1';
  const flipV = xfrm.getAttribute('flipV') === '1';

  return { x, y, width, height, rotationDeg, flipH, flipV };
}

function mapPresetGeometry(prst: string | null | undefined): PptxShapeGeometry {
  switch (prst) {
    case 'roundRect':
    case 'snipRoundRect':
    case 'round1Rect':
    case 'round2SameRect':
    case 'round2DiagRect':
      return 'roundRect';
    case 'ellipse':
      return 'ellipse';
    case 'line':
    case 'straightConnector1':
    case 'bentConnector2':
    case 'bentConnector3':
    case 'curvedConnector3':
      return 'line';
    case 'triangle':
    case 'rtTriangle':
      return 'triangle';
    case 'diamond':
      return 'diamond';
    case 'rightArrow':
      return 'rightArrow';
    case 'leftArrow':
      return 'leftArrow';
    case 'upArrow':
      return 'upArrow';
    case 'downArrow':
      return 'downArrow';
    case 'wedgeRectCallout':
    case 'wedgeRoundRectCallout':
    case 'wedgeEllipseCallout':
    case 'cloudCallout':
      return 'callout';
    default:
      return 'rect';
  }
}

function mapAlign(raw: string | null | undefined): PptxAlign {
  switch (raw) {
    case 'ctr':
      return 'center';
    case 'r':
      return 'right';
    case 'just':
    case 'dist':
      return 'justify';
    default:
      return 'left';
  }
}

function mapVerticalAnchor(raw: string | null | undefined): PptxVerticalAnchor {
  switch (raw) {
    case 'ctr':
      return 'middle';
    case 'b':
      return 'bottom';
    default:
      return 'top';
  }
}

function inferImageMimeType(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  if (lower.endsWith('.avif')) return 'image/avif';
  return 'application/octet-stream';
}

export async function parsePptxArchive(
  blob: Blob,
  options: ParsePptxOptions = {}
): Promise<PptxDeck> {
  const { signal } = options;
  if (!Number.isFinite(blob.size) || blob.size <= 0) {
    throw new PptxParseError('This presentation file is empty and cannot be previewed.');
  }
  if (blob.size > MAX_ARCHIVE_COMPRESSED_BYTES) {
    throw new PptxParseError(
      'This PowerPoint deck exceeds the 25 MB preview limit. Download it to open locally.'
    );
  }

  const zip = await import('@zip.js/zip.js');
  zip.configure({ useWebWorkers: false });

  const reader = new zip.ZipReader(new zip.BlobReader(blob));
  const createdBlobUrls: string[] = [];
  const blobUrlByMediaPath = new Map<string, string>();
  const textCache = new Map<string, string>();
  let totalActualBytes = 0;

  const assertNotAborted = () => {
    if (signal?.aborted) {
      throw new PptxParseError('Presentation loading was cancelled.');
    }
  };

  const trackActualBytes = (delta: number) => {
    totalActualBytes += delta;
    if (totalActualBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
      throw new PptxParseError(
        'This PowerPoint deck exceeds the 100 MB uncompressed archive limit.'
      );
    }
  };

  try {
    const entries = await reader.getEntries();
    assertNotAborted();

    if (entries.length === 0) {
      throw new PptxParseError('This PowerPoint archive contains no files.');
    }
    if (entries.length > MAX_ARCHIVE_ENTRY_COUNT) {
      throw new PptxParseError('This PowerPoint archive contains too many entries to preview safely.');
    }

    const entriesByPath = new Map<string, FileEntry>();
    let totalHeaderBytes = 0;

    for (const entry of entries) {
      if (!isSafeArchiveEntryPath(entry.filename)) {
        throw new PptxParseError('PowerPoint archive contains an unsafe file path.');
      }
      totalHeaderBytes += entry.uncompressedSize ?? 0;
      if (totalHeaderBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
        throw new PptxParseError(
          'This PowerPoint deck exceeds the 100 MB uncompressed archive limit.'
        );
      }
      if (isFileEntry(entry) && !isReservedPrototypeKey(entry.filename)) {
        entriesByPath.set(entry.filename, entry);
      }
    }

    // Stream-verify all entries up front before any DOMParser work so spoofed uncompressedSize headers cannot bypass 100 MB cap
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

    const readTextPart = async (path: string): Promise<string | null> => {
      const cached = textCache.get(path);
      if (cached !== undefined) return cached;
      const entry = entriesByPath.get(path);
      if (!entry) return null;
      const data = await entry.getData(new zip.Uint8ArrayWriter());
      assertNotAborted();
      const text = new TextDecoder('utf-8').decode(data);
      textCache.set(path, text);
      return text;
    };

    const readRelsForPart = async (partPath: string): Promise<Map<string, RelsEntry>> => {
      const relsPath = getRelsPathForPart(partPath);
      const xml = await readTextPart(relsPath);
      if (!xml) return new Map();
      return parseRelationships(parseXml(xml), getDirname(partPath));
    };

    const getMediaBlobUrl = async (mediaPath: string): Promise<string | null> => {
      const existing = blobUrlByMediaPath.get(mediaPath);
      if (existing) return existing;
      const entry = entriesByPath.get(mediaPath);
      if (!entry) return null;

      const mime = inferImageMimeType(mediaPath);
      if (!isAllowedRasterImage(mediaPath, mime)) {
        return null;
      }

      const data = await entry.getData(new zip.Uint8ArrayWriter());
      assertNotAborted();

      const copy = new Uint8Array(data.byteLength);
      copy.set(data);
      const url = URL.createObjectURL(new Blob([copy], { type: mime }));
      createdBlobUrls.push(url);
      blobUrlByMediaPath.set(mediaPath, url);
      return url;
    };

    const presentationXml = await readTextPart('ppt/presentation.xml');
    if (!presentationXml) {
      throw new PptxParseError(
        'Invalid PowerPoint file: missing ppt/presentation.xml.'
      );
    }

    const presDoc = parseXml(presentationXml);
    const presRels = await readRelsForPart('ppt/presentation.xml');

    const sldSz = findAllByLocalName(presDoc, 'sldSz')[0];
    const cx = Number(sldSz?.getAttribute('cx') ?? DEFAULT_SLIDE_CX);
    const cy = Number(sldSz?.getAttribute('cy') ?? DEFAULT_SLIDE_CY);
    const safeCx = Number.isFinite(cx) && cx > 0 ? cx : DEFAULT_SLIDE_CX;
    const safeCy = Number.isFinite(cy) && cy > 0 ? cy : DEFAULT_SLIDE_CY;

    const virtualWidth = safeCx / EMU_PER_PX;
    const virtualHeight = safeCy / EMU_PER_PX;
    const aspectRatio = virtualWidth / virtualHeight;

    // Load theme
    let theme: ParsedTheme = {
      colors: new Map<string, string>([
        ['dk1', '#000000'],
        ['lt1', '#ffffff'],
        ['dk2', '#1f497d'],
        ['lt2', '#eeece1'],
        ['accent1', '#4f81bd'],
        ['accent2', '#c0504d'],
        ['accent3', '#9bbb59'],
        ['accent4', '#8064a2'],
        ['accent5', '#4bacc6'],
        ['accent6', '#f79646'],
        ['hlink', '#0000ff'],
        ['folHlink', '#800080'],
      ]),
      bgFills: [],
      fillStyles: [],
      lineStyles: [],
    };

    for (const rel of presRels.values()) {
      if (rel.type.endsWith('/theme')) {
        const themeXml = await readTextPart(rel.target);
        if (themeXml) {
          theme = parseTheme(parseXml(themeXml));
          break;
        }
      }
    }

    const layoutMasterCache = new Map<string, ParsedLayoutOrMaster>();

    const loadLayoutOrMaster = async (
      partPath: string,
      parentClrMap?: Map<string, string>
    ): Promise<ParsedLayoutOrMaster | null> => {
      const cached = layoutMasterCache.get(partPath);
      if (cached) return cached;
      const xml = await readTextPart(partPath);
      if (!xml) return null;
      const doc = parseXml(xml);
      const rels = await readRelsForPart(partPath);
      const clrMapEl = firstChild(doc.documentElement, 'clrMap');
      const clrMap = parseClrMap(clrMapEl, parentClrMap);

      const placeholdersByType = new Map<string, PlaceholderStyle>();
      const placeholdersByIdx = new Map<string, PlaceholderStyle>();

      for (const sp of findAllByLocalName(doc, 'sp')) {
        const nvSpPr = firstChild(sp, 'nvSpPr');
        const nvPr = firstChild(nvSpPr, 'nvPr');
        const ph = firstChild(nvPr, 'ph');
        if (!ph) continue;

        const spPr = firstChild(sp, 'spPr');
        const box = parseBox(firstChild(spPr, 'xfrm')) ?? undefined;
        const txBody = firstChild(sp, 'txBody');
        const lstStyle = firstChild(txBody, 'lstStyle');
        const lvl1 = firstChild(lstStyle, 'lvl1pPr');
        const defRPr = firstChild(lvl1, 'defRPr');
        const szRaw = Number(defRPr?.getAttribute('sz') ?? '0');

        const style: PlaceholderStyle = {
          box,
          defaultFontSizePx: szRaw > 0 ? (szRaw * 4) / 300 : undefined,
          defaultColor: resolveColorElement(firstChild(defRPr, 'solidFill'), theme, clrMap),
          defaultBold: defRPr?.getAttribute('b') === '1' ? true : undefined,
          defaultAlign: lvl1?.getAttribute('algn')
            ? mapAlign(lvl1.getAttribute('algn'))
            : undefined,
        };

        const type = ph.getAttribute('type')?.trim();
        const idx = ph.getAttribute('idx')?.trim();
        if (type && !isReservedPrototypeKey(type) && !placeholdersByType.has(type)) {
          placeholdersByType.set(type, style);
        }
        if (idx && !isReservedPrototypeKey(idx) && !placeholdersByIdx.has(idx)) {
          placeholdersByIdx.set(idx, style);
        }
      }

      const parsed: ParsedLayoutOrMaster = {
        doc,
        dir: getDirname(partPath),
        rels,
        clrMap,
        placeholdersByType,
        placeholdersByIdx,
      };
      layoutMasterCache.set(partPath, parsed);
      return parsed;
    };

    const resolveFillFromElement = async (
      fillContainer: Element | null | undefined,
      rels: Map<string, RelsEntry>,
      clrMap: Map<string, string>,
      phClr?: string
    ): Promise<PptxFill | null> => {
      if (!fillContainer) return null;

      if (firstChild(fillContainer, 'noFill')) {
        return { kind: 'none' };
      }

      const solid = firstChild(fillContainer, 'solidFill');
      if (solid) {
        const color = resolveColorElement(solid, theme, clrMap, phClr);
        return color ? { kind: 'solid', color } : { kind: 'none' };
      }

      const grad = firstChild(fillContainer, 'gradFill');
      if (grad) {
        const gsLst = firstChild(grad, 'gsLst');
        const stops: Array<{ positionPct: number; color: string }> = [];
        for (const gs of childElements(gsLst ?? grad, 'gs')) {
          const pos = Number(gs.getAttribute('pos') ?? '0');
          const color = resolveColorElement(gs, theme, clrMap, phClr);
          if (color) {
            stops.push({
              positionPct: Math.max(0, Math.min(100, pos / 1000)),
              color,
            });
          }
        }
        if (stops.length > 0) {
          stops.sort((a, b) => a.positionPct - b.positionPct);
          const lin = firstChild(grad, 'lin');
          const angRaw = Number(lin?.getAttribute('ang') ?? '0');
          const angleDeg = Number.isFinite(angRaw) ? (angRaw / 60_000 + 90) % 360 : 180;
          return { kind: 'gradient', angleDeg, stops };
        }
      }

      const blipFill = firstChild(fillContainer, 'blipFill');
      if (blipFill) {
        const blip = firstChild(blipFill, 'blip');
        const rId =
          blip?.getAttribute('r:embed') ??
          blip?.getAttributeNS(
            'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
            'embed'
          ) ??
          '';
        if (rId && !isReservedPrototypeKey(rId)) {
          const rel = rels.get(rId);
          if (rel) {
            const url = await getMediaBlobUrl(rel.target);
            if (url) {
              return { kind: 'image', blobUrl: url };
            }
          }
        }
      }

      return null;
    };

    const resolveStroke = (
      ln: Element | null | undefined,
      clrMap: Map<string, string>,
      fallbackColor?: string
    ): PptxStroke | undefined => {
      if (!ln) return undefined;
      if (firstChild(ln, 'noFill')) return undefined;
      const solid = firstChild(ln, 'solidFill');
      const color = resolveColorElement(solid, theme, clrMap) ?? fallbackColor;
      if (!color) return undefined;
      const wPx = Math.max(1, emuToPx(ln.getAttribute('w'), 1));
      const dashVal = firstChild(ln, 'prstDash')?.getAttribute('val');
      const dash: PptxStroke['dash'] =
        dashVal === 'dot' || dashVal === 'sysDot'
          ? 'dot'
          : dashVal && dashVal !== 'solid'
            ? 'dash'
            : 'solid';
      const headType = firstChild(ln, 'headEnd')?.getAttribute('type');
      const tailType = firstChild(ln, 'tailEnd')?.getAttribute('type');
      return {
        color,
        widthPx: wPx,
        dash,
        headArrow: Boolean(headType && headType !== 'none'),
        tailArrow: Boolean(tailType && tailType !== 'none'),
      };
    };

    const parseTextFrame = (
      txBody: Element | null | undefined,
      clrMap: Map<string, string>,
      phStyle?: PlaceholderStyle,
      defaultFontColor = '#111827',
      defaultFontSizePx = (18 * 4) / 3
    ): PptxTextFrame | undefined => {
      if (!txBody) return undefined;
      const bodyPr = firstChild(txBody, 'bodyPr');
      const verticalAnchor = mapVerticalAnchor(bodyPr?.getAttribute('anchor'));
      const paddingLeftPx = emuToPx(bodyPr?.getAttribute('lIns'), 91440 / EMU_PER_PX);
      const paddingRightPx = emuToPx(bodyPr?.getAttribute('rIns'), 91440 / EMU_PER_PX);
      const paddingTopPx = emuToPx(bodyPr?.getAttribute('tIns'), 45720 / EMU_PER_PX);
      const paddingBottomPx = emuToPx(bodyPr?.getAttribute('bIns'), 45720 / EMU_PER_PX);

      const paragraphs: PptxParagraph[] = [];
      let autoNumCounter = 0;

      for (const pEl of childElements(txBody, 'p')) {
        const pPr = firstChild(pEl, 'pPr');
        const defRPr = firstChild(pPr, 'defRPr');
        const levelRaw = Number(pPr?.getAttribute('lvl') ?? '0');
        const level = Number.isFinite(levelRaw) ? Math.max(0, Math.min(8, levelRaw)) : 0;

        const align = pPr?.getAttribute('algn')
          ? mapAlign(pPr.getAttribute('algn'))
          : (phStyle?.defaultAlign ?? 'left');

        const marginLeftPx = emuToPx(pPr?.getAttribute('marL'), (level * 228_600) / EMU_PER_PX);
        const spcBefEl = firstChild(firstChild(pPr, 'spcBef'), 'spcPts');
        const spcAftEl = firstChild(firstChild(pPr, 'spcAft'), 'spcPts');
        const spaceBeforePx = spcBefEl
          ? (Number(spcBefEl.getAttribute('val') ?? '0') * 4) / 300
          : 0;
        const spaceAfterPx = spcAftEl
          ? (Number(spcAftEl.getAttribute('val') ?? '0') * 4) / 300
          : 0;

        let bulletText: string | undefined;
        if (firstChild(pPr, 'buNone')) {
          bulletText = undefined;
          autoNumCounter = 0;
        } else if (firstChild(pPr, 'buChar')) {
          bulletText = firstChild(pPr, 'buChar')?.getAttribute('char') ?? '•';
        } else if (firstChild(pPr, 'buAutoNum')) {
          autoNumCounter += 1;
          bulletText = `${autoNumCounter}.`;
        } else {
          autoNumCounter = 0;
        }

        const pDefSzRaw = Number(defRPr?.getAttribute('sz') ?? '0');
        const pDefFontSizePx =
          pDefSzRaw > 0
            ? (pDefSzRaw * 4) / 300
            : (phStyle?.defaultFontSizePx ?? defaultFontSizePx);
        const pDefColor =
          resolveColorElement(firstChild(defRPr, 'solidFill'), theme, clrMap) ??
          phStyle?.defaultColor ??
          defaultFontColor;
        const pDefBold =
          defRPr?.hasAttribute('b')
            ? defRPr.getAttribute('b') === '1'
            : (phStyle?.defaultBold ?? false);
        const pDefItalic = defRPr?.getAttribute('i') === '1';

        const runs: PptxRun[] = [];
        for (const child of Array.from(pEl.children)) {
          if (child.localName === 'br') {
            runs.push({
              text: '\n',
              fontSizePx: pDefFontSizePx,
              color: pDefColor,
              bold: pDefBold,
              italic: pDefItalic,
              underline: false,
              strike: false,
            });
          } else if (child.localName === 'r' || child.localName === 'fld') {
            const tEl = firstChild(child, 't');
            const text = tEl?.textContent ?? '';
            if (!text) continue;
            const rPr = firstChild(child, 'rPr');
            const szRaw = Number(rPr?.getAttribute('sz') ?? '0');
            const fontSizePx = szRaw > 0 ? (szRaw * 4) / 300 : pDefFontSizePx;
            const color =
              resolveColorElement(firstChild(rPr, 'solidFill'), theme, clrMap) ?? pDefColor;
            const bold = rPr?.hasAttribute('b') ? rPr.getAttribute('b') === '1' : pDefBold;
            const italic = rPr?.hasAttribute('i') ? rPr.getAttribute('i') === '1' : pDefItalic;
            const uVal = rPr?.getAttribute('u');
            const underline = Boolean(uVal && uVal !== 'none');
            const strikeVal = rPr?.getAttribute('strike');
            const strike = Boolean(strikeVal && strikeVal !== 'noStrike');
            const latin = firstChild(rPr, 'latin')?.getAttribute('typeface');
            const fontFamily =
              latin === '+mj-lt'
                ? theme.majorFont
                : latin === '+mn-lt'
                  ? theme.minorFont
                  : latin || undefined;

            runs.push({
              text,
              fontSizePx,
              fontFamily,
              color,
              bold,
              italic,
              underline,
              strike,
            });
          }
        }

        if (runs.length > 0) {
          paragraphs.push({
            align,
            level,
            marginLeftPx,
            spaceBeforePx,
            spaceAfterPx,
            bulletText,
            runs,
          });
        }
      }

      if (paragraphs.length === 0) return undefined;

      return {
        verticalAnchor,
        paddingLeftPx,
        paddingRightPx,
        paddingTopPx,
        paddingBottomPx,
        paragraphs,
      };
    };

    const parseSpTree = async (
      spTree: Element,
      slideRels: Map<string, RelsEntry>,
      clrMap: Map<string, string>,
      layout: ParsedLayoutOrMaster | null,
      master: ParsedLayoutOrMaster | null,
      offsetScale = { x: 0, y: 0, sx: 1, sy: 1 }
    ): Promise<PptxElement[]> => {
      const elements: PptxElement[] = [];

      const applyParentTransform = (box: PptxBox): PptxBox => ({
        ...box,
        x: offsetScale.x + box.x * offsetScale.sx,
        y: offsetScale.y + box.y * offsetScale.sy,
        width: box.width * offsetScale.sx,
        height: box.height * offsetScale.sy,
      });

      for (const child of Array.from(spTree.children)) {
        if (child.localName === 'grpSp') {
          const grpSpPr = firstChild(child, 'grpSpPr');
          const xfrm = firstChild(grpSpPr, 'xfrm');
          const off = firstChild(xfrm, 'off');
          const ext = firstChild(xfrm, 'ext');
          const chOff = firstChild(xfrm, 'chOff');
          const chExt = firstChild(xfrm, 'chExt');

          let nextTransform = offsetScale;
          if (off && ext && chOff && chExt) {
            const gx = emuToPx(off.getAttribute('x'));
            const gy = emuToPx(off.getAttribute('y'));
            const gw = emuToPx(ext.getAttribute('cx'));
            const gh = emuToPx(ext.getAttribute('cy'));
            const cxOff = emuToPx(chOff.getAttribute('x'));
            const cyOff = emuToPx(chOff.getAttribute('y'));
            const cwExt = emuToPx(chExt.getAttribute('cx'), 1);
            const chExtVal = emuToPx(chExt.getAttribute('cy'), 1);
            const sx = cwExt > 0 ? (gw / cwExt) * offsetScale.sx : offsetScale.sx;
            const sy = chExtVal > 0 ? (gh / chExtVal) * offsetScale.sy : offsetScale.sy;
            nextTransform = {
              x: offsetScale.x + (gx - cxOff * (gw / Math.max(1, cwExt))) * offsetScale.sx,
              y: offsetScale.y + (gy - cyOff * (gh / Math.max(1, chExtVal))) * offsetScale.sy,
              sx,
              sy,
            };
          }
          const nested = await parseSpTree(
            child,
            slideRels,
            clrMap,
            layout,
            master,
            nextTransform
          );
          elements.push(...nested);
          continue;
        }

        if (child.localName === 'sp' || child.localName === 'cxnSp') {
          const nvPrContainer = firstChild(child, child.localName === 'sp' ? 'nvSpPr' : 'nvCxnSpPr');
          const cNvPr = firstChild(nvPrContainer, 'cNvPr');
          const nvPr = firstChild(nvPrContainer, 'nvPr');
          const ph = firstChild(nvPr, 'ph');
          const phType = ph?.getAttribute('type')?.trim();
          const phIdx = ph?.getAttribute('idx')?.trim();

          const phStyle =
            (phType ? layout?.placeholdersByType.get(phType) : undefined) ??
            (phIdx ? layout?.placeholdersByIdx.get(phIdx) : undefined) ??
            (phType ? master?.placeholdersByType.get(phType) : undefined) ??
            (phIdx ? master?.placeholdersByIdx.get(phIdx) : undefined);

          const spPr = firstChild(child, 'spPr');
          const rawBox = parseBox(firstChild(spPr, 'xfrm')) ?? phStyle?.box;
          if (!rawBox) continue;

          const box = applyParentTransform(rawBox);
          const prst = firstChild(spPr, 'prstGeom')?.getAttribute('prst');
          const geometry = mapPresetGeometry(prst);

          const styleEl = firstChild(child, 'style');
          const fillRef = firstChild(styleEl, 'fillRef');
          const fillRefIdx = Number(fillRef?.getAttribute('idx') ?? '0');
          const fillRefColor = resolveColorElement(fillRef, theme, clrMap);

          let fill: PptxFill | null = await resolveFillFromElement(spPr, slideRels, clrMap);
          if (!fill && fillRefIdx > 0 && fillRefColor) {
            fill = { kind: 'solid', color: fillRefColor };
          }
          if (!fill) {
            fill = { kind: 'none' };
          }

          const lnEl = firstChild(spPr, 'ln');
          const lnRef = firstChild(styleEl, 'lnRef');
          const lnRefIdx = Number(lnRef?.getAttribute('idx') ?? '0');
          const lnRefColor = resolveColorElement(lnRef, theme, clrMap);
          let stroke = resolveStroke(lnEl, clrMap, lnRefColor);
          if (!lnEl && lnRefIdx > 0 && lnRefColor) {
            stroke = { color: lnRefColor, widthPx: 1, dash: 'solid' };
          }

          const fontRef = firstChild(styleEl, 'fontRef');
          const fontRefColor = resolveColorElement(fontRef, theme, clrMap);
          const txBody = firstChild(child, 'txBody');
          const text = parseTextFrame(txBody, clrMap, phStyle, fontRefColor ?? '#111827');

          elements.push({
            kind: 'shape',
            id: cNvPr?.getAttribute('id') ?? `sp-${elements.length}`,
            ...box,
            geometry,
            fill,
            stroke,
            text,
          });
        } else if (child.localName === 'pic') {
          const nvPicPr = firstChild(child, 'nvPicPr');
          const cNvPr = firstChild(nvPicPr, 'cNvPr');
          const spPr = firstChild(child, 'spPr');
          const rawBox = parseBox(firstChild(spPr, 'xfrm'));
          if (!rawBox) continue;

          const blipFill = firstChild(child, 'blipFill');
          const blip = firstChild(blipFill, 'blip');
          const rId =
            blip?.getAttribute('r:embed') ??
            blip?.getAttributeNS(
              'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
              'embed'
            ) ??
            '';
          if (!rId || isReservedPrototypeKey(rId)) continue;
          const rel = slideRels.get(rId);
          if (!rel) continue;
          const blobUrl = await getMediaBlobUrl(rel.target);
          if (!blobUrl) continue;

          const box = applyParentTransform(rawBox);
          elements.push({
            kind: 'picture',
            id: cNvPr?.getAttribute('id') ?? `pic-${elements.length}`,
            ...box,
            blobUrl,
            alt: cNvPr?.getAttribute('descr') || cNvPr?.getAttribute('name') || 'Slide image',
          });
        } else if (child.localName === 'graphicFrame') {
          const nvGf = firstChild(child, 'nvGraphicFramePr');
          const cNvPr = firstChild(nvGf, 'cNvPr');
          const rawBox = parseBox(firstChild(child, 'xfrm'));
          const tbl = findAllByLocalName(child, 'tbl')[0];
          if (!rawBox || !tbl) continue;

          const box = applyParentTransform(rawBox);
          const tblGrid = firstChild(tbl, 'tblGrid');
          const colWidthsPx = childElements(tblGrid ?? tbl, 'gridCol').map(
            (col) => emuToPx(col.getAttribute('w')) * offsetScale.sx
          );

          const tblPr = firstChild(tbl, 'tblPr');
          const hasBandRow = tblPr?.getAttribute('bandRow') === '1';
          const hasFirstRow = tblPr?.getAttribute('firstRow') === '1';

          const rows: PptxTableRow[] = [];
          const trList = childElements(tbl, 'tr');

          trList.forEach((tr, rowIdx) => {
            const heightPx = emuToPx(tr.getAttribute('h'), 40) * offsetScale.sy;
            const cells: PptxTableCell[] = [];

            for (const tc of childElements(tr, 'tc')) {
              const gridSpan = Math.max(1, Number(tc.getAttribute('gridSpan') ?? '1') || 1);
              const rowSpan = Math.max(1, Number(tc.getAttribute('rowSpan') ?? '1') || 1);
              const hiddenByMerge =
                tc.getAttribute('hMerge') === '1' || tc.getAttribute('vMerge') === '1';

              const tcPr = firstChild(tc, 'tcPr');
              let cellFill = resolveColorElement(firstChild(tcPr, 'solidFill'), theme, clrMap);
              if (!cellFill && !firstChild(tcPr, 'noFill')) {
                if (hasFirstRow && rowIdx === 0) {
                  cellFill = theme.colors.get('accent1');
                } else if (hasBandRow && rowIdx % 2 === 1) {
                  cellFill = theme.colors.get('lt2');
                }
              }

              const borderTop = resolveColorElement(
                firstChild(firstChild(tcPr, 'lnT'), 'solidFill'),
                theme,
                clrMap
              );
              const borderRight = resolveColorElement(
                firstChild(firstChild(tcPr, 'lnR'), 'solidFill'),
                theme,
                clrMap
              );
              const borderBottom = resolveColorElement(
                firstChild(firstChild(tcPr, 'lnB'), 'solidFill'),
                theme,
                clrMap
              );
              const borderLeft = resolveColorElement(
                firstChild(firstChild(tcPr, 'lnL'), 'solidFill'),
                theme,
                clrMap
              );

              const txBody = firstChild(tc, 'txBody');
              const parsedText = parseTextFrame(
                txBody,
                clrMap,
                undefined,
                hasFirstRow && rowIdx === 0 ? '#ffffff' : '#111827',
                (14 * 4) / 3
              ) ?? {
                verticalAnchor: mapVerticalAnchor(tcPr?.getAttribute('anchor')),
                paddingLeftPx: 6,
                paddingRightPx: 6,
                paddingTopPx: 4,
                paddingBottomPx: 4,
                paragraphs: [],
              };

              cells.push({
                colSpan: gridSpan,
                rowSpan,
                hiddenByMerge,
                fill: cellFill,
                borderTop,
                borderRight,
                borderBottom,
                borderLeft,
                text: parsedText,
              });
            }

            rows.push({ heightPx, cells });
          });

          elements.push({
            kind: 'table',
            id: cNvPr?.getAttribute('id') ?? `tbl-${elements.length}`,
            ...box,
            colWidthsPx,
            rows,
          });
        }
      }

      return elements;
    };

    const sldIdLst = firstChild(presDoc.documentElement, 'sldIdLst');
    const slideIdEls = sldIdLst ? childElements(sldIdLst, 'sldId') : [];

    if (slideIdEls.length === 0) {
      throw new PptxParseError('This PowerPoint presentation contains no slides.');
    }

    const slides: PptxSlide[] = [];

    for (let idx = 0; idx < slideIdEls.length; idx += 1) {
      const sldId = slideIdEls[idx];
      const rId =
        sldId.getAttribute('r:id') ??
        sldId.getAttributeNS(
          'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
          'id'
        ) ??
        '';
      if (!rId || isReservedPrototypeKey(rId)) continue;
      const slideRel = presRels.get(rId);
      if (!slideRel) continue;

      const slideXml = await readTextPart(slideRel.target);
      if (!slideXml) continue;

      const slideDoc = parseXml(slideXml);
      const slideRels = await readRelsForPart(slideRel.target);

      let layout: ParsedLayoutOrMaster | null = null;
      let master: ParsedLayoutOrMaster | null = null;

      for (const rel of slideRels.values()) {
        if (rel.type.endsWith('/slideLayout')) {
          layout = await loadLayoutOrMaster(rel.target);
          break;
        }
      }
      if (layout) {
        for (const rel of layout.rels.values()) {
          if (rel.type.endsWith('/slideMaster')) {
            master = await loadLayoutOrMaster(rel.target);
            if (master && !firstChild(layout.doc.documentElement, 'clrMap')) {
              layout = {
                ...layout,
                clrMap: master.clrMap,
              };
            }
            break;
          }
        }
      }

      const clrMapOvr = firstChild(slideDoc.documentElement, 'clrMapOvr');
      const overrideMapping = firstChild(clrMapOvr, 'overrideClrMapping');
      const clrMap = overrideMapping
        ? parseClrMap(overrideMapping, layout?.clrMap ?? master?.clrMap)
        : (layout?.clrMap ?? master?.clrMap ?? parseClrMap(null));

      // Background inheritance: slide -> layout -> master -> white
      const resolveBg = async (
        doc: Document,
        rels: Map<string, RelsEntry>,
        map: Map<string, string>
      ): Promise<PptxFill | null> => {
        const cSld = firstChild(doc.documentElement, 'cSld');
        const bg = firstChild(cSld, 'bg');
        if (!bg) return null;
        const bgPr = firstChild(bg, 'bgPr');
        if (bgPr) {
          return resolveFillFromElement(bgPr, rels, map);
        }
        const bgRef = firstChild(bg, 'bgRef');
        if (bgRef) {
          const refIdx = Number(bgRef.getAttribute('idx') ?? '0');
          const phClr = resolveColorElement(bgRef, theme, map);
          if (refIdx >= 1001 && theme.bgFills[refIdx - 1001]) {
            const bgStyleEl = theme.bgFills[refIdx - 1001];
            const wrapper = doc.createElement('wrapper');
            wrapper.appendChild(bgStyleEl.cloneNode(true));
            return resolveFillFromElement(wrapper, rels, map, phClr);
          }
          if (phClr) return { kind: 'solid', color: phClr };
        }
        return null;
      };

      let background: PptxFill | null = await resolveBg(slideDoc, slideRels, clrMap);
      if (!background && layout) {
        background = await resolveBg(layout.doc, layout.rels, layout.clrMap);
      }
      if (!background && master) {
        background = await resolveBg(master.doc, master.rels, master.clrMap);
      }
      if (!background) {
        background = { kind: 'solid', color: '#ffffff' };
      }

      const cSld = firstChild(slideDoc.documentElement, 'cSld');
      const spTree = firstChild(cSld, 'spTree');
      const elements = spTree
        ? await parseSpTree(spTree, slideRels, clrMap, layout, master)
        : [];

      // Speaker notes
      const notes: string[] = [];
      for (const rel of slideRels.values()) {
        if (rel.type.endsWith('/notesSlide')) {
          const notesXml = await readTextPart(rel.target);
          if (notesXml) {
            const notesDoc = parseXml(notesXml);
            for (const sp of findAllByLocalName(notesDoc, 'sp')) {
              const ph = firstChild(firstChild(firstChild(sp, 'nvSpPr'), 'nvPr'), 'ph');
              const phType = ph?.getAttribute('type');
              if (phType === 'sldImg' || phType === 'sldNum' || phType === 'hdr' || phType === 'ftr') {
                continue;
              }
              const txBody = firstChild(sp, 'txBody');
              if (!txBody) continue;
              for (const pEl of childElements(txBody, 'p')) {
                const lineText = findAllByLocalName(pEl, 't')
                  .map((t) => t.textContent ?? '')
                  .join('')
                  .trim();
                if (lineText) notes.push(lineText);
              }
            }
          }
          break;
        }
      }

      let slideTitle = `Slide ${slides.length + 1}`;
      for (const el of elements) {
        if (el.kind === 'shape' && el.text?.paragraphs.length) {
          const firstLine = el.text.paragraphs[0].runs.map((r) => r.text).join('').trim();
          if (firstLine) {
            slideTitle = firstLine;
            break;
          }
        }
      }

      slides.push({
        index: slides.length,
        title: slideTitle,
        background,
        elements,
        notes,
      });
    }

    if (slides.length === 0) {
      throw new PptxParseError('No readable slides were found in this PowerPoint deck.');
    }

    return {
      virtualWidth,
      virtualHeight,
      aspectRatio,
      slides,
      blobUrls: createdBlobUrls,
    };
  } catch (err) {
    for (const url of createdBlobUrls) {
      URL.revokeObjectURL(url);
    }
    if (err instanceof PptxParseError) {
      throw err;
    }
    if (err instanceof Error && /unsafe filename/i.test(err.message)) {
      throw new PptxParseError('PowerPoint archive contains an unsafe file path.');
    }
    throw new PptxParseError(
      'Unable to open this PowerPoint presentation. The file may be corrupted or encrypted.'
    );
  } finally {
    await reader.close().catch(() => undefined);
  }
}
