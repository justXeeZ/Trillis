import { memo, type CSSProperties } from 'react';
import type {
  PptxElement,
  PptxFill,
  PptxParagraph,
  PptxShapeElement,
  PptxShapeGeometry,
  PptxSlide,
  PptxTableElement,
  PptxTextFrame,
} from './pptxTypes';

export interface SlideCanvasProps {
  slide: PptxSlide;
  virtualWidth: number;
  virtualHeight: number;
  targetWidthPx: number;
  interactive?: boolean;
  className?: string;
}

function buildFillStyle(fill: PptxFill): CSSProperties {
  if (fill.kind === 'solid') {
    return { backgroundColor: fill.color };
  }
  if (fill.kind === 'gradient' && fill.stops.length > 0) {
    const stopsCss = fill.stops
      .map((s) => `${s.color} ${s.positionPct}%`)
      .join(', ');
    return {
      backgroundImage: `linear-gradient(${fill.angleDeg}deg, ${stopsCss})`,
    };
  }
  return {};
}

function buildBoxTransform(el: {
  rotationDeg?: number;
  flipH?: boolean;
  flipV?: boolean;
}): string | undefined {
  const parts: string[] = [];
  if (el.rotationDeg) parts.push(`rotate(${el.rotationDeg}deg)`);
  if (el.flipH) parts.push('scaleX(-1)');
  if (el.flipV) parts.push('scaleY(-1)');
  return parts.length > 0 ? parts.join(' ') : undefined;
}

function renderParagraph(p: PptxParagraph, idx: number) {
  const textAlign =
    p.align === 'center'
      ? 'center'
      : p.align === 'right'
        ? 'right'
        : p.align === 'justify'
          ? 'justify'
          : 'left';

  return (
    <p
      key={idx}
      dir="auto"
      style={{
        textAlign,
        marginLeft: p.marginLeftPx > 0 ? `${p.marginLeftPx}px` : undefined,
        marginTop: p.spaceBeforePx > 0 ? `${p.spaceBeforePx}px` : undefined,
        marginBottom: p.spaceAfterPx > 0 ? `${p.spaceAfterPx}px` : undefined,
        lineHeight: 1.25,
      }}
      className="break-words"
    >
      {p.bulletText ? (
        <span className="mr-1.5 inline-block select-none" aria-hidden="true">
          {p.bulletText}
        </span>
      ) : null}
      {p.runs.map((run, rIdx) => {
        if (run.text === '\n') {
          return <br key={rIdx} />;
        }
        const decorations: string[] = [];
        if (run.underline) decorations.push('underline');
        if (run.strike) decorations.push('line-through');

        return (
          <span
            key={rIdx}
            style={{
              fontSize: `${run.fontSizePx}px`,
              fontFamily: run.fontFamily,
              color: run.color,
              fontWeight: run.bold ? 700 : 400,
              fontStyle: run.italic ? 'italic' : 'normal',
              textDecoration: decorations.length > 0 ? decorations.join(' ') : undefined,
              whiteSpace: 'pre-wrap',
            }}
          >
            {run.text}
          </span>
        );
      })}
    </p>
  );
}

function renderTextFrame(text: PptxTextFrame) {
  const justifyContent =
    text.verticalAnchor === 'middle'
      ? 'center'
      : text.verticalAnchor === 'bottom'
        ? 'flex-end'
        : 'flex-start';

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden"
      style={{
        justifyContent,
        paddingLeft: `${text.paddingLeftPx}px`,
        paddingRight: `${text.paddingRightPx}px`,
        paddingTop: `${text.paddingTopPx}px`,
        paddingBottom: `${text.paddingBottomPx}px`,
      }}
    >
      {text.paragraphs.map((p, idx) => renderParagraph(p, idx))}
    </div>
  );
}

function polygonPointsForGeometry(geometry: PptxShapeGeometry): string | null {
  switch (geometry) {
    case 'triangle':
      return '50,2 98,98 2,98';
    case 'diamond':
      return '50,2 98,50 50,98 2,50';
    case 'rightArrow':
      return '2,25 65,25 65,5 98,50 65,95 65,75 2,75';
    case 'leftArrow':
      return '98,25 35,25 35,5 2,50 35,95 35,75 98,75';
    case 'upArrow':
      return '25,98 25,35 5,35 50,2 95,35 75,35 75,98';
    case 'downArrow':
      return '25,2 25,65 5,65 50,98 95,65 75,65 75,2';
    default:
      return null;
  }
}

function renderShapeElement(el: PptxShapeElement) {
  const transform = buildBoxTransform(el);
  const w = Math.max(1, el.width);
  const h = Math.max(1, el.height);

  if (el.geometry === 'line') {
    const strokeColor = el.stroke?.color ?? '#334155';
    const strokeWidth = el.stroke?.widthPx ?? 2;
    const dashArray =
      el.stroke?.dash === 'dot'
        ? `${strokeWidth * 2} ${strokeWidth * 2}`
        : el.stroke?.dash === 'dash'
          ? `${strokeWidth * 5} ${strokeWidth * 3}`
          : undefined;
    const isHorizontal = el.height <= 4;

    return (
      <div
        key={el.id}
        style={{
          position: 'absolute',
          left: `${el.x}px`,
          top: `${el.y}px`,
          width: `${w}px`,
          height: `${Math.max(4, h)}px`,
          transform,
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${Math.max(4, h)}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line
            x1={0}
            y1={isHorizontal ? 2 : 0}
            x2={w}
            y2={isHorizontal ? 2 : h}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={dashArray}
          />
          {el.stroke?.tailArrow ? (
            <polygon
              points={`${w},${isHorizontal ? 2 : h} ${Math.max(0, w - 10)},${Math.max(0, (isHorizontal ? 2 : h) - 5)} ${Math.max(0, w - 10)},${(isHorizontal ? 2 : h) + 5}`}
              fill={strokeColor}
            />
          ) : null}
        </svg>
      </div>
    );
  }

  const polygonPoints = polygonPointsForGeometry(el.geometry);
  if (polygonPoints) {
    const fillVal =
      el.fill.kind === 'solid'
        ? el.fill.color
        : el.fill.kind === 'gradient' && el.fill.stops[0]
          ? el.fill.stops[0].color
          : 'transparent';

    return (
      <div
        key={el.id}
        style={{
          position: 'absolute',
          left: `${el.x}px`,
          top: `${el.y}px`,
          width: `${w}px`,
          height: `${h}px`,
          transform,
        }}
      >
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon
            points={polygonPoints}
            fill={fillVal}
            stroke={el.stroke?.color}
            strokeWidth={el.stroke ? Math.max(1, el.stroke.widthPx) : 0}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {el.text ? <div className="relative z-10 h-full w-full">{renderTextFrame(el.text)}</div> : null}
      </div>
    );
  }

  const borderRadius =
    el.geometry === 'ellipse'
      ? '9999px'
      : el.geometry === 'roundRect' || el.geometry === 'callout'
        ? '12px'
        : undefined;

  const borderStyle =
    el.stroke?.dash === 'dot'
      ? 'dotted'
      : el.stroke?.dash === 'dash'
        ? 'dashed'
        : 'solid';

  return (
    <div
      key={el.id}
      style={{
        position: 'absolute',
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${w}px`,
        height: `${h}px`,
        transform,
        borderRadius,
        borderWidth: el.stroke ? `${el.stroke.widthPx}px` : undefined,
        borderStyle: el.stroke ? borderStyle : undefined,
        borderColor: el.stroke ? el.stroke.color : undefined,
        ...buildFillStyle(el.fill),
      }}
    >
      {el.fill.kind === 'image' ? (
        <img
          src={el.fill.blobUrl}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ borderRadius }}
        />
      ) : null}
      {el.text ? <div className="relative z-10 h-full w-full">{renderTextFrame(el.text)}</div> : null}
    </div>
  );
}

function renderTableElement(el: PptxTableElement) {
  const totalGridWidth = el.colWidthsPx.reduce((acc, w) => acc + w, 0);

  return (
    <div
      key={el.id}
      style={{
        position: 'absolute',
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${Math.max(1, el.width)}px`,
        height: `${Math.max(1, el.height)}px`,
      }}
      className="overflow-hidden"
    >
      <table className="h-full w-full table-fixed border-collapse">
        {el.colWidthsPx.length > 0 && totalGridWidth > 0 ? (
          <colgroup>
            {el.colWidthsPx.map((colW, cIdx) => (
              <col
                key={cIdx}
                style={{ width: `${(colW / totalGridWidth) * 100}%` }}
              />
            ))}
          </colgroup>
        ) : null}
        <tbody>
          {el.rows.map((row, rIdx) => (
            <tr key={rIdx} style={{ height: `${row.heightPx}px` }}>
              {row.cells.map((cell, cIdx) => {
                if (cell.hiddenByMerge) return null;
                return (
                  <td
                    key={cIdx}
                    colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
                    rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                    style={{
                      backgroundColor: cell.fill,
                      borderTop: `1px solid ${cell.borderTop ?? 'rgba(148, 163, 184, 0.45)'}`,
                      borderRight: `1px solid ${cell.borderRight ?? 'rgba(148, 163, 184, 0.45)'}`,
                      borderBottom: `1px solid ${cell.borderBottom ?? 'rgba(148, 163, 184, 0.45)'}`,
                      borderLeft: `1px solid ${cell.borderLeft ?? 'rgba(148, 163, 184, 0.45)'}`,
                      verticalAlign:
                        cell.text.verticalAnchor === 'middle'
                          ? 'middle'
                          : cell.text.verticalAnchor === 'bottom'
                            ? 'bottom'
                            : 'top',
                    }}
                  >
                    {renderTextFrame(cell.text)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderElement(el: PptxElement) {
  if (el.kind === 'shape') {
    return renderShapeElement(el);
  }
  if (el.kind === 'table') {
    return renderTableElement(el);
  }
  const transform = buildBoxTransform(el);
  return (
    <img
      key={el.id}
      src={el.blobUrl}
      alt={el.alt}
      referrerPolicy="no-referrer"
      draggable={false}
      style={{
        position: 'absolute',
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${Math.max(1, el.width)}px`,
        height: `${Math.max(1, el.height)}px`,
        transform,
      }}
      className="object-contain"
    />
  );
}

export const SlideCanvas = memo(function SlideCanvas({
  slide,
  virtualWidth,
  virtualHeight,
  targetWidthPx,
  interactive = true,
  className = '',
}: SlideCanvasProps) {
  const safeVirtualW = Math.max(1, virtualWidth);
  const safeVirtualH = Math.max(1, virtualHeight);
  const safeTargetW = targetWidthPx > 0 ? targetWidthPx : safeVirtualW;
  const scale = safeTargetW / safeVirtualW;
  const targetHeightPx = safeVirtualH * scale;

  return (
    <div
      style={{
        width: `${safeTargetW}px`,
        height: `${targetHeightPx}px`,
      }}
      className={`relative overflow-hidden bg-white shadow-md ${interactive ? 'select-text' : 'pointer-events-none select-none'} ${className}`.trim()}
    >
      <div
        style={{
          width: `${safeVirtualW}px`,
          height: `${safeVirtualH}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          ...buildFillStyle(slide.background),
        }}
        className="relative overflow-hidden"
      >
        {slide.background.kind === 'image' ? (
          <img
            src={slide.background.blobUrl}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        {slide.elements.map((el) => renderElement(el))}
      </div>
    </div>
  );
});
