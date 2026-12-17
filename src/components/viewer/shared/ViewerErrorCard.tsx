import { AlertCircle, Download, ExternalLink, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { buttonClass } from '@/components/ui/buttonStyles';

export interface ViewerErrorCardProps {
  title?: string;
  message: string;
  onDownload?: () => void;
  onRetry?: () => void;
  externalUrl?: string;
  onClose?: () => void;
}

export function ViewerErrorCard({
  title,
  message,
  onDownload,
  onRetry,
  externalUrl,
  onClose,
}: ViewerErrorCardProps) {
  return (
    <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center p-6">
      <div
        role="alert"
        className="w-full max-w-md rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-5 text-center text-sm text-[var(--status-danger-text)]"
      >
        <AlertCircle className="mx-auto mb-2 h-6 w-6 shrink-0" aria-hidden="true" />
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? 'mt-1 text-xs' : 'font-medium'}>{message}</p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry} className="gap-1.5 font-semibold">
              <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Retry
            </Button>
          )}
          {onDownload && (
            <Button variant="primary" size="sm" onClick={onDownload} className="gap-1.5 font-semibold">
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Download
            </Button>
          )}
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({
                variant: 'primary',
                size: 'sm',
                className: 'gap-1.5 font-semibold',
              })}
            >
              Open in new tab
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
          {onClose && (
            <Button variant="solid" size="sm" onClick={onClose} className="font-semibold">
              Close
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
