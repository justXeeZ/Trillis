import { useState } from 'react';
import { VideoPlayerView } from '@/components/viewer/player/VideoPlayerView';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';

export function VideoViewerView({
  source,
  title,
  onDownload,
  registerEscapeHandler,
  errorFallback,
  onAudioOnlyDetected,
}: ViewerRenderProps) {
  const [playbackRate, setPlaybackRate] = useState(1);
  const srcUrl = source.kind === 'stored' ? source.blobUrl : source.url;

  return (
    <VideoPlayerView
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
      onAudioOnlyDetected={onAudioOnlyDetected}
      enableShortcuts
    />
  );
}
