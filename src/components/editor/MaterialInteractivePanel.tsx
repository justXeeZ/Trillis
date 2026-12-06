import { AlertCircle, AlertTriangle, Download, Pencil, Upload, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FilePickerButton } from '@/components/ui/FilePickerButton';
import type { RowFeedback } from '@/hooks/useMaterialsEditorState';
import type { LessonResource } from '@/types/course';

interface MaterialInteractivePanelProps {
  res: LessonResource;
  feedback: RowFeedback;
  onOpenBuilder: () => void;
  onImportFileChange: (file: File | undefined) => void;
  onExportAssessment: () => void;
}

export function MaterialInteractivePanel({
  res,
  feedback,
  onOpenBuilder,
  onImportFileChange,
  onExportAssessment,
}: MaterialInteractivePanelProps) {
  return (
    <div className="space-y-2">
      {res.assessment ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-[var(--solid-bg)] px-2 py-0.5 font-medium text-[var(--solid-text)]">
              {res.assessment.mode === 'exam' ? 'Exam' : 'Assignment'} ·{' '}
              {res.assessment.questions.length}{' '}
              {res.assessment.questions.length === 1 ? 'question' : 'questions'}
            </span>
            {res.assessment.timeLimitMinutes && (
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-1)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                {res.assessment.timeLimitMinutes} min
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="secondary" size="xs" onClick={onOpenBuilder} className="gap-1 rounded text-[11px]">
              <Pencil className="h-3 w-3" aria-hidden="true" />
              Edit
            </Button>
            <FilePickerButton
              accept=".json,.assessment.json,application/json"
              ariaLabel="Import assessment JSON file"
              onFileSelect={onImportFileChange}
              className="gap-1 rounded text-[11px]"
            >
              <Upload className="h-3 w-3" aria-hidden="true" />
              Import
            </FilePickerButton>
            <Button variant="secondary" size="xs" onClick={onExportAssessment} className="gap-1 rounded text-[11px]">
              <Download className="h-3 w-3" aria-hidden="true" />
              Export
            </Button>
          </div>
        </div>
      ) : (
        <div className="dashed-box flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--surface-inset)] px-3 py-2.5 text-xs">
          <span className="text-[var(--text-secondary)]">
            No interactive exam or assignment configured yet.
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="solid"
              size="xs"
              onClick={onOpenBuilder}
              className="gap-1 rounded px-2.5 text-[11px] font-semibold"
            >
              <Wrench className="h-3 w-3" aria-hidden="true" />
              Build
            </Button>
            <FilePickerButton
              accept=".json,.assessment.json,application/json"
              ariaLabel="Import assessment JSON file"
              onFileSelect={onImportFileChange}
              className="gap-1 rounded px-2.5 text-[11px]"
            >
              <Upload className="h-3 w-3" aria-hidden="true" />
              Import
            </FilePickerButton>
          </div>
        </div>
      )}

      {feedback.error && (
        <div
          role="alert"
          className="flex items-start gap-1.5 rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2.5 py-1.5 text-xs text-[var(--status-danger-text)]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{feedback.error}</span>
        </div>
      )}

      {feedback.warning && (
        <div
          role="status"
          className="flex items-start gap-1.5 rounded border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2.5 py-1.5 text-xs text-[var(--status-warning-text)]"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{feedback.warning}</span>
        </div>
      )}
    </div>
  );
}
