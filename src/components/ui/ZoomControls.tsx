import type { ReactNode } from 'react';
import { Maximize2, MoveHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import {
  TOUCH_TARGET_44_CLASS,
  TOUCH_TARGET_COMPACT_CLASS,
} from '@/components/ui/buttonStyles';

export type ZoomControlsVariant = 'toolbar' | 'pill' | 'canvas';

export interface ZoomControlsProps {
  zoomLabel: string;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onResetZoom?: () => void;
  isResetActive?: boolean;
  resetAriaLabel?: string;
  resetTitle?: string;
  canZoomOut?: boolean;
  canZoomIn?: boolean;
  onFitWidth?: () => void;
  isFitWidth?: boolean;
  fitWidthLabel?: string;
  fitWidthCompactLabel?: string;
  fitWidthAriaLabel?: string;
  fitWidthTitle?: string;
  onFitPage?: () => void;
  isFitPage?: boolean;
  fitPageLabel?: string;
  fitPageCompactLabel?: string;
  fitPageAriaLabel?: string;
  fitPageTitle?: string;
  singleFitToggle?: boolean;
  variant?: ZoomControlsVariant;
  readoutTestId?: string;
  splitFitGroup?: boolean;
  trailing?: ReactNode;
}

function zoomButtonClass({
  variant,
  active = false,
  iconOnly = false,
  extra = '',
}: {
  variant: ZoomControlsVariant;
  active?: boolean;
  iconOnly?: boolean;
  extra?: string;
}): string {
  const hasCustomPx = /\bpx-/.test(extra);
  const touchTargetClass =
    variant === 'canvas' ? TOUCH_TARGET_44_CLASS : TOUCH_TARGET_COMPACT_CLASS;
  const sizeClass = iconOnly
    ? variant === 'canvas'
      ? 'h-7 w-7 shrink-0 justify-center'
      : 'h-7 w-6 shrink-0 justify-center sm:w-7'
    : `h-7 shrink-0 justify-center gap-1 ${
        hasCustomPx ? '' : variant === 'canvas' ? 'px-2' : 'px-1.5 sm:px-2'
      }`.trim();

  const stateClass = active
    ? 'border border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft-bg)] text-[var(--accent-purple-text)]'
    : variant === 'pill'
      ? 'border border-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
      : variant === 'canvas'
        ? 'border border-[var(--border-strong)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
        : 'border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]';

  return `${touchTargetClass} inline-flex items-center rounded-md text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${sizeClass} ${stateClass} ${extra}`.trim();
}

export function ZoomControls({
  zoomLabel,
  onZoomOut,
  onZoomIn,
  onResetZoom,
  isResetActive = false,
  resetAriaLabel = 'Reset zoom to 100%',
  resetTitle = 'Reset to 100%',
  canZoomOut = true,
  canZoomIn = true,
  onFitWidth,
  isFitWidth = false,
  fitWidthLabel = 'Fit Width',
  fitWidthCompactLabel,
  fitWidthAriaLabel,
  fitWidthTitle,
  onFitPage,
  isFitPage = false,
  fitPageLabel = 'Fit Page',
  fitPageCompactLabel,
  fitPageAriaLabel,
  fitPageTitle,
  singleFitToggle = false,
  variant = 'toolbar',
  readoutTestId,
  splitFitGroup = false,
  trailing,
}: ZoomControlsProps) {
  const canCycleFit = singleFitToggle && Boolean(onFitWidth && onFitPage);
  const hasDualFit = Boolean(onFitWidth && onFitPage);

  const fitButtons = canCycleFit ? (
    (() => {
      const isActive = isFitWidth || isFitPage;
      const nextAriaLabel = isFitPage
        ? `${fitPageLabel} (click for ${fitWidthLabel})`
        : isFitWidth
          ? `${fitWidthLabel} (click for ${fitPageLabel})`
          : (fitPageAriaLabel ?? fitPageLabel);
      const handleCycleFit = () => {
        if (isFitPage) {
          onFitWidth?.();
        } else {
          onFitPage?.();
        }
      };

      return (
        <button
          type="button"
          aria-pressed={isActive}
          aria-label={nextAriaLabel}
          title={nextAriaLabel}
          onClick={handleCycleFit}
          className={zoomButtonClass({ variant, active: isActive })}
        >
          {isFitWidth ? (
            <MoveHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>Fit</span>
        </button>
      );
    })()
  ) : (
    <>
      {onFitWidth ? (
        <button
          type="button"
          aria-pressed={isFitWidth}
          aria-label={fitWidthAriaLabel ?? fitWidthLabel}
          title={fitWidthTitle ?? fitWidthLabel}
          onClick={onFitWidth}
          className={zoomButtonClass({ variant, active: isFitWidth })}
        >
          {hasDualFit ? (
            <MoveHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          {fitWidthCompactLabel ? (
            <>
              <span className="sm:hidden">{fitWidthCompactLabel}</span>
              <span className="hidden sm:inline">{fitWidthLabel}</span>
            </>
          ) : (
            <span>{fitWidthLabel}</span>
          )}
        </button>
      ) : null}

      {onFitPage ? (
        <button
          type="button"
          aria-pressed={isFitPage}
          aria-label={fitPageAriaLabel ?? fitPageLabel}
          title={fitPageTitle ?? fitPageLabel}
          onClick={onFitPage}
          className={zoomButtonClass({ variant, active: isFitPage })}
        >
          <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {fitPageCompactLabel ? (
            <>
              <span className="sm:hidden">{fitPageCompactLabel}</span>
              <span className="hidden sm:inline">{fitPageLabel}</span>
            </>
          ) : (
            <span>{fitPageLabel}</span>
          )}
        </button>
      ) : null}
    </>
  );

  const readoutWidthClass =
    variant === 'canvas'
      ? 'min-w-[3.5rem] px-2 font-mono tabular-nums'
      : 'min-w-[2.45rem] px-1 font-mono tabular-nums sm:min-w-[3.25rem] sm:px-1.5';

  const stepperButtons = (
    <>
      <button
        type="button"
        onClick={onZoomOut}
        disabled={!canZoomOut}
        aria-label="Zoom out"
        title="Zoom out"
        className={zoomButtonClass({ variant, iconOnly: true })}
      >
        <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {onResetZoom ? (
        <button
          type="button"
          onClick={onResetZoom}
          aria-pressed={isResetActive}
          aria-label={resetAriaLabel}
          title={resetTitle}
          data-testid={readoutTestId}
          className={zoomButtonClass({
            variant,
            active: isResetActive,
            extra: readoutWidthClass,
          })}
        >
          {zoomLabel}
        </button>
      ) : (
        <span
          data-testid={readoutTestId}
          className="min-w-[2.4rem] text-center font-mono text-xs tabular-nums text-[var(--text-primary)] sm:min-w-[2.75rem]"
        >
          {zoomLabel}
        </span>
      )}

      <button
        type="button"
        onClick={onZoomIn}
        disabled={!canZoomIn}
        aria-label="Zoom in"
        title="Zoom in"
        className={zoomButtonClass({ variant, iconOnly: true })}
      >
        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </>
  );

  const gapClass = variant === 'canvas' ? 'gap-1 max-sm:gap-2' : 'gap-0.5 sm:gap-1';

  if (splitFitGroup && (onFitWidth || onFitPage)) {
    return (
      <>
        <div className={`flex shrink-0 flex-nowrap items-center ${gapClass}`}>{fitButtons}</div>
        <div className={`flex shrink-0 flex-nowrap items-center ${gapClass}`}>
          {stepperButtons}
          {trailing}
        </div>
      </>
    );
  }

  return (
    <div className={`flex shrink-0 flex-nowrap items-center ${gapClass}`}>
      {fitButtons}
      {stepperButtons}
      {trailing}
    </div>
  );
}
