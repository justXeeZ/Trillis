import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';

export type AlertBannerTone = 'danger' | 'warning' | 'success' | 'info';

const TONE_CLASSES: Record<AlertBannerTone, string> = {
  danger:
    'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]',
  warning:
    'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]',
  success:
    'border-[var(--status-done-border)] bg-[var(--status-done-bg)] text-[var(--status-done-text)]',
  info: 'border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info-text)]',
};

const DEFAULT_ICONS: Record<AlertBannerTone, ReactNode> = {
  danger: <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  success: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  info: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
};

export interface AlertBannerProps {
  tone?: AlertBannerTone;
  role?: 'alert' | 'status';
  icon?: ReactNode;
  children: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
  contentClassName?: string;
}

export function AlertBanner({
  tone = 'danger',
  role,
  icon,
  children,
  onDismiss,
  dismissLabel = 'Dismiss notice',
  className = '',
  contentClassName = '',
}: AlertBannerProps) {
  const resolvedRole = role ?? (tone === 'danger' ? 'alert' : 'status');

  return (
    <div
      role={resolvedRole}
      className={`border-b px-4 py-2 text-xs ${TONE_CLASSES[tone]} ${className}`.trim()}
    >
      <div className={`flex items-center justify-between gap-2 ${contentClassName}`.trim()}>
        <div className="flex min-w-0 items-center gap-1.5 font-medium">
          {icon ?? DEFAULT_ICONS[tone]}
          <span className="min-w-0">{children}</span>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={dismissLabel}
            className={`${TOUCH_TARGET_44_CLASS} shrink-0 rounded p-0.5 transition-colors hover:bg-[var(--surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
