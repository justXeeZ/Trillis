import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Braces,
  Code2,
  Database,
  Download,
  FileText,
  Settings,
  Terminal,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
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
import { extractExtension } from '@/lib/materialValidation';
import {
  detectCodeLanguage,
  tokenizeCodeLines,
} from '@/lib/syntaxHighlight';
import { MAX_TEXT_PREVIEW_LINES } from '@/lib/viewerFileClassifier';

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

  const scrollRef = useRef<HTMLDivElement | null>(null);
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

  useViewerKeyboardScroll({
    enabled: source.kind === 'stored' && !textTooLarge,
    scrollElement: scrollRef,
    allowHorizontalScroll: true,
  });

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
    lineEl?.scrollIntoView?.({ block: 'center' });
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
        meta={[
          {
            key: 'lang-meta',
            content: (
              <div className="flex items-center gap-2 font-mono text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[11px] font-semibold uppercase text-[var(--text-primary)]">
                  <LanguageCategoryIcon ext={ext} />
                  <span>{ext}</span>
                </span>
                <span className="tabular-nums">{allLines.length.toLocaleString()} lines</span>
              </div>
            ),
          },
        ]}
        search={{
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
          placeholder: 'Find in file...',
          ariaLabel: 'Search in file',
          countTestId: 'code-search-count',
          registerEscapeHandler,
        }}
        wrap={{
          active: wordWrap,
          onToggle: () => setWordWrap((prev) => !prev),
        }}
        copy={{
          copied,
          onCopy: () => {
            void copy(rawText);
          },
        }}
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

      <div
        ref={scrollRef}
        data-testid="code-scroll-container"
        className={`min-h-0 flex-1 overflow-auto overscroll-none touch-pan-x touch-pan-y bg-[var(--surface-inset)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)] ${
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
