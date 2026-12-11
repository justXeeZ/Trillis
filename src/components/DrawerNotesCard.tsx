import { useEffect, useId, useRef } from 'react';
import { AlertCircle, Check, Pencil, Undo2 } from 'lucide-react';
import { RichMathText } from '@/components/RichMathText';
import { ghostIconButtonClass } from '@/components/ui/buttonStyles';
import { fieldInputClass } from '@/components/ui/formFieldStyles';
import type { MathValidationIssue } from '@/lib/mathRender';

interface DrawerNotesCardProps {
  heading: string;
  notes?: string;
  emptyText: string;
  borderLeftClass: string;
  isEditing: boolean;
  draft: string;
  mathError: MathValidationIssue | null;
  canEdit: boolean;
  onStartEdit: () => void;
  onChangeDraft: (next: string) => void;
  onSave: () => void;
  onRequestRevert: () => void;
}

/**
 * Study notes container for CourseItemDrawer supporting inline editing,
 * KaTeX math rendering, and LaTeX validation feedback below the card.
 */
export function DrawerNotesCard({
  heading,
  notes,
  emptyText,
  borderLeftClass,
  isEditing,
  draft,
  mathError,
  canEdit,
  onStartEdit,
  onChangeDraft,
  onSave,
  onRequestRevert,
}: DrawerNotesCardProps) {
  const errorId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isEditing) return;
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
  }, [isEditing]);

  const hasSavedNotes = Boolean(notes && notes.trim().length > 0);

  return (
    <div>
      <div
        className={`group rounded-lg border border-[var(--border-subtle)] border-l-4 ${borderLeftClass} bg-[var(--surface-2)] p-4`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
            {heading}
          </h3>
          {canEdit &&
            (isEditing ? (
              <div className="flex shrink-0 items-center gap-0.5 max-sm:gap-2">
                <button
                  type="button"
                  onClick={onRequestRevert}
                  aria-label="Discard note edits"
                  title="Discard edits"
                  className={ghostIconButtonClass({ tone: 'danger' })}
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onSave}
                  aria-label="Save notes"
                  title="Save notes"
                  className={ghostIconButtonClass({ tone: 'done' })}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onStartEdit}
                aria-label={`Edit ${heading.toLowerCase()}`}
                title="Edit notes"
                className={ghostIconButtonClass()}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
        </div>

        {isEditing ? (
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => onChangeDraft(e.target.value)}
            rows={6}
            placeholder="Write study notes... (supports $LaTeX$)"
            aria-label={heading}
            aria-invalid={Boolean(mathError)}
            aria-describedby={mathError ? errorId : undefined}
            className={fieldInputClass({
              hasError: Boolean(mathError),
              size: 'sm',
              className: 'min-h-[140px] resize-y leading-relaxed',
            })}
          />
        ) : hasSavedNotes && notes ? (
          <RichMathText
            text={notes}
            as="div"
            className="whitespace-pre-line break-words text-sm leading-relaxed text-[var(--text-primary)]"
          />
        ) : (
          <p className="text-sm text-[var(--text-muted)]">{emptyText}</p>
        )}
      </div>

      {isEditing && mathError && (
        <div
          id={errorId}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs text-[var(--status-danger-text)]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="font-medium">{mathError.message}</p>
            {mathError.offendingText && (
              <p className="break-words font-mono text-[11px] text-[var(--text-primary)]">
                <span className="underline decoration-[var(--status-danger-text)] decoration-wavy underline-offset-4">
                  {mathError.offendingText}
                </span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
