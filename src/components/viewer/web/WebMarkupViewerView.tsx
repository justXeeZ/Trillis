import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { type PreviewSourceMode } from '@/components/viewer/shared/PreviewSourceTabs';
import { useViewerKeyboardScroll } from '@/components/viewer/shared/useViewerKeyboardScroll';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { buildSandboxedHtmlSrcDoc } from '@/lib/htmlSanitize';
import { SYNTAX_TOKEN_CLASS, tokenizeCodeLines } from '@/lib/syntaxHighlight';
import { MAX_TEXT_PREVIEW_LINES } from '@/lib/viewerFileClassifier';

export function WebMarkupViewerView({
  source,
  title,
  onDownload,
}: ViewerRenderProps) {
  const [mode, setMode] = useState<PreviewSourceMode>('preview');
  const [wordWrap, setWordWrap] = useState(false);
  const sourceScrollRef = useRef<HTMLDivElement | null>(null);
  const { copied, copy } = useCopyToClipboard(2000);

  const fileId = source.kind === 'stored' ? source.fileId : source.url;
  useEffect(() => {
    setMode('preview');
  }, [fileId]);

  const rawHtml = source.kind === 'stored' ? (source.textContent ?? '') : '';
  const textTooLarge = source.kind === 'stored' && Boolean(source.textTooLarge);

  useViewerKeyboardScroll({
    enabled: source.kind === 'stored' && !textTooLarge && mode === 'source',
    scrollElement: sourceScrollRef,
    allowHorizontalScroll: true,
  });

  const sandboxedSrcDoc = useMemo(
    () => (textTooLarge ? '' : buildSandboxedHtmlSrcDoc(rawHtml)),
    [rawHtml, textTooLarge]
  );

  const allLines = useMemo(
    () => (textTooLarge ? [] : rawHtml.replace(/\r\n/g, '\n').split('\n')),
    [rawHtml, textTooLarge]
  );

  const isLineTruncated = allLines.length > MAX_TEXT_PREVIEW_LINES;
  const visibleLines = useMemo(
    () => (isLineTruncated ? allLines.slice(0, MAX_TEXT_PREVIEW_LINES) : allLines),
    [allLines, isLineTruncated]
  );

  const tokenizedLines = useMemo(
    () => (mode === 'source' && !textTooLarge ? tokenizeCodeLines(visibleLines, 'markup') : []),
    [mode, textTooLarge, visibleLines]
  );

  if (source.kind !== 'stored') {
    return null;
  }

  if (textTooLarge) {
    return (
      <ViewerErrorCard
        title={source.fileName}
        message="This HTML file exceeds the 2 MB in-app preview limit. Download it to inspect locally."
        onDownload={onDownload}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <ViewerToolbar
        viewMode={{
          mode,
          onChange: setMode,
        }}
        meta={[
          {
            key: 'sandbox-badge',
            content: (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Sandboxed preview (scripts disabled)</span>
              </span>
            ),
          },
        ]}
        wrap={
          mode === 'source'
            ? {
                active: wordWrap,
                onToggle: () => setWordWrap((prev) => !prev),
              }
            : undefined
        }
        copy={{
          copied,
          onCopy: () => {
            void copy(rawHtml);
          },
        }}
      />

      {mode === 'preview' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
          <iframe
            sandbox=""
            srcDoc={sandboxedSrcDoc}
            referrerPolicy="no-referrer"
            title={title}
            className="min-h-[320px] w-full flex-1 border-0 bg-white"
          />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {isLineTruncated && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-2 text-xs text-[var(--status-warning-text)]">
              <span>
                Showing first {MAX_TEXT_PREVIEW_LINES.toLocaleString()} of{' '}
                {allLines.length.toLocaleString()} lines. Download for the full file.
              </span>
              {onDownload && (
                <Button
                  variant="primary"
                  size="xs"
                  onClick={onDownload}
                  className="gap-1 px-2.5 font-semibold"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  Download
                </Button>
              )}
            </div>
          )}

          <div
            ref={sourceScrollRef}
            data-testid="web-source-scroll"
            className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[var(--surface-inset)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]"
          >
            {visibleLines.map((line, idx) => (
              <div key={idx} className="flex gap-3">
                <span className="w-10 shrink-0 select-none text-right tabular-nums text-[var(--text-muted)]">
                  {idx + 1}
                </span>
                <span
                  className={
                    wordWrap
                      ? 'min-w-0 flex-1 whitespace-pre-wrap break-words'
                      : 'whitespace-pre'
                  }
                >
                  {line.length > 0
                    ? tokenizedLines[idx].map((token, tokenIdx) => {
                        const tokenClass = SYNTAX_TOKEN_CLASS[token.type];
                        return tokenClass ? (
                          <span key={tokenIdx} className={tokenClass}>
                            {token.text}
                          </span>
                        ) : (
                          <Fragment key={tokenIdx}>{token.text}</Fragment>
                        );
                      })
                    : ' '}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
