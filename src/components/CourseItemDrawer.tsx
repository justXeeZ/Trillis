import { useEffect, useState } from 'react';
import {
  AlignLeft,
  Calendar,
  ExternalLink,
  Info,
  Layers,
  Link2,
  Plus,
  Tag,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import {
  findCourseItem,
  isLeafChapter,
  isSupplementTrackable,
  type CourseItem,
} from '@/lib/courseItems';
import { formatChapterPositionTag, formatLessonPositionTag } from '@/lib/courseIds';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import { validateMathText, type MathValidationIssue } from '@/lib/mathRender';
import {
  computeChapterStats,
  computeSpineSupplementStats,
  type ProgressStats,
} from '@/store/useProgressStore';
import type {
  CourseTree,
  CustomField,
  LessonResource,
  LessonStatus,
  SpineSupplement,
} from '@/types/course';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DrawerChildList, type DrawerChildItem } from '@/components/DrawerChildList';
import { DrawerNavFooter } from '@/components/DrawerNavFooter';
import { DrawerNotesCard } from '@/components/DrawerNotesCard';
import { DrawerShell } from '@/components/DrawerShell';
import { UnsavedChangesDialog } from '@/components/editor/UnsavedChangesDialog';
import { MaterialList } from '@/components/MaterialList';
import { RecommendedPrerequisites } from '@/components/RecommendedPrerequisites';
import { StatusSegmentedControl } from '@/components/StatusSegmentedControl';
import { useDrawerNavigation } from '@/hooks/useDrawerNavigation';

type DrawerAccent = 'amber' | 'peach' | 'teal';

interface BreadcrumbCrumb {
  id: string;
  title: string;
}

interface ChildListDescriptor {
  key: string;
  title: string;
  accent: DrawerAccent;
  items: DrawerChildItem[];
}

interface ItemDrawerDescriptor {
  accent: DrawerAccent;
  closeLabel: string;
  breadcrumbs: BreadcrumbCrumb[];
  weekRange?: string;
  positionTag: string;
  positionTagTestId: string;
  title: string;
  summary: string;
  canChangeStatus: boolean;
  showInformationalPill: boolean;
  progress?: {
    label: string;
    stats: ProgressStats;
  };
  customFields: CustomField[];
  prerequisites: string[];
  resources: LessonResource[];
  primaryTabLabel: string;
  showMaterialsSection: boolean;
  materialsHeading: string;
  materialsEmptyText: string;
  notesTabLabel: string;
  notesHeading: string;
  notes?: string;
  notesEmptyText: string;
  childLists: ChildListDescriptor[];
}

interface CourseItemDrawerProps {
  course: CourseTree;
  item: CourseItem;
  status: LessonStatus;
  statuses: Record<string, LessonStatus>;
  courseSlug?: string;
  onChangeStatus: (status: LessonStatus) => void;
  onSelectItem?: (itemId: string) => void;
  onToggleItemDone?: (itemId: string) => void;
  onOpenMaterialViewer?: (resource: LessonResource) => void;
  onOpenAssessment?: (resource: LessonResource) => void;
  onSaveNotes?: (itemId: string, notes: string | undefined) => void;
  onClose: () => void;
}

type PendingDiscardAction =
  | { type: 'revert' }
  | { type: 'close' }
  | { type: 'tab'; tab: 'materials' }
  | { type: 'select-item'; itemId: string };

const ACCENT_STYLES: Record<
  DrawerAccent,
  {
    iconText: string;
    breadcrumbHover: string;
    tagClass: string;
    notesBorderLeft: string;
    progressFill: string;
  }
> = {
  amber: {
    iconText: 'text-[var(--accent-amber)]',
    breadcrumbHover: 'hover:text-[var(--accent-amber)]',
    tagClass:
      'border-[var(--tag-amber-border)] bg-[var(--tag-amber-bg)] text-[var(--tag-amber-text)]',
    notesBorderLeft: 'border-l-[var(--accent-amber)]',
    progressFill: 'bg-[var(--accent-amber)]',
  },
  peach: {
    iconText: 'text-[var(--accent-peach)]',
    breadcrumbHover: 'hover:text-[var(--accent-peach)]',
    tagClass:
      'border-[var(--tag-peach-border)] bg-[var(--tag-peach-bg)] text-[var(--tag-peach-text)]',
    notesBorderLeft: 'border-l-[var(--accent-peach)]',
    progressFill: 'bg-[var(--accent-peach)]',
  },
  teal: {
    iconText: 'text-[var(--accent-teal)]',
    breadcrumbHover: 'hover:text-[var(--accent-teal)]',
    tagClass:
      'border-[var(--tag-teal-border)] bg-[var(--tag-teal-bg)] text-[var(--tag-teal-text)]',
    notesBorderLeft: 'border-l-[var(--accent-teal)]',
    progressFill: 'bg-[var(--accent-teal)]',
  },
};

function toChildSupplements(
  supplements: { id: string; title: string; summary: string; trackable?: boolean }[]
): DrawerChildItem[] {
  return supplements.map((sup) => ({
    id: sup.id,
    title: sup.title,
    summary: sup.summary,
    trackable: isSupplementTrackable(sup),
  }));
}

function resolveDescriptor(
  item: CourseItem,
  statuses: Record<string, LessonStatus>
): ItemDrawerDescriptor {
  if (item.kind === 'chapter') {
    const { chapter } = item;
    const isLeaf = isLeafChapter(chapter);
    const resources = chapter.resources ?? [];
    const childLists: ChildListDescriptor[] = [];

    if (chapter.lessons.length > 0) {
      childLists.push({
        key: 'sub-lessons',
        title: 'Sub-Lessons',
        accent: 'amber',
        items: chapter.lessons,
      });
    }
    if ((chapter.supplements?.length ?? 0) > 0) {
      childLists.push({
        key: 'chapter-supplements',
        title: 'Child Supplements',
        accent: 'teal',
        items: toChildSupplements(chapter.supplements ?? []),
      });
    }

    return {
      accent: 'amber',
      closeLabel: 'Close chapter drawer',
      breadcrumbs: [],
      weekRange: chapter.weekRange,
      positionTag: formatChapterPositionTag(chapter.order),
      positionTagTestId: 'chapter-position-tag',
      title: chapter.title,
      summary: chapter.description,
      canChangeStatus: isLeaf,
      showInformationalPill: false,
      progress: {
        label: 'Chapter Progress',
        stats: computeChapterStats(chapter, statuses),
      },
      customFields: [],
      prerequisites: chapter.prerequisites ?? [],
      resources,
      primaryTabLabel: isLeaf || resources.length > 0 ? 'Materials' : 'Overview',
      showMaterialsSection: isLeaf || resources.length > 0,
      materialsHeading: 'Chapter Materials & Resources',
      materialsEmptyText: 'No materials attached to this chapter yet.',
      notesTabLabel: 'Notes',
      notesHeading: 'Chapter Notes',
      notes: chapter.notes,
      notesEmptyText: 'No study notes added for this chapter yet.',
      childLists,
    };
  }

  if (item.kind === 'lesson') {
    const { chapter, lesson } = item;
    const lessonIndex = chapter.lessons.findIndex((l) => l.id === lesson.id);
    const lessonOrder = lessonIndex >= 0 ? lessonIndex + 1 : 1;
    const childLists: ChildListDescriptor[] = [];

    if ((lesson.supplements?.length ?? 0) > 0) {
      childLists.push({
        key: 'lesson-supplements',
        title: 'Child Supplements',
        accent: 'teal',
        items: toChildSupplements(lesson.supplements ?? []),
      });
    }

    return {
      accent: 'peach',
      closeLabel: 'Close lesson drawer',
      breadcrumbs: [{ id: chapter.id, title: chapter.title }],
      weekRange: chapter.weekRange,
      positionTag: formatLessonPositionTag(chapter.order, lessonOrder),
      positionTagTestId: 'lesson-position-tag',
      title: lesson.title,
      summary: lesson.summary,
      canChangeStatus: true,
      showInformationalPill: false,
      customFields: [],
      prerequisites: lesson.prerequisites ?? [],
      resources: lesson.resources,
      primaryTabLabel: 'Materials',
      showMaterialsSection: true,
      materialsHeading: 'Lesson Materials & Resources',
      materialsEmptyText: 'No resources linked for this sub-lesson yet.',
      notesTabLabel: 'Notes',
      notesHeading: 'Lesson Notes',
      notes: lesson.notes,
      notesEmptyText: 'No study notes added for this lesson yet.',
      childLists,
    };
  }

  const { node } = item;
  const spineChildren =
    item.placement === 'spine' && 'children' in node ? (node.children ?? []) : [];
  const isSpineParent = spineChildren.length > 0;
  const trackable = !isSpineParent && isSupplementTrackable(node);
  const resources = node.resources ?? [];
  const spineStats = isSpineParent
    ? computeSpineSupplementStats(node as SpineSupplement, statuses)
    : null;

  const breadcrumbs: BreadcrumbCrumb[] = [];
  if (item.chapter) breadcrumbs.push({ id: item.chapter.id, title: item.chapter.title });
  if (item.lesson) breadcrumbs.push({ id: item.lesson.id, title: item.lesson.title });
  if (item.parentSupplement) {
    breadcrumbs.push({ id: item.parentSupplement.id, title: item.parentSupplement.title });
  }

  const childLists: ChildListDescriptor[] = [];
  if (isSpineParent) {
    childLists.push({
      key: 'spine-supplements',
      title: 'Child Supplements',
      accent: 'teal',
      items: toChildSupplements(spineChildren),
    });
  }

  return {
    accent: 'teal',
    closeLabel: 'Close supplement drawer',
    breadcrumbs,
    weekRange: node.weekRange,
    positionTag: item.positionTag,
    positionTagTestId: 'supplement-position-tag',
    title: node.title,
    summary: node.summary,
    canChangeStatus: trackable,
    showInformationalPill: !isSpineParent && !trackable,
    progress:
      spineStats && spineStats.total > 0
        ? {
            label: 'Section Progress',
            stats: spineStats,
          }
        : undefined,
    customFields: node.customFields ?? [],
    prerequisites: node.prerequisites ?? [],
    resources,
    primaryTabLabel: !isSpineParent || resources.length > 0 ? 'Materials' : 'Overview',
    showMaterialsSection: !isSpineParent || resources.length > 0,
    materialsHeading: 'Supplement Materials & Resources',
    materialsEmptyText: 'No materials attached to this supplement yet.',
    notesTabLabel: 'Notes',
    notesHeading: 'Supplement Notes',
    notes: node.notes,
    notesEmptyText: 'No study notes added for this supplement yet.',
    childLists,
  };
}

function ProgressSummaryCard({
  label,
  stats,
  barColorClass,
}: {
  label: string;
  stats: ProgressStats;
  barColorClass: string;
}) {
  return (
    <div className="mb-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--text-primary)]">{label}</span>
        <div className="flex items-center gap-2">
          {stats.skipped > 0 && (
            <span className="rounded border border-[var(--status-skipped-border)] bg-[var(--status-skipped-bg)] px-1.5 py-0.5 font-medium text-[var(--status-skipped-text)]">
              {stats.skipped} skipped
            </span>
          )}
          <span className="font-mono font-semibold text-[var(--text-primary)]">
            {stats.done}/{stats.required}
          </span>
          <span className="text-[var(--text-muted)]">({stats.percentDone}%)</span>
        </div>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-inset)]">
        <div
          className={`h-full rounded-full transition-all duration-200 ${
            stats.percentDone === 100 ? 'bg-[var(--accent-done)]' : barColorClass
          }`}
          style={{ width: `${stats.percentDone}%` }}
        />
      </div>
    </div>
  );
}

function CustomFieldsSection({ fields }: { fields: CustomField[] }) {
  const [pendingLinkField, setPendingLinkField] = useState<{
    label: string;
    url: string;
  } | null>(null);

  if (fields.length === 0) return null;

  return (
    <>
      <ul className="mb-5 space-y-2">
        {fields.map((field, idx) => {
          const safeUrl =
            field.type === 'link' ? normalizeSafeHttpUrl(field.value) : null;

          if (field.type === 'link' && safeUrl) {
            return (
              <li key={`${field.label}-${idx}`}>
                <button
                  type="button"
                  onClick={() => setPendingLinkField({ label: field.label, url: safeUrl })}
                  className="group inline-flex max-w-full cursor-pointer items-start gap-2.5 text-left"
                >
                  <ExternalLink
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[var(--text-secondary)]">
                      {field.label}
                    </span>
                    <span className="block truncate text-xs text-[var(--accent-teal)] underline-offset-2 group-hover:underline group-hover:decoration-dotted group-hover:decoration-[1.5px]">
                      {field.value}
                    </span>
                  </span>
                </button>
              </li>
            );
          }

          if (field.type === 'badge') {
            return (
              <li key={`${field.label}-${idx}`} className="flex items-center gap-2.5">
                <Tag
                  className="h-4 w-4 shrink-0 text-[var(--accent-teal)]"
                  aria-hidden="true"
                />
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {field.label}
                  </span>
                  <span className="rounded border border-[var(--tag-teal-border)] bg-[var(--tag-teal-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--tag-teal-text)]">
                    {field.value}
                  </span>
                </div>
              </li>
            );
          }

          const FieldIcon =
            field.type === 'date'
              ? Calendar
              : field.type === 'link'
                ? ExternalLink
                : AlignLeft;

          return (
            <li key={`${field.label}-${idx}`} className="flex items-start gap-2.5">
              <FieldIcon
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  {field.label}
                </div>
                <div className="break-words text-sm font-medium text-[var(--text-primary)]">
                  {field.value}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={Boolean(pendingLinkField)}
        variant="external"
        title={`Leaving ${BRAND.shortName}?`}
        description={
          pendingLinkField
            ? `You are about to open "${pendingLinkField.label}" in a new browser tab outside ${BRAND.shortName}.`
            : ''
        }
        targetUrl={pendingLinkField?.url}
        confirmLabel="Open in new tab"
        onConfirm={() => {
          if (pendingLinkField) {
            window.open(pendingLinkField.url, '_blank', 'noopener,noreferrer');
          }
          setPendingLinkField(null);
        }}
        onCancel={() => setPendingLinkField(null)}
      />
    </>
  );
}

/**
 * Unified slide-over detail drawer shared across chapters, sub-lessons,
 * spine parent supplements, and child/leaf supplements.
 */
export function CourseItemDrawer({
  course,
  item,
  status,
  statuses,
  courseSlug,
  onChangeStatus,
  onSelectItem,
  onToggleItemDone,
  onOpenMaterialViewer,
  onOpenAssessment,
  onSaveNotes,
  onClose,
}: CourseItemDrawerProps) {
  const [activeTab, setActiveTab] = useState<'materials' | 'notes'>('materials');
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState('');
  const [mathError, setMathError] = useState<MathValidationIssue | null>(null);
  const [pendingDiscardAction, setPendingDiscardAction] =
    useState<PendingDiscardAction | null>(null);

  const descriptor = resolveDescriptor(item, statuses);
  const accent = ACCENT_STYLES[descriptor.accent];
  const canEditNotes = Boolean(onSaveNotes);
  const savedNotes = descriptor.notes ?? '';
  const hasNotes = savedNotes.trim().length > 0;
  const isNotesDirty = isEditingNotes && draftNotes !== savedNotes;

  useEffect(() => {
    setActiveTab('materials');
    setIsEditingNotes(false);
    setDraftNotes('');
    setMathError(null);
    setPendingDiscardAction(null);
  }, [item.id]);

  useEffect(() => {
    if (!hasNotes && !isEditingNotes && activeTab === 'notes') {
      setActiveTab('materials');
    }
  }, [hasNotes, isEditingNotes, activeTab]);

  const executeDiscardAction = (
    action: PendingDiscardAction,
    notesRemainEmpty: boolean = !hasNotes
  ) => {
    setIsEditingNotes(false);
    setDraftNotes('');
    setMathError(null);
    setPendingDiscardAction(null);
    if (action.type === 'revert') {
      if (notesRemainEmpty) {
        setActiveTab('materials');
      }
      return;
    }
    if (action.type === 'tab') {
      setActiveTab(action.tab);
      return;
    }
    if (action.type === 'close') {
      onClose();
      return;
    }
    onSelectItem?.(action.itemId);
  };

  const guardNotesAction = (action: PendingDiscardAction) => {
    if (isNotesDirty) {
      setPendingDiscardAction(action);
      return;
    }
    executeDiscardAction(action);
  };

  const guardedSelectItem = onSelectItem
    ? (targetId: string) => guardNotesAction({ type: 'select-item', itemId: targetId })
    : undefined;

  const handleStartEditNotes = () => {
    setDraftNotes(savedNotes);
    setMathError(null);
    setIsEditingNotes(true);
  };

  const handleStartAddNotes = () => {
    setActiveTab('notes');
    setDraftNotes('');
    setMathError(null);
    setIsEditingNotes(true);
  };

  const handleChangeDraftNotes = (next: string) => {
    setDraftNotes(next);
    if (mathError !== null) {
      setMathError(validateMathText(next));
    }
  };

  const handleSaveNotes = () => {
    const issue = validateMathText(draftNotes);
    if (issue) {
      setMathError(issue);
      return;
    }
    const nextNotes = draftNotes.trim().length > 0 ? draftNotes : undefined;
    onSaveNotes?.(item.id, nextNotes);
    setMathError(null);
    setIsEditingNotes(false);
    if (!nextNotes) {
      setActiveTab('materials');
    }
  };

  const handleSaveAndLeave = () => {
    const action = pendingDiscardAction;
    if (!action) return;
    const issue = validateMathText(draftNotes);
    if (issue) {
      setMathError(issue);
      setPendingDiscardAction(null);
      return;
    }
    const nextNotes = draftNotes.trim().length > 0 ? draftNotes : undefined;
    onSaveNotes?.(item.id, nextNotes);
    executeDiscardAction(action, !nextNotes);
  };

  const { prevItem, nextItem } = useDrawerNavigation({
    course,
    currentId: item.id,
    onSelectItem: guardedSelectItem,
    status,
    onChangeStatus,
    canChangeStatus: descriptor.canChangeStatus,
  });

  const prereqItems = descriptor.prerequisites
    .map((id) => findCourseItem(course, id))
    .filter((entry): entry is CourseItem => Boolean(entry));

  const tabButtonClass = (selected: boolean) =>
    `${TOUCH_TARGET_COMPACT_CLASS} inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] min-[410px]:px-2.5 min-[410px]:text-sm ${
      selected
        ? 'border-[var(--solid-bg)] bg-[var(--solid-bg)] text-[var(--solid-text)]'
        : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
    }`;

  const headerLeft = (
    <div className="flex items-center gap-1 min-[410px]:gap-1.5" role="tablist">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'materials'}
        onClick={() => guardNotesAction({ type: 'tab', tab: 'materials' })}
        className={tabButtonClass(activeTab === 'materials')}
      >
        {descriptor.primaryTabLabel}
      </button>
      {hasNotes || activeTab === 'notes' ? (
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'notes'}
          onClick={() => setActiveTab('notes')}
          className={tabButtonClass(activeTab === 'notes')}
        >
          {descriptor.notesTabLabel}
        </button>
      ) : (
        canEditNotes && (
          <button
            type="button"
            role="tab"
            aria-selected={false}
            aria-label="Add Notes"
            onClick={handleStartAddNotes}
            className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex h-8 shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)] px-1.5 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] min-[410px]:gap-1 min-[410px]:px-2.5 min-[410px]:text-sm`}
          >
            <Plus className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="hidden min-[450px]:inline">Add Notes</span>
            <span className="min-[450px]:hidden">Notes</span>
          </button>
        )
      )}
    </div>
  );

  const headerRight = descriptor.canChangeStatus ? (
    <StatusSegmentedControl status={status} onChange={onChangeStatus} compactMobile />
  ) : descriptor.showInformationalPill ? (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[var(--tag-teal-border)] bg-[var(--tag-teal-bg)] px-2 py-1 text-xs font-semibold text-[var(--tag-teal-text)] sm:px-2.5">
      <Info className="h-3 w-3" aria-hidden="true" />
      Informational
    </span>
  ) : null;

  const footer = (
    <DrawerNavFooter
      prevItem={prevItem}
      nextItem={nextItem}
      onSelectItem={guardedSelectItem}
      showStatusShortcuts={descriptor.canChangeStatus}
    />
  );

  return (
    <DrawerShell
      title={descriptor.title}
      closeLabel={descriptor.closeLabel}
      onClose={() => guardNotesAction({ type: 'close' })}
      headerLeft={headerLeft}
      headerRight={headerRight}
      footer={footer}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--text-secondary)]">{course.code}</span>
          {descriptor.breadcrumbs.map((crumb) => (
            <span key={crumb.id} className="inline-flex items-center gap-2">
              <span>/</span>
              <button
                type="button"
                onClick={() => guardedSelectItem?.(crumb.id)}
                className={`${accent.breadcrumbHover} link-dotted cursor-pointer`}
              >
                {crumb.title}
              </button>
            </span>
          ))}
          {descriptor.weekRange && (
            <span className="rounded bg-[var(--surface-warm-muted)] px-1.5 py-0.5 text-[var(--text-secondary)]">
              {descriptor.weekRange}
            </span>
          )}
        </div>
        <span
          data-testid={descriptor.positionTagTestId}
          className={`ml-auto shrink-0 rounded border px-2 py-0.5 font-mono font-bold ${accent.tagClass}`}
        >
          {descriptor.positionTag}
        </span>
      </div>

      <h2 className="mb-3 break-words [overflow-wrap:anywhere] text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
        {descriptor.title}
      </h2>

      <p
        className={`${descriptor.customFields.length > 0 ? 'mb-3' : 'mb-5'} text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base`}
      >
        {descriptor.summary}
      </p>

      <CustomFieldsSection fields={descriptor.customFields} />

      {descriptor.progress && (
        <ProgressSummaryCard
          label={descriptor.progress.label}
          stats={descriptor.progress.stats}
          barColorClass={accent.progressFill}
        />
      )}

      <RecommendedPrerequisites
        items={prereqItems}
        statuses={statuses}
        headerAccent={descriptor.accent}
        onSelectItem={guardedSelectItem}
      />

      {activeTab === 'materials' ? (
        descriptor.showMaterialsSection && (
          <div className={descriptor.childLists.length > 0 ? 'mb-6' : ''}>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              <Link2 className={`h-3.5 w-3.5 shrink-0 ${accent.iconText}`} />
              {descriptor.materialsHeading}
            </h3>
            <MaterialList
              resources={descriptor.resources}
              emptyText={descriptor.materialsEmptyText}
              courseSlug={courseSlug ?? course.slug}
              itemId={item.id}
              onOpenMaterialViewer={onOpenMaterialViewer}
              onOpenAssessment={onOpenAssessment}
            />
          </div>
        )
      ) : (
        <div
          className={`editor-entry-${descriptor.accent} ${descriptor.childLists.length > 0 ? 'mb-6' : ''}`}
        >
          <DrawerNotesCard
            heading={descriptor.notesHeading}
            notes={descriptor.notes}
            emptyText={descriptor.notesEmptyText}
            borderLeftClass={accent.notesBorderLeft}
            isEditing={isEditingNotes}
            draft={draftNotes}
            mathError={mathError}
            canEdit={canEditNotes}
            onStartEdit={handleStartEditNotes}
            onChangeDraft={handleChangeDraftNotes}
            onSave={handleSaveNotes}
            onRequestRevert={() => guardNotesAction({ type: 'revert' })}
          />
        </div>
      )}

      {descriptor.childLists.map((list, idx) => {
        const listAccent = ACCENT_STYLES[list.accent];
        return (
          <DrawerChildList
            key={list.key}
            title={list.title}
            icon={<Layers className={`h-3.5 w-3.5 shrink-0 ${listAccent.iconText}`} />}
            items={list.items}
            statuses={statuses}
            onSelectItem={guardedSelectItem}
            onToggleItemDone={onToggleItemDone}
            className={idx < descriptor.childLists.length - 1 ? 'mb-6' : ''}
          />
        );
      })}

      <UnsavedChangesDialog
        open={Boolean(pendingDiscardAction)}
        subjectLabel={`the notes for ${descriptor.title}`}
        onKeepEditing={() => setPendingDiscardAction(null)}
        onDiscardEdits={() => {
          if (pendingDiscardAction) {
            executeDiscardAction(pendingDiscardAction);
          }
        }}
        onSaveAndLeave={handleSaveAndLeave}
      />
    </DrawerShell>
  );
}
