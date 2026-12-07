import { useCallback, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ViewerSidePane } from '@/components/viewer/shared/ViewerSidePane';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';
import { normalizeSafeHttpUrl } from '@/lib/materialValidation';
import { resolvePdfDestinationToPage, type PdfOutlineNode } from './usePdfDocument';

export interface PdfOutlineDrawerProps {
  open: boolean;
  outline: PdfOutlineNode[];
  pdfDoc: PDFDocumentProxy;
  onSelectPage: (pageNumber: number) => void;
  onExternalLinkClick: (url: string) => void;
  onClose: () => void;
  registerEscapeHandler: RegisterEscapeHandler;
}

interface OutlineTreeListProps {
  items: PdfOutlineNode[];
  depth: number;
  expandedIds: Set<string>;
  activeItemId: string | null;
  onToggleExpand: (id: string) => void;
  onActivateItem: (item: PdfOutlineNode) => void;
}

function OutlineTreeList({
  items,
  depth,
  expandedIds,
  activeItemId,
  onToggleExpand,
  onActivateItem,
}: OutlineTreeListProps) {
  return (
    <ul className={depth > 0 ? 'mt-0.5 space-y-0.5 border-l border-[var(--border-subtle)] pl-2.5' : 'space-y-0.5'}>
      {items.map((item) => {
        const hasChildren = item.items.length > 0;
        const isExpanded = expandedIds.has(item.id);
        const isActive = item.id === activeItemId;
        return (
          <li key={item.id}>
            <div className="flex items-start gap-1">
              {hasChildren ? (
                <button
                  type="button"
                  aria-label={isExpanded ? `Collapse ${item.title}` : `Expand ${item.title}`}
                  aria-expanded={isExpanded}
                  onClick={() => onToggleExpand(item.id)}
                  className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
                >
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              ) : (
                <span className="mt-1 inline-block h-5 w-5 shrink-0" aria-hidden="true" />
              )}

              <button
                type="button"
                onClick={() => onActivateItem(item)}
                className={`min-w-0 flex-1 rounded px-1.5 py-1 text-left text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${
                  isActive
                    ? 'bg-[var(--accent-purple-soft-bg)] font-semibold text-[var(--accent-purple-text)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="line-clamp-2 break-words">{item.title}</span>
              </button>
            </div>

            {hasChildren && isExpanded && (
              <OutlineTreeList
                items={item.items}
                depth={depth + 1}
                expandedIds={expandedIds}
                activeItemId={activeItemId}
                onToggleExpand={onToggleExpand}
                onActivateItem={onActivateItem}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function isMobileViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return !window.matchMedia('(min-width: 768px)').matches;
}

export function PdfOutlineDrawer({
  open,
  outline,
  pdfDoc,
  onSelectPage,
  onExternalLinkClick,
  onClose,
  registerEscapeHandler,
}: PdfOutlineDrawerProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const handleToggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleActivateItem = useCallback(
    (item: PdfOutlineNode) => {
      setActiveItemId(item.id);
      if (item.dest) {
        void resolvePdfDestinationToPage(pdfDoc, item.dest).then((targetPage) => {
          if (targetPage !== null) {
            onSelectPage(targetPage);
            if (isMobileViewport()) {
              onClose();
            }
          }
        });
        return;
      }
      if (item.url) {
        const safeUrl = normalizeSafeHttpUrl(item.url);
        if (safeUrl) {
          onExternalLinkClick(safeUrl);
        }
      }
    },
    [pdfDoc, onSelectPage, onExternalLinkClick, onClose]
  );

  const treeContent =
    outline.length > 0 ? (
      <OutlineTreeList
        items={outline}
        depth={0}
        expandedIds={expandedIds}
        activeItemId={activeItemId}
        onToggleExpand={handleToggleExpand}
        onActivateItem={handleActivateItem}
      />
    ) : (
      <p className="px-1 py-4 text-center text-xs text-[var(--text-muted)]">
        No bookmarks in this PDF.
      </p>
    );

  return (
    <ViewerSidePane
      open={open}
      side="left"
      title="Outline"
      closeLabel="Close outline"
      onClose={onClose}
      registerEscapeHandler={registerEscapeHandler}
    >
      {treeContent}
    </ViewerSidePane>
  );
}
