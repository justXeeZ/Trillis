import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Eye,
  ListChecks,
  Pencil,
  Plus,
  Save,
  Settings,
  X,
} from 'lucide-react';
import { ModalShell } from '@/components/ModalShell';
import { ResourceBadge } from '@/components/ResourceBadge';
import {
  AssessmentPreviewPane,
  PreviewNavigatorGrid,
} from '@/components/assessment/AssessmentPreviewPane';
import { AssessmentSettingsBar } from '@/components/assessment/AssessmentSettingsBar';
import { QuestionEditorPane } from '@/components/assessment/QuestionEditorPane';
import { QuestionListSidebar } from '@/components/assessment/QuestionListSidebar';
import { UnsavedChangesDialog } from '@/components/editor/UnsavedChangesDialog';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Button } from '@/components/ui/Button';
import { DisclosureButton } from '@/components/ui/DisclosureButton';
import { ModalSideDrawer } from '@/components/ui/ModalSideDrawer';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import {
  addQuestionToDraft,
  areBuilderSnapshotsEqual,
  convertQuestionType,
  createInitialDraft,
  deleteQuestionFromDraft,
  duplicateQuestionInDraft,
  exportAssessmentJsonFile,
  formatZodIssuePath,
  getJumpTargetFromZodPath,
  hasQuestionMathIssues,
  moveQuestionInDraft,
  normalizeAssessmentDraft,
  readAssessmentImportFile,
  storeAssessmentHeaderImage,
  type BuilderJumpTarget,
  type BuilderSnapshot,
  type BuilderTab,
} from '@/lib/assessmentBuilderUtils';
import { parseAssessmentImport } from '@/lib/assessmentExchange';
import { formatPointsLabel } from '@/lib/assessmentGrading';
import { deleteFile } from '@/lib/fileStore';
import { validateMathText } from '@/lib/mathRender';
import {
  AssessmentSchema,
  type AssessmentData,
  type AssessmentQuestion,
  type AssessmentQuestionType,
} from '@/types/course';

export interface AssessmentBuilderSaveResult {
  assessment: AssessmentData;
  suggestedTitle?: string;
  suggestedKind?: 'exam' | 'assignment';
}

export interface AssessmentBuilderModalProps {
  isOpen: boolean;
  initialTitle?: string;
  initialKind?: 'exam' | 'assignment';
  initialAssessment?: AssessmentData;
  courseCode: string;
  onSave: (result: AssessmentBuilderSaveResult) => void;
  onClose: () => void;
}

function buildSnapshot(
  draft: AssessmentData,
  title: string,
  kind: 'exam' | 'assignment' | undefined
): BuilderSnapshot {
  return {
    draft: structuredClone(draft),
    title,
    kind,
  };
}

export function AssessmentBuilderModal({
  isOpen,
  initialTitle,
  initialKind,
  initialAssessment,
  courseCode,
  onSave,
  onClose,
}: AssessmentBuilderModalProps) {
  const titleId = useId();
  const [draft, setDraft] = useState<AssessmentData>(() =>
    createInitialDraft(initialAssessment, initialKind)
  );
  const [draftTitle, setDraftTitle] = useState<string>(initialTitle ?? '');
  const [importedKind, setImportedKind] = useState<'exam' | 'assignment' | undefined>(
    initialKind
  );
  const [baselineSnapshot, setBaselineSnapshot] = useState<BuilderSnapshot>(() =>
    buildSnapshot(
      createInitialDraft(initialAssessment, initialKind),
      initialTitle ?? '',
      initialKind
    )
  );

  const [activeTab, setActiveTab] = useState<BuilderTab>('edit');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [mobileQuestionsOpen, setMobileQuestionsOpen] = useState<boolean>(false);
  const [previewNavOpen, setPreviewNavOpen] = useState<boolean>(false);
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [instructionsTouched, setInstructionsTouched] = useState<boolean>(false);
  const [pendingJumpTarget, setPendingJumpTarget] = useState<BuilderJumpTarget | null>(null);

  const isMountedRef = useRef(true);
  const sessionIdRef = useRef(0);
  const uploadSeqRef = useRef(0);
  const importSeqRef = useRef(0);
  const sessionUploadedFileIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const cleanupSessionFiles = useCallback((keepIds?: Set<string>) => {
    for (const fileId of sessionUploadedFileIdsRef.current) {
      if (!keepIds || !keepIds.has(fileId)) {
        void deleteFile(fileId);
      }
    }
    sessionUploadedFileIdsRef.current.clear();
  }, []);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'success' | 'warning' | 'danger';
    message: string;
  } | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState<boolean>(false);

  const prevInitRef = useRef({
    isOpen,
    initialAssessment,
    initialTitle,
    initialKind,
  });

  useLayoutEffect(() => {
    const prev = prevInitRef.current;
    prevInitRef.current = { isOpen, initialAssessment, initialTitle, initialKind };
    if (!isOpen) return;
    if (
      prev.isOpen === isOpen &&
      prev.initialAssessment === initialAssessment &&
      prev.initialTitle === initialTitle &&
      prev.initialKind === initialKind
    ) {
      return;
    }
    const nextDraft = createInitialDraft(initialAssessment, initialKind);
    const nextTitle = initialTitle ?? '';
    sessionIdRef.current += 1;
    uploadSeqRef.current = 0;
    importSeqRef.current = 0;
    sessionUploadedFileIdsRef.current.clear();
    setDraft(nextDraft);
    setDraftTitle(nextTitle);
    setImportedKind(initialKind);
    setBaselineSnapshot(buildSnapshot(nextDraft, nextTitle, initialKind));
    setActiveTab('edit');
    setSelectedIndex(0);
    setMobileQuestionsOpen(false);
    setPreviewNavOpen(false);
    setTouchedFields({});
    setInstructionsTouched(false);
    setPendingJumpTarget(null);
    setValidationError(null);
    setImageError(null);
    setImportError(null);
    setStatusBanner(null);
    setConfirmDiscardOpen(false);
  }, [isOpen, initialAssessment, initialTitle, initialKind]);

  const activeIndex = Math.min(selectedIndex, Math.max(0, draft.questions.length - 1));
  const activeQuestion = draft.questions[activeIndex];

  const totalPoints = useMemo(
    () => draft.questions.reduce((sum, q) => sum + (q.points ?? 1), 0),
    [draft.questions]
  );

  const hasEditMathIssues = useMemo(
    () => draft.questions.some((q) => hasQuestionMathIssues(q, draft.mode)),
    [draft.questions, draft.mode]
  );

  const hasSettingsMathIssue = useMemo(
    () => Boolean(validateMathText(draft.instructions ?? '')),
    [draft.instructions]
  );

  const isDirty = useMemo(
    () =>
      !areBuilderSnapshotsEqual(
        { draft, title: draftTitle, kind: importedKind },
        baselineSnapshot
      ),
    [draft, draftTitle, importedKind, baselineSnapshot]
  );

  const handleRequestClose = useCallback(() => {
    if (isDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    cleanupSessionFiles();
    onClose();
  }, [isDirty, cleanupSessionFiles, onClose]);

  const handleConsumeJumpTarget = useCallback(() => {
    setPendingJumpTarget(null);
  }, []);

  if (!isOpen || !activeQuestion) return null;

  const markFieldTouched = (fieldKey: string) => {
    setTouchedFields((prev) => (prev[fieldKey] ? prev : { ...prev, [fieldKey]: true }));
  };

  const clearFieldTouched = (fieldKey: string) => {
    setTouchedFields((prev) => {
      if (!prev[fieldKey]) return prev;
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  };

  const updateQuestionAt = (
    idx: number,
    updater: (prev: AssessmentQuestion) => AssessmentQuestion
  ) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === idx ? updater(q) : q)),
    }));
  };

  const handleAddQuestion = () => {
    setValidationError(null);
    setImageError(null);
    const res = addQuestionToDraft(draft);
    setDraft(res.draft);
    setSelectedIndex(res.nextIndex);
  };

  const handleDuplicateQuestion = (idx: number) => {
    setValidationError(null);
    setImageError(null);
    const res = duplicateQuestionInDraft(draft, idx);
    if (!res) return;
    setDraft(res.draft);
    setSelectedIndex(res.nextIndex);
  };

  const handleMoveQuestion = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= draft.questions.length) return;
    setDraft((prev) => moveQuestionInDraft(prev, idx, direction));
    if (activeIndex === idx) setSelectedIndex(target);
    else if (activeIndex === target) setSelectedIndex(idx);
  };

  const handleDeleteQuestion = (idx: number) => {
    if (draft.questions.length <= 1) return;
    setValidationError(null);
    setImageError(null);
    const next = deleteQuestionFromDraft(draft, idx);
    const nextIdx =
      idx < activeIndex
        ? activeIndex - 1
        : Math.min(activeIndex, next.questions.length - 1);
    setDraft(next);
    setSelectedIndex(nextIdx);
  };

  const handleTypeChange = (nextType: AssessmentQuestionType) => {
    updateQuestionAt(activeIndex, (prev) => convertQuestionType(prev, nextType));
  };

  const handleUploadImage = async (file: File | undefined) => {
    if (!file || !activeQuestion) return;
    const targetQuestionId = activeQuestion.id;
    const session = sessionIdRef.current;
    const seq = ++uploadSeqRef.current;
    setImageError(null);
    const result = await storeAssessmentHeaderImage(file, courseCode);
    if (!isMountedRef.current || sessionIdRef.current !== session || uploadSeqRef.current !== seq) {
      if (result.ok) void deleteFile(result.ref.id);
      return;
    }
    if (!result.ok) {
      setImageError(result.error);
      return;
    }
    let attached = false;
    setValidationError(null);
    setDraft((prev) => {
      const idx = prev.questions.findIndex((q) => q.id === targetQuestionId);
      if (idx === -1) return prev;
      attached = true;
      return {
        ...prev,
        questions: prev.questions.map((q, i) =>
          i === idx
            ? {
                ...q,
                header: {
                  ...(q.header.text !== undefined ? { text: q.header.text } : {}),
                  imageFile: result.ref,
                },
              }
            : q
        ),
      };
    });
    if (attached) {
      sessionUploadedFileIdsRef.current.add(result.ref.id);
    } else {
      void deleteFile(result.ref.id);
    }
  };

  const validateNormalized = (): AssessmentData | null => {
    const parsed = AssessmentSchema.safeParse(normalizeAssessmentDraft(draft));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const jumpTarget = getJumpTargetFromZodPath(issue?.path ?? []);
      setMobileQuestionsOpen(false);
      setPreviewNavOpen(false);
      if (jumpTarget?.tab === 'edit') {
        setSelectedIndex(jumpTarget.questionIndex);
        setActiveTab('edit');
        setPendingJumpTarget(jumpTarget);
      } else if (jumpTarget?.tab === 'settings') {
        setActiveTab('settings');
        setPendingJumpTarget(jumpTarget);
      } else if (issue?.path[0] === 'questions' && typeof issue.path[1] === 'number') {
        setSelectedIndex(issue.path[1]);
        setActiveTab('edit');
      } else {
        setActiveTab('settings');
      }
      const label = formatZodIssuePath(issue?.path ?? []);
      setValidationError(`${label}: ${issue?.message ?? 'Invalid assessment data.'}`);
      return null;
    }
    setValidationError(null);
    return parsed.data;
  };

  const handleSave = () => {
    const valid = validateNormalized();
    if (!valid) return;
    const keptIds = new Set<string>();
    for (const q of valid.questions) {
      if (q.header.imageFile?.id) keptIds.add(q.header.imageFile.id);
    }
    cleanupSessionFiles(keptIds);
    onSave({
      assessment: valid,
      suggestedTitle: draftTitle.trim() || undefined,
      suggestedKind: importedKind ?? valid.mode,
    });
    onClose();
  };

  const handleExportJson = async () => {
    const valid = validateNormalized();
    if (!valid) return;
    const result = await exportAssessmentJsonFile(valid, draftTitle);
    if (!result.ok) {
      setStatusBanner({ tone: 'danger', message: result.error });
      return;
    }
    if (result.warning) setStatusBanner({ tone: 'warning', message: result.warning });
  };

  const handleImportFileChange = async (file: File | undefined) => {
    if (!file) return;
    const session = sessionIdRef.current;
    const seq = ++importSeqRef.current;
    setImportError(null);
    const readResult = await readAssessmentImportFile(file);
    if (!isMountedRef.current || sessionIdRef.current !== session || importSeqRef.current !== seq) {
      return;
    }
    if (!readResult.ok) {
      setImportError(readResult.error);
      return;
    }
    let result;
    try {
      result = await parseAssessmentImport(readResult.content, courseCode);
    } catch {
      if (!isMountedRef.current || sessionIdRef.current !== session || importSeqRef.current !== seq) {
        return;
      }
      setImportError('Failed to import assessment data.');
      return;
    }
    if (!isMountedRef.current || sessionIdRef.current !== session || importSeqRef.current !== seq) {
      if (result.ok) {
        for (const q of result.assessment.questions) {
          if (q.header.imageFile?.id) void deleteFile(q.header.imageFile.id);
        }
      }
      return;
    }
    if (!result.ok) {
      setImportError(result.error);
      return;
    }
    const nextDraft = createInitialDraft(result.assessment, result.kind);
    const nextKind = result.kind ?? nextDraft.mode;
    for (const q of nextDraft.questions) {
      if (q.header.imageFile?.id) {
        sessionUploadedFileIdsRef.current.add(q.header.imageFile.id);
      }
    }
    setDraft(nextDraft);
    if (result.title) setDraftTitle(result.title);
    setImportedKind(nextKind);
    setSelectedIndex(0);
    setTouchedFields({});
    setInstructionsTouched(false);
    setValidationError(null);
    setImageError(null);
    setStatusBanner(
      result.warnings.length > 0
        ? { tone: 'warning', message: `Imported with warnings: ${result.warnings.join(' ')}` }
        : { tone: 'success', message: 'Assessment JSON imported.' }
    );
  };

  const handleJumpToError = (target: BuilderJumpTarget) => {
    setMobileQuestionsOpen(false);
    setPreviewNavOpen(false);
    if (target.tab === 'settings') {
      setInstructionsTouched(true);
      setActiveTab('settings');
      setPendingJumpTarget(target);
      return;
    }
    const targetQuestion = draft.questions[target.questionIndex];
    if (targetQuestion) {
      const touchKey =
        target.field === 'option'
          ? `${targetQuestion.id}:option:${target.optionIndex}`
          : `${targetQuestion.id}:${target.field}`;
      markFieldTouched(touchKey);
    }
    setSelectedIndex(target.questionIndex);
    setActiveTab('edit');
    setPendingJumpTarget(target);
  };

  const handleEscape = () => {
    if (mobileQuestionsOpen) {
      setMobileQuestionsOpen(false);
      return;
    }
    if (previewNavOpen) {
      setPreviewNavOpen(false);
      return;
    }
    handleRequestClose();
  };

  const handleSelectTab = (nextTab: BuilderTab) => {
    setMobileQuestionsOpen(false);
    setPreviewNavOpen(false);
    setActiveTab(nextTab);
  };

  return (
    <>
      <ModalShell
        open={isOpen}
        onClose={handleRequestClose}
        onEscape={handleEscape}
        ariaLabelledBy={titleId}
        closeOnBackdropClick={false}
        maxWidthClass="max-w-5xl"
        backdropClassName="max-sm:p-2"
        panelClassName="flex h-[92dvh] sm:h-[min(90dvh,780px)] flex-col overflow-hidden !rounded-xl"
      >
        {/* Header */}
        <div className="flex flex-nowrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <ResourceBadge kind={draft.mode} />
            <h2 id={titleId} className="truncate text-sm font-bold sm:text-base">
              {draftTitle.trim() || 'Assessment Builder'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Close assessment builder"
            className={`${TOUCH_TARGET_44_CLASS} shrink-0 rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Workspace Area (tabs + banners + panels, scoped for side drawers over tabs) */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            className="flex items-center gap-5 border-b border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 sm:gap-6"
            role="tablist"
            aria-label="Assessment builder sections"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'edit'}
              onClick={() => handleSelectTab('edit')}
              className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                activeTab === 'edit'
                  ? 'border-[var(--accent-purple)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
              <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {draft.questions.length}
              </span>
              {hasEditMathIssues && (
                <AlertCircle
                  className="h-3.5 w-3.5 text-[var(--status-danger-text)]"
                  aria-label="LaTeX errors in questions"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preview'}
              onClick={() => handleSelectTab('preview')}
              className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                activeTab === 'preview'
                  ? 'border-[var(--accent-purple)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'settings'}
              onClick={() => handleSelectTab('settings')}
              className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                activeTab === 'settings'
                  ? 'border-[var(--accent-purple)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Settings</span>
              {hasSettingsMathIssue && (
                <AlertCircle
                  className="h-3.5 w-3.5 text-[var(--status-danger-text)]"
                  aria-label="LaTeX error in instructions"
                />
              )}
            </button>
          </div>

          {/* Status / Validation Banners */}
          {statusBanner && (
            <AlertBanner
              tone={statusBanner.tone}
              onDismiss={() => setStatusBanner(null)}
              dismissLabel="Dismiss notice"
            >
              {statusBanner.message}
            </AlertBanner>
          )}

          {validationError && (
            <AlertBanner
              tone="danger"
              onDismiss={() => setValidationError(null)}
              dismissLabel="Dismiss validation error"
            >
              {validationError}
            </AlertBanner>
          )}

          {/* Tab Panels */}
          {activeTab === 'edit' && (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              {/* Mobile Question Switcher Sub-bar */}
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-2 md:hidden">
                <span className="whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-secondary)]">
                  <span className="sm:hidden">Q</span>
                  <span className="hidden sm:inline">Question</span>{' '}
                  {activeIndex + 1} of {draft.questions.length} ·{' '}
                  {formatPointsLabel(activeQuestion.points ?? 1)}
                </span>

                <div className="flex items-center gap-2 max-sm:gap-3">
                  <Button
                    variant="solid"
                    size="xs"
                    touchTarget44
                    onClick={handleAddQuestion}
                    className="gap-1 px-2.5 font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </Button>
                  <DisclosureButton
                    variant="secondary"
                    size="xs"
                    touchTarget44
                    expanded={mobileQuestionsOpen}
                    direction="left"
                    onClick={() => setMobileQuestionsOpen((v) => !v)}
                    className="border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5"
                  >
                    <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                    Questions
                  </DisclosureButton>
                </div>
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[1fr_260px]">
                <QuestionEditorPane
                  question={activeQuestion}
                  mode={draft.mode}
                  questionTypeFieldId={`${titleId}-qtype`}
                  pointsFieldId={`${titleId}-points`}
                  promptFieldId={`${titleId}-prompt`}
                  imageUrlFieldId={`${titleId}-image-url`}
                  hintFieldId={`${titleId}-hint`}
                  explanationFieldId={`${titleId}-explanation`}
                  imageError={imageError}
                  touchedFields={touchedFields}
                  pendingJumpTarget={pendingJumpTarget}
                  onConsumeJumpTarget={handleConsumeJumpTarget}
                  onMarkFieldTouched={markFieldTouched}
                  onClearFieldTouched={clearFieldTouched}
                  onClearImageError={() => setImageError(null)}
                  onTypeChange={handleTypeChange}
                  onUploadImage={(file) => void handleUploadImage(file)}
                  onUpdateQuestion={(updater) => updateQuestionAt(activeIndex, updater)}
                />

                <QuestionListSidebar
                  variant="sidebar"
                  questions={draft.questions}
                  mode={draft.mode}
                  activeIndex={activeIndex}
                  onSelectQuestion={setSelectedIndex}
                  onAddQuestion={handleAddQuestion}
                  onMoveQuestion={handleMoveQuestion}
                  onDuplicateQuestion={handleDuplicateQuestion}
                  onDeleteQuestion={handleDeleteQuestion}
                />
              </div>
            </div>
          )}

          {activeTab === 'preview' && (
            <AssessmentPreviewPane
              draft={draft}
              activeIndex={activeIndex}
              navOpenMobile={previewNavOpen}
              onToggleNavMobile={() => setPreviewNavOpen((v) => !v)}
              onSelectQuestion={setSelectedIndex}
              onJumpToError={handleJumpToError}
            />
          )}

          {activeTab === 'settings' && (
            <AssessmentSettingsBar
              modeFieldId={`${titleId}-mode`}
              timeLimitFieldId={`${titleId}-time`}
              passingScoreFieldId={`${titleId}-pass`}
              instructionsFieldId={`${titleId}-instructions`}
              draft={draft}
              importError={importError}
              instructionsTouched={instructionsTouched}
              pendingJumpTarget={pendingJumpTarget}
              onConsumeJumpTarget={handleConsumeJumpTarget}
              onInstructionsTouchedChange={setInstructionsTouched}
              onImportFileChange={(file) => void handleImportFileChange(file)}
              onExportJson={() => void handleExportJson()}
              onModeChange={(nextMode) => {
                setDraft((prev) => ({ ...prev, mode: nextMode }));
                setImportedKind(nextMode);
              }}
              onTimeLimitChange={(timeLimitMinutes) =>
                setDraft((prev) => ({ ...prev, timeLimitMinutes }))
              }
              onPassingScoreChange={(passingScorePercent) =>
                setDraft((prev) => ({ ...prev, passingScorePercent }))
              }
              onShuffleChange={(shuffleQuestions) =>
                setDraft((prev) => ({ ...prev, shuffleQuestions }))
              }
              onInstructionsChange={(instructions) =>
                setDraft((prev) => ({ ...prev, instructions }))
              }
            />
          )}

          {activeTab === 'edit' && (
            <ModalSideDrawer
              open={mobileQuestionsOpen}
              side="right"
              title={`Questions (${draft.questions.length})`}
              breakpointClassName="md:hidden"
              onClose={() => setMobileQuestionsOpen(false)}
            >
              <QuestionListSidebar
                variant="mobile-drawer"
                questions={draft.questions}
                mode={draft.mode}
                activeIndex={activeIndex}
                onSelectQuestion={(idx) => {
                  setSelectedIndex(idx);
                  setMobileQuestionsOpen(false);
                }}
                onAddQuestion={() => {
                  handleAddQuestion();
                  setMobileQuestionsOpen(false);
                }}
                onMoveQuestion={handleMoveQuestion}
                onDuplicateQuestion={handleDuplicateQuestion}
                onDeleteQuestion={handleDeleteQuestion}
              />
            </ModalSideDrawer>
          )}

          {activeTab === 'preview' && (
            <ModalSideDrawer
              open={previewNavOpen}
              side="right"
              title="Question Navigator"
              subtitle="Step through questions to preview student view."
              breakpointClassName="lg:hidden"
              onClose={() => setPreviewNavOpen(false)}
            >
              <PreviewNavigatorGrid
                questions={draft.questions}
                mode={draft.mode}
                currentIndex={activeIndex}
                onSelectQuestion={(idx) => {
                  setSelectedIndex(idx);
                  setPreviewNavOpen(false);
                }}
              />
            </ModalSideDrawer>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--surface-2)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] sm:gap-2">
            <span className="truncate">
              {draft.questions.length}{' '}
              <span className="sm:hidden">Q</span>
              <span className="hidden sm:inline">
                {draft.questions.length === 1 ? 'Question' : 'Questions'}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">
              {formatPointsLabel(totalPoints).replace(/\bpt\b/i, 'Pt').replace(/\bpts\b/i, 'Pts')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">Pass {draft.passingScorePercent ?? 70}%</span>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={handleRequestClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              className="gap-1.5 px-4 font-semibold"
            >
              <Save className="hidden h-3.5 w-3.5 min-[380px]:inline-block" aria-hidden="true" />
              Save
            </Button>
          </div>
        </div>
      </ModalShell>

      <UnsavedChangesDialog
        open={confirmDiscardOpen}
        subjectLabel={draftTitle.trim() || 'this assessment'}
        onKeepEditing={() => setConfirmDiscardOpen(false)}
        onDiscardEdits={() => {
          setConfirmDiscardOpen(false);
          cleanupSessionFiles();
          onClose();
        }}
        onSaveAndLeave={() => {
          setConfirmDiscardOpen(false);
          handleSave();
        }}
      />
    </>
  );
}
