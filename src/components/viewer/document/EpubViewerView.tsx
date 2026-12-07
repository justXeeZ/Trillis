import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import { ReadingTintToggle } from '@/components/viewer/shared/ReadingTintToggle';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerLoadingState } from '@/components/viewer/shared/ViewerLoadingState';
import { ViewerSearchBar } from '@/components/viewer/shared/ViewerSearchBar';
import { ViewerSidePane } from '@/components/viewer/shared/ViewerSidePane';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerToolbarButton } from '@/components/viewer/shared/ViewerToolbarButton';
import type { ReadingTint, ViewerRenderProps } from '@/components/viewer/viewerTypes';
import { BRAND } from '@/config/brand';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import {
  parseEpubArchive,
  type EpubTocItem,
  type ParsedEpubBook,
} from './epubParser';

type EpubStatus = 'loading' | 'ready' | 'error';

const MIN_FONT_SIZE = 13;
const MAX_FONT_SIZE = 24;
const DEFAULT_FONT_SIZE = 16;
const FONT_STEP = 2;

function escapeSelectorId(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/["\\#.:[\]()]/g, '\\$&');
}

interface TocListProps {
  items: EpubTocItem[];
  activeChapterIndex: number;
  onSelect: (chapterIndex: number, fragment?: string) => void;
  depth?: number;
}

function TocList({ items, activeChapterIndex, onSelect, depth = 0 }: TocListProps) {
  if (items.length === 0) return null;

  return (
    <ul className={depth > 0 ? 'mt-0.5 space-y-0.5 border-l border-[var(--border-subtle)] pl-2.5' : 'space-y-0.5'}>
      {items.map((item) => {
        const isActive = item.chapterIndex === activeChapterIndex && !item.fragment;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item.chapterIndex, item.fragment)}
              className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                isActive
                  ? 'bg-[var(--accent-purple-soft-bg)] font-semibold text-[var(--accent-purple-text)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="line-clamp-2">{item.label}</span>
            </button>
            {item.children.length > 0 && (
              <TocList
                items={item.children}
                activeChapterIndex={activeChapterIndex}
                onSelect={onSelect}
                depth={depth + 1}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function EpubViewerView({
  source,
  onDownload,
  registerEscapeHandler,
  errorFallback,
}: ViewerRenderProps) {
  const [status, setStatus] = useState<EpubStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [book, setBook] = useState<ParsedEpubBook | null>(null);
  const [activeChapterIndex, setActiveChapterIndex] = useState<number>(0);
  const [pendingFragment, setPendingFragment] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState<boolean>(false);
  const [fontSizePx, setFontSizePx] = useState<number>(DEFAULT_FONT_SIZE);
  const [tint, setTint] = useState<ReadingTint>('original');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeMatchIdx, setActiveMatchIdx] = useState<number>(0);
  const [pendingExternalUrl, setPendingExternalUrl] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const trackedBlobUrlsRef = useRef<Set<string>>(new Set());

  const storedBlob = source.kind === 'stored' ? source.blob : null;
  const magicWarning = source.kind === 'stored' ? source.magicWarning : undefined;

  useEffect(() => {
    const trackedUrls = trackedBlobUrlsRef.current;

    const revokeAllTracked = () => {
      for (const url of trackedUrls) {
        URL.revokeObjectURL(url);
      }
      trackedUrls.clear();
    };

    if (!storedBlob) {
      revokeAllTracked();
      setBook(null);
      setStatus('error');
      setErrorMessage('EPUB preview is only available for stored files.');
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    revokeAllTracked();
    setStatus('loading');
    setErrorMessage('');
    setBook(null);
    setActiveChapterIndex(0);
    setPendingFragment(null);

    const loadBook = async () => {
      try {
        const parsed = await parseEpubArchive(storedBlob, { signal: controller.signal });
        if (cancelled) {
          for (const url of parsed.blobUrls) {
            URL.revokeObjectURL(url);
          }
          return;
        }
        for (const url of parsed.blobUrls) {
          trackedUrls.add(url);
        }
        setBook(parsed);
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to open this EPUB book.';
        setErrorMessage(msg);
        setStatus('error');
      }
    };

    void loadBook();

    return () => {
      cancelled = true;
      controller.abort();
      revokeAllTracked();
    };
  }, [storedBlob]);

  useEffect(() => {
    if (!tocOpen) return;
    return registerEscapeHandler(() => {
      setTocOpen(false);
      return true;
    });
  }, [tocOpen, registerEscapeHandler]);

  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (!scrollContainer) return;
    if (pendingFragment) {
      const escaped = escapeSelectorId(pendingFragment);
      const target =
        scrollContainer.querySelector(`[id="${escaped}"]`) ??
        scrollContainer.querySelector(`[name="${escaped}"]`);
      if (target instanceof HTMLElement && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setPendingFragment(null);
        return;
      }
      setPendingFragment(null);
    }
    scrollContainer.scrollTop = 0;
  }, [activeChapterIndex, pendingFragment, status]);

  const navigateToChapter = useCallback(
    (index: number, fragment?: string) => {
      if (!book || index < 0 || index >= book.chapters.length) return;
      setActiveChapterIndex(index);
      setPendingFragment(fragment ?? null);
    },
    [book]
  );

  const handleMobileTocSelect = useCallback(
    (index: number, fragment?: string) => {
      navigateToChapter(index, fragment);
      setTocOpen(false);
    },
    [navigateToChapter]
  );

  const handleProseClick = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      const anchor = e.target instanceof Element ? e.target.closest('a') : null;
      if (!anchor) return;
      e.preventDefault();

      const rawHref = (anchor.getAttribute('href') ?? '').trim();
      if (!rawHref || rawHref === '#') return;

      if (rawHref.startsWith('#epub-chapter-')) {
        const rest = rawHref.slice('#epub-chapter-'.length);
        const sepIdx = rest.indexOf('::');
        const idxStr = sepIdx >= 0 ? rest.slice(0, sepIdx) : rest;
        const encodedFrag = sepIdx >= 0 ? rest.slice(sepIdx + 2) : '';
        const targetIdx = Number.parseInt(idxStr, 10);
        if (Number.isFinite(targetIdx)) {
          let frag: string | undefined;
          if (encodedFrag) {
            try {
              frag = decodeURIComponent(encodedFrag);
            } catch {
              frag = encodedFrag;
            }
          }
          navigateToChapter(targetIdx, frag);
        }
        return;
      }

      if (rawHref.startsWith('#')) {
        const rawFrag = rawHref.slice(1);
        const scrollContainer = scrollRef.current;
        if (scrollContainer && rawFrag) {
          let decoded = rawFrag;
          try {
            decoded = decodeURIComponent(rawFrag);
          } catch {
            decoded = rawFrag;
          }
          const escaped = escapeSelectorId(decoded);
          const match =
            scrollContainer.querySelector(`[id="${escaped}"]`) ??
            scrollContainer.querySelector(`[name="${escaped}"]`);
          if (match instanceof HTMLElement && typeof match.scrollIntoView === 'function') {
            match.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
        return;
      }

      const safeUrl = normalizeSafeHttpUrl(rawHref);
      if (safeUrl) {
        setPendingExternalUrl(safeUrl);
      }
    },
    [navigateToChapter]
  );

  const chapterSearchMatches = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle || !book) return [] as number[];
    const matchingChapterIndices: number[] = [];
    for (let i = 0; i < book.chapters.length; i += 1) {
      const plainText = book.chapters[i].html.replace(/<[^>]+>/g, ' ').toLowerCase();
      if (plainText.includes(needle)) {
        matchingChapterIndices.push(i);
      }
    }
    return matchingChapterIndices;
  }, [book, searchQuery]);

  const safeActiveMatchIdx =
    chapterSearchMatches.length > 0
      ? ((activeMatchIdx % chapterSearchMatches.length) + chapterSearchMatches.length) %
        chapterSearchMatches.length
      : 0;

  const handleStepMatch = useCallback(
    (delta: number) => {
      if (chapterSearchMatches.length === 0) return;
      const nextIdx =
        (safeActiveMatchIdx + delta + chapterSearchMatches.length) %
        chapterSearchMatches.length;
      setActiveMatchIdx(nextIdx);
      setActiveChapterIndex(chapterSearchMatches[nextIdx]);
    },
    [chapterSearchMatches, safeActiveMatchIdx]
  );

  if (source.kind !== 'stored') {
    return (
      errorFallback ?? (
        <ViewerErrorCard
          title="Preview unavailable"
          message="EPUB book preview is only available for stored files."
        />
      )
    );
  }

  if (status === 'error') {
    return (
      <ViewerErrorCard
        title="Unable to open EPUB book"
        message={errorMessage}
        onDownload={onDownload}
      />
    );
  }

  const totalChapters = book?.chapters.length ?? 0;
  const activeChapter =
    book && book.chapters[activeChapterIndex] ? book.chapters[activeChapterIndex] : null;

  const tintWrapperClass =
    tint === 'dark'
      ? 'dark bg-[var(--surface-1)] text-[var(--text-primary)]'
      : tint === 'cream'
        ? 'bg-[var(--viewer-cream-bg)] text-[var(--viewer-cream-ink)]'
        : 'bg-[var(--surface-1)] text-[var(--text-primary)]';

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-[var(--surface-1)]">
      <ViewerToolbar
        left={
          <div className="flex min-w-0 items-center gap-2">
            <ViewerToolbarButton
              active={tocOpen}
              onClick={() => setTocOpen((prev) => !prev)}
              aria-expanded={tocOpen}
              aria-label="Toggle table of contents"
            >
              <List className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Contents</span>
            </ViewerToolbarButton>

            {totalChapters > 0 && (
              <span
                data-testid="epub-chapter-indicator"
                className="truncate font-medium text-[var(--text-secondary)] tabular-nums"
              >
                Chapter {activeChapterIndex + 1} of {totalChapters}
              </span>
            )}
          </div>
        }
        center={
          <div className="flex items-center gap-1" role="group" aria-label="Font size">
            <button
              type="button"
              onClick={() => setFontSizePx((s) => Math.max(MIN_FONT_SIZE, s - FONT_STEP))}
              disabled={fontSizePx <= MIN_FONT_SIZE}
              aria-label="Decrease font size"
              className={`${TOUCH_TARGET_44_CLASS} inline-flex h-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] px-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
            >
              A-
            </button>
            <span className="min-w-[2.75rem] text-center font-mono text-xs tabular-nums text-[var(--text-muted)]">
              {fontSizePx}px
            </span>
            <button
              type="button"
              onClick={() => setFontSizePx((s) => Math.min(MAX_FONT_SIZE, s + FONT_STEP))}
              disabled={fontSizePx >= MAX_FONT_SIZE}
              aria-label="Increase font size"
              className={`${TOUCH_TARGET_44_CLASS} inline-flex h-7 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] px-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
            >
              A+
            </button>
          </div>
        }
        right={
          <div className="flex flex-wrap items-center gap-1.5">
            <ViewerSearchBar
              open={searchOpen}
              onOpenChange={setSearchOpen}
              query={searchQuery}
              onQueryChange={(next) => {
                setSearchQuery(next);
                setActiveMatchIdx(0);
                const needle = next.trim().toLowerCase();
                if (needle && book) {
                  const firstIdx = book.chapters.findIndex((c) =>
                    c.html.replace(/<[^>]+>/g, ' ').toLowerCase().includes(needle)
                  );
                  if (firstIdx >= 0) {
                    setActiveChapterIndex(firstIdx);
                  }
                }
              }}
              matchCount={chapterSearchMatches.length}
              activeMatchIndex={safeActiveMatchIdx}
              onStepMatch={handleStepMatch}
              placeholder="Search chapters..."
              ariaLabel="Search in EPUB"
              registerEscapeHandler={registerEscapeHandler}
            />
            <ReadingTintToggle tint={tint} onChange={setTint} />
          </div>
        }
      />

      {magicWarning && (
        <div
          role="status"
          className="flex items-center gap-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-1.5 text-xs text-[var(--status-warning-text)]"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{magicWarning}</span>
        </div>
      )}

      {status === 'loading' ? (
        <ViewerLoadingState label="Opening EPUB book..." />
      ) : (
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {book && (
            <ViewerSidePane
              open={tocOpen}
              side="left"
              title="Table of Contents"
              subtitle={book.metadata.title}
              icon={<BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />}
              closeLabel="Close table of contents"
              onClose={() => setTocOpen(false)}
              registerEscapeHandler={registerEscapeHandler}
            >
              <nav aria-label="Table of contents">
                <TocList
                  items={book.toc}
                  activeChapterIndex={activeChapterIndex}
                  onSelect={handleMobileTocSelect}
                />
              </nav>
            </ViewerSidePane>
          )}

          <div
            ref={scrollRef}
            data-reading-tint={tint}
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${tintWrapperClass}`}
          >
            <div className="mx-auto flex min-h-full max-w-3xl flex-col px-5 py-6 sm:px-8 sm:py-8">
              {activeChapter ? (
                <article
                  dir="auto"
                  onClick={handleProseClick}
                  data-testid="epub-chapter-prose"
                  style={{ fontSize: `${fontSizePx}px` }}
                  className="flex-1 leading-relaxed text-[var(--text-primary)] [&_a]:text-[var(--accent-purple-text)] [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--border-strong)] [&_blockquote]:pl-4 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-[var(--surface-2)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_h1]:mb-4 [&_h1]:text-[1.6em] [&_h1]:font-bold [&_h1]:leading-tight [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:text-[1.3em] [&_h2]:font-semibold [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-[1.12em] [&_h3]:font-semibold [&_img]:mx-auto [&_img]:my-4 [&_img]:max-h-[70vh] [&_img]:max-w-full [&_img]:rounded-md [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-[var(--surface-2)] [&_pre]:p-3 [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-[var(--border-subtle)] [&_td]:px-2.5 [&_td]:py-1.5 [&_th]:border [&_th]:border-[var(--border-subtle)] [&_th]:bg-[var(--surface-2)] [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6"
                  dangerouslySetInnerHTML={{ __html: activeChapter.html }}
                />
              ) : null}

              {totalChapters > 1 && (
                <footer className="mt-8 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <button
                    type="button"
                    onClick={() => navigateToChapter(activeChapterIndex - 1)}
                    disabled={activeChapterIndex <= 0}
                    className={`${TOUCH_TARGET_44_CLASS} inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
                  >
                    <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Previous chapter</span>
                  </button>

                  <span className="text-xs text-[var(--text-muted)] tabular-nums">
                    {activeChapterIndex + 1} / {totalChapters}
                  </span>

                  <button
                    type="button"
                    onClick={() => navigateToChapter(activeChapterIndex + 1)}
                    disabled={activeChapterIndex >= totalChapters - 1}
                    className={`${TOUCH_TARGET_44_CLASS} inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
                  >
                    <span>Next chapter</span>
                    <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </footer>
              )}
            </div>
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
