import type { ReactNode } from 'react';
import type { PreviewSourceMode } from './PreviewSourceTabs';
import type { ReadingTint, RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

export type PaneToggleIcon = 'outline' | 'notes' | 'thumbnails';

export interface PaneToggleCapability {
  active: boolean;
  onToggle: () => void;
  label: string;
  compactLabel?: string;
  ariaLabel: string;
  title?: string;
  icon: PaneToggleIcon;
  ariaExpanded?: boolean;
  testId?: string;
}

export interface PageNavCapability {
  current: number;
  total: number;
  onChange: (page: number) => void;
  editable?: boolean;
  ariaLabelPrefix: 'Page' | 'Slide' | 'Chapter';
  counterTestId?: string;
}

export interface ZoomCapability {
  label: string;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onResetZoom?: () => void;
  isResetActive?: boolean;
  canZoomOut: boolean;
  canZoomIn: boolean;
  onFitWidth?: () => void;
  isFitWidth?: boolean;
  fitWidthLabel?: string;
  fitWidthCompactLabel?: string;
  onFitPage?: () => void;
  isFitPage?: boolean;
  fitPageLabel?: string;
  fitPageCompactLabel?: string;
  readoutTestId?: string;
}

export interface FontScaleCapability {
  sizePx: number;
  minPx: number;
  maxPx: number;
  defaultPx: number;
  onDecrease: () => void;
  onIncrease: () => void;
  onReset: () => void;
}

export interface SearchCapability {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  matchCount: number;
  activeMatchIndex: number;
  onStepMatch: (delta: number) => void;
  placeholder?: string;
  ariaLabel?: string;
  buttonLabel?: string;
  buttonAriaLabel?: string;
  countLabel?: string;
  hideStepControls?: boolean;
  countTestId?: string;
  registerEscapeHandler?: RegisterEscapeHandler;
}

export interface CopyCapability {
  copied: boolean;
  onCopy: () => void;
  label?: string;
  copiedLabel?: string;
}

export interface WrapCapability {
  active: boolean;
  onToggle: () => void;
}

export interface RotateCapability {
  onRotate: () => void;
  ariaLabel?: string;
  title?: string;
}

export interface FullscreenCapability {
  active: boolean;
  onToggle: () => void;
  ariaLabel?: string;
  title?: string;
}

export interface TintCapability {
  value: ReadingTint;
  onChange: (tint: ReadingTint) => void;
}

export interface ViewModeCapability {
  mode: PreviewSourceMode;
  onChange: (mode: PreviewSourceMode) => void;
}

export interface MetaCapability {
  key: string;
  content: ReactNode;
}

export type ViewerToolbarLayout = 'adaptive' | 'two-row';

export interface ViewerToolbarCapabilities {
  layout?: ViewerToolbarLayout;
  viewMode?: ViewModeCapability;
  primaryPaneToggle?: PaneToggleCapability;
  meta?: MetaCapability[];
  pageNav?: PageNavCapability;
  zoom?: ZoomCapability;
  fontScale?: FontScaleCapability;
  rotate?: RotateCapability;
  search?: SearchCapability;
  secondaryPaneToggles?: PaneToggleCapability[];
  wrap?: WrapCapability;
  copy?: CopyCapability;
  tint?: TintCapability;
  fullscreen?: FullscreenCapability;
  className?: string;
  ariaLabel?: string;
}
