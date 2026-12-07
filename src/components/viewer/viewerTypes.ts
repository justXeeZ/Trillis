import type { ReactNode } from 'react';
import type { ViewerKind } from '@/lib/viewerFileClassifier';

export type ReadingTint = 'original' | 'cream' | 'dark';

export interface StoredViewerSource {
  kind: 'stored';
  fileId: string;
  blob: Blob;
  blobUrl: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: ViewerKind;
  isSvg?: boolean;
  textContent?: string;
  textTooLarge?: boolean;
  magicWarning?: string;
}

export interface ExternalDirectViewerSource {
  kind: 'external-direct';
  url: string;
  category: 'pdf' | 'video' | 'audio' | 'image';
  providerLabel: string;
}

export type ViewerSource = StoredViewerSource | ExternalDirectViewerSource;

export type EscapeHandler = () => boolean;
export type RegisterEscapeHandler = (handler: EscapeHandler) => () => void;

export interface ViewerRenderProps {
  source: ViewerSource;
  title: string;
  onDownload?: () => void;
  registerEscapeHandler: RegisterEscapeHandler;
  errorFallback?: ReactNode;
  onAudioOnlyDetected?: () => void;
}
