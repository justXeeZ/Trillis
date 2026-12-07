import { UnsupportedFileCard } from '@/components/viewer/UnsupportedFileCard';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';

export function UnsupportedViewerView({
  source,
  onDownload,
  errorFallback,
}: ViewerRenderProps) {
  if (source.kind === 'stored') {
    return (
      <UnsupportedFileCard
        fileName={source.fileName}
        mimeType={source.mimeType}
        sizeBytes={source.sizeBytes}
        onDownload={onDownload ?? (() => {})}
      />
    );
  }

  return (
    <>
      {errorFallback ?? (
        <ViewerErrorCard
          title="Preview unavailable"
          message="In-app preview is not available for this resource."
          externalUrl={source.url}
        />
      )}
    </>
  );
}
