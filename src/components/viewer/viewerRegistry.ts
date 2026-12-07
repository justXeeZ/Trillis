import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import type { ViewerKind } from '@/lib/viewerFileClassifier';

export interface ViewerDescriptor {
  kind: ViewerKind;
  label: string;
  Component: LazyExoticComponent<ComponentType<ViewerRenderProps>>;
  flushViewport: boolean;
  compactModal?: boolean;
}

const LazyVideo = lazy(() =>
  import('@/components/viewer/player/VideoViewerView').then((m) => ({
    default: m.VideoViewerView,
  }))
);

const LazyAudio = lazy(() =>
  import('@/components/viewer/player/AudioViewerView').then((m) => ({
    default: m.AudioViewerView,
  }))
);

const LazyImage = lazy(() =>
  import('@/components/viewer/image/ImageViewerView').then((m) => ({
    default: m.ImageViewerView,
  }))
);

const LazyPdf = lazy(() =>
  import('@/components/viewer/pdf/PdfViewerView').then((m) => ({
    default: m.PdfViewerView,
  }))
);

const LazyDocx = lazy(() =>
  import('@/components/viewer/document/DocxViewerView').then((m) => ({
    default: m.DocxViewerView,
  }))
);

const LazyEpub = lazy(() =>
  import('@/components/viewer/document/EpubViewerView').then((m) => ({
    default: m.EpubViewerView,
  }))
);

const LazyPptx = lazy(() =>
  import('@/components/viewer/slides/SlideDeckViewerView').then((m) => ({
    default: m.SlideDeckViewerView,
  }))
);

const LazySpreadsheet = lazy(() =>
  import('@/components/viewer/spreadsheet/SpreadsheetViewerView').then((m) => ({
    default: m.SpreadsheetViewerView,
  }))
);

const LazyMarkdown = lazy(() =>
  import('@/components/viewer/markdown/MarkdownViewerView').then((m) => ({
    default: m.MarkdownViewerView,
  }))
);

const LazyNotebook = lazy(() =>
  import('@/components/viewer/markdown/NotebookViewerView').then((m) => ({
    default: m.NotebookViewerView,
  }))
);

const LazyWebMarkup = lazy(() =>
  import('@/components/viewer/web/WebMarkupViewerView').then((m) => ({
    default: m.WebMarkupViewerView,
  }))
);

const LazyCodeText = lazy(() =>
  import('@/components/viewer/code/CodeTextViewerView').then((m) => ({
    default: m.CodeTextViewerView,
  }))
);

const LazyUnsupported = lazy(() =>
  import('@/components/viewer/UnsupportedViewerView').then((m) => ({
    default: m.UnsupportedViewerView,
  }))
);

export const VIEWER_REGISTRY: Record<ViewerKind, ViewerDescriptor> = {
  video: {
    kind: 'video',
    label: 'Video Player',
    Component: LazyVideo,
    flushViewport: true,
  },
  audio: {
    kind: 'audio',
    label: 'Audio Player',
    Component: LazyAudio,
    flushViewport: true,
  },
  image: {
    kind: 'image',
    label: 'Image Viewer',
    Component: LazyImage,
    flushViewport: true,
  },
  pdf: {
    kind: 'pdf',
    label: 'PDF Viewer',
    Component: LazyPdf,
    flushViewport: true,
  },
  docx: {
    kind: 'docx',
    label: 'Word Document',
    Component: LazyDocx,
    flushViewport: true,
  },
  epub: {
    kind: 'epub',
    label: 'EPUB Book',
    Component: LazyEpub,
    flushViewport: true,
  },
  pptx: {
    kind: 'pptx',
    label: 'Slide Deck',
    Component: LazyPptx,
    flushViewport: true,
  },
  spreadsheet: {
    kind: 'spreadsheet',
    label: 'Spreadsheet',
    Component: LazySpreadsheet,
    flushViewport: true,
  },
  markdown: {
    kind: 'markdown',
    label: 'Markdown',
    Component: LazyMarkdown,
    flushViewport: true,
  },
  notebook: {
    kind: 'notebook',
    label: 'Notebook',
    Component: LazyNotebook,
    flushViewport: true,
  },
  'web-markup': {
    kind: 'web-markup',
    label: 'Web Page',
    Component: LazyWebMarkup,
    flushViewport: true,
  },
  'code-text': {
    kind: 'code-text',
    label: 'Text / Code',
    Component: LazyCodeText,
    flushViewport: true,
  },
  unsupported: {
    kind: 'unsupported',
    label: 'File',
    Component: LazyUnsupported,
    flushViewport: true,
    compactModal: true,
  },
};

export function getViewerDescriptor(kind: ViewerKind): ViewerDescriptor {
  return VIEWER_REGISTRY[kind];
}
