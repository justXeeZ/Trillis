import { Suspense, useMemo, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { buttonClass } from '@/components/ui/buttonStyles';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { getViewerDescriptor } from '@/components/viewer/viewerRegistry';
import type {
  ExternalDirectViewerSource,
  RegisterEscapeHandler,
} from '@/components/viewer/viewerTypes';
import type { ResolvedEmbed } from '@/lib/embedResolver';

function ExternalFallbackCard({
  title,
  resolvedUrl,
}: {
  title: string;
  resolvedUrl: ResolvedEmbed;
}) {
  return (
    <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center p-6">
      <div className="max-w-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {resolvedUrl.providerLabel}
        </p>
        <h3 className="mt-1 text-base font-bold text-[var(--text-primary)]">{title}</h3>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          {resolvedUrl.providerLabel === 'External Link'
            ? 'This External Link cannot be embedded directly inside the app.'
            : `This ${resolvedUrl.providerLabel} link cannot be embedded directly inside the app.`}
        </p>
        <p className="mt-2 break-all rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-muted)]">
          {resolvedUrl.originalUrl}
        </p>
        <a
          href={resolvedUrl.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass({
            variant: 'primary',
            size: 'sm',
            className: 'mt-4 gap-1.5 px-4 py-2 font-semibold',
          })}
        >
          Open in new tab
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

export interface ExternalEmbedViewProps {
  title: string;
  resolvedUrl: ResolvedEmbed | null;
  iframeLoaded: boolean;
  onIframeLoad: () => void;
  registerEscapeHandler: RegisterEscapeHandler;
  isAudioOnly?: boolean;
  onAudioOnlyDetected?: () => void;
}

export function ExternalEmbedView({
  title,
  resolvedUrl,
  iframeLoaded,
  onIframeLoad,
  registerEscapeHandler,
  isAudioOnly = false,
  onAudioOnlyDetected,
}: ExternalEmbedViewProps) {
  const [localAudioOnlyUrl, setLocalAudioOnlyUrl] = useState<string | null>(null);

  const embedUrl = resolvedUrl?.embeddable ? resolvedUrl.embedUrl : null;
  const baseDirectCategory: ExternalDirectViewerSource['category'] | null =
    resolvedUrl?.kind === 'direct-pdf'
      ? 'pdf'
      : resolvedUrl?.kind === 'direct-video'
        ? 'video'
        : resolvedUrl?.kind === 'direct-audio'
          ? 'audio'
          : resolvedUrl?.kind === 'direct-image'
            ? 'image'
            : null;

  const effectiveDirectCategory: ExternalDirectViewerSource['category'] | null =
    baseDirectCategory === 'video' &&
    embedUrl !== null &&
    (isAudioOnly || localAudioOnlyUrl === embedUrl)
      ? 'audio'
      : baseDirectCategory;

  const providerLabel = resolvedUrl?.providerLabel ?? '';

  const directSource = useMemo<ExternalDirectViewerSource | null>(() => {
    if (!embedUrl || !effectiveDirectCategory) return null;
    return {
      kind: 'external-direct',
      url: embedUrl,
      category: effectiveDirectCategory,
      providerLabel,
    };
  }, [embedUrl, effectiveDirectCategory, providerLabel]);

  if (!resolvedUrl) {
    return (
      <ViewerErrorCard
        title="Unsafe or unsupported URL"
        message="Only http:// and https:// URLs can be opened from the viewer."
      />
    );
  }

  if (resolvedUrl.embeddable && embedUrl) {
    if (directSource && effectiveDirectCategory) {
      const { Component } = getViewerDescriptor(effectiveDirectCategory);
      const handleAudioOnly = () => {
        setLocalAudioOnlyUrl(embedUrl);
        onAudioOnlyDetected?.();
      };
      return (
        <Suspense fallback={<ViewerLoadingState />}>
          <Component
            key={embedUrl}
            source={directSource}
            title={title}
            registerEscapeHandler={registerEscapeHandler}
            errorFallback={<ExternalFallbackCard title={title} resolvedUrl={resolvedUrl} />}
            onAudioOnlyDetected={
              effectiveDirectCategory === 'video' ? handleAudioOnly : undefined
            }
          />
        </Suspense>
      );
    }

    const isVideoEmbed = resolvedUrl.kind === 'youtube' || resolvedUrl.kind === 'vimeo';

    return (
      <div className="relative flex h-full flex-col items-center justify-center">
        {!iframeLoaded && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--surface-inset)]/80 text-xs font-medium text-[var(--text-secondary)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            Loading preview...
          </div>
        )}
        <iframe
          src={embedUrl}
          title={title}
          referrerPolicy="no-referrer"
          onLoad={onIframeLoad}
          allow={
            isVideoEmbed
              ? 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
              : undefined
          }
          allowFullScreen={isVideoEmbed}
          className={
            isVideoEmbed
              ? 'aspect-video max-h-[70vh] w-full rounded-lg border border-[var(--border-subtle)] bg-black'
              : 'h-full min-h-[65vh] w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)]'
          }
        />
      </div>
    );
  }

  return <ExternalFallbackCard title={title} resolvedUrl={resolvedUrl} />;
}
