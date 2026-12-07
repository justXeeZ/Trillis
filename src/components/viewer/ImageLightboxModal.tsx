import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { ModalShell } from '@/components/ModalShell';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';
import { ImageViewerView } from '@/components/viewer/image/ImageViewerView';
import type {
  EscapeHandler,
  ExternalDirectViewerSource,
  RegisterEscapeHandler,
} from '@/components/viewer/viewerTypes';
import { isSafeHttpUrl } from '@/lib/materialValidation';

export interface ImageLightboxModalProps {
  open: boolean;
  srcUrl: string;
  altText: string;
  onClose: () => void;
}

const TRANSITION_MS = 180;

export function ImageLightboxModal({
  open,
  srcUrl,
  altText,
  onClose,
}: ImageLightboxModalProps) {
  const titleId = useId();
  const [escapeHandlers] = useState<EscapeHandler[]>(() => []);
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const raf = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }
    setVisible(false);
    const timer = window.setTimeout(() => setMounted(false), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  const registerEscapeHandler = useCallback<RegisterEscapeHandler>(
    (handler) => {
      escapeHandlers.push(handler);
      return () => {
        const idx = escapeHandlers.lastIndexOf(handler);
        if (idx !== -1) {
          escapeHandlers.splice(idx, 1);
        }
      };
    },
    [escapeHandlers]
  );

  const handleEscape = useCallback(() => {
    for (let i = escapeHandlers.length - 1; i >= 0; i -= 1) {
      if (escapeHandlers[i]()) {
        return;
      }
    }
    onClose();
  }, [escapeHandlers, onClose]);

  const safeSrcUrl =
    srcUrl.startsWith('blob:') || isSafeHttpUrl(srcUrl) ? srcUrl : '';

  const viewerSource = useMemo<ExternalDirectViewerSource | null>(
    () =>
      safeSrcUrl
        ? {
            kind: 'external-direct',
            url: safeSrcUrl,
            category: 'image',
            providerLabel: 'Image',
          }
        : null,
    [safeSrcUrl]
  );

  if (!mounted || !viewerSource) return null;

  return (
    <ModalShell
      open={mounted}
      onClose={onClose}
      onEscape={handleEscape}
      ariaLabelledBy={titleId}
      maxWidthClass="max-w-5xl"
      backdropClassName={`transition-opacity duration-200 ease-out max-sm:p-2 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      panelClassName={`flex h-[88dvh] sm:h-[min(88dvh,760px)] flex-col overflow-hidden !rounded-xl transition-all duration-200 ease-out ${
        visible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
      }`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-4 py-2.5">
        <h2
          id={titleId}
          className="min-w-0 truncate text-sm font-semibold text-[var(--text-primary)]"
        >
          {altText || 'Image Preview'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image viewer"
          className={`${TOUCH_TARGET_44_CLASS} shrink-0 rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-1)]">
        <ImageViewerView
          key={safeSrcUrl}
          source={viewerSource}
          title={altText || 'Image Preview'}
          registerEscapeHandler={registerEscapeHandler}
        />
      </div>
    </ModalShell>
  );
}
