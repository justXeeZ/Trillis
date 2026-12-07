import { Download, File as FileIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatBytes } from '@/lib/materialValidation';
import { describeFallbackFormat } from '@/lib/viewerFileClassifier';

export interface UnsupportedFileCardProps {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  message?: string;
  onDownload: () => void;
}

export function UnsupportedFileCard({
  fileName,
  mimeType,
  sizeBytes,
  message,
  onDownload,
}: UnsupportedFileCardProps) {
  const formatInfo = describeFallbackFormat(fileName, mimeType);
  const displayMessage = message ?? formatInfo.description;

  return (
    <div
      className="flex min-h-[260px] flex-1 flex-col items-center justify-center bg-[var(--surface-1)] px-6 py-8 text-center"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 42%, var(--accent-purple-soft-bg), transparent 65%)',
      }}
    >
      <div className="mx-auto max-w-md">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-purple-soft-bg)] text-[var(--accent-purple-text)]">
          <FileIcon className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {formatInfo.label}
        </p>
        <p className="mt-1 break-all text-sm font-semibold text-[var(--text-primary)]">{fileName}</p>
        <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
          {mimeType} · {formatBytes(sizeBytes)}
        </p>
        <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          {displayMessage}
        </p>
        <Button
          variant="primary"
          size="sm"
          onClick={onDownload}
          className="mt-4 gap-1.5 px-4 py-2 font-semibold"
        >
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Download
        </Button>
      </div>
    </div>
  );
}
