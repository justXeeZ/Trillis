interface ThemedScreenshotProps {
  lightSrc: string;
  darkSrc: string;
  alt: string;
  caption?: string;
}

function resolvePublicAsset(src: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${src.replace(/^\/+/, '')}`;
}

export function ThemedScreenshot({ lightSrc, darkSrc, alt, caption }: ThemedScreenshotProps) {
  const resolvedLight = resolvePublicAsset(lightSrc);
  const resolvedDark = resolvePublicAsset(darkSrc);

  return (
    <figure className="space-y-2">
      <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] shadow-xs">
        <img
          src={resolvedLight}
          alt={alt}
          loading="lazy"
          className="block w-full dark:hidden"
        />
        <img
          src={resolvedDark}
          alt={alt}
          loading="lazy"
          className="hidden w-full dark:block"
        />
      </div>
      {caption && (
        <figcaption className="text-xs text-[var(--text-muted)]">{caption}</figcaption>
      )}
    </figure>
  );
}
