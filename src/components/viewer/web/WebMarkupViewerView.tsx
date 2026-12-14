import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { type PreviewSourceMode } from '@/components/viewer/shared/PreviewSourceTabs';
import {
  findLineMatches,
  renderTokensWithSearch,
  type TextMatch,
} from '@/components/viewer/shared/tokenizedLineSearch';
import { useViewerKeyboardScroll } from '@/components/viewer/shared/useViewerKeyboardScroll';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { buildSandboxedHtmlSrcDoc } from '@/lib/htmlSanitize';
import { tokenizeCodeLines } from '@/lib/syntaxHighlight';
import { MAX_TEXT_PREVIEW_LINES } from '@/lib/viewerFileClassifier';

export function WebMarkupViewerView({
  source,
  title,
  onDownload,
  registerEscapeHandler,
}: ViewerRenderProps) {
  const [mode, setMode] = useState<PreviewSourceMode>('preview');
  const [wordWrap, setWordWrap] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  const sourceScrollRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const { copied, copy } = useCopyToClipboard(2000);

  const fileId = source.kind === 'stored' ? source.fileId : source.url;
  useEffect(() => {
    setMode('preview');
    setSearchOpen(false);
    setSearchQuery('');
    setActiveMatchIdx(0);
  }, [fileId]);

  useEffect(() => {
    if (mode !== 'source') {
      setSearchOpen(false);
    }
  }, [mode]);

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

  const searchResult = useMemo(() => {
    if (mode !== 'source' || !searchOpen || !searchQuery) {
      return { matches: [] as TextMatch[], byLine: new Map<number, TextMatch[]>() };
    }
    return findLineMatches(visibleLines, searchQuery);
  }, [mode, searchOpen, searchQuery, visibleLines]);

  const matchCount = searchResult.matches.length;
  const safeActiveMatchIdx =
    matchCount > 0 ? ((activeMatchIdx % matchCount) + matchCount) % matchCount : 0;
  const activeLineIdx =
    matchCount > 0 ? searchResult.matches[safeActiveMatchIdx]?.lineIdx : undefined;

  useEffect(() => {
    if (mode !== 'source' || activeLineIdx === undefined) return;
    const lineEl = lineRefs.current.get(activeLineIdx);
    lineEl?.scrollIntoView?.({ block: 'center' });
  }, [mode, activeLineIdx, safeActiveMatchIdx]);

  const handleStepMatch = useCallback(
    (delta: number) => {
      if (matchCount === 0) return;
      setActiveMatchIdx((prev) => (prev + delta + matchCount) % matchCount);
    },
    [matchCount]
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
              <span
                title="Sandboxed preview (scripts disabled)"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] sm:px-2.5"
              >
                <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">Sandboxed</span>
                <span className="hidden sm:inline">Sandboxed (no scripts)</span>
              </span>
            ),
          },
        ]}
        search={
          mode === 'source'
            ? {
                open: searchOpen,
                onOpenChange: setSearchOpen,
                query: searchQuery,
                onQueryChange: (next) => {
                  setSearchQuery(next);
                  setActiveMatchIdx(0);
                },
                matchCount,
                activeMatchIndex: safeActiveMatchIdx,
                onStepMatch: handleStepMatch,
                placeholder: 'Search HTML source...',
                ariaLabel: 'Search in HTML source',
                countTestId: 'web-search-count',
                registerEscapeHandler,
              }
            : undefined
        }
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
            className={`min-h-0 flex-1 overflow-auto overscroll-contain touch-pan-x touch-pan-y bg-[var(--surface-inset)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)] ${
              searchOpen ? 'pt-14 scroll-pt-14' : ''
            }`.trim()}
          >
            {visibleLines.map((line, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  if (el) {
                    lineRefs.current.set(idx, el);
                  } else {
                    lineRefs.current.delete(idx);
                  }
                }}
                className="flex gap-3"
              >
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
                    ? renderTokensWithSearch(
                        tokenizedLines[idx],
                        searchResult.byLine.get(idx),
                        safeActiveMatchIdx
                      )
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
