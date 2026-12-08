import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Check, Copy, Download, WrapText } from 'lucide-react';
import 'katex/dist/katex.min.css';
import '@/components/RichMathText.css';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import {
  PreviewSourceTabs,
  type PreviewSourceMode,
} from '@/components/viewer/shared/PreviewSourceTabs';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerSearchBar } from '@/components/viewer/shared/ViewerSearchBar';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { renderMarkdownToHtml } from '@/components/viewer/markdown/markdownRenderer';
import { BRAND } from '@/config/brand';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { readBlobAsText } from '@/lib/fileRead';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import {
  SYNTAX_TOKEN_CLASS,
  detectCodeLanguage,
  tokenizeCodeLines,
} from '@/lib/syntaxHighlight';
import {
  MAX_TEXT_PREVIEW_BYTES,
  MAX_TEXT_PREVIEW_LINES,
} from '@/lib/viewerFileClassifier';

const PROSE_CLASSES = [
  'mx-auto max-w-3xl text-sm leading-relaxed text-[var(--text-primary)] break-words',
  '[&_h1]:mt-2 [&_h1]:mb-4 [&_h1]:border-b [&_h1]:border-[var(--border-subtle)] [&_h1]:pb-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[var(--text-primary)]',
  '[&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:border-b [&_h2]:border-[var(--border-subtle)] [&_h2]:pb-1.5 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[var(--text-primary)]',
  '[&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-[var(--text-primary)]',
  '[&_h4]:mt-4 [&_h4]:mb-2 [&_h4]:text-base [&_h4]:font-semibold',
  '[&_p]:my-3',
  '[&_a]:font-medium [&_a]:text-[var(--accent-purple-text)] [&_a]:underline [&_a]:decoration-dotted [&_a]:underline-offset-2 hover:[&_a]:opacity-85',
  '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1',
  '[&_li:has(>input[type=checkbox])]:list-none [&_li>input[type=checkbox]]:mr-2 [&_li>input[type=checkbox]]:accent-[var(--accent-purple)]',
  '[&_blockquote]:my-4 [&_blockquote]:rounded-r-md [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--accent-purple)] [&_blockquote]:bg-[var(--surface-2)] [&_blockquote]:px-4 [&_blockquote]:py-2 [&_blockquote]:text-[var(--text-secondary)]',
  '[&_code]:rounded [&_code]:border [&_code]:border-[var(--border-subtle)] [&_code]:bg-[var(--surface-inset)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em]',
  '[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-[var(--border-subtle)] [&_pre]:bg-[var(--surface-inset)] [&_pre]:p-3.5 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:leading-relaxed',
  '[&_pre_code]:border-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit',
  '[&_table]:my-4 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-xs',
  '[&_th]:border [&_th]:border-[var(--border-subtle)] [&_th]:bg-[var(--surface-2)] [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold',
  '[&_td]:border [&_td]:border-[var(--border-subtle)] [&_td]:px-3 [&_td]:py-2',
  '[&_hr]:my-6 [&_hr]:border-[var(--border-subtle)]',
  '[&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-md',
].join(' ');

export function MarkdownViewerView({
  source,
  onDownload,
  registerEscapeHandler,
  errorFallback,
}: ViewerRenderProps) {
  const [mode, setMode] = useState<PreviewSourceMode>('preview');
  const [wordWrap, setWordWrap] = useState(false);
  const [pendingExternalUrl, setPendingExternalUrl] = useState<string | null>(null);
  const [fallbackText, setFallbackText] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewMatchCount, setPreviewMatchCount] = useState<number>(0);
  const [activeMatchIdx, setActiveMatchIdx] = useState<number>(0);
  const proseRef = useRef<HTMLElement | null>(null);
  const [proseEl, setProseEl] = useState<HTMLElement | null>(null);
  const sourceLineRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const { copied, copy } = useCopyToClipboard();

  const handleProseRef = (node: HTMLElement | null) => {
    proseRef.current = node;
    setProseEl(node);
  };

  const storedSource = source.kind === 'stored' ? source : null;

  useEffect(() => {
    setMode('preview');
    setPendingExternalUrl(null);
    setFallbackText(null);
    setReadError(null);

    if (!storedSource || storedSource.textTooLarge || storedSource.textContent !== undefined) {
      return;
    }

    if (storedSource.blob.size > MAX_TEXT_PREVIEW_BYTES) {
      return;
    }

    let cancelled = false;
    readBlobAsText(storedSource.blob)
      .then((text) => {
        if (!cancelled) {
          setFallbackText(text);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReadError(`Unable to read "${storedSource.fileName}".`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [storedSource]);

  const isTooLarge = Boolean(
    storedSource &&
      (storedSource.textTooLarge ||
        (storedSource.textContent === undefined &&
          storedSource.blob.size > MAX_TEXT_PREVIEW_BYTES))
  );

  const rawText = storedSource ? (storedSource.textContent ?? fallbackText) : null;

  const renderedHtml = useMemo(() => {
    if (rawText === null || mode !== 'preview') return '';
    return renderMarkdownToHtml(rawText);
  }, [rawText, mode]);

  const allSourceLines = useMemo(() => {
    if (rawText === null || mode !== 'source') return [];
    return rawText.replace(/\r\n/g, '\n').split('\n');
  }, [rawText, mode]);

  const isSourceTruncated = allSourceLines.length > MAX_TEXT_PREVIEW_LINES;

  const visibleSourceLines = useMemo(
    () =>
      isSourceTruncated ? allSourceLines.slice(0, MAX_TEXT_PREVIEW_LINES) : allSourceLines,
    [allSourceLines, isSourceTruncated]
  );

  const tokenizedSourceLines = useMemo(() => {
    if (!storedSource || mode !== 'source') return [];
    const lang = detectCodeLanguage(storedSource.fileName);
    return tokenizeCodeLines(visibleSourceLines, lang);
  }, [storedSource, mode, visibleSourceLines]);

  const sourceMatchLines = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle || mode !== 'source') return [] as number[];
    const matching: number[] = [];
    for (let i = 0; i < visibleSourceLines.length; i += 1) {
      if (visibleSourceLines[i].toLowerCase().includes(needle)) {
        matching.push(i);
      }
    }
    return matching;
  }, [mode, searchQuery, visibleSourceLines]);

  const activeMatchCount =
    mode === 'preview' ? previewMatchCount : sourceMatchLines.length;
  const safeActiveMatchIdx =
    activeMatchCount > 0
      ? ((activeMatchIdx % activeMatchCount) + activeMatchCount) % activeMatchCount
      : 0;

  useEffect(() => {
    if (proseEl) {
      const prev = proseEl.querySelectorAll('[data-md-search-active="true"]');
      prev.forEach((el) => {
        if (el instanceof HTMLElement) {
          el.removeAttribute('data-md-search-active');
          el.style.outline = '';
          el.style.outlineOffset = '';
          el.style.borderRadius = '';
        }
      });
    }
    if (mode === 'preview') {
      const needle = searchQuery.trim().toLowerCase();
      if (!needle || !proseEl) {
        setPreviewMatchCount(0);
        return;
      }
      const blocks = Array.from(
        proseEl.querySelectorAll('p, h1, h2, h3, h4, li, td, th, blockquote, pre')
      ).filter((el): el is HTMLElement => {
        if (!(el instanceof HTMLElement)) return false;
        return (el.textContent ?? '').toLowerCase().includes(needle);
      });
      setPreviewMatchCount(blocks.length);
      if (blocks.length === 0) return;
      const boundedIdx = ((activeMatchIdx % blocks.length) + blocks.length) % blocks.length;
      const el = blocks[boundedIdx];
      if (el) {
        el.setAttribute('data-md-search-active', 'true');
        el.style.outline = '2px solid var(--accent-purple)';
        el.style.outlineOffset = '2px';
        el.style.borderRadius = '4px';
        el.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      }
    } else {
      setPreviewMatchCount(0);
      const lineIdx = sourceMatchLines[safeActiveMatchIdx];
      if (lineIdx !== undefined) {
        sourceLineRefs.current.get(lineIdx)?.scrollIntoView?.({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }
  }, [mode, proseEl, renderedHtml, searchQuery, activeMatchIdx, sourceMatchLines, safeActiveMatchIdx]);

  const handleStepMatch = (delta: number) => {
    if (activeMatchCount === 0) return;
    setActiveMatchIdx((prev) => (prev + delta + activeMatchCount) % activeMatchCount);
  };

  if (!storedSource) {
    return (
      <>
        {errorFallback ?? (
          <ViewerErrorCard
            title="Preview unavailable"
            message="Markdown preview is only supported for stored course files."
          />
        )}
      </>
    );
  }

  if (isTooLarge) {
    return (
      <ViewerErrorCard
        title="File exceeds 2 MB preview limit"
        message={`"${storedSource.fileName}" is too large for inline Markdown preview. Download it to open locally.`}
        onDownload={onDownload}
      />
    );
  }

  if (readError) {
    return (
      <ViewerErrorCard
        title="Could not load Markdown"
        message={readError}
        onDownload={onDownload}
      />
    );
  }

  if (rawText === null) {
    return <ViewerLoadingState label="Loading Markdown..." />;
  }

  const handleProseClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target instanceof Element ? event.target : null;
    const anchor = target?.closest('a');
    if (!anchor) return;

    event.preventDefault();
    const href = (anchor.getAttribute('href') ?? '').trim();
    if (!href) return;

    if (href.startsWith('#')) {
      const rawHash = href.slice(1);
      let decodedHash = rawHash;
      try {
        decodedHash = decodeURIComponent(rawHash);
      } catch {
        decodedHash = rawHash;
      }
      if (!decodedHash || !proseRef.current) return;
      const candidates = proseRef.current.querySelectorAll('[id]');
      for (const el of candidates) {
        if (el.id === decodedHash || el.id === rawHash) {
          if (typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          break;
        }
      }
      return;
    }

    const safeUrl = normalizeSafeHttpUrl(href);
    if (safeUrl) {
      setPendingExternalUrl(safeUrl);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-1)]">
      <ViewerToolbar
        left={<PreviewSourceTabs mode={mode} onChange={setMode} />}
        right={
          <div className="flex flex-wrap items-center gap-1.5">
            <ViewerSearchBar
              open={searchOpen}
              onOpenChange={setSearchOpen}
              query={searchQuery}
              onQueryChange={(next) => {
                setSearchQuery(next);
                setActiveMatchIdx(0);
              }}
              matchCount={activeMatchCount}
              activeMatchIndex={safeActiveMatchIdx}
              onStepMatch={handleStepMatch}
              placeholder="Search markdown..."
              ariaLabel="Search in Markdown"
              registerEscapeHandler={registerEscapeHandler}
            />
            {mode === 'source' && (
              <ViewerToolbarButton
                active={wordWrap}
                aria-pressed={wordWrap}
                onClick={() => setWordWrap((prev) => !prev)}
              >
                <WrapText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Wrap</span>
              </ViewerToolbarButton>
            )}
            <Button
              variant="secondary"
              size="xs"
              touchTarget44
              onClick={() => void copy(rawText)}
              className="gap-1 px-2.5"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span role="status" aria-live="polite">
                {copied ? 'Copied' : 'Copy'}
              </span>
            </Button>
          </div>
        }
      />

      {mode === 'preview' ? (
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-5 sm:px-8 sm:py-6">
          <article
            ref={handleProseRef}
            dir="auto"
            onClick={handleProseClick}
            className={PROSE_CLASSES}
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {isSourceTruncated && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-2 text-xs text-[var(--status-warning-text)]">
              <span>
                Showing first {MAX_TEXT_PREVIEW_LINES.toLocaleString()} of{' '}
                {allSourceLines.length.toLocaleString()} lines. Download for the full file.
              </span>
              {onDownload && (
                <Button
                  variant="primary"
                  size="xs"
                  onClick={onDownload}
                  className="gap-1 px-2.5 font-semibold"
                >
                  <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
                  Download
                </Button>
              )}
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[var(--surface-inset)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
            {visibleSourceLines.map((line, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  if (el) sourceLineRefs.current.set(idx, el);
                  else sourceLineRefs.current.delete(idx);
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
                  dir="auto"
                >
                  {line.length > 0
                    ? tokenizedSourceLines[idx].map((token, tokenIdx) => {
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

      <ConfirmDialog
        open={Boolean(pendingExternalUrl)}
        variant="external"
        title={`Leaving ${BRAND.shortName}?`}
        description="You are about to open an external link in a new browser tab."
        targetUrl={pendingExternalUrl ?? undefined}
        confirmLabel="Open in new tab"
        onConfirm={() => {
          if (pendingExternalUrl) {
            window.open(pendingExternalUrl, '_blank', 'noopener,noreferrer');
          }
          setPendingExternalUrl(null);
        }}
        onCancel={() => setPendingExternalUrl(null)}
      />
    </div>
  );
}
