import {
  descendantsByLocalName,
  firstChildByLocalName,
  getAttr,
  parseXmlDocument,
} from '@/components/viewer/spreadsheet/xmlHelpers';

export const SAFE_HEX6_RE = /^#[0-9a-f]{6}$/i;

export const DEFAULT_OOXML_THEME_HEX: readonly string[] = [
  '#ffffff', // 0: lt1
  '#000000', // 1: dk1
  '#e7e6e6', // 2: lt2
  '#44546a', // 3: dk2
  '#4472c4', // 4: accent1
  '#ed7d31', // 5: accent2
  '#a5a5a5', // 6: accent3
  '#ffc000', // 7: accent4
  '#5b9bd5', // 8: accent5
  '#70ad47', // 9: accent6
  '#0563c1', // 10: hlink
  '#954f72', // 11: folHlink
];

const THEME_SLOT_NAMES = [
  'lt1',
  'dk1',
  'lt2',
  'dk2',
  'accent1',
  'accent2',
  'accent3',
  'accent4',
  'accent5',
  'accent6',
  'hlink',
  'folHlink',
] as const;

export const OOXML_INDEXED_COLORS: readonly string[] = [
  '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff',
  '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff',
  '#800000', '#008000', '#000080', '#808000', '#800080', '#008080', '#c0c0c0', '#808080',
  '#9999ff', '#993366', '#ffffcc', '#ccffff', '#660066', '#ff8080', '#0066cc', '#ccccff',
  '#000080', '#ff00ff', '#ffff00', '#00ffff', '#800080', '#800000', '#008080', '#0000ff',
  '#00ccff', '#ccffff', '#ccffcc', '#ffff99', '#99ccff', '#ff99cc', '#cc99ff', '#ffcc99',
  '#3366ff', '#33cccc', '#99cc00', '#ffcc00', '#ff9900', '#ff6600', '#666699', '#969696',
  '#003366', '#339966', '#003300', '#333300', '#993300', '#993366', '#333399', '#333333',
];

export function normalizeSafeHexColor(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (SAFE_HEX6_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^[0-9a-f]{6}$/i.test(trimmed)) {
    return `#${trimmed.toLowerCase()}`;
  }
  if (/^[0-9a-f]{8}$/i.test(trimmed)) {
    const alpha = trimmed.slice(0, 2).toLowerCase();
    if (alpha === '00') return undefined;
    return `#${trimmed.slice(2).toLowerCase()}`;
  }
  return undefined;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) {
    return [0, 0, l];
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  return [h / 6, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  let nt = t;
  if (nt < 0) nt += 1;
  if (nt > 1) nt -= 1;
  if (nt < 1 / 6) return p + (q - p) * 6 * nt;
  if (nt < 1 / 2) return q;
  if (nt < 2 / 3) return p + (q - p) * (2 / 3 - nt) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    return [l, l, l];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hueToRgb(p, q, h + 1 / 3),
    hueToRgb(p, q, h),
    hueToRgb(p, q, h - 1 / 3),
  ];
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function toHexByte(unit: number): string {
  return Math.round(clamp01(unit) * 255)
    .toString(16)
    .padStart(2, '0');
}

export function applyOoxmlTint(hex: string, tint: number): string {
  const normalized = normalizeSafeHexColor(hex);
  if (!normalized || !Number.isFinite(tint) || tint === 0) {
    return normalized ?? '#000000';
  }
  const r = Number.parseInt(normalized.slice(1, 3), 16) / 255;
  const g = Number.parseInt(normalized.slice(3, 5), 16) / 255;
  const b = Number.parseInt(normalized.slice(5, 7), 16) / 255;

  const [h, s, l] = rgbToHsl(r, g, b);
  const clampedTint = Math.max(-1, Math.min(1, tint));
  const nextL = clamp01(
    clampedTint < 0 ? l * (1 + clampedTint) : l * (1 - clampedTint) + clampedTint
  );
  const [nr, ng, nb] = hslToRgb(h, s, nextL);
  const result = `#${toHexByte(nr)}${toHexByte(ng)}${toHexByte(nb)}`;
  return SAFE_HEX6_RE.test(result) ? result : normalized;
}

function extractSchemeSlotColor(slotEl: Element | null): string | undefined {
  if (!slotEl) return undefined;
  const srgb = firstChildByLocalName(slotEl, 'srgbClr');
  if (srgb) {
    const hex = normalizeSafeHexColor(getAttr(srgb, 'val'));
    if (hex) return hex;
  }
  const sysClr = firstChildByLocalName(slotEl, 'sysClr');
  if (sysClr) {
    const lastClr = normalizeSafeHexColor(getAttr(sysClr, 'lastClr'));
    if (lastClr) return lastClr;
    const val = getAttr(sysClr, 'val');
    if (val === 'windowText') return '#000000';
    if (val === 'window') return '#ffffff';
  }
  return undefined;
}

export function parseXlsxThemeXml(themeXml: string): string[] {
  const colors = [...DEFAULT_OOXML_THEME_HEX];
  const doc = parseXmlDocument(themeXml);
  const clrScheme = descendantsByLocalName(doc, 'clrScheme')[0];
  if (!clrScheme) return colors;

  for (let i = 0; i < THEME_SLOT_NAMES.length; i += 1) {
    const slotEl = firstChildByLocalName(clrScheme, THEME_SLOT_NAMES[i]);
    const parsed = extractSchemeSlotColor(slotEl);
    if (parsed) {
      colors[i] = parsed;
    }
  }
  return colors;
}

export function resolveXlsxColorElement(
  el: Element | null | undefined,
  themeColors: readonly string[] = DEFAULT_OOXML_THEME_HEX,
  role: 'font' | 'fill' | 'border' = 'fill'
): string | undefined {
  if (!el) return undefined;

  const autoRaw = getAttr(el, 'auto');
  if (autoRaw === '1' || autoRaw === 'true') {
    return role === 'font' || role === 'border' ? '#000000' : undefined;
  }

  let baseHex: string | undefined = normalizeSafeHexColor(getAttr(el, 'rgb'));

  if (!baseHex) {
    const themeRaw = getAttr(el, 'theme');
    if (themeRaw !== null) {
      const themeIdx = Number.parseInt(themeRaw, 10);
      if (Number.isFinite(themeIdx) && themeIdx >= 0) {
        baseHex = themeColors[themeIdx] ?? DEFAULT_OOXML_THEME_HEX[themeIdx];
      }
    }
  }

  if (!baseHex) {
    const indexedRaw = getAttr(el, 'indexed');
    if (indexedRaw !== null) {
      const idx = Number.parseInt(indexedRaw, 10);
      if (Number.isFinite(idx)) {
        if (idx >= 0 && idx < OOXML_INDEXED_COLORS.length) {
          baseHex = OOXML_INDEXED_COLORS[idx];
        } else if (idx === 64) {
          baseHex = role === 'font' || role === 'border' ? '#000000' : undefined;
        }
      }
    }
  }

  if (!baseHex) return undefined;

  const tintRaw = getAttr(el, 'tint');
  if (tintRaw !== null) {
    const tint = Number.parseFloat(tintRaw);
    if (Number.isFinite(tint) && tint !== 0) {
      return applyOoxmlTint(baseHex, tint);
    }
  }

  return normalizeSafeHexColor(baseHex);
}
