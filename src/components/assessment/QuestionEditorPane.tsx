import { useEffect, useMemo, useRef, useState } from 'react';
import { Link2, Trash2, Upload } from 'lucide-react';
import { MathFieldFeedback } from '@/components/assessment/MathFieldFeedback';
import { QuestionAnswerOptionsEditor } from '@/components/assessment/QuestionAnswerOptionsEditor';
import { QuestionHeaderImage } from '@/components/assessment/QuestionHeaderImage';
import { DangerButton } from '@/components/ui/DangerButton';
import { FilePickerButton } from '@/components/ui/FilePickerButton';
import { FormField } from '@/components/ui/FormField';
import { fieldInputClass } from '@/components/ui/formFieldStyles';
import type { BuilderJumpTarget } from '@/lib/assessmentBuilderUtils';
import { validateMathText } from '@/lib/mathRender';
import { formatBytes, isSafeHttpUrl } from '@/lib/materialValidation';
import type { AssessmentQuestion, AssessmentQuestionType } from '@/types/course';

export interface QuestionEditorPaneProps {
  question: AssessmentQuestion;
  mode: 'exam' | 'assignment';
  questionTypeFieldId: string;
  pointsFieldId: string;
  promptFieldId: string;
  imageUrlFieldId: string;
  hintFieldId: string;
  explanationFieldId: string;
  imageError: string | null;
  touchedFields: Record<string, boolean>;
  pendingJumpTarget: BuilderJumpTarget | null;
  onConsumeJumpTarget: () => void;
  onMarkFieldTouched: (fieldKey: string) => void;
  onClearFieldTouched: (fieldKey: string) => void;
  onClearImageError: () => void;
  onTypeChange: (nextType: AssessmentQuestionType) => void;
  onUploadImage: (file: File | undefined) => void;
  onUpdateQuestion: (updater: (prev: AssessmentQuestion) => AssessmentQuestion) => void;
}

export function QuestionEditorPane({
  question,
  mode,
  questionTypeFieldId,
  pointsFieldId,
  promptFieldId,
  imageUrlFieldId,
  hintFieldId,
  explanationFieldId,
  imageError,
  touchedFields,
  pendingJumpTarget,
  onConsumeJumpTarget,
  onMarkFieldTouched,
  onClearFieldTouched,
  onClearImageError,
  onTypeChange,
  onUploadImage,
  onUpdateQuestion,
}: QuestionEditorPaneProps) {
  const promptRef = useRef<HTMLTextAreaElement | null>(null);
  const pointsRef = useRef<HTMLInputElement | null>(null);
  const hintRef = useRef<HTMLInputElement | null>(null);
  const explanationRef = useRef<HTMLTextAreaElement | null>(null);
  const optionInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const acceptedAnswerRefs = useRef<Record<number, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!pendingJumpTarget || pendingJumpTarget.tab !== 'edit') return;

    let el: HTMLElement | null = null;
    if (pendingJumpTarget.field === 'prompt') {
      el = promptRef.current;
    } else if (pendingJumpTarget.field === 'points') {
      el = pointsRef.current;
    } else if (pendingJumpTarget.field === 'hint') {
      el = hintRef.current;
    } else if (pendingJumpTarget.field === 'explanation') {
      el = explanationRef.current;
    } else if (pendingJumpTarget.field === 'option') {
      el = optionInputRefs.current[pendingJumpTarget.optionIndex] ?? null;
    } else if (pendingJumpTarget.field === 'accepted-answer') {
      el = acceptedAnswerRefs.current[pendingJumpTarget.answerIndex] ?? null;
    }

    if (el) {
      el.scrollIntoView?.({ block: 'center' });
      el.focus();
    }
    onConsumeJumpTarget();
  }, [pendingJumpTarget, onConsumeJumpTarget]);

  const [imageSourceMode, setImageSourceMode] = useState<'link' | 'upload'>(() =>
    question.header.imageUrl && !question.header.imageFile ? 'link' : 'upload'
  );

  useEffect(() => {
    if (question.header.imageFile) {
      setImageSourceMode('upload');
    } else if (question.header.imageUrl) {
      setImageSourceMode('link');
    }
  }, [question.id, question.header.imageFile, question.header.imageUrl]);

  const inlineImageUrlError = useMemo(() => {
    const raw = question.header.imageUrl?.trim();
    if (!raw) return null;
    return isSafeHttpUrl(raw) ? null : 'Image URL must use http:// or https://';
  }, [question.header.imageUrl]);

  const hasValidImageUrl = Boolean(
    question.header.imageUrl && isSafeHttpUrl(question.header.imageUrl)
  );
  const hasActiveImage = Boolean(question.header.imageFile || hasValidImageUrl);

  const promptTouchKey = `${question.id}:prompt`;
  const hintTouchKey = `${question.id}:hint`;
  const explanationTouchKey = `${question.id}:explanation`;

  const promptIssue = touchedFields[promptTouchKey]
    ? validateMathText(question.header.text ?? '')
    : null;
  const hintIssue =
    mode === 'assignment' && touchedFields[hintTouchKey]
      ? validateMathText(question.hint ?? '')
      : null;
  const explanationIssue = touchedFields[explanationTouchKey]
    ? validateMathText(question.explanation ?? '')
    : null;

  return (
    <div className="min-h-0 space-y-4 overflow-y-auto bg-[var(--surface-1)] p-4 sm:p-5">
      {/* Row 1: Type, Points, ID */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <FormField label="Question Type" htmlFor={questionTypeFieldId}>
            <select
              id={questionTypeFieldId}
              aria-label="Question type"
              value={question.type}
              onChange={(e) =>
                onTypeChange(e.target.value as AssessmentQuestionType)
              }
              className={fieldInputClass()}
            >
              <option value="mcq">Multiple Choice (MCQ)</option>
              <option value="multi-select">Multi-Select</option>
              <option value="true-false">True / False</option>
              <option value="short-answer">Short Answer</option>
            </select>
          </FormField>
        </div>

        <FormField label="Points" htmlFor={pointsFieldId}>
          <input
            ref={pointsRef}
            id={pointsFieldId}
            type="number"
            min={0.5}
            step={0.5}
            aria-label="Question points"
            placeholder="1"
            value={question.points ?? ''}
            onChange={(e) => {
              const raw = e.target.value;
              onUpdateQuestion((prev) => ({
                ...prev,
                points: raw === '' ? undefined : Number(raw),
              }));
            }}
            className={fieldInputClass()}
          />
        </FormField>

        <div className="flex flex-col justify-end">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Question ID
          </span>
          <span className="mt-1 inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-secondary)]">
            {question.id}
          </span>
        </div>
      </div>

      {/* Header Image (above Question Header, matching quiz display order) */}
      <div>
        <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
          Question Header Image (optional)
        </span>
        {hasActiveImage ? (
          <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-2.5">
            <div>
              <QuestionHeaderImage
                imageFile={question.header.imageFile}
                imageUrl={question.header.imageUrl}
                maxHeightClass="max-h-36"
                altFallback="Question header"
                loadingText="Loading image preview..."
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 truncate text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  {question.header.imageFile
                    ? question.header.imageFile.name
                    : question.header.imageUrl}
                </span>
                {question.header.imageFile && (
                  <span className="ml-1.5 text-[11px] text-[var(--text-muted)]">
                    ({formatBytes(question.header.imageFile.sizeBytes)})
                  </span>
                )}
              </div>

              <DangerButton
                size="xs"
                onClick={() => {
                  onClearImageError();
                  onUpdateQuestion((prev) => ({
                    ...prev,
                    header: {
                      ...(prev.header.text !== undefined ? { text: prev.header.text } : {}),
                    },
                  }));
                }}
                className="shrink-0 gap-1 px-2 py-1"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Remove Image
              </DangerButton>
            </div>
          </div>
        ) : (
          <div className="dashed-box flex flex-nowrap items-center gap-2 rounded-lg bg-[var(--surface-inset)] px-2.5 py-1.5">
            <div
              role="group"
              aria-label="Question image source mode"
              className="inline-flex shrink-0 rounded border border-[var(--border-strong)] bg-[var(--surface-1)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={imageSourceMode === 'link'}
                onClick={() => {
                  onClearImageError();
                  setImageSourceMode('link');
                }}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                  imageSourceMode === 'link'
                    ? 'bg-[var(--solid-bg)] text-[var(--solid-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Link2 className="h-3 w-3" aria-hidden="true" />
                Link
              </button>
              <button
                type="button"
                aria-pressed={imageSourceMode === 'upload'}
                onClick={() => {
                  onClearImageError();
                  setImageSourceMode('upload');
                }}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                  imageSourceMode === 'upload'
                    ? 'bg-[var(--solid-bg)] text-[var(--solid-text)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Upload className="h-3 w-3" aria-hidden="true" />
                Upload
              </button>
            </div>

            {imageSourceMode === 'link' ? (
              <input
                id={imageUrlFieldId}
                type="url"
                aria-label="Or Image URL"
                placeholder="https://example.com/diagram.png"
                value={question.header.imageUrl ?? ''}
                onChange={(e) => {
                  const nextUrl = e.target.value;
                  onClearImageError();
                  onUpdateQuestion((prev) => ({
                    ...prev,
                    header: {
                      ...(prev.header.text !== undefined ? { text: prev.header.text } : {}),
                      ...(nextUrl ? { imageUrl: nextUrl } : {}),
                    },
                  }));
                }}
                className={fieldInputClass({
                  size: 'xs',
                  hasError: Boolean(inlineImageUrlError),
                  className: 'min-w-0 flex-1',
                })}
              />
            ) : (
              <div className="flex min-w-0 flex-1 justify-end">
                <FilePickerButton
                  accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif"
                  ariaLabel="Upload question image"
                  onFileSelect={(file) => onUploadImage(file)}
                  className="shrink-0 gap-1.5 px-2.5 text-[var(--text-primary)]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Choose Image
                </FilePickerButton>
              </div>
            )}
          </div>
        )}

        {(imageError || inlineImageUrlError) && (
          <p
            role="alert"
            className="mt-2 rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2.5 py-1 text-xs text-[var(--status-danger-text)]"
          >
            {imageError ?? inlineImageUrlError}
          </p>
        )}

        {question.header.imageUrl &&
          hasValidImageUrl &&
          /^http:\/\//i.test(question.header.imageUrl.trim()) && (
            <p
              role="status"
              className="mt-2 rounded-md border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2.5 py-1 text-xs text-[var(--status-warning-text)]"
            >
              This image uses insecure http:// and may be blocked by browsers on HTTPS pages. Prefer https:// when possible.
            </p>
          )}
      </div>

      {/* Question Header */}
      <div>
        <FormField label="Question Header (LaTeX supported)" htmlFor={promptFieldId}>
          <textarea
            ref={promptRef}
            id={promptFieldId}
            rows={3}
            value={question.header.text ?? ''}
            onChange={(e) => {
              const text = e.target.value;
              onClearFieldTouched(promptTouchKey);
              onUpdateQuestion((prev) => ({
                ...prev,
                header: { ...prev.header, text },
              }));
            }}
            onBlur={() => onMarkFieldTouched(promptTouchKey)}
            placeholder="Enter question header (e.g. Solve $x^2 - 4 = 0$)"
            className={fieldInputClass({ hasError: Boolean(promptIssue) })}
          />
        </FormField>
        <MathFieldFeedback
          value={question.header.text ?? ''}
          issue={promptIssue}
          previewLabel="Header Preview"
        />
      </div>

      {/* Answer Editor */}
      <QuestionAnswerOptionsEditor
        question={question}
        touchedFields={touchedFields}
        onMarkFieldTouched={onMarkFieldTouched}
        onClearFieldTouched={onClearFieldTouched}
        registerOptionInputRef={(optIdx, el) => {
          optionInputRefs.current[optIdx] = el;
        }}
        registerAcceptedAnswerInputRef={(ansIdx, el) => {
          acceptedAnswerRefs.current[ansIdx] = el;
        }}
        onUpdateQuestion={onUpdateQuestion}
      />

      {/* Hint (Assignment only) & Explanation */}
      <div className={mode === 'assignment' ? 'grid grid-cols-1 gap-3 lg:grid-cols-2' : ''}>
        {mode === 'assignment' && (
          <div>
            <FormField label="Hint (optional)" htmlFor={hintFieldId}>
              <input
                ref={hintRef}
                id={hintFieldId}
                type="text"
                aria-label="Hint"
                value={question.hint ?? ''}
                placeholder="Optional hint shown on request in Assignment mode"
                onChange={(e) => {
                  const val = e.target.value;
                  onClearFieldTouched(hintTouchKey);
                  onUpdateQuestion((prev) => ({
                    ...prev,
                    hint: val,
                  }));
                }}
                onBlur={() => onMarkFieldTouched(hintTouchKey)}
                className={fieldInputClass({ hasError: Boolean(hintIssue) })}
              />
            </FormField>
            <MathFieldFeedback value={question.hint ?? ''} issue={hintIssue} />
          </div>
        )}

        <div>
          <FormField label="Explanation (optional)" htmlFor={explanationFieldId}>
            <textarea
              ref={explanationRef}
              id={explanationFieldId}
              rows={2}
              aria-label="Explanation"
              value={question.explanation ?? ''}
              placeholder={
                mode === 'exam'
                  ? 'Shown in results after submitting the exam'
                  : 'Shown after checking or submitting'
              }
              onChange={(e) => {
                const val = e.target.value;
                onClearFieldTouched(explanationTouchKey);
                onUpdateQuestion((prev) => ({
                  ...prev,
                  explanation: val,
                }));
              }}
              onBlur={() => onMarkFieldTouched(explanationTouchKey)}
              className={fieldInputClass({ hasError: Boolean(explanationIssue) })}
            />
          </FormField>
          <MathFieldFeedback
            value={question.explanation ?? ''}
            issue={explanationIssue}
          />
        </div>
      </div>
    </div>
  );
}
