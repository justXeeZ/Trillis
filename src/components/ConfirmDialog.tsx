import { AlertTriangle, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CompactDialog } from '@/components/ui/CompactDialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'danger' | 'external';
  targetUrl?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function extractHostname(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl).hostname;
  } catch {
    return '';
  }
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  variant = 'danger',
  targetUrl,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const isExternal = variant === 'external';
  const effectiveConfirmLabel = confirmLabel ?? (isExternal ? 'Open in new tab' : 'Delete');
  const targetHostname = extractHostname(targetUrl);

  return (
    <CompactDialog
      open={open}
      onClose={onCancel}
      ariaLabel={title}
      maxWidthClass="max-w-md"
      icon={
        isExternal ? (
          <ExternalLink className="h-5 w-5" />
        ) : (
          <AlertTriangle className="h-5 w-5" />
        )
      }
      tone={isExternal ? 'warning' : 'danger'}
      title={title}
      closeLabel={isExternal ? 'Close' : 'Cancel'}
      footer={
        <>
          <Button variant="secondary" size="md" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant={isExternal ? 'primary' : 'danger-solid'}
            size="md"
            onClick={onConfirm}
          >
            {effectiveConfirmLabel}
            {isExternal && <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-[var(--text-secondary)]">
          {description}
        </p>

        {targetUrl && (
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 text-xs">
            {targetHostname && (
              <div className="font-semibold text-[var(--text-primary)]">{targetHostname}</div>
            )}
            <div className="mt-0.5 break-all font-mono text-[var(--text-secondary)]">
              {targetUrl}
            </div>
          </div>
        )}
      </div>
    </CompactDialog>
  );
}
