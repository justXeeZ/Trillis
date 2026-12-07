import { Suspense, useMemo, useState } from 'react';
import { ExternalEmbedView } from '@/components/viewer/ViewerEmbedContent';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerShell } from '@/components/viewer/shared/ViewerShell';
import { useStoredFileLoader } from '@/components/viewer/useStoredFileLoader';
import { getViewerDescriptor } from '@/components/viewer/viewerRegistry';
import { resolveEmbedUrl } from '@/lib/embedResolver';
import { formatBytes, normalizeSafeHttpUrl } from '@/lib/materialValidation';
import { CATEGORY_LABELS, type ViewerKind } from '@/lib/viewerFileClassifier';
import type { LessonResource } from '@/types/course';

export interface MaterialViewerModalProps {
  isOpen: boolean;
  resource: LessonResource | null;
  onClose: () => void;
}

export function MaterialViewerModal({
  isOpen,
  resource,
  onClose,
}: MaterialViewerModalProps) {
  const [iframeLoadedUrl, setIframeLoadedUrl] = useState<string | null>(null);
  const [audioOnlyFileKey, setAudioOnlyFileKey] = useState<string | null>(null);
  const [audioOnlyExternalUrl, setAudioOnlyExternalUrl] = useState<string | null>(null);

  const fileId = resource?.file?.id;
  const fileName = resource?.file?.name;
  const fileMime = resource?.file?.mimeType;
  const resourceUrl = resource?.url;

  const fileLoadState = useStoredFileLoader(isOpen, fileId, fileName, fileMime);

  const resolvedUrl = useMemo(() => {
    const safeUrl = normalizeSafeHttpUrl(resourceUrl);
    return safeUrl ? resolveEmbedUrl(safeUrl) : null;
  }, [resourceUrl]);

  if (!isOpen || !resource) return null;

  const triggerDownload = () => {
    if (fileLoadState.status !== 'ready') return;
    const { blobUrl, fileName: readyName } = fileLoadState.source;
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = readyName;
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const externalUrl = !resource.file ? normalizeSafeHttpUrl(resource.url) : null;
  const embedUrlKey = resolvedUrl?.embedUrl ?? null;
  const iframeLoaded = embedUrlKey !== null && iframeLoadedUrl === embedUrlKey;
  const isExternalAudioOnly =
    embedUrlKey !== null && audioOnlyExternalUrl === embedUrlKey;

  const effectiveStoredCategory: ViewerKind | null =
    fileLoadState.status === 'ready'
      ? fileLoadState.source.category === 'video' &&
        audioOnlyFileKey === fileLoadState.source.blobUrl
        ? 'audio'
        : fileLoadState.source.category
      : null;

  const externalDirectCategory: 'pdf' | 'video' | 'audio' | 'image' | null =
    !resource.file && resolvedUrl?.embeddable && resolvedUrl.embedUrl
      ? resolvedUrl.kind === 'direct-pdf'
        ? 'pdf'
        : resolvedUrl.kind === 'direct-video'
          ? isExternalAudioOnly
            ? 'audio'
            : 'video'
          : resolvedUrl.kind === 'direct-audio'
            ? 'audio'
            : resolvedUrl.kind === 'direct-image'
              ? 'image'
              : null
      : null;

  const metadataLine = resource.file
    ? `${resource.file.name} · ${formatBytes(resource.file.sizeBytes)}${
        effectiveStoredCategory ? ` · ${CATEGORY_LABELS[effectiveStoredCategory]}` : ''
      }`
    : resolvedUrl
      ? `${resolvedUrl.providerLabel} · ${new URL(resolvedUrl.originalUrl).hostname}`
      : 'Blocked or invalid URL';

  const descriptor = resource.file
    ? effectiveStoredCategory
      ? getViewerDescriptor(effectiveStoredCategory)
      : null
    : externalDirectCategory
      ? getViewerDescriptor(externalDirectCategory)
      : null;

  return (
    <ViewerShell
      open={isOpen}
      title={resource.title}
      kind={resource.kind}
      metadataLine={metadataLine}
      onClose={onClose}
      onDownload={
        resource.file && fileLoadState.status === 'ready' ? triggerDownload : undefined
      }
      externalUrl={externalUrl}
      flushViewport={descriptor?.flushViewport ?? false}
      compact={descriptor?.compactModal ?? false}
    >
      {({ registerEscapeHandler }) => {
        if (resource.file) {
          if (fileLoadState.status === 'loading' || fileLoadState.status === 'idle') {
            return <ViewerLoadingState />;
          }
          if (fileLoadState.status === 'error') {
            return <ViewerErrorCard message={fileLoadState.message} onClose={onClose} />;
          }
          const ActiveViewer = descriptor?.Component;
          if (!ActiveViewer) return null;
          const storedSource = fileLoadState.source;
          return (
            <Suspense fallback={<ViewerLoadingState />}>
              <ActiveViewer
                key={storedSource.blobUrl}
                source={storedSource}
                title={resource.title}
                onDownload={triggerDownload}
                registerEscapeHandler={registerEscapeHandler}
                onAudioOnlyDetected={
                  effectiveStoredCategory === 'video'
                    ? () => setAudioOnlyFileKey(storedSource.blobUrl)
                    : undefined
                }
              />
            </Suspense>
          );
        }

        return (
          <ExternalEmbedView
            title={resource.title}
            resolvedUrl={resolvedUrl}
            iframeLoaded={iframeLoaded}
            onIframeLoad={() => setIframeLoadedUrl(embedUrlKey)}
            registerEscapeHandler={registerEscapeHandler}
            isAudioOnly={isExternalAudioOnly}
            onAudioOnlyDetected={
              embedUrlKey ? () => setAudioOnlyExternalUrl(embedUrlKey) : undefined
            }
          />
        );
      }}
    </ViewerShell>
  );
}
