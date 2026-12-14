import { useEffect, useRef } from 'react';
import { Download, Upload } from 'lucide-react';
import { MathFieldFeedback } from '@/components/assessment/MathFieldFeedback';
import { Button } from '@/components/ui/Button';
import { FilePickerButton } from '@/components/ui/FilePickerButton';
import { FormField } from '@/components/ui/FormField';
import { fieldInputClass } from '@/components/ui/formFieldStyles';
import type { BuilderJumpTarget } from '@/lib/assessmentBuilderUtils';
import { validateMathText } from '@/lib/mathRender';
import type { AssessmentData } from '@/types/course';

export interface AssessmentSettingsBarProps {
  modeFieldId: string;
  timeLimitFieldId: string;
  passingScoreFieldId: string;
  instructionsFieldId: string;
  draft: AssessmentData;
  importError: string | null;
  instructionsTouched: boolean;
  pendingJumpTarget: BuilderJumpTarget | null;
  onConsumeJumpTarget: () => void;
  onInstructionsTouchedChange: (touched: boolean) => void;
  onImportFileChange: (file: File | undefined) => void;
  onExportJson: () => void;
  onModeChange: (mode: 'exam' | 'assignment') => void;
  onTimeLimitChange: (minutes: number | undefined) => void;
  onPassingScoreChange: (percent: number | undefined) => void;
  onShuffleChange: (shuffle: boolean) => void;
  onInstructionsChange: (instructions: string) => void;
}

export function AssessmentSettingsBar({
  modeFieldId,
  timeLimitFieldId,
  passingScoreFieldId,
  instructionsFieldId,
  draft,
  importError,
  instructionsTouched,
  pendingJumpTarget,
  onConsumeJumpTarget,
  onInstructionsTouchedChange,
  onImportFileChange,
  onExportJson,
  onModeChange,
  onTimeLimitChange,
  onPassingScoreChange,
  onShuffleChange,
  onInstructionsChange,
}: AssessmentSettingsBarProps) {
  const instructionsRef = useRef<HTMLTextAreaElement | null>(null);
  const timeLimitRef = useRef<HTMLInputElement | null>(null);
  const passingScoreRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!pendingJumpTarget || pendingJumpTarget.tab !== 'settings') return;
    let el: HTMLElement | null = null;
    if (pendingJumpTarget.field === 'instructions') {
      onInstructionsTouchedChange(true);
      el = instructionsRef.current;
    } else if (pendingJumpTarget.field === 'timeLimit') {
      el = timeLimitRef.current;
    } else if (pendingJumpTarget.field === 'passingScore') {
      el = passingScoreRef.current;
    }
    if (el) {
      el.scrollIntoView?.({ block: 'center' });
      el.focus();
    }
    onConsumeJumpTarget();
  }, [pendingJumpTarget, onConsumeJumpTarget, onInstructionsTouchedChange]);

  const instructionsIssue = instructionsTouched
    ? validateMathText(draft.instructions ?? '')
    : null;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--surface-1)] p-4 sm:p-6">
      <div className="mx-auto max-w-3xl space-y-5">
        <section className="space-y-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Assessment Details
          </h3>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(5.75rem,auto)] gap-3 sm:grid-cols-[minmax(10rem,12rem)_13.5rem_8rem]">
            <div className="col-span-2 sm:col-span-1">
              <FormField label="Mode" htmlFor={modeFieldId}>
                <select
                  id={modeFieldId}
                  aria-label="Assessment mode"
                  value={draft.mode}
                  onChange={(e) =>
                    onModeChange(e.target.value as 'exam' | 'assignment')
                  }
                  className={fieldInputClass()}
                >
                  <option value="exam">Exam</option>
                  <option value="assignment">Assignment</option>
                </select>
              </FormField>
            </div>

            <div className="min-w-0">
              <FormField label="Time Limit (min)" htmlFor={timeLimitFieldId}>
                <input
                  ref={timeLimitRef}
                  id={timeLimitFieldId}
                  type="number"
                  min={1}
                  step={1}
                  aria-label="Time limit (minutes)"
                  placeholder="Leave blank for untimed"
                  value={draft.timeLimitMinutes ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value;
                    onTimeLimitChange(raw === '' ? undefined : Number(raw));
                  }}
                  className={fieldInputClass()}
                />
              </FormField>
            </div>

            <div className="min-w-0">
              <FormField
                label="Passing Score"
                labelClassName="whitespace-nowrap"
                htmlFor={passingScoreFieldId}
              >
                <input
                  ref={passingScoreRef}
                  id={passingScoreFieldId}
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  aria-label="Passing score (%)"
                  placeholder="70%"
                  value={draft.passingScorePercent ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value;
                    onPassingScoreChange(raw === '' ? undefined : Number(raw));
                  }}
                  className={fieldInputClass()}
                />
              </FormField>
            </div>
          </div>

          <div>
            <FormField
              label="Instructions (LaTeX supported)"
              htmlFor={instructionsFieldId}
            >
              <textarea
                ref={instructionsRef}
                id={instructionsFieldId}
                rows={3}
                aria-label="Instructions"
                value={draft.instructions ?? ''}
                onChange={(e) => {
                  onInstructionsTouchedChange(false);
                  onInstructionsChange(e.target.value);
                }}
                onBlur={() => onInstructionsTouchedChange(true)}
                placeholder="Optional instructions shown before starting (supports $LaTeX$)"
                className={fieldInputClass({ hasError: Boolean(instructionsIssue) })}
              />
            </FormField>

            <MathFieldFeedback
              value={draft.instructions ?? ''}
              issue={instructionsIssue}
              previewLabel="Instructions Preview"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <input
              type="checkbox"
              aria-label="Shuffle questions"
              checked={Boolean(draft.shuffleQuestions)}
              onChange={(e) => onShuffleChange(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--cta-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
            />
            Shuffle Questions
          </label>
        </section>

        <section className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Import &amp; Export JSON
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Load or download portable <code className="font-mono">.assessment.json</code> files.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilePickerButton
                accept=".json,.assessment.json,application/json"
                ariaLabel="Import assessment JSON file"
                size="sm"
                onFileSelect={onImportFileChange}
                className="px-2.5"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Import
              </FilePickerButton>
              <Button
                variant="secondary"
                size="sm"
                onClick={onExportJson}
                className="px-2.5"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export
              </Button>
            </div>
          </div>

          {importError && (
            <p
              role="alert"
              className="rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2.5 py-1.5 text-xs text-[var(--status-danger-text)]"
            >
              {importError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
