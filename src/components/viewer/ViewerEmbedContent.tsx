import { Suspense, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ExternalLink, Info, Loader2, RotateCw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { buttonClass, TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { getViewerDescriptor } from '@/components/viewer/viewerRegistry';
import type {
  ExternalDirectViewerSource,
  RegisterEscapeHandler,
} from '@/components/viewer/viewerTypes';
import { getEmbedPolicy, type ResolvedEmbed } from '@/lib/embedResolver';

const DEFAULT_EMBED_LOAD_TIMEOUT_MS = 10000;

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

interface IframeEmbedStageProps {
  title: string;
  resolvedUrl: ResolvedEmbed;
  embedUrl: string;
  loadTimeoutMs: number;
}

function IframeEmbedStage({
  title,
  resolvedUrl,
  embedUrl,
  loadTimeoutMs,
}: IframeEmbedStageProps) {
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timeoutDismissed, setTimeoutDismissed] = useState(false);
  const [helperDismissed, setHelperDismissed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [iframeEl, setIframeEl] = useState<HTMLIFrameElement | null>(null);

  const policy = useMemo(() => getEmbedPolicy(resolvedUrl), [resolvedUrl]);
  const isVideoEmbed = resolvedUrl.kind === 'youtube' || resolvedUrl.kind === 'vimeo';

  useEffect(() => {
    if (!iframeEl) return;
    const handleError = () => {
      setLoadError(true);
    };
    iframeEl.addEventListener('error', handleError);
    return () => {
      iframeEl.removeEventListener('error', handleError);
    };
  }, [iframeEl]);

  useEffect(() => {
    if (loaded || loadError) return;
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, loadTimeoutMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [loaded, loadError, loadTimeoutMs, retryCount]);

  const handleRetry = () => {
    setLoaded(false);
    setLoadError(false);
    setTimedOut(false);
    setTimeoutDismissed(false);
    setHelperDismissed(false);
    setRetryCount((prev) => prev + 1);
  };

  if (loadError) {
    return (
      <ViewerErrorCard
        title="Preview unavailable"
        message={`This ${resolvedUrl.providerLabel} embed failed to load or blocked in-app preview.`}
        onRetry={handleRetry}
        externalUrl={resolvedUrl.originalUrl}
      />
    );
  }

  const problematicReason = policy.knownProblematicReason;
  const showTimeoutBanner = !loaded && timedOut && !timeoutDismissed;
  const showProblematicHelper = Boolean(problematicReason) && !(!loaded && timedOut) && !helperDismissed;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      {showTimeoutBanner && (
        <div
          role="status"
          data-testid="embed-timeout-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-2 text-xs text-[var(--status-warning-text)]"
        >
          <div className="flex min-w-0 items-center gap-1.5 font-medium">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              This {resolvedUrl.providerLabel} preview is taking longer than expected or may block
              in-app embedding.
            </span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <Button
              variant="secondary"
              size="xs"
              onClick={handleRetry}
              className="gap-1 font-semibold"
            >
              <RotateCw className="h-3 w-3 shrink-0" aria-hidden="true" />
              Retry
            </Button>
            <a
              href={resolvedUrl.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({
                variant: 'primary',
                size: 'xs',
                className: 'gap-1 font-semibold',
              })}
            >
              Open in new tab
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
            <button
              type="button"
              aria-label="Dismiss warning"
              onClick={() => setTimeoutDismissed(true)}
              className={`${TOUCH_TARGET_44_CLASS} rounded p-1 text-[var(--status-warning-text)] opacity-80 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
            >
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {showProblematicHelper && (
        <div
          role="status"
          data-testid="embed-problematic-helper"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <Info
              className="h-3.5 w-3.5 shrink-0 text-[var(--status-info-text)]"
              aria-hidden="true"
            />
            <span>{problematicReason}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={resolvedUrl.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({
                variant: 'secondary',
                size: 'xs',
                className: 'shrink-0 gap-1 font-semibold',
              })}
            >
              Open in new tab
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
            <button
              type="button"
              aria-label="Dismiss notice"
              onClick={() => setHelperDismissed(true)}
              className={`${TOUCH_TARGET_44_CLASS} rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
            >
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center">
        {!loaded && !timedOut && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-1)]/95 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-md backdrop-blur-xs"
          >
            <Loader2
              className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--accent-purple)]"
              aria-hidden="true"
            />
            <span>Loading preview...</span>
          </div>
        )}
        <iframe
          key={retryCount}
          ref={setIframeEl}
          src={embedUrl}
          title={title}
          referrerPolicy={policy.referrerPolicy}
          onLoad={() => setLoaded(true)}
          allow={
            isVideoEmbed
              ? 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
              : undefined
          }
          allowFullScreen={isVideoEmbed}
          className={
            isVideoEmbed
              ? 'aspect-video max-h-full w-full rounded-lg border border-[var(--border-subtle)] bg-black'
              : 'h-full min-h-[320px] w-full flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-inset)]'
          }
        />
      </div>
    </div>
  );
}

export interface ExternalEmbedViewProps {
  title: string;
  resolvedUrl: ResolvedEmbed | null;
  registerEscapeHandler: RegisterEscapeHandler;
  isAudioOnly?: boolean;
  onAudioOnlyDetected?: () => void;
  loadTimeoutMs?: number;
}

export function ExternalEmbedView({
  title,
  resolvedUrl,
  registerEscapeHandler,
  isAudioOnly = false,
  onAudioOnlyDetected,
  loadTimeoutMs = DEFAULT_EMBED_LOAD_TIMEOUT_MS,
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

    return (
      <IframeEmbedStage
        key={embedUrl}
        title={title}
        resolvedUrl={resolvedUrl}
        embedUrl={embedUrl}
        loadTimeoutMs={loadTimeoutMs}
      />
    );
  }

  return <ExternalFallbackCard title={title} resolvedUrl={resolvedUrl} />;
}
