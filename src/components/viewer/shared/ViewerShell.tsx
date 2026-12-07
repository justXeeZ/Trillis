import { useCallback, useId, useRef, useState, type ReactNode } from 'react';
import { Download, ExternalLink, Maximize2, Minimize2, X } from 'lucide-react';
import { ModalShell } from '@/components/ModalShell';
import { ResourceBadge } from '@/components/ResourceBadge';
import { Button } from '@/components/ui/Button';
import { TOUCH_TARGET_44_CLASS, buttonClass } from '@/components/ui/buttonStyles';
import type { EscapeHandler, RegisterEscapeHandler } from '@/components/viewer/viewerTypes';
import type { ResourceKind } from '@/types/course';

export interface ViewerShellProps {
  open: boolean;
  title: string;
  kind: ResourceKind;
  metadataLine: string;
  onClose: () => void;
  onDownload?: () => void;
  externalUrl?: string | null;
  flushViewport?: boolean;
  compact?: boolean;
  children: (helpers: {
    registerEscapeHandler: RegisterEscapeHandler;
    isExpanded: boolean;
  }) => ReactNode;
}

export function ViewerShell({
  open,
  title,
  kind,
  metadataLine,
  onClose,
  onDownload,
  externalUrl,
  flushViewport = false,
  compact = false,
  children,
}: ViewerShellProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [escapeHandlers] = useState<EscapeHandler[]>(() => []);
  const [isExpanded, setIsExpanded] = useState(false);

  const registerEscapeHandler = useCallback<RegisterEscapeHandler>(
    (handler) => {
      escapeHandlers.push(handler);
      return () => {
        const idx = escapeHandlers.lastIndexOf(handler);
        if (idx !== -1) {
          escapeHandlers.splice(idx, 1);
        }
      };
    },
    [escapeHandlers]
  );

  const handleEscape = useCallback(() => {
    for (let i = escapeHandlers.length - 1; i >= 0; i -= 1) {
      if (escapeHandlers[i]()) {
        return;
      }
    }
    if (document.fullscreenElement) {
      Promise.resolve(document.exitFullscreen?.()).catch(() => {});
      return;
    }
    if (isExpanded) {
      setIsExpanded(false);
      return;
    }
    onClose();
  }, [escapeHandlers, isExpanded, onClose]);

  const handleClose = useCallback(() => {
    setIsExpanded(false);
    onClose();
  }, [onClose]);

  if (!open) return null;

  return (
    <ModalShell
      open={open}
      onClose={handleClose}
      onEscape={handleEscape}
      containerRef={dialogRef}
      ariaLabelledBy={titleId}
      maxWidthClass={isExpanded ? 'max-w-none' : 'max-w-5xl'}
      backdropClassName={isExpanded ? '!p-0' : 'max-sm:p-2'}
      panelClassName={
        isExpanded
          ? 'fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden !rounded-none !border-0 shadow-none'
          : compact
            ? 'flex h-auto max-h-[85dvh] flex-col overflow-hidden !rounded-xl'
            : 'flex h-[92dvh] sm:h-[min(92dvh,820px)] flex-col overflow-hidden !rounded-xl'
      }
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2.5 sm:px-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <ResourceBadge kind={kind} />
            <h2 id={titleId} className="truncate text-sm font-bold text-[var(--text-primary)] sm:text-base">
              {title}
            </h2>
          </div>
          <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{metadataLine}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 max-sm:gap-2.5">
          {onDownload && (
            <Button
              variant="secondary"
              size="sm"
              touchTarget44
              aria-label="Download"
              onClick={onDownload}
              className="gap-1 px-2.5"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Download</span>
            </Button>
          )}

          {!onDownload && externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in new tab"
              className={buttonClass({
                variant: 'secondary',
                size: 'sm',
                touchTarget44: true,
                className: 'gap-1 px-2.5',
              })}
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Open in new tab</span>
            </a>
          )}

          <Button
            variant="secondary"
            size="xs"
            touchTarget44
            aria-label={isExpanded ? 'Restore viewer size' : 'Expand viewer'}
            onClick={() => setIsExpanded((prev) => !prev)}
            className="!p-1.5"
          >
            {isExpanded ? (
              <Minimize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </Button>

          <button
            type="button"
            aria-label="Close viewer"
            onClick={handleClose}
            className={`${TOUCH_TARGET_44_CLASS} rounded-md p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] focus-visible:ring-offset-2`}
          >
            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className={
          flushViewport
            ? 'flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain'
            : 'flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain p-3 sm:p-4'
        }
      >
        {children({ registerEscapeHandler, isExpanded })}
      </div>
    </ModalShell>
  );
}
