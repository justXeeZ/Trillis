import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
  type SyntheticEvent,
} from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2 } from 'lucide-react';
import { useCanvasViewport } from '@/hooks/useCanvasViewport';
import { DEFAULT_PAN_SLACK } from '@/lib/canvasViewport';
import { isLeafChapter, isSupplementTrackable } from '@/lib/courseItems';
import { ROADMAP_COLORS } from '@/lib/theme';
import {
  NODE_LINE_HEIGHT,
  type LayoutEdge,
  type PositionedChapterNode,
  type PositionedLessonNode,
  type PositionedSupplement,
  type TreeLayout,
} from '@/lib/layoutTree';
import type { Chapter, LessonStatus, SpineSupplement } from '@/types/course';
import { Button } from '@/components/ui/Button';
import {
  computeChapterStats,
  computeSpineSupplementStats,
  type ProgressStats,
} from '@/store/useProgressStore';

export type StatusFilter = 'all' | 'todo' | 'learning' | 'done' | 'skipped';

export interface NodeAnchorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface CourseTreeCanvasProps {
  layout: TreeLayout;
  statuses: Record<string, LessonStatus>;
  activeLessonId?: string | null;
  activeChapterId?: string | null;
  activeSupplementId?: string | null;
  statusFilter?: StatusFilter;
  framed?: boolean;
  svgRef?: RefObject<SVGSVGElement | null>;
  onSelectLesson: (lessonId: string) => void;
  onSelectChapter?: (chapter: Chapter) => void;
  onSelectSupplement?: (nodeId: string) => void;
  onQuickToggleDone: (lessonId: string) => void;
  onContextMenuLesson: (lessonId: string, anchor: NodeAnchorRect) => void;
  onHoverLesson?: (lessonId: string, anchor: NodeAnchorRect) => void;
  onLeaveLesson?: (lessonId: string) => void;
}

function getStatusClass(status: LessonStatus): string {
  if (status === 'done') return 'node-done';
  if (status === 'learning') return 'node-learning';
  if (status === 'skipped') return 'node-skipped';
  return '';
}

function renderStatusCornerBadge(status: LessonStatus, x: number, y: number) {
  if (status === 'todo') return null;

  if (status === 'done') {
    return (
      <g data-status-badge="done" transform={`translate(${x}, ${y})`}>
        <circle
          cx={8}
          cy={8}
          r={9}
          fill={ROADMAP_COLORS.statusDoneBadgeFill}
          stroke={ROADMAP_COLORS.badgeInk}
          strokeWidth={1.5}
        />
        <path
          d="M 4.5 8.2 L 7 10.6 L 11.6 5.6"
          fill="none"
          stroke={ROADMAP_COLORS.badgeInk}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (status === 'learning') {
    return (
      <g data-status-badge="learning" transform={`translate(${x}, ${y})`}>
        <circle
          cx={8}
          cy={8}
          r={8}
          fill={ROADMAP_COLORS.statusLearningBadgeFill}
          stroke={ROADMAP_COLORS.badgeInk}
          strokeWidth={1.5}
        />
        <circle cx={8} cy={8} r={3} fill={ROADMAP_COLORS.badgeInk} />
      </g>
    );
  }

  return (
    <g data-status-badge="skipped" transform={`translate(${x}, ${y})`}>
      <circle
        cx={8}
        cy={8}
        r={8}
        fill={ROADMAP_COLORS.statusSkippedFill}
        stroke={ROADMAP_COLORS.badgeInk}
        strokeWidth={1.5}
      />
      <line
        x1={4.5}
        y1={8}
        x2={11.5}
        y2={8}
        stroke={ROADMAP_COLORS.badgeInk}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  );
}

function renderContainerProgressBadge(
  stats: ProgressStats,
  nodeX: number,
  nodeY: number,
  nodeWidth: number
) {
  const allSkipped = stats.required === 0 && stats.skipped > 0;
  const allDone = !allSkipped && stats.required > 0 && stats.done === stats.required;
  const badgeText = `${stats.done}/${stats.required}`;
  const badgeFill = allSkipped
    ? ROADMAP_COLORS.statusSkippedFill
    : allDone
      ? ROADMAP_COLORS.statusDoneBadgeFill
      : ROADMAP_COLORS.statusDefaultBadgeFill;
  const badgeWidth = Math.max(36, badgeText.length * 8 + 14);

  return (
    <g transform={`translate(${nodeX + nodeWidth - badgeWidth + 8}, ${nodeY - 10})`}>
      <rect
        width={badgeWidth}
        height={20}
        rx={10}
        fill={badgeFill}
        stroke={ROADMAP_COLORS.badgeInk}
        strokeWidth={1.5}
      />
      <text
        x={badgeWidth / 2}
        y={14}
        textAnchor="middle"
        fill={ROADMAP_COLORS.badgeInk}
        fontSize={11}
        fontWeight={700}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        {badgeText}
      </text>
    </g>
  );
}

const MOBILE_BASE_WIDTH_PX = 640;
const BASE_MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.1;

function computeTreeBaseScale(layoutWidth: number, cw: number): number {
  if (cw <= 0 || layoutWidth <= 0 || cw >= layoutWidth) return 1;
  const targetWidth = Math.max(Math.min(layoutWidth, MOBILE_BASE_WIDTH_PX), cw);
  return Math.min(1, Number((targetWidth / layoutWidth).toFixed(4)));
}

function computeGeometricCenteredPanX(layoutWidth: number, targetZoom: number, cw: number): number {
  if (cw <= 0 || layoutWidth <= 0) return 0;
  return Math.round((cw - layoutWidth * targetZoom) / 2);
}

function computeSpineCenteredPanX(
  spineCenterX: number,
  targetZoom: number,
  cw: number
): number {
  if (cw <= 0) return 0;
  return Math.round(cw / 2 - spineCenterX * targetZoom);
}

function computeTreeFitZoom(layoutWidth: number, cw: number): number {
  if (cw > 0 && layoutWidth > 0 && cw < layoutWidth) {
    return Math.max(0.25, Math.min(1, Number(((cw - 16) / layoutWidth).toFixed(2))));
  }
  return 1;
}

function getAnchorFromElement(el: SVGGElement): NodeAnchorRect {
  const rect = el.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

const EdgesLayer = memo(function EdgesLayer({ edges }: { edges: LayoutEdge[] }) {
  return (
    <g fill="none">
      {edges.map((edge) => (
        <path
          key={edge.id}
          d={edge.d}
          stroke="var(--svg-edge-color)"
          strokeWidth={3.5}
          strokeDasharray={edge.kind === 'branch' ? '0.8 8' : undefined}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
});

interface ChapterNodeProps {
  node: PositionedChapterNode;
  isLeaf: boolean;
  stats: ProgressStats;
  chapterStatus: LessonStatus;
  isSelected: boolean;
  isPrereqHighlighted: boolean;
  isDimmed: boolean;
  onSelectChapter: (chapter: Chapter) => void;
  onQuickToggleDone: (lessonId: string) => void;
  onContextMenuLesson: (lessonId: string, anchor: NodeAnchorRect) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: (id: string) => void;
}

const ChapterNode = memo(function ChapterNode({
  node,
  isLeaf,
  stats,
  chapterStatus,
  isSelected,
  isPrereqHighlighted,
  isDimmed,
  onSelectChapter,
  onQuickToggleDone,
  onContextMenuLesson,
  onHoverStart,
  onHoverEnd,
}: ChapterNodeProps) {
  const statusClass = isLeaf ? getStatusClass(chapterStatus) : '';

  const openContextMenu = (e: SyntheticEvent<SVGGElement>) => {
    e.preventDefault();
    onContextMenuLesson(node.id, getAnchorFromElement(e.currentTarget));
  };

  return (
    <g
      data-node-id={node.id}
      data-node-kind="chapter"
      data-leaf-chapter={isLeaf ? 'true' : undefined}
      data-status={isLeaf ? chapterStatus : undefined}
      className={[
        statusClass,
        isSelected || isPrereqHighlighted ? 'node-highlighted' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ opacity: isDimmed ? 0.3 : 1 }}
      role="button"
      tabIndex={0}
      aria-label={
        isLeaf
          ? `Chapter ${node.chapter.title}, status ${chapterStatus}`
          : `Chapter ${node.chapter.title}, ${stats.done} of ${stats.required} required lessons done`
      }
      onClick={(e) => {
        if (isLeaf && e.shiftKey) {
          e.preventDefault();
          onQuickToggleDone(node.chapter.id);
          return;
        }
        onSelectChapter(node.chapter);
      }}
      onContextMenu={(e) => {
        if (isLeaf) {
          openContextMenu(e);
        }
      }}
      onMouseEnter={() => onHoverStart(node.id)}
      onMouseLeave={() => onHoverEnd(node.id)}
      onKeyDown={(e) => {
        if (isLeaf && e.shiftKey && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onQuickToggleDone(node.id);
        } else if (
          isLeaf &&
          (e.key === 'm' || e.key === 'M' || (e.shiftKey && e.key === 'F10'))
        ) {
          openContextMenu(e);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectChapter(node.chapter);
        }
      }}
    >
      <rect
        className="node-rect transition-colors duration-100"
        x={node.x}
        y={node.y}
        width={node.width}
        height={node.height}
        rx={5}
        fill="var(--svg-chapter-fill)"
        stroke="var(--svg-node-stroke)"
        strokeWidth={2.7}
      />
      <text
        className="node-label"
        x={node.x + node.width / 2}
        y={
          node.y +
          node.height / 2 +
          6 -
          ((node.lines.length - 1) * NODE_LINE_HEIGHT) / 2
        }
        textAnchor="middle"
        fill={ROADMAP_COLORS.nodeText}
        fontSize={17}
        fontWeight={700}
      >
        {node.lines.map((line, idx) => (
          <tspan
            key={idx}
            x={node.x + node.width / 2}
            dy={idx === 0 ? 0 : NODE_LINE_HEIGHT}
          >
            {line}
          </tspan>
        ))}
      </text>

      {isLeaf
        ? renderStatusCornerBadge(
            chapterStatus,
            node.x + node.width - 10,
            node.y - 8
          )
        : renderContainerProgressBadge(stats, node.x, node.y, node.width)}
    </g>
  );
});

interface LessonNodeProps {
  node: PositionedLessonNode;
  status: LessonStatus;
  isSelected: boolean;
  isPrereqHighlighted: boolean;
  isDimmed: boolean;
  isDragActive: () => boolean;
  onSelectLesson: (lessonId: string) => void;
  onQuickToggleDone: (lessonId: string) => void;
  onContextMenuLesson: (lessonId: string, anchor: NodeAnchorRect) => void;
  onHoverLesson: (lessonId: string, anchor: NodeAnchorRect) => void;
  onLeaveLesson: (lessonId: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: (id: string) => void;
}

const LessonNode = memo(function LessonNode({
  node,
  status,
  isSelected,
  isPrereqHighlighted,
  isDimmed,
  isDragActive,
  onSelectLesson,
  onQuickToggleDone,
  onContextMenuLesson,
  onHoverLesson,
  onLeaveLesson,
  onHoverStart,
  onHoverEnd,
}: LessonNodeProps) {
  const statusClass = getStatusClass(status);

  const openContextMenu = (e: SyntheticEvent<SVGGElement>) => {
    e.preventDefault();
    onContextMenuLesson(node.id, getAnchorFromElement(e.currentTarget));
  };

  return (
    <g
      data-node-id={node.id}
      data-node-kind="lesson"
      data-status={status}
      className={[
        statusClass,
        isSelected || isPrereqHighlighted ? 'node-highlighted' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ opacity: isDimmed ? 0.3 : 1 }}
      role="button"
      tabIndex={0}
      aria-label={`${node.lesson.title}, status ${status}`}
      onClick={(e) => {
        if (e.shiftKey) {
          e.preventDefault();
          onQuickToggleDone(node.id);
          return;
        }
        onSelectLesson(node.id);
      }}
      onContextMenu={openContextMenu}
      onMouseEnter={(e) => {
        onHoverStart(node.id);
        if (!isDragActive()) {
          onHoverLesson(node.id, getAnchorFromElement(e.currentTarget));
        }
      }}
      onMouseLeave={() => {
        onHoverEnd(node.id);
        onLeaveLesson(node.id);
      }}
      onKeyDown={(e) => {
        if (e.shiftKey && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onQuickToggleDone(node.id);
        } else if (
          e.key === 'm' ||
          e.key === 'M' ||
          (e.shiftKey && e.key === 'F10')
        ) {
          openContextMenu(e);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectLesson(node.id);
        }
      }}
    >
      <rect
        className="node-rect transition-colors duration-100"
        x={node.x}
        y={node.y}
        width={node.width}
        height={node.height}
        rx={5}
        fill="var(--svg-lesson-fill)"
        stroke="var(--svg-node-stroke)"
        strokeWidth={2.7}
      />
      <text
        className="node-label"
        x={node.x + node.width / 2}
        y={
          node.y +
          node.height / 2 +
          6 -
          ((node.lines.length - 1) * NODE_LINE_HEIGHT) / 2
        }
        textAnchor="middle"
        fill={ROADMAP_COLORS.nodeText}
        fontSize={16.5}
        fontWeight={400}
      >
        {node.lines.map((line, idx) => (
          <tspan
            key={idx}
            x={node.x + node.width / 2}
            dy={idx === 0 ? 0 : NODE_LINE_HEIGHT}
          >
            {line}
          </tspan>
        ))}
      </text>

      {renderStatusCornerBadge(status, node.x + node.width - 10, node.y - 8)}
    </g>
  );
});

interface SupplementNodeProps {
  node: PositionedSupplement;
  isSpineParent: boolean;
  trackable: boolean;
  isLeafTrackable: boolean;
  status: LessonStatus;
  spineStats: ProgressStats | null;
  isSelected: boolean;
  isPrereqHighlighted: boolean;
  isDimmed: boolean;
  isDragActive: () => boolean;
  onSelectSupplement: (nodeId: string) => void;
  onQuickToggleDone: (lessonId: string) => void;
  onContextMenuLesson: (lessonId: string, anchor: NodeAnchorRect) => void;
  onHoverLesson: (lessonId: string, anchor: NodeAnchorRect) => void;
  onLeaveLesson: (lessonId: string) => void;
  onHoverStart: (id: string) => void;
  onHoverEnd: (id: string) => void;
}

const SupplementNode = memo(function SupplementNode({
  node,
  isSpineParent,
  trackable,
  isLeafTrackable,
  status,
  spineStats,
  isSelected,
  isPrereqHighlighted,
  isDimmed,
  isDragActive,
  onSelectSupplement,
  onQuickToggleDone,
  onContextMenuLesson,
  onHoverLesson,
  onLeaveLesson,
  onHoverStart,
  onHoverEnd,
}: SupplementNodeProps) {
  const statusClass = isLeafTrackable ? getStatusClass(status) : '';

  const openContextMenu = (e: SyntheticEvent<SVGGElement>) => {
    e.preventDefault();
    onContextMenuLesson(node.id, getAnchorFromElement(e.currentTarget));
  };

  return (
    <g
      data-node-id={node.id}
      data-node-kind="supplement"
      data-node-placement={node.placement}
      data-status={isLeafTrackable ? status : 'info'}
      className={[
        statusClass,
        isSelected || isPrereqHighlighted ? 'node-highlighted' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ opacity: isDimmed ? 0.3 : 1 }}
      role="button"
      tabIndex={0}
      aria-label={
        isLeafTrackable
          ? `${node.node.title}, supplement, status ${status}`
          : `${node.node.title}, supplement`
      }
      onClick={(e) => {
        if (isLeafTrackable && e.shiftKey) {
          e.preventDefault();
          onQuickToggleDone(node.id);
          return;
        }
        onSelectSupplement(node.id);
      }}
      onContextMenu={(e) => {
        if (!isLeafTrackable) return;
        openContextMenu(e);
      }}
      onMouseEnter={(e) => {
        onHoverStart(node.id);
        if (isLeafTrackable && !isDragActive()) {
          onHoverLesson(node.id, getAnchorFromElement(e.currentTarget));
        }
      }}
      onMouseLeave={() => {
        onHoverEnd(node.id);
        if (isLeafTrackable) {
          onLeaveLesson(node.id);
        }
      }}
      onKeyDown={(e) => {
        if (isLeafTrackable && e.shiftKey && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onQuickToggleDone(node.id);
        } else if (
          isLeafTrackable &&
          (e.key === 'm' || e.key === 'M' || (e.shiftKey && e.key === 'F10'))
        ) {
          openContextMenu(e);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectSupplement(node.id);
        }
      }}
    >
      <rect
        className="node-rect transition-colors duration-100"
        x={node.x}
        y={node.y}
        width={node.width}
        height={node.height}
        rx={5}
        fill="var(--svg-supplement-fill)"
        stroke="var(--svg-node-stroke)"
        strokeWidth={2.7}
        strokeDasharray={trackable ? undefined : '6 3'}
      />
      <text
        className="node-label"
        x={node.x + node.width / 2}
        y={
          node.y +
          node.height / 2 +
          6 -
          ((node.lines.length - 1) * NODE_LINE_HEIGHT) / 2
        }
        textAnchor="middle"
        fill={ROADMAP_COLORS.nodeText}
        fontSize={node.placement === 'spine' ? 17 : 16.5}
        fontWeight={node.placement === 'spine' ? 700 : 500}
      >
        {node.lines.map((line, idx) => (
          <tspan
            key={idx}
            x={node.x + node.width / 2}
            dy={idx === 0 ? 0 : NODE_LINE_HEIGHT}
          >
            {line}
          </tspan>
        ))}
      </text>

      {isLeafTrackable &&
        renderStatusCornerBadge(status, node.x + node.width - 10, node.y - 8)}

      {isSpineParent &&
        spineStats &&
        spineStats.total > 0 &&
        renderContainerProgressBadge(spineStats, node.x, node.y, node.width)}
    </g>
  );
});

interface CourseTreeSvgProps {
  layout: TreeLayout;
  statuses: Record<string, LessonStatus>;
  activeLessonId?: string | null;
  activeChapterId?: string | null;
  activeSupplementId?: string | null;
  statusFilter: StatusFilter;
  svgRef?: RefObject<SVGSVGElement | null>;
  chapterStatsMap: Map<string, ProgressStats>;
  spineStatsMap: Map<string, ProgressStats>;
  prereqsByItemId: Map<string, ReadonlySet<string>>;
  isDragActive: () => boolean;
  onSelectLesson: (lessonId: string) => void;
  onSelectChapter: (chapter: Chapter) => void;
  onSelectSupplement: (nodeId: string) => void;
  onQuickToggleDone: (lessonId: string) => void;
  onContextMenuLesson: (lessonId: string, anchor: NodeAnchorRect) => void;
  onHoverLesson: (lessonId: string, anchor: NodeAnchorRect) => void;
  onLeaveLesson: (lessonId: string) => void;
}

const EMPTY_STATS: ProgressStats = {
  total: 0,
  required: 0,
  done: 0,
  learning: 0,
  skipped: 0,
  todo: 0,
  percentDone: 0,
};

const MemoizedTreeSvg = memo(function CourseTreeSvg({
  layout,
  statuses,
  activeLessonId,
  activeChapterId,
  activeSupplementId,
  statusFilter,
  svgRef,
  chapterStatsMap,
  spineStatsMap,
  prereqsByItemId,
  isDragActive,
  onSelectLesson,
  onSelectChapter,
  onSelectSupplement,
  onQuickToggleDone,
  onContextMenuLesson,
  onHoverLesson,
  onLeaveLesson,
}: CourseTreeSvgProps) {
  const [hoveredPrereqSourceId, setHoveredPrereqSourceId] = useState<string | null>(null);

  const hoveredPrereqs = useMemo(
    () => (hoveredPrereqSourceId ? prereqsByItemId.get(hoveredPrereqSourceId) : undefined),
    [hoveredPrereqSourceId, prereqsByItemId]
  );

  const handlePrereqHoverStart = useCallback(
    (id: string) => {
      if (prereqsByItemId.has(id)) {
        setHoveredPrereqSourceId(id);
      }
    },
    [prereqsByItemId]
  );

  const handlePrereqHoverEnd = useCallback((id: string) => {
    setHoveredPrereqSourceId((prev) => (prev === id ? null : prev));
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox={layout.viewBox}
      className="roadmap-svg font-roadmap block h-auto w-full select-none"
      role="img"
      aria-label="Interactive course tree"
    >
      {/* Edges: solid blue spine + dotted blue curved branches */}
      <EdgesLayer edges={layout.edges} />

      {/* Primary Spine Chapter Nodes (#fdff00) */}
      <g>
        {layout.chapterNodes.map((node) => {
          const isLeaf = isLeafChapter(node.chapter);
          const stats = chapterStatsMap.get(node.id) ?? EMPTY_STATS;
          const chapterStatus: LessonStatus = isLeaf
            ? (statuses[node.id] ?? 'todo')
            : 'todo';
          const isSelected = activeChapterId === node.id;
          const isPrereqHighlighted = hoveredPrereqs?.has(node.id) ?? false;
          const matchesSupplement = (s: { id: string; trackable?: boolean }) =>
            isSupplementTrackable(s) && (statuses[s.id] ?? 'todo') === statusFilter;
          const hasMatchingChild =
            node.chapter.lessons.some(
              (lesson) =>
                (statuses[lesson.id] ?? 'todo') === statusFilter ||
                (lesson.supplements ?? []).some(matchesSupplement)
            ) || (node.chapter.supplements ?? []).some(matchesSupplement);
          const isDimmed =
            statusFilter !== 'all' &&
            (isLeaf ? chapterStatus !== statusFilter : !hasMatchingChild);

          return (
            <ChapterNode
              key={node.id}
              node={node}
              isLeaf={isLeaf}
              stats={stats}
              chapterStatus={chapterStatus}
              isSelected={isSelected}
              isPrereqHighlighted={isPrereqHighlighted}
              isDimmed={isDimmed}
              onSelectChapter={onSelectChapter}
              onQuickToggleDone={onQuickToggleDone}
              onContextMenuLesson={onContextMenuLesson}
              onHoverStart={handlePrereqHoverStart}
              onHoverEnd={handlePrereqHoverEnd}
            />
          );
        })}
      </g>

      {/* Secondary Branch Sub-Lesson Nodes (#ffe599) */}
      <g>
        {layout.lessonNodes.map((node) => {
          const status: LessonStatus = statuses[node.id] ?? 'todo';
          const isSelected = activeLessonId === node.id;
          const isPrereqHighlighted = hoveredPrereqs?.has(node.id) ?? false;
          const isDimmed = statusFilter !== 'all' && status !== statusFilter;

          return (
            <LessonNode
              key={node.id}
              node={node}
              status={status}
              isSelected={isSelected}
              isPrereqHighlighted={isPrereqHighlighted}
              isDimmed={isDimmed}
              isDragActive={isDragActive}
              onSelectLesson={onSelectLesson}
              onQuickToggleDone={onQuickToggleDone}
              onContextMenuLesson={onContextMenuLesson}
              onHoverLesson={onHoverLesson}
              onLeaveLesson={onLeaveLesson}
              onHoverStart={handlePrereqHoverStart}
              onHoverEnd={handlePrereqHoverEnd}
            />
          );
        })}
      </g>

      {/* Supplements (--svg-supplement-fill teal) */}
      <g>
        {layout.supplementNodes.map((node) => {
          const isSpineParent =
            node.placement === 'spine' &&
            'children' in node.node &&
            (node.node.children?.length ?? 0) > 0;
          const trackable = isSupplementTrackable(node.node);
          const isLeafTrackable = !isSpineParent && trackable;
          const status: LessonStatus = isLeafTrackable
            ? (statuses[node.id] ?? 'todo')
            : 'todo';
          const isSelected = activeSupplementId === node.id;
          const isPrereqHighlighted = hoveredPrereqs?.has(node.id) ?? false;
          const isDimmed =
            statusFilter !== 'all' &&
            (isSpineParent
              ? !(
                  (node.node as SpineSupplement).children?.some(
                    (child) =>
                      isSupplementTrackable(child) &&
                      (statuses[child.id] ?? 'todo') === statusFilter
                  ) ?? false
                )
              : !isLeafTrackable || status !== statusFilter);
          const spineStats = isSpineParent ? (spineStatsMap.get(node.id) ?? null) : null;

          return (
            <SupplementNode
              key={node.id}
              node={node}
              isSpineParent={isSpineParent}
              trackable={trackable}
              isLeafTrackable={isLeafTrackable}
              status={status}
              spineStats={spineStats}
              isSelected={isSelected}
              isPrereqHighlighted={isPrereqHighlighted}
              isDimmed={isDimmed}
              isDragActive={isDragActive}
              onSelectSupplement={onSelectSupplement}
              onQuickToggleDone={onQuickToggleDone}
              onContextMenuLesson={onContextMenuLesson}
              onHoverLesson={onHoverLesson}
              onLeaveLesson={onLeaveLesson}
              onHoverStart={handlePrereqHoverStart}
              onHoverEnd={handlePrereqHoverEnd}
            />
          );
        })}
      </g>
    </svg>
  );
});

export function CourseTreeCanvas({
  layout,
  statuses,
  activeLessonId,
  activeChapterId,
  activeSupplementId,
  statusFilter = 'all',
  framed = true,
  svgRef,
  onSelectLesson,
  onSelectChapter,
  onSelectSupplement,
  onQuickToggleDone,
  onContextMenuLesson,
  onHoverLesson,
  onLeaveLesson,
}: CourseTreeCanvasProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const zoomWrapperRef = useRef<HTMLDivElement | null>(null);
  const hasUserInteractedRef = useRef(false);
  const prevLayoutKeyRef = useRef<string>(`${layout.width}:${layout.spineCenterX}`);

  const chapterStatsMap = useMemo(
    () =>
      new Map<string, ProgressStats>(
        layout.chapterNodes.map((n) => [n.id, computeChapterStats(n.chapter, statuses)])
      ),
    [layout.chapterNodes, statuses]
  );

  const spineStatsMap = useMemo(() => {
    const map = new Map<string, ProgressStats>();
    for (const node of layout.supplementNodes) {
      if (
        node.placement === 'spine' &&
        'children' in node.node &&
        (node.node.children?.length ?? 0) > 0
      ) {
        map.set(node.id, computeSpineSupplementStats(node.node as SpineSupplement, statuses));
      }
    }
    return map;
  }, [layout.supplementNodes, statuses]);

  const prereqsByItemId = useMemo(() => {
    const map = new Map<string, ReadonlySet<string>>();
    for (const n of layout.lessonNodes) {
      if (n.lesson.prerequisites?.length) {
        map.set(n.id, new Set(n.lesson.prerequisites));
      }
    }
    for (const n of layout.chapterNodes) {
      if (n.chapter.prerequisites?.length) {
        map.set(n.id, new Set(n.chapter.prerequisites));
      }
    }
    for (const n of layout.supplementNodes) {
      if (n.node.prerequisites?.length) {
        map.set(n.id, new Set(n.node.prerequisites));
      }
    }
    return map;
  }, [layout]);

  const callbacksRef = useRef({
    onSelectLesson,
    onSelectChapter,
    onSelectSupplement,
    onQuickToggleDone,
    onContextMenuLesson,
    onHoverLesson,
    onLeaveLesson,
  });
  useLayoutEffect(() => {
    callbacksRef.current = {
      onSelectLesson,
      onSelectChapter,
      onSelectSupplement,
      onQuickToggleDone,
      onContextMenuLesson,
      onHoverLesson,
      onLeaveLesson,
    };
  });

  const stableOnSelectLesson = useCallback((lessonId: string) => {
    callbacksRef.current.onSelectLesson(lessonId);
  }, []);
  const stableOnSelectChapter = useCallback((chapter: Chapter) => {
    callbacksRef.current.onSelectChapter?.(chapter);
  }, []);
  const stableOnSelectSupplement = useCallback((nodeId: string) => {
    callbacksRef.current.onSelectSupplement?.(nodeId);
  }, []);
  const stableOnQuickToggleDone = useCallback((lessonId: string) => {
    callbacksRef.current.onQuickToggleDone(lessonId);
  }, []);
  const stableOnContextMenuLesson = useCallback((lessonId: string, anchor: NodeAnchorRect) => {
    callbacksRef.current.onContextMenuLesson(lessonId, anchor);
  }, []);
  const stableOnHoverLesson = useCallback((lessonId: string, anchor: NodeAnchorRect) => {
    callbacksRef.current.onHoverLesson?.(lessonId, anchor);
  }, []);
  const stableOnLeaveLesson = useCallback((lessonId: string) => {
    callbacksRef.current.onLeaveLesson?.(lessonId);
  }, []);

  const contentSize = useMemo(
    () => ({ width: layout.width, height: layout.height }),
    [layout.width, layout.height]
  );

  const getExtraBounds = useCallback(
    (targetZoom: number, vp: { width: number; height: number }) => {
      if (vp.width <= 0) return undefined;
      const spinePanX = computeSpineCenteredPanX(layout.spineCenterX, targetZoom, vp.width);
      return {
        minX: spinePanX - DEFAULT_PAN_SLACK,
        maxX: spinePanX + DEFAULT_PAN_SLACK,
      };
    },
    [layout.spineCenterX]
  );

  const handleUserInteract = useCallback(() => {
    hasUserInteractedRef.current = true;
  }, []);

  const [measuredWidth, setMeasuredWidth] = useState(0);

  const baseScale = useMemo(
    () => computeTreeBaseScale(layout.width, measuredWidth),
    [layout.width, measuredWidth]
  );

  const effectiveMinZoom = useMemo(() => {
    const fit = computeTreeFitZoom(layout.width, measuredWidth);
    return Math.min(BASE_MIN_ZOOM * baseScale, fit);
  }, [layout.width, measuredWidth, baseScale]);

  const effectiveMaxZoom = useMemo(() => MAX_ZOOM * baseScale, [baseScale]);

  const {
    zoom,
    viewportSize,
    isDragging,
    isInteracting,
    isDragActive,
    transform,
    measureViewport,
    setViewportTransform,
    zoomTo,
    handlers,
  } = useCanvasViewport({
    viewportRef: scrollContainerRef,
    contentRef: zoomWrapperRef,
    contentSize,
    originMode: 'top-left',
    minZoom: effectiveMinZoom,
    maxZoom: effectiveMaxZoom,
    wheelBehavior: 'pan-and-ctrl-zoom',
    chainVerticalScrollOnTouch: true,
    getExtraBounds,
    onUserInteract: handleUserInteract,
  });

  useEffect(() => {
    if (viewportSize.width > 0 && viewportSize.width !== measuredWidth) {
      setMeasuredWidth(viewportSize.width);
    }
  }, [viewportSize.width, measuredWidth]);

  useEffect(() => {
    const layoutKey = `${layout.width}:${layout.spineCenterX}`;
    if (prevLayoutKeyRef.current !== layoutKey) {
      prevLayoutKeyRef.current = layoutKey;
      hasUserInteractedRef.current = false;
    }

    const cw = measureViewport().width;
    if (cw > 0) setMeasuredWidth(cw);
    const nextBase = computeTreeBaseScale(layout.width, cw);
    setViewportTransform(
      nextBase,
      { x: computeSpineCenteredPanX(layout.spineCenterX, nextBase, cw), y: 0 },
      false
    );
  }, [layout.width, layout.spineCenterX, measureViewport, setViewportTransform]);

  useEffect(() => {
    if (hasUserInteractedRef.current || viewportSize.width <= 0) return;
    const nextBase = computeTreeBaseScale(layout.width, viewportSize.width);
    setViewportTransform(
      nextBase,
      { x: computeSpineCenteredPanX(layout.spineCenterX, nextBase, viewportSize.width), y: 0 },
      false
    );
  }, [layout.width, layout.spineCenterX, viewportSize.width, setViewportTransform]);

  const handleFit = useCallback(() => {
    hasUserInteractedRef.current = true;
    const cw = measureViewport().width;
    if (cw > 0) setMeasuredWidth(cw);
    const fit = computeTreeFitZoom(layout.width, cw);
    setViewportTransform(
      fit,
      { x: computeGeometricCenteredPanX(layout.width, fit, cw), y: 0 },
      false
    );
  }, [layout.width, measureViewport, setViewportTransform]);

  const handleReset = useCallback(() => {
    hasUserInteractedRef.current = true;
    const cw = measureViewport().width;
    if (cw > 0) setMeasuredWidth(cw);
    const nextBase = computeTreeBaseScale(layout.width, cw);
    setViewportTransform(
      nextBase,
      { x: computeSpineCenteredPanX(layout.spineCenterX, nextBase, cw), y: 0 },
      false
    );
  }, [layout.width, layout.spineCenterX, measureViewport, setViewportTransform]);

  const handleZoomOut = useCallback(() => {
    const rel = zoom / baseScale;
    const nextRel = Math.max(effectiveMinZoom / baseScale, Number((rel - ZOOM_STEP).toFixed(2)));
    zoomTo(nextRel * baseScale);
  }, [baseScale, effectiveMinZoom, zoom, zoomTo]);

  const handleZoomIn = useCallback(() => {
    const rel = zoom / baseScale;
    const nextRel = Math.min(MAX_ZOOM, Number((rel + ZOOM_STEP).toFixed(2)));
    zoomTo(nextRel * baseScale);
  }, [baseScale, zoom, zoomTo]);

  const displayPercent = Math.round((zoom / baseScale) * 100);
  const frameMaxHeightPx = Math.max(420, Math.round(layout.height + 48));

  return (
    <div className="relative w-full">
      {/* Top toolbar: interaction hint on left (lg+) + zoom controls on right */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="hidden text-xs text-[var(--text-muted)] lg:inline">
          Click to study · Right-click or{' '}
          <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-warm-muted)] px-1 text-[var(--text-secondary)]">
            Shift+Click
          </kbd>{' '}
          to mark
        </span>
        <div className="ml-auto flex items-center gap-1 max-sm:gap-2">
          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            disabled={zoom <= effectiveMinZoom + 0.001}
            onClick={handleZoomOut}
            className="h-7 w-7 px-0! py-0! disabled:opacity-40!"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            onClick={handleFit}
            className="h-7 gap-1 px-2 py-0!"
            title="Fit tree to screen"
            aria-label="Fit tree to screen"
          >
            <Maximize2 className="h-3 w-3" />
            Fit
          </Button>
          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            onClick={handleReset}
            className="h-7 gap-1 px-2 py-0!"
            title="Reset zoom"
            aria-label="Reset zoom"
          >
            <RotateCcw className="h-3 w-3" />
            {displayPercent}%
          </Button>
          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            disabled={zoom >= effectiveMaxZoom - 0.001}
            onClick={handleZoomIn}
            className="h-7 w-7 px-0! py-0! disabled:opacity-40!"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        data-testid="tree-scroll-container"
        {...handlers}
        style={{
          height: `clamp(420px, 72dvh, ${frameMaxHeightPx}px)`,
        }}
        className={`relative w-full touch-none overflow-hidden ${
          isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'
        } ${framed ? 'roadmap-canvas-frame p-2 sm:p-4' : ''}`}
      >
        <div
          ref={zoomWrapperRef}
          className={isInteracting ? '' : 'transition-transform duration-150 ease-out'}
          style={{
            width: `${layout.width}px`,
            height: `${layout.height}px`,
            transformOrigin: '0 0',
            transform,
          }}
        >
          <MemoizedTreeSvg
            layout={layout}
            statuses={statuses}
            activeLessonId={activeLessonId}
            activeChapterId={activeChapterId}
            activeSupplementId={activeSupplementId}
            statusFilter={statusFilter}
            svgRef={svgRef}
            chapterStatsMap={chapterStatsMap}
            spineStatsMap={spineStatsMap}
            prereqsByItemId={prereqsByItemId}
            isDragActive={isDragActive}
            onSelectLesson={stableOnSelectLesson}
            onSelectChapter={stableOnSelectChapter}
            onSelectSupplement={stableOnSelectSupplement}
            onQuickToggleDone={stableOnQuickToggleDone}
            onContextMenuLesson={stableOnContextMenuLesson}
            onHoverLesson={stableOnHoverLesson}
            onLeaveLesson={stableOnLeaveLesson}
          />
        </div>
      </div>
    </div>
  );
}
