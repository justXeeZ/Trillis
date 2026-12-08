import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Check, Copy, WrapText } from 'lucide-react';
import 'katex/dist/katex.min.css';
import '@/components/RichMathText.css';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerSearchBar } from '@/components/viewer/shared/ViewerSearchBar';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { parseAnsiSegments } from '@/components/viewer/markdown/ansiParser';
import { renderMarkdownToHtml } from '@/components/viewer/markdown/markdownRenderer';
import {
  extractMimeText,
  extractSafeRasterDataUri,
  getNotebookCodeLanguage,
  joinNotebookLines,
  parseNotebookJson,
  toSafeMimeMap,
  type NotebookOutput,
} from '@/components/viewer/markdown/notebookTypes';
import { BRAND } from '@/config/brand';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { readBlobAsText } from '@/lib/fileRead';
import { sanitizeViewerHtml } from '@/lib/htmlSanitize';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import {
  SYNTAX_TOKEN_CLASS,
  tokenizeCodeLines,
  type CodeLanguage,
} from '@/lib/syntaxHighlight';
import { MAX_ARCHIVE_COMPRESSED_BYTES } from '@/lib/viewerFileClassifier';

const NOTEBOOK_PROSE_CLASSES = [
  'text-sm leading-relaxed text-[var(--text-primary)] break-words',
  '[&_h1]:mt-1 [&_h1]:mb-3 [&_h1]:text-xl [&_h1]:font-bold',
  '[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold',
  '[&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-base [&_h3]:font-semibold',
  '[&_p]:my-2',
  '[&_a]:font-medium [&_a]:text-[var(--accent-purple-text)] [&_a]:underline [&_a]:decoration-dotted [&_a]:underline-offset-2',
  '[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5',
  '[&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--accent-purple)] [&_blockquote]:bg-[var(--surface-2)] [&_blockquote]:px-3 [&_blockquote]:py-1.5 [&_blockquote]:text-[var(--text-secondary)]',
  '[&_code]:rounded [&_code]:border [&_code]:border-[var(--border-subtle)] [&_code]:bg-[var(--surface-inset)] [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em]',
  '[&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:border-[var(--border-subtle)] [&_pre]:bg-[var(--surface-inset)] [&_pre]:p-2.5 [&_pre]:font-mono [&_pre]:text-xs',
  '[&_pre_code]:border-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0',
  '[&_table]:my-2 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-xs',
  '[&_th]:border [&_th]:border-[var(--border-subtle)] [&_th]:bg-[var(--surface-2)] [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold',
  '[&_td]:border [&_td]:border-[var(--border-subtle)] [&_td]:px-2.5 [&_td]:py-1.5',
].join(' ');

function AnsiPreBlock({
  text,
  wordWrap = false,
  className = '',
}: {
  text: string;
  wordWrap?: boolean;
  className?: string;
}) {
  const segments = useMemo(() => parseAnsiSegments(text), [text]);
  return (
    <pre
      className={`overflow-x-auto font-mono text-xs leading-relaxed ${
        wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
      } ${className}`.trim()}
    >
      {segments.map((seg, idx) =>
        seg.styleClass ? (
          <span key={idx} className={seg.styleClass}>
            {seg.text}
          </span>
        ) : (
          <Fragment key={idx}>{seg.text}</Fragment>
        )
      )}
    </pre>
  );
}

function NotebookOutputItem({
  output,
  wordWrap,
  onLinkClick,
}: {
  output: NotebookOutput;
  wordWrap: boolean;
  onLinkClick: (event: MouseEvent<HTMLElement>) => void;
}) {
  if (output.output_type === 'stream') {
    const text = joinNotebookLines(output.text);
    const isStderr = output.name === 'stderr';
    return (
      <div
        className={
          isStderr
            ? 'rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-2 text-[var(--status-danger-text)]'
            : 'rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 text-[var(--text-primary)]'
        }
      >
        <AnsiPreBlock text={text} wordWrap={wordWrap} />
      </div>
    );
  }

  if (output.output_type === 'error') {
    const tracebackText =
      output.traceback.length > 0
        ? output.traceback.join('\n')
        : `${output.ename}: ${output.evalue}`;
    return (
      <div
        role="region"
        aria-label={`Execution error: ${output.ename}`}
        className="rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-2 text-[var(--status-danger-text)]"
      >
        <AnsiPreBlock text={tracebackText} wordWrap={wordWrap} />
      </div>
    );
  }

  const mimeMap = toSafeMimeMap(output.data);
  const rawHtml = extractMimeText(mimeMap, 'text/html');
  const sanitizedHtml = rawHtml
    ? sanitizeViewerHtml(rawHtml, { allowTables: true, allowImages: true })
    : null;
  const rasterImage = extractSafeRasterDataUri(mimeMap);
  const plainText = extractMimeText(mimeMap, 'text/plain');
  const execCount =
    output.output_type === 'execute_result' &&
    output.execution_count !== null &&
    output.execution_count !== undefined
      ? output.execution_count
      : null;

  return (
    <div className="flex flex-col gap-2">
      {execCount !== null && (
        <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
          [Out {execCount}]
        </span>
      )}
      {sanitizedHtml && (
        <div
          dir="auto"
          onClick={onLinkClick}
          className={`${NOTEBOOK_PROSE_CLASSES} rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3`}
          dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        />
      )}
      {rasterImage && (
        <div className="overflow-x-auto">
          <div className="inline-block rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] p-1 dark:bg-white dark:p-2">
            <img
              src={rasterImage.dataUri}
              alt="Notebook plot output"
              className="max-w-full rounded-sm"
            />
          </div>
        </div>
      )}
      {!sanitizedHtml && !rasterImage && plainText !== null && (
        <pre
          className={`overflow-x-auto rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2 font-mono text-xs leading-relaxed text-[var(--text-primary)] ${
            wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
          }`}
        >
          {plainText}
        </pre>
      )}
    </div>
  );
}

function NotebookCodeCell({
  sourceText,
  executionCount,
  codeLang,
  outputs,
  cellIndex,
  wordWrap,
  onLinkClick,
}: {
  sourceText: string;
  executionCount: number | null | undefined;
  codeLang: CodeLanguage;
  outputs: NotebookOutput[];
  cellIndex: number;
  wordWrap: boolean;
  onLinkClick: (event: MouseEvent<HTMLElement>) => void;
}) {
  const { copied, copy } = useCopyToClipboard();
  const lines = useMemo(
    () => sourceText.replace(/\r\n/g, '\n').split('\n'),
    [sourceText]
  );
  const tokenizedLines = useMemo(
    () => tokenizeCodeLines(lines, codeLang),
    [lines, codeLang]
  );

  const badgeLabel =
    executionCount !== null && executionCount !== undefined
      ? `[In ${executionCount}]`
      : '[In  ]';

  return (
    <section
      aria-label={`Code cell ${cellIndex + 1}`}
      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-1.5 text-xs">
        <span className="font-mono font-semibold tabular-nums text-[var(--accent-purple-text)]">
          {badgeLabel}
        </span>
        <Button
          variant="secondary"
          size="xs"
          touchTarget44
          aria-label={`Copy code cell ${cellIndex + 1}`}
          onClick={() => void copy(sourceText)}
          className="gap-1 px-2"
        >
          {copied ? (
            <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>

      <div className="overflow-x-auto bg-[var(--surface-inset)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
        {lines.map((line, lineIdx) => (
          <div key={lineIdx} className={wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'}>
            {line.length > 0
              ? tokenizedLines[lineIdx].map((token, tokIdx) => {
                  const cls = SYNTAX_TOKEN_CLASS[token.type];
                  return cls ? (
                    <span key={tokIdx} className={cls}>
                      {token.text}
                    </span>
                  ) : (
                    <Fragment key={tokIdx}>{token.text}</Fragment>
                  );
                })
              : ' '}
          </div>
        ))}
      </div>

      {outputs.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-1)] p-3">
          {outputs.map((output, outIdx) => (
            <NotebookOutputItem
              key={outIdx}
              output={output}
              wordWrap={wordWrap}
              onLinkClick={onLinkClick}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function NotebookViewerView({
  source,
  onDownload,
  registerEscapeHandler,
  errorFallback,
}: ViewerRenderProps) {
  const [loadedText, setLoadedText] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [pendingExternalUrl, setPendingExternalUrl] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeMatchIdx, setActiveMatchIdx] = useState<number>(0);
  const [wordWrap, setWordWrap] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<Map<number, HTMLElement>>(new Map());

  const storedSource = source.kind === 'stored' ? source : null;

  useEffect(() => {
    setLoadedText(null);
    setReadError(null);
    setPendingExternalUrl(null);

    if (!storedSource) return;

    if (storedSource.textContent !== undefined) {
      setLoadedText(storedSource.textContent);
      return;
    }

    if (storedSource.blob.size > MAX_ARCHIVE_COMPRESSED_BYTES) {
      return;
    }

    let cancelled = false;
    readBlobAsText(storedSource.blob)
      .then((text) => {
        if (!cancelled) {
          setLoadedText(text);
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

  const parsedResult = useMemo(() => {
    if (loadedText === null) return null;
    return parseNotebookJson(loadedText);
  }, [loadedText]);

  const renderedMarkdownCells = useMemo(() => {
    if (!parsedResult?.ok) return new Map<number, string>();
    const map = new Map<number, string>();
    parsedResult.notebook.cells.forEach((cell, idx) => {
      if (cell.cell_type === 'markdown') {
        map.set(idx, renderMarkdownToHtml(joinNotebookLines(cell.source)));
      }
    });
    return map;
  }, [parsedResult]);

  const matchingCellIndices = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle || !parsedResult || !parsedResult.ok) return [] as number[];
    const matches: number[] = [];
    parsedResult.notebook.cells.forEach((cell, idx) => {
      const sourceMatch = joinNotebookLines(cell.source).toLowerCase().includes(needle);
      let outputMatch = false;
      if (!sourceMatch && cell.cell_type === 'code') {
        for (const out of cell.outputs) {
          if (out.output_type === 'stream' && joinNotebookLines(out.text).toLowerCase().includes(needle)) {
            outputMatch = true;
            break;
          }
          if (out.output_type === 'error' && out.traceback.join('\n').toLowerCase().includes(needle)) {
            outputMatch = true;
            break;
          }
        }
      }
      if (sourceMatch || outputMatch) {
        matches.push(idx);
      }
    });
    return matches;
  }, [parsedResult, searchQuery]);

  const safeActiveMatchIdx =
    matchingCellIndices.length > 0
      ? ((activeMatchIdx % matchingCellIndices.length) + matchingCellIndices.length) %
        matchingCellIndices.length
      : 0;
  const activeMatchedCellIdx =
    matchingCellIndices.length > 0 ? matchingCellIndices[safeActiveMatchIdx] : null;

  useEffect(() => {
    if (activeMatchedCellIdx === null) return;
    cellRefs.current.get(activeMatchedCellIdx)?.scrollIntoView?.({
      behavior: 'smooth',
      block: 'center',
    });
  }, [activeMatchedCellIdx]);

  const handleStepMatch = (delta: number) => {
    if (matchingCellIndices.length === 0) return;
    setActiveMatchIdx(
      (prev) => (prev + delta + matchingCellIndices.length) % matchingCellIndices.length
    );
  };

  if (!storedSource) {
    return (
      <>
        {errorFallback ?? (
          <ViewerErrorCard
            title="Preview unavailable"
            message="Jupyter Notebook preview is only supported for stored course files."
          />
        )}
      </>
    );
  }

  if (storedSource.blob.size > MAX_ARCHIVE_COMPRESSED_BYTES) {
    return (
      <ViewerErrorCard
        title="Notebook exceeds 25 MB limit"
        message={`"${storedSource.fileName}" is too large for in-app notebook preview. Download it to open locally.`}
        onDownload={onDownload}
      />
    );
  }

  if (readError) {
    return (
      <ViewerErrorCard
        title="Could not read notebook"
        message={readError}
        onDownload={onDownload}
      />
    );
  }

  if (loadedText === null || parsedResult === null) {
    return <ViewerLoadingState label="Loading notebook..." />;
  }

  if (!parsedResult.ok) {
    return (
      <ViewerErrorCard
        title="Unable to parse notebook"
        message={parsedResult.error}
        onDownload={onDownload}
      />
    );
  }

  const { notebook } = parsedResult;
  const codeLang = getNotebookCodeLanguage(notebook);

  const handleLinkClick = (event: MouseEvent<HTMLElement>) => {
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
      if (!decodedHash || !containerRef.current) return;
      const candidates = containerRef.current.querySelectorAll('[id]');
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
        left={
          <span className="shrink-0 font-mono text-xs text-[var(--text-muted)]">
            {notebook.cells.length} {notebook.cells.length === 1 ? 'cell' : 'cells'}
          </span>
        }
        right={
          <div className="flex items-center gap-1.5">
            <ViewerSearchBar
              open={searchOpen}
              onOpenChange={setSearchOpen}
              query={searchQuery}
              onQueryChange={(next) => {
                setSearchQuery(next);
                setActiveMatchIdx(0);
              }}
              matchCount={matchingCellIndices.length}
              activeMatchIndex={safeActiveMatchIdx}
              onStepMatch={handleStepMatch}
              placeholder="Search cells..."
              ariaLabel="Search in notebook"
              registerEscapeHandler={registerEscapeHandler}
            />
            <ViewerToolbarButton
              active={wordWrap}
              aria-pressed={wordWrap}
              onClick={() => setWordWrap((prev) => !prev)}
            >
              <WrapText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Wrap</span>
            </ViewerToolbarButton>
          </div>
        }
      />

      <div
        ref={containerRef}
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-4 sm:px-6 sm:py-5"
      >
        <div className="mx-auto flex max-w-4xl flex-col gap-4">
          {notebook.cells.length === 0 ? (
            <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-4 text-center text-xs text-[var(--text-muted)]">
              This notebook contains no cells.
            </p>
          ) : (
            notebook.cells.map((cell, idx) => {
              const isMatched = activeMatchedCellIdx === idx;
              const matchRingClass = isMatched
                ? 'rounded-xl ring-2 ring-[var(--accent-purple)] ring-offset-2 ring-offset-[var(--surface-1)]'
                : '';
              if (cell.cell_type === 'markdown') {
                const html = renderedMarkdownCells.get(idx) ?? '';
                return (
                  <article
                    key={cell.id ?? idx}
                    ref={(el) => {
                      if (el) cellRefs.current.set(idx, el);
                      else cellRefs.current.delete(idx);
                    }}
                    dir="auto"
                    onClick={handleLinkClick}
                    className={`${NOTEBOOK_PROSE_CLASSES} px-1 py-1 ${matchRingClass}`.trim()}
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                );
              }

              if (cell.cell_type === 'raw') {
                return (
                  <pre
                    key={cell.id ?? idx}
                    ref={(el) => {
                      if (el) cellRefs.current.set(idx, el);
                      else cellRefs.current.delete(idx);
                    }}
                    dir="auto"
                    className={`overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3 font-mono text-xs text-[var(--text-secondary)] ${
                      wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
                    } ${matchRingClass}`.trim()}
                  >
                    {joinNotebookLines(cell.source)}
                  </pre>
                );
              }

              return (
                <div
                  key={cell.id ?? idx}
                  ref={(el) => {
                    if (el) cellRefs.current.set(idx, el);
                    else cellRefs.current.delete(idx);
                  }}
                  className={matchRingClass}
                >
                  <NotebookCodeCell
                    cellIndex={idx}
                    sourceText={joinNotebookLines(cell.source)}
                    executionCount={cell.execution_count}
                    codeLang={codeLang}
                    outputs={cell.outputs}
                    wordWrap={wordWrap}
                    onLinkClick={handleLinkClick}
                  />
                </div>
              );
            })
          )}
        </div>
      </div>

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
