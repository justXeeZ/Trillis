import { useState } from 'react';
import { AudioPlayerView } from '@/components/viewer/player/AudioPlayerView';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';

export function AudioViewerView({
  source,
  title,
  onDownload,
  registerEscapeHandler,
  errorFallback,
}: ViewerRenderProps) {
  const [playbackRate, setPlaybackRate] = useState(1);
  const srcUrl = source.kind === 'stored' ? source.blobUrl : source.url;

  return (
    <AudioPlayerView
      key={srcUrl}
      srcUrl={srcUrl}
      label={source.kind === 'stored' ? source.fileName : title}
      playbackRate={playbackRate}
      onPlaybackRateChange={setPlaybackRate}
      fileName={source.kind === 'stored' ? source.fileName : undefined}
      mimeType={source.kind === 'stored' ? source.mimeType : undefined}
      sizeBytes={source.kind === 'stored' ? source.sizeBytes : undefined}
      onDownload={onDownload}
      errorFallback={errorFallback}
      registerEscapeHandler={registerEscapeHandler}
      enableShortcuts
    />
  );
}
