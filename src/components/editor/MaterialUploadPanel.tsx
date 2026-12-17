import { useState, type DragEvent } from 'react';
import { AlertCircle, AlertTriangle, FileUp, Sparkles, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FilePickerButton } from '@/components/ui/FilePickerButton';
import type { RowFeedback } from '@/hooks/useMaterialsEditorState';
import { EXPECTED_EXTENSIONS_BY_KIND, formatBytes } from '@/lib/materialValidation';
import { RESOURCE_BADGE_STYLES } from '@/lib/theme';
import type { LessonResource, ResourceKind } from '@/types/course';

const MAX_INLINE_EXPECTED_EXTENSIONS = 3;

interface MaterialUploadDropzoneProps {
  res: LessonResource;
  kind: ResourceKind;
  expectedHint: string;
  isDragging: boolean;
  onDragStartOver: () => void;
  onDragLeave: () => void;
  onDrop: (e: DragEvent<HTMLDivElement>) => void;
  onFileInputChange: (file: File) => void;
  onRemoveFile: () => void;
}

export function MaterialUploadDropzone({
  res,
  kind,
  expectedHint,
  isDragging,
  onDragStartOver,
  onDragLeave,
  onDrop,
  onFileInputChange,
  onRemoveFile,
}: MaterialUploadDropzoneProps) {
  const [expandedKind, setExpandedKind] = useState<ResourceKind | null>(null);
  const allExtensions = EXPECTED_EXTENSIONS_BY_KIND[kind];
  const previewExtensions = allExtensions.slice(0, MAX_INLINE_EXPECTED_EXTENSIONS);
  const remainingCount = Math.max(0, allExtensions.length - previewExtensions.length);
  const showAllExpected = expandedKind === kind;

  if (res.file) {
    return (
      <div className="flex min-w-0 flex-1 basis-full flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1 text-xs sm:order-5 sm:w-full sm:py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <FileUp className="h-3.5 w-3.5 shrink-0 text-[var(--border-focus)]" />
          <span className="truncate font-medium text-[var(--text-primary)]">{res.file.name}</span>
          <span className="shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
            {formatBytes(res.file.sizeBytes)}
          </span>
        </div>
        <Button variant="secondary" size="xs" onClick={onRemoveFile} className="rounded py-0.5 text-[11px]">
          Remove file
        </Button>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        onDragStartOver();
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        onDragStartOver();
      }}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`dashed-box flex min-w-0 flex-1 basis-full flex-col items-center justify-center gap-1.5 rounded-md px-3 py-2.5 text-center transition-colors sm:order-5 sm:w-full sm:py-3 ${
        isDragging
          ? 'border-[var(--border-focus)] bg-[var(--surface-hover)]'
          : 'bg-[var(--surface-inset)]'
      }`}
    >
      <Upload className="hidden h-4 w-4 text-[var(--text-muted)] sm:block" />
      <p className="hidden text-xs text-[var(--text-secondary)] sm:block">
        Drag &amp; drop a file here, or choose from your computer
      </p>
      <FilePickerButton
        ariaLabel="Upload material file"
        onFileSelect={(file) => {
          if (file) onFileInputChange(file);
        }}
        className="gap-1 rounded px-2.5 text-[var(--text-primary)]"
      >
        <Upload className="h-3 w-3 sm:hidden" />
        <span>Choose File</span>
      </FilePickerButton>
      <div className="flex max-w-full flex-col items-center gap-1">
        <div className="flex max-w-full flex-nowrap items-center justify-center gap-1 text-[11px] text-[var(--text-muted)]">
          <span className="min-w-0 truncate whitespace-nowrap">
            <span className="hidden sm:inline">
              Expected for <strong className="font-medium text-[var(--text-secondary)]">{kind}</strong>:{' '}
            </span>
            <span className="sm:hidden">Expected: </span>
            <code className="font-mono">{previewExtensions.join(', ')}</code>
          </span>
          {remainingCount > 0 && (
            <button
              type="button"
              onClick={() => setExpandedKind(showAllExpected ? null : kind)}
              aria-expanded={showAllExpected}
              aria-label={
                showAllExpected
                  ? `Hide all expected ${kind} file extensions`
                  : `Show ${remainingCount} more expected ${kind} file extensions`
              }
              title={expectedHint}
              className="shrink-0 whitespace-nowrap rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
            >
              {showAllExpected ? 'Hide' : `+${remainingCount} more`}
            </button>
          )}
        </div>

        {showAllExpected && (
          <p className="max-w-full rounded border border-[var(--border-subtle)] bg-[var(--surface-1)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
            <span className="font-medium">All expected ({kind}):</span>{' '}
            <code className="font-mono break-words">{expectedHint}</code>
          </p>
        )}
      </div>
    </div>
  );
}

interface MaterialUploadPanelProps {
  res: LessonResource;
  expectedHint?: string;
  feedback: RowFeedback;
  onUseSuggestedKind: (nextKind: ResourceKind) => void;
}

export function MaterialUploadPanel({
  res,
  feedback,
  onUseSuggestedKind,
}: MaterialUploadPanelProps) {
  const suggestedKind = feedback.suggestedKind;
  if (!feedback.autoSuggested && !feedback.error && !feedback.warning) {
    return null;
  }

  return (
    <div className="space-y-2">
      {feedback.autoSuggested && suggestedKind && (
        <div className="flex flex-wrap items-center justify-end gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1 rounded border border-[var(--status-info-border)]/40 bg-[var(--status-info-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--status-info-text)]">
            <Sparkles className="h-3 w-3" />
            Auto-suggested kind: {RESOURCE_BADGE_STYLES[suggestedKind].label}
          </span>
        </div>
      )}

      {feedback.error && (
        <div
          role="alert"
          className="flex items-start gap-1.5 rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2.5 py-1.5 text-xs text-[var(--status-danger-text)]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{feedback.error}</span>
        </div>
      )}

      {feedback.warning && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2.5 py-1.5 text-xs text-[var(--status-warning-text)]"
        >
          <span className="flex items-start gap-1.5">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{feedback.warning}</span>
          </span>

          {suggestedKind && suggestedKind !== res.kind && (
            <Button
              variant="secondary"
              size="xs"
              onClick={() => onUseSuggestedKind(suggestedKind)}
              className="shrink-0 rounded border-[var(--status-warning-border)] py-0.5 text-[11px] text-[var(--status-warning-text)]"
            >
              Use {suggestedKind}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
