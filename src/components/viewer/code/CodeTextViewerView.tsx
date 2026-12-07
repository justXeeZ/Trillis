import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Braces,
  Check,
  Code2,
  Copy,
  Database,
  Download,
  FileText,
  Settings,
  Terminal,
  WrapText,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerSearchBar } from '@/components/viewer/shared/ViewerSearchBar';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import type { ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { extractExtension } from '@/lib/materialValidation';
import {
  SYNTAX_TOKEN_CLASS,
  detectCodeLanguage,
  tokenizeCodeLines,
  type SyntaxToken,
} from '@/lib/syntaxHighlight';
import { MAX_TEXT_PREVIEW_LINES } from '@/lib/viewerFileClassifier';

const MAX_SEARCH_MATCHES = 5_000;

interface TextMatch {
  matchIndex: number;
  lineIdx: number;
  start: number;
  end: number;
}

function findLineMatches(
  lines: readonly string[],
  rawQuery: string
): {
  matches: TextMatch[];
  byLine: Map<number, TextMatch[]>;
} {
  const matches: TextMatch[] = [];
  const byLine = new Map<number, TextMatch[]>();
  const needle = rawQuery.toLowerCase();
  if (!needle) return { matches, byLine };

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const lowerLine = lines[lineIdx].toLowerCase();
    let pos = 0;
    while (pos < lowerLine.length && matches.length < MAX_SEARCH_MATCHES) {
      const found = lowerLine.indexOf(needle, pos);
      if (found === -1) break;
      const item: TextMatch = {
        matchIndex: matches.length,
        lineIdx,
        start: found,
        end: found + needle.length,
      };
      matches.push(item);
      const list = byLine.get(lineIdx);
      if (list) {
        list.push(item);
      } else {
        byLine.set(lineIdx, [item]);
      }
      pos = found + Math.max(1, needle.length);
    }
    if (matches.length >= MAX_SEARCH_MATCHES) break;
  }

  return { matches, byLine };
}

function renderTokensWithSearch(
  tokens: readonly SyntaxToken[],
  lineMatches: readonly TextMatch[] | undefined,
  activeMatchIndex: number
) {
  if (!lineMatches || lineMatches.length === 0) {
    return tokens.map((token, tokenIdx) => {
      const tokenClass = SYNTAX_TOKEN_CLASS[token.type];
      return tokenClass ? (
        <span key={tokenIdx} className={tokenClass}>
          {token.text}
        </span>
      ) : (
        <Fragment key={tokenIdx}>{token.text}</Fragment>
      );
    });
  }

  let offset = 0;
  return tokens.map((token, tokenIdx) => {
    const tokenStart = offset;
    const tokenEnd = offset + token.text.length;
    offset = tokenEnd;
    const tokenClass = SYNTAX_TOKEN_CLASS[token.type];

    const overlapping = lineMatches.filter(
      (m) => m.end > tokenStart && m.start < tokenEnd
    );
    if (overlapping.length === 0) {
      return tokenClass ? (
        <span key={tokenIdx} className={tokenClass}>
          {token.text}
        </span>
      ) : (
        <Fragment key={tokenIdx}>{token.text}</Fragment>
      );
    }

    const parts: React.ReactNode[] = [];
    let cursor = tokenStart;

    for (const match of overlapping) {
      const sliceStart = Math.max(tokenStart, match.start);
      const sliceEnd = Math.min(tokenEnd, match.end);
      if (sliceStart > cursor) {
        const plainSlice = token.text.slice(cursor - tokenStart, sliceStart - tokenStart);
        parts.push(
          tokenClass ? (
            <span key={`${tokenIdx}-p-${cursor}`} className={tokenClass}>
              {plainSlice}
            </span>
          ) : (
            <Fragment key={`${tokenIdx}-p-${cursor}`}>{plainSlice}</Fragment>
          )
        );
      }

      const matchSlice = token.text.slice(sliceStart - tokenStart, sliceEnd - tokenStart);
      const isActive = match.matchIndex === activeMatchIndex;
      parts.push(
        <mark
          key={`${tokenIdx}-m-${match.matchIndex}-${sliceStart}`}
          data-active-match={isActive ? 'true' : undefined}
          className={
            isActive
              ? 'rounded-xs bg-[var(--accent-purple)] px-0.5 font-semibold text-[var(--cta-text)]'
              : 'rounded-xs bg-[var(--tag-amber-bg)] text-[var(--tag-amber-text)]'
          }
        >
          {matchSlice}
        </mark>
      );
      cursor = sliceEnd;
    }

    if (cursor < tokenEnd) {
      const tailSlice = token.text.slice(cursor - tokenStart);
      parts.push(
        tokenClass ? (
          <span key={`${tokenIdx}-t-${cursor}`} className={tokenClass}>
            {tailSlice}
          </span>
        ) : (
          <Fragment key={`${tokenIdx}-t-${cursor}`}>{tailSlice}</Fragment>
        )
      );
    }

    return <Fragment key={tokenIdx}>{parts}</Fragment>;
  });
}

function LanguageCategoryIcon({ ext }: { ext: string }) {
  if (ext === '.json' || ext === '.js' || ext === '.ts' || ext === '.tsx' || ext === '.jsx') {
    return <Braces className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
  }
  if (ext === '.xml' || ext === '.html' || ext === '.htm' || ext === '.svg') {
    return <Code2 className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
  }
  if (ext === '.sql') {
    return <Database className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
  }
  if (ext === '.yaml' || ext === '.yml' || ext === '.toml') {
    return <Settings className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
  }
  if (ext === '.txt' || ext === '.log') {
    return <FileText className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
  }
  return <Terminal className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
}

export function CodeTextViewerView({
  source,
  title,
  onDownload,
  registerEscapeHandler,
}: ViewerRenderProps) {
  const [wordWrap, setWordWrap] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const { copied, copy } = useCopyToClipboard(2000);

  const fileId = source.kind === 'stored' ? source.fileId : source.url;
  useEffect(() => {
    setSearchOpen(false);
    setSearchQuery('');
    setActiveMatchIdx(0);
  }, [fileId]);

  const fileName = source.kind === 'stored' ? source.fileName : title;
  const rawText = source.kind === 'stored' ? (source.textContent ?? '') : '';
  const textTooLarge = source.kind === 'stored' && Boolean(source.textTooLarge);
  const ext = extractExtension(fileName) || '.txt';
  const isPlainText = ext === '.txt';

  const allLines = useMemo(
    () => (textTooLarge ? [] : rawText.replace(/\r\n/g, '\n').split('\n')),
    [rawText, textTooLarge]
  );

  const isLineTruncated = allLines.length > MAX_TEXT_PREVIEW_LINES;
  const visibleLines = useMemo(
    () => (isLineTruncated ? allLines.slice(0, MAX_TEXT_PREVIEW_LINES) : allLines),
    [allLines, isLineTruncated]
  );

  const language = useMemo(() => detectCodeLanguage(fileName), [fileName]);
  const tokenizedLines = useMemo(
    () => (textTooLarge ? [] : tokenizeCodeLines(visibleLines, language)),
    [visibleLines, language, textTooLarge]
  );

  const searchResult = useMemo(() => {
    if (!searchOpen || !searchQuery) {
      return { matches: [] as TextMatch[], byLine: new Map<number, TextMatch[]>() };
    }
    return findLineMatches(visibleLines, searchQuery);
  }, [searchOpen, searchQuery, visibleLines]);

  const matchCount = searchResult.matches.length;
  const safeActiveMatchIdx =
    matchCount > 0 ? ((activeMatchIdx % matchCount) + matchCount) % matchCount : 0;
  const activeLineIdx =
    matchCount > 0 ? searchResult.matches[safeActiveMatchIdx]?.lineIdx : undefined;

  useEffect(() => {
    if (activeLineIdx === undefined) return;
    const lineEl = lineRefs.current.get(activeLineIdx);
    lineEl?.scrollIntoView?.({ block: 'nearest' });
  }, [activeLineIdx, safeActiveMatchIdx]);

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
        message="This file exceeds the 2 MB in-app preview limit. Download it to inspect the full contents."
        onDownload={onDownload}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <ViewerToolbar
        left={
          <div className="flex items-center gap-2 font-mono text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[11px] font-semibold uppercase text-[var(--text-primary)]">
              <LanguageCategoryIcon ext={ext} />
              <span>{ext}</span>
            </span>
            <span className="tabular-nums">{allLines.length.toLocaleString()} lines</span>
          </div>
        }
        right={
          <>
            <ViewerSearchBar
              open={searchOpen}
              onOpenChange={setSearchOpen}
              query={searchQuery}
              onQueryChange={(next) => {
                setSearchQuery(next);
                setActiveMatchIdx(0);
              }}
              matchCount={matchCount}
              activeMatchIndex={safeActiveMatchIdx}
              onStepMatch={handleStepMatch}
              placeholder="Find in file..."
              ariaLabel="Search in file"
              countTestId="code-search-count"
              registerEscapeHandler={registerEscapeHandler}
            />

            <ViewerToolbarButton
              active={wordWrap}
              aria-pressed={wordWrap}
              onClick={() => setWordWrap((prev) => !prev)}
            >
              <WrapText className="h-3.5 w-3.5" aria-hidden="true" />
              Wrap
            </ViewerToolbarButton>

            <Button
              variant="secondary"
              size="xs"
              touchTarget44
              onClick={() => {
                void copy(rawText);
              }}
              className="gap-1 px-2.5"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span role="status" aria-live="polite">
                {copied ? 'Copied' : 'Copy'}
              </span>
            </Button>
          </>
        }
      />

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

      <div className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[var(--surface-inset)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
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
              dir={isPlainText ? 'auto' : undefined}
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
  );
}
