import { ZoomIn, ZoomOut } from 'lucide-react';
import { ViewerToolbarButton } from './ViewerToolbarButton';

export interface ViewerZoomControlsProps {
  zoomLabel: string;
  onZoomOut: () => void;
  onZoomIn: () => void;
  canZoomOut?: boolean;
  canZoomIn?: boolean;
  onFitWidth?: () => void;
  isFitWidth?: boolean;
  fitWidthLabel?: string;
  onFitPage?: () => void;
  isFitPage?: boolean;
  fitPageLabel?: string;
  variant?: 'toolbar' | 'pill';
  readoutTestId?: string;
}

export function ViewerZoomControls({
  zoomLabel,
  onZoomOut,
  onZoomIn,
  canZoomOut = true,
  canZoomIn = true,
  onFitWidth,
  isFitWidth = false,
  fitWidthLabel = 'Fit Width',
  onFitPage,
  isFitPage = false,
  fitPageLabel = 'Fit Page',
  variant = 'toolbar',
  readoutTestId,
}: ViewerZoomControlsProps) {
  return (
    <div className="flex shrink-0 flex-nowrap items-center gap-1">
      {onFitWidth ? (
        <ViewerToolbarButton
          variant={variant}
          active={isFitWidth}
          aria-pressed={isFitWidth}
          onClick={onFitWidth}
        >
          {fitWidthLabel}
        </ViewerToolbarButton>
      ) : null}

      {onFitPage ? (
        <ViewerToolbarButton
          variant={variant}
          active={isFitPage}
          aria-pressed={isFitPage}
          onClick={onFitPage}
          className="hidden sm:inline-flex"
        >
          {fitPageLabel}
        </ViewerToolbarButton>
      ) : null}

      <ViewerToolbarButton
        variant={variant}
        iconOnly
        onClick={onZoomOut}
        disabled={!canZoomOut}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
      </ViewerToolbarButton>

      <span
        data-testid={readoutTestId}
        className="min-w-[2.5rem] text-center font-mono text-xs tabular-nums text-[var(--text-primary)]"
      >
        {zoomLabel}
      </span>

      <ViewerToolbarButton
        variant={variant}
        iconOnly
        onClick={onZoomIn}
        disabled={!canZoomIn}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
      </ViewerToolbarButton>
    </div>
  );
}
