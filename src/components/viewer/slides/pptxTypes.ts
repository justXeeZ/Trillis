export type PptxAlign = 'left' | 'center' | 'right' | 'justify';
export type PptxVerticalAnchor = 'top' | 'middle' | 'bottom';

export type PptxFill =
  | { kind: 'none' }
  | { kind: 'solid'; color: string }
  | {
      kind: 'gradient';
      angleDeg: number;
      stops: Array<{ positionPct: number; color: string }>;
    }
  | { kind: 'image'; blobUrl: string };

export interface PptxStroke {
  color: string;
  widthPx: number;
  dash?: 'solid' | 'dash' | 'dot';
  headArrow?: boolean;
  tailArrow?: boolean;
}

export interface PptxRun {
  text: string;
  fontSizePx: number;
  fontFamily?: string;
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
}

export interface PptxParagraph {
  align: PptxAlign;
  level: number;
  marginLeftPx: number;
  spaceBeforePx: number;
  spaceAfterPx: number;
  bulletText?: string;
  runs: PptxRun[];
}

export interface PptxTextFrame {
  verticalAnchor: PptxVerticalAnchor;
  paddingLeftPx: number;
  paddingRightPx: number;
  paddingTopPx: number;
  paddingBottomPx: number;
  paragraphs: PptxParagraph[];
}

export interface PptxBox {
  x: number;
  y: number;
  width: number;
  height: number;
  rotationDeg?: number;
  flipH?: boolean;
  flipV?: boolean;
}

export type PptxShapeGeometry =
  | 'rect'
  | 'roundRect'
  | 'ellipse'
  | 'line'
  | 'triangle'
  | 'diamond'
  | 'rightArrow'
  | 'leftArrow'
  | 'upArrow'
  | 'downArrow'
  | 'callout';

export interface PptxShapeElement extends PptxBox {
  kind: 'shape';
  id: string;
  geometry: PptxShapeGeometry;
  fill: PptxFill;
  stroke?: PptxStroke;
  text?: PptxTextFrame;
}

export interface PptxPictureElement extends PptxBox {
  kind: 'picture';
  id: string;
  blobUrl: string;
  alt: string;
}

export interface PptxTableCell {
  colSpan: number;
  rowSpan: number;
  hiddenByMerge: boolean;
  fill?: string;
  borderTop?: string;
  borderRight?: string;
  borderBottom?: string;
  borderLeft?: string;
  text: PptxTextFrame;
}

export interface PptxTableRow {
  heightPx: number;
  cells: PptxTableCell[];
}

export interface PptxTableElement extends PptxBox {
  kind: 'table';
  id: string;
  colWidthsPx: number[];
  rows: PptxTableRow[];
}

export type PptxElement = PptxShapeElement | PptxPictureElement | PptxTableElement;

export interface PptxSlide {
  index: number;
  title: string;
  background: PptxFill;
  elements: PptxElement[];
  notes: string[];
}

export interface PptxDeck {
  virtualWidth: number;
  virtualHeight: number;
  aspectRatio: number;
  slides: PptxSlide[];
  blobUrls: string[];
}
