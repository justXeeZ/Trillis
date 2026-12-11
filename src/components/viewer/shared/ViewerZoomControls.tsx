import type { ReactNode } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { ViewerToolbarButton } from './ViewerToolbarButton';

export interface ViewerZoomControlsProps {
  zoomLabel: string;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onResetZoom?: () => void;
  isResetActive?: boolean;
  canZoomOut?: boolean;
  canZoomIn?: boolean;
  onFitWidth?: () => void;
  isFitWidth?: boolean;
  fitWidthLabel?: string;
  fitWidthCompactLabel?: string;
  onFitPage?: () => void;
  isFitPage?: boolean;
  fitPageLabel?: string;
  fitPageCompactLabel?: string;
  variant?: 'toolbar' | 'pill';
  readoutTestId?: string;
  splitFitGroup?: boolean;
  trailing?: ReactNode;
}

export function ViewerZoomControls({
  zoomLabel,
  onZoomOut,
  onZoomIn,
  onResetZoom,
  isResetActive = false,
  canZoomOut = true,
  canZoomIn = true,
  onFitWidth,
  isFitWidth = false,
  fitWidthLabel = 'Fit Width',
  fitWidthCompactLabel,
  onFitPage,
  isFitPage = false,
  fitPageLabel = 'Fit Page',
  fitPageCompactLabel,
  variant = 'toolbar',
  readoutTestId,
  splitFitGroup = false,
  trailing,
}: ViewerZoomControlsProps) {
  const fitButtons = (
    <>
      {onFitWidth ? (
        <ViewerToolbarButton
          variant={variant}
          active={isFitWidth}
          aria-pressed={isFitWidth}
          aria-label={fitWidthLabel}
          title={fitWidthLabel}
          onClick={onFitWidth}
        >
          {fitWidthCompactLabel ? (
            <>
              <span className="sm:hidden">{fitWidthCompactLabel}</span>
              <span className="hidden sm:inline">{fitWidthLabel}</span>
            </>
          ) : (
            fitWidthLabel
          )}
        </ViewerToolbarButton>
      ) : null}

      {onFitPage ? (
        <ViewerToolbarButton
          variant={variant}
          active={isFitPage}
          aria-pressed={isFitPage}
          aria-label={fitPageLabel}
          title={fitPageLabel}
          onClick={onFitPage}
        >
          {fitPageCompactLabel ? (
            <>
              <span className="sm:hidden">{fitPageCompactLabel}</span>
              <span className="hidden sm:inline">{fitPageLabel}</span>
            </>
          ) : (
            fitPageLabel
          )}
        </ViewerToolbarButton>
      ) : null}
    </>
  );

  const stepperButtons = (
    <>
      <ViewerToolbarButton
        variant={variant}
        iconOnly
        onClick={onZoomOut}
        disabled={!canZoomOut}
        aria-label="Zoom out"
        title="Zoom out"
        className="w-6 sm:w-7"
      >
        <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
      </ViewerToolbarButton>

      {onResetZoom ? (
        <ViewerToolbarButton
          variant={variant}
          active={isResetActive}
          onClick={onResetZoom}
          aria-label="Reset zoom to 100%"
          title="Reset to 100%"
          data-testid={readoutTestId}
          className="min-w-[2.6rem] px-1 font-mono tabular-nums sm:min-w-[3.25rem] sm:px-1.5"
        >
          {zoomLabel}
        </ViewerToolbarButton>
      ) : (
        <span
          data-testid={readoutTestId}
          className="min-w-[2.4rem] text-center font-mono text-xs tabular-nums text-[var(--text-primary)] sm:min-w-[2.75rem]"
        >
          {zoomLabel}
        </span>
      )}

      <ViewerToolbarButton
        variant={variant}
        iconOnly
        onClick={onZoomIn}
        disabled={!canZoomIn}
        aria-label="Zoom in"
        title="Zoom in"
        className="w-6 sm:w-7"
      >
        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
      </ViewerToolbarButton>
    </>
  );

  if (splitFitGroup && (onFitWidth || onFitPage)) {
    return (
      <>
        <div className="flex shrink-0 flex-nowrap items-center gap-0.5 sm:gap-1">{fitButtons}</div>
        <div className="flex shrink-0 flex-nowrap items-center gap-0.5 sm:gap-1">
          {stepperButtons}
          {trailing}
        </div>
      </>
    );
  }

  return (
    <div className="flex shrink-0 flex-nowrap items-center gap-0.5 sm:gap-1">
      {fitButtons}
      {stepperButtons}
      {trailing}
    </div>
  );
}
