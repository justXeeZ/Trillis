import { useEffect, useState } from 'react';
import { ImageLightboxModal } from '@/components/viewer/ImageLightboxModal';
import { getFile } from '@/lib/fileStore';
import { isSafeHttpUrl } from '@/lib/materialValidation';
import type { StoredFileRef } from '@/types/course';

export interface QuestionHeaderImageProps {
  imageFile?: StoredFileRef;
  imageUrl?: string;
  maxHeightClass?: string;
  altFallback?: string;
  loadingText?: string;
  zoomable?: boolean;
}

export function QuestionHeaderImage({
  imageFile,
  imageUrl,
  maxHeightClass = 'max-h-64',
  altFallback = 'Question illustration',
  loadingText = 'Loading image...',
  zoomable = true,
}: QuestionHeaderImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setLightboxOpen(false);
  }, [imageFile?.id, imageUrl]);

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;

    if (!imageFile?.id) {
      setObjectUrl(null);
      setMissing(false);
      return;
    }

    setObjectUrl(null);
    setMissing(false);

    getFile(imageFile.id)
      .then((record) => {
        if (cancelled) return;
        if (!record) {
          setMissing(true);
          return;
        }
        createdUrl = URL.createObjectURL(record.blob);
        if (cancelled) {
          URL.revokeObjectURL(createdUrl);
          createdUrl = null;
          return;
        }
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setMissing(true);
        }
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
        createdUrl = null;
      }
    };
  }, [imageFile?.id]);

  let resolvedSrc: string | null = null;
  let resolvedAlt = altFallback;
  let isExternalUrl = false;

  if (imageFile) {
    if (!imageFile.id || missing) {
      return (
        <p className="text-xs text-[var(--status-warning-text)]">
          Image &ldquo;{imageFile.name}&rdquo; unavailable in local storage.
        </p>
      );
    }
    if (!objectUrl) {
      return <p className="text-xs text-[var(--text-muted)]">{loadingText}</p>;
    }
    resolvedSrc = objectUrl;
    resolvedAlt = imageFile.name;
  } else if (imageUrl && isSafeHttpUrl(imageUrl)) {
    resolvedSrc = imageUrl.trim();
    isExternalUrl = true;
  }

  if (!resolvedSrc) return null;

  const imgEl = (
    <img
      src={resolvedSrc}
      alt={resolvedAlt}
      referrerPolicy={isExternalUrl ? 'no-referrer' : undefined}
      className={`${maxHeightClass} rounded-lg border border-[var(--border-subtle)] object-contain`.trim()}
    />
  );

  if (!zoomable) {
    return imgEl;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setLightboxOpen(true)}
        aria-label={`View ${resolvedAlt} full size`}
        className="group relative inline-block cursor-zoom-in rounded-lg transition-transform duration-150 hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
      >
        {imgEl}
      </button>

      <ImageLightboxModal
        open={lightboxOpen}
        srcUrl={resolvedSrc}
        altText={resolvedAlt}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
