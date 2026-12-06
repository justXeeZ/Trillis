import { AlertCircle } from 'lucide-react';
import { RichMathText } from '@/components/RichMathText';
import { hasMathDelimiters, type MathValidationIssue } from '@/lib/mathRender';

export interface MathFieldFeedbackProps {
  value: string;
  issue: MathValidationIssue | null;
  previewLabel?: string;
  compact?: boolean;
}

export function MathFieldFeedback({
  value,
  issue,
  previewLabel,
  compact = false,
}: MathFieldFeedbackProps) {
  if (issue) {
    return (
      <div
        role="alert"
        className={`mt-1.5 flex items-start gap-1.5 rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-xs text-[var(--status-danger-text)] ${
          compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
        }`}
      >
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          <p className="font-medium">{issue.message}</p>
          {issue.offendingText && (
            <p className="break-words font-mono text-[11px] text-[var(--text-primary)]">
              <span className="underline decoration-[var(--status-danger-text)] decoration-wavy underline-offset-4">
                {issue.offendingText}
              </span>
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!value.trim() || !hasMathDelimiters(value)) {
    return null;
  }

  return (
    <div
      className={`mt-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] ${
        compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-xs'
      }`}
    >
      {previewLabel && (
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {previewLabel}
        </div>
      )}
      <RichMathText text={value} as="div" />
    </div>
  );
}
