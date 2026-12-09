import type {
  SpreadsheetBorders,
  SpreadsheetBorderSide,
  SpreadsheetBorderStyle,
  SpreadsheetCellStyle,
} from '@/components/viewer/spreadsheet/csvParser';
import {
  DEFAULT_OOXML_THEME_HEX,
  resolveXlsxColorElement,
} from '@/components/viewer/spreadsheet/xlsxTheme';
import {
  childrenByLocalName,
  descendantsByLocalName,
  firstChildByLocalName,
  getAttr,
  parseXmlDocument,
} from '@/components/viewer/spreadsheet/xmlHelpers';

export interface XlsxParsedStyles {
  customFormats: Map<number, string>;
  cellXfNumFmtIds: number[];
  cellXfStyles: Array<SpreadsheetCellStyle | undefined>;
}

interface ParsedFont {
  color?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  fontSizePt?: number;
}

interface ParsedAlignment {
  hAlign?: 'left' | 'center' | 'right';
  vAlign?: 'top' | 'middle' | 'bottom';
  wrapText?: boolean;
}

interface RawXfRecord {
  numFmtId: number;
  fontId: number;
  fillId: number;
  borderId: number;
  xfId: number;
  applyFont?: boolean;
  applyFill?: boolean;
  applyBorder?: boolean;
  applyAlignment?: boolean;
  alignment?: ParsedAlignment;
}

function mapOoxmlBorderStyle(raw: string | null): SpreadsheetBorderStyle | undefined {
  if (!raw || raw === 'none') return undefined;
  switch (raw) {
    case 'thin':
    case 'hair':
      return 'thin';
    case 'medium':
    case 'mediumDashed':
    case 'mediumDashDot':
    case 'mediumDashDotDot':
      return 'medium';
    case 'thick':
      return 'thick';
    case 'dashed':
    case 'dashDot':
    case 'dashDotDot':
    case 'slantDashDot':
      return 'dashed';
    case 'dotted':
      return 'dotted';
    case 'double':
      return 'double';
    default:
      return 'thin';
  }
}

function parseBoolFlag(el: Element | null): boolean {
  if (!el) return false;
  const val = getAttr(el, 'val');
  return val !== '0' && val !== 'false' && val !== 'none';
}

function parseAlignmentEl(el: Element | null): ParsedAlignment | undefined {
  if (!el) return undefined;
  const hRaw = getAttr(el, 'horizontal');
  const vRaw = getAttr(el, 'vertical');
  const wrapRaw = getAttr(el, 'wrapText');

  let hAlign: ParsedAlignment['hAlign'];
  if (hRaw === 'left' || hRaw === 'center' || hRaw === 'right') {
    hAlign = hRaw;
  } else if (hRaw === 'centerContinuous') {
    hAlign = 'center';
  }

  let vAlign: ParsedAlignment['vAlign'];
  if (vRaw === 'top' || vRaw === 'bottom') {
    vAlign = vRaw;
  } else if (vRaw === 'center') {
    vAlign = 'middle';
  }

  const wrapText = wrapRaw === '1' || wrapRaw === 'true' ? true : undefined;

  if (!hAlign && !vAlign && !wrapText) return undefined;
  return { hAlign, vAlign, wrapText };
}

function parseXfRecord(xfEl: Element): RawXfRecord {
  const parseIdx = (name: string, fallback = -1): number => {
    const raw = getAttr(xfEl, name);
    if (raw === null) return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const parseOptApply = (name: string): boolean | undefined => {
    const raw = getAttr(xfEl, name);
    if (raw === null) return undefined;
    return raw === '1' || raw === 'true';
  };

  return {
    numFmtId: parseIdx('numFmtId', 0),
    fontId: parseIdx('fontId', -1),
    fillId: parseIdx('fillId', -1),
    borderId: parseIdx('borderId', -1),
    xfId: parseIdx('xfId', -1),
    applyFont: parseOptApply('applyFont'),
    applyFill: parseOptApply('applyFill'),
    applyBorder: parseOptApply('applyBorder'),
    applyAlignment: parseOptApply('applyAlignment'),
    alignment: parseAlignmentEl(firstChildByLocalName(xfEl, 'alignment')),
  };
}

function parseBordersList(
  doc: Document,
  themeColors: readonly string[]
): Array<SpreadsheetBorders | undefined> {
  const bordersRoot = descendantsByLocalName(doc, 'borders')[0];
  if (!bordersRoot) return [];

  const result: Array<SpreadsheetBorders | undefined> = [];
  for (const borderEl of childrenByLocalName(bordersRoot, 'border')) {
    const sides: SpreadsheetBorders = {};
    let hasSide = false;
    for (const sideName of ['top', 'right', 'bottom', 'left'] as const) {
      const sideEl = firstChildByLocalName(borderEl, sideName);
      if (!sideEl) continue;
      const style = mapOoxmlBorderStyle(getAttr(sideEl, 'style'));
      if (!style) continue;
      const color = resolveXlsxColorElement(
        firstChildByLocalName(sideEl, 'color'),
        themeColors,
        'border'
      );
      const side: SpreadsheetBorderSide = color ? { style, color } : { style };
      sides[sideName] = side;
      hasSide = true;
    }
    result.push(hasSide ? sides : undefined);
  }
  return result;
}

function assignDefinedStyle(
  font: ParsedFont | undefined,
  bgColor: string | undefined,
  borders: SpreadsheetBorders | undefined,
  alignment: ParsedAlignment | undefined
): SpreadsheetCellStyle | undefined {
  const style: SpreadsheetCellStyle = {};
  let hasAny = false;

  if (bgColor) {
    style.bgColor = bgColor;
    hasAny = true;
  }
  if (font?.color) {
    style.textColor = font.color;
    hasAny = true;
  }
  if (font?.bold) {
    style.bold = true;
    hasAny = true;
  }
  if (font?.italic) {
    style.italic = true;
    hasAny = true;
  }
  if (font?.underline) {
    style.underline = true;
    hasAny = true;
  }
  if (font?.strike) {
    style.strike = true;
    hasAny = true;
  }
  if (font?.fontSizePt !== undefined) {
    style.fontSizePt = font.fontSizePt;
    hasAny = true;
  }
  if (alignment?.hAlign) {
    style.hAlign = alignment.hAlign;
    hasAny = true;
  }
  if (alignment?.vAlign) {
    style.vAlign = alignment.vAlign;
    hasAny = true;
  }
  if (alignment?.wrapText) {
    style.wrapText = true;
    hasAny = true;
  }
  if (borders) {
    style.borders = borders;
    hasAny = true;
  }

  return hasAny ? style : undefined;
}

export function parseXlsxStyles(
  stylesXml: string,
  themeColors: readonly string[] = DEFAULT_OOXML_THEME_HEX
): XlsxParsedStyles {
  const doc = parseXmlDocument(stylesXml);
  const customFormats = new Map<number, string>();

  for (const numFmt of descendantsByLocalName(doc, 'numFmt')) {
    const idRaw = getAttr(numFmt, 'numFmtId');
    const code = getAttr(numFmt, 'formatCode');
    if (idRaw !== null && code !== null) {
      const id = Number.parseInt(idRaw, 10);
      if (Number.isFinite(id)) {
        customFormats.set(id, code);
      }
    }
  }

  const parsedFonts: ParsedFont[] = [];
  const fontsRoot = descendantsByLocalName(doc, 'fonts')[0];
  if (fontsRoot) {
    for (const fontEl of childrenByLocalName(fontsRoot, 'font')) {
      const szRaw = getAttr(firstChildByLocalName(fontEl, 'sz') ?? fontEl, 'val');
      const szNum = szRaw !== null ? Number.parseFloat(szRaw) : Number.NaN;
      const fontSizePt =
        Number.isFinite(szNum) && szNum >= 6 && szNum <= 48 ? szNum : undefined;

      parsedFonts.push({
        color: resolveXlsxColorElement(
          firstChildByLocalName(fontEl, 'color'),
          themeColors,
          'font'
        ),
        bold: parseBoolFlag(firstChildByLocalName(fontEl, 'b')) || undefined,
        italic: parseBoolFlag(firstChildByLocalName(fontEl, 'i')) || undefined,
        underline: parseBoolFlag(firstChildByLocalName(fontEl, 'u')) || undefined,
        strike: parseBoolFlag(firstChildByLocalName(fontEl, 'strike')) || undefined,
        fontSizePt,
      });
    }
  }

  const parsedFills: Array<string | undefined> = [];
  const fillsRoot = descendantsByLocalName(doc, 'fills')[0];
  if (fillsRoot) {
    for (const fillEl of childrenByLocalName(fillsRoot, 'fill')) {
      const patternFill = firstChildByLocalName(fillEl, 'patternFill');
      const patternType = patternFill ? getAttr(patternFill, 'patternType') : null;
      if (patternFill && patternType === 'solid') {
        const fgColor = firstChildByLocalName(patternFill, 'fgColor');
        parsedFills.push(resolveXlsxColorElement(fgColor, themeColors, 'fill'));
      } else {
        parsedFills.push(undefined);
      }
    }
  }

  const parsedBorders = parseBordersList(doc, themeColors);

  const cellStyleXfsRoot = descendantsByLocalName(doc, 'cellStyleXfs')[0];
  const baseXfs: RawXfRecord[] = cellStyleXfsRoot
    ? childrenByLocalName(cellStyleXfsRoot, 'xf').map(parseXfRecord)
    : [];

  const cellXfNumFmtIds: number[] = [];
  const cellXfStyles: Array<SpreadsheetCellStyle | undefined> = [];

  const cellXfsRoot = descendantsByLocalName(doc, 'cellXfs')[0];
  if (cellXfsRoot) {
    for (const xfEl of childrenByLocalName(cellXfsRoot, 'xf')) {
      const xf = parseXfRecord(xfEl);
      const base = xf.xfId >= 0 && xf.xfId < baseXfs.length ? baseXfs[xf.xfId] : undefined;

      const numFmtId = xf.numFmtId > 0 || !base ? xf.numFmtId : base.numFmtId;
      cellXfNumFmtIds.push(numFmtId);

      const fontIdx =
        xf.applyFont === false && base ? base.fontId : xf.fontId >= 0 ? xf.fontId : base?.fontId ?? -1;
      const fillIdx =
        xf.applyFill === false && base ? base.fillId : xf.fillId >= 0 ? xf.fillId : base?.fillId ?? -1;
      const borderIdx =
        xf.applyBorder === false && base
          ? base.borderId
          : xf.borderId >= 0
            ? xf.borderId
            : base?.borderId ?? -1;

      const alignment =
        xf.applyAlignment === false && base
          ? base.alignment
          : xf.alignment ?? base?.alignment;

      const font = fontIdx >= 0 && fontIdx < parsedFonts.length ? parsedFonts[fontIdx] : undefined;
      const bgColor =
        fillIdx >= 0 && fillIdx < parsedFills.length ? parsedFills[fillIdx] : undefined;
      const borders =
        borderIdx >= 0 && borderIdx < parsedBorders.length
          ? parsedBorders[borderIdx]
          : undefined;

      cellXfStyles.push(assignDefinedStyle(font, bgColor, borders, alignment));
    }
  }

  return { customFormats, cellXfNumFmtIds, cellXfStyles };
}
