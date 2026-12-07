import { TEXT_CODE_EXTENSIONS } from '@/lib/fileStore';
import {
  DANGEROUS_EXTENSIONS,
  DANGEROUS_MIME_TYPES,
  RASTER_IMAGE_MIME_TYPES,
  extractExtension,
  isAllowedRasterImage,
} from '@/lib/materialValidation';

export type ViewerKind =
  | 'video'
  | 'audio'
  | 'image'
  | 'pdf'
  | 'docx'
  | 'epub'
  | 'pptx'
  | 'spreadsheet'
  | 'markdown'
  | 'notebook'
  | 'web-markup'
  | 'code-text'
  | 'unsupported';

export type FileCategory = ViewerKind;

export const MAX_TEXT_PREVIEW_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_TEXT_PREVIEW_LINES = 10_000;
export const MAX_ARCHIVE_COMPRESSED_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_ARCHIVE_UNCOMPRESSED_BYTES = 100 * 1024 * 1024; // 100 MB
export const MAX_ARCHIVE_ENTRY_COUNT = 2_000;

const DANGEROUS_EXT_SET = new Set<string>(DANGEROUS_EXTENSIONS);
const DANGEROUS_MIME_SET = new Set<string>(DANGEROUS_MIME_TYPES);

const VIDEO_EXT_MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.ogv': 'video/ogg',
};

const AUDIO_EXT_MIME: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
  '.weba': 'audio/webm',
};

const IMAGE_EXT_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
};

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const ODS_MIME = 'application/vnd.oasis.opendocument.spreadsheet';
const EPUB_MIME = 'application/epub+zip';

export const CATEGORY_LABELS: Record<ViewerKind, string> = {
  video: 'Video',
  audio: 'Audio',
  image: 'Image',
  pdf: 'PDF',
  docx: 'Word Document',
  epub: 'EPUB Book',
  pptx: 'Slide Deck',
  spreadsheet: 'Spreadsheet',
  markdown: 'Markdown',
  notebook: 'Notebook',
  'web-markup': 'Web Page',
  'code-text': 'Text / Code',
  unsupported: 'File',
};

export const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export interface ClassifiedFileResult {
  category: ViewerKind;
  effectiveMime: string;
  isSvg?: boolean;
}

export function classifyStoredFile(
  name: string,
  mimeType: string
): ClassifiedFileResult {
  const ext = extractExtension(name);
  const normalizedMime = (mimeType || '').split(';')[0].trim().toLowerCase();

  if (DANGEROUS_EXT_SET.has(ext) || DANGEROUS_MIME_SET.has(normalizedMime)) {
    return {
      category: 'unsupported',
      effectiveMime: normalizedMime || 'application/octet-stream',
    };
  }

  if (FALLBACK_ONLY_EXTENSIONS.has(ext)) {
    return {
      category: 'unsupported',
      effectiveMime: normalizedMime || 'application/octet-stream',
    };
  }

  if (ext === '.svg' || normalizedMime === 'image/svg+xml') {
    return {
      category: 'image',
      effectiveMime: 'image/svg+xml',
      isSvg: true,
    };
  }

  if (ext === '.html' || ext === '.htm' || normalizedMime === 'text/html') {
    return {
      category: 'web-markup',
      effectiveMime: 'text/html;charset=utf-8',
    };
  }

  if (
    ext === '.xml' ||
    normalizedMime === 'application/xml' ||
    normalizedMime === 'text/xml'
  ) {
    return {
      category: 'code-text',
      effectiveMime: 'text/plain;charset=utf-8',
    };
  }

  if (normalizedMime === 'application/pdf' || ext === '.pdf') {
    return { category: 'pdf', effectiveMime: 'application/pdf' };
  }

  if (ext === '.docx' || normalizedMime === DOCX_MIME) {
    return { category: 'docx', effectiveMime: DOCX_MIME };
  }

  if (ext === '.epub' || normalizedMime === EPUB_MIME) {
    return { category: 'epub', effectiveMime: EPUB_MIME };
  }

  if (ext === '.pptx' || normalizedMime === PPTX_MIME) {
    return { category: 'pptx', effectiveMime: PPTX_MIME };
  }

  if (
    ext === '.xlsx' ||
    ext === '.ods' ||
    ext === '.csv' ||
    ext === '.tsv' ||
    normalizedMime === XLSX_MIME ||
    normalizedMime === ODS_MIME ||
    normalizedMime === 'text/csv' ||
    normalizedMime === 'application/csv' ||
    normalizedMime === 'text/tab-separated-values'
  ) {
    const effectiveMime =
      ext === '.xlsx' || normalizedMime === XLSX_MIME
        ? XLSX_MIME
        : ext === '.ods' || normalizedMime === ODS_MIME
          ? ODS_MIME
          : ext === '.tsv' || normalizedMime === 'text/tab-separated-values'
            ? 'text/tab-separated-values;charset=utf-8'
            : 'text/csv;charset=utf-8';
    return { category: 'spreadsheet', effectiveMime };
  }

  if (ext === '.md' || normalizedMime === 'text/markdown') {
    return { category: 'markdown', effectiveMime: 'text/markdown;charset=utf-8' };
  }

  if (ext === '.ipynb' || normalizedMime === 'application/x-ipynb+json') {
    return { category: 'notebook', effectiveMime: 'application/x-ipynb+json' };
  }

  if (ext in VIDEO_EXT_MIME || normalizedMime.startsWith('video/')) {
    return {
      category: 'video',
      effectiveMime:
        VIDEO_EXT_MIME[ext] ??
        (normalizedMime && normalizedMime !== 'application/octet-stream'
          ? normalizedMime
          : 'video/mp4'),
    };
  }

  if (normalizedMime.startsWith('audio/') || ext in AUDIO_EXT_MIME) {
    return {
      category: 'audio',
      effectiveMime:
        AUDIO_EXT_MIME[ext] ??
        (normalizedMime && normalizedMime !== 'application/octet-stream'
          ? normalizedMime
          : 'audio/mpeg'),
    };
  }

  if (isAllowedRasterImage(name, normalizedMime)) {
    return {
      category: 'image',
      effectiveMime:
        normalizedMime && RASTER_IMAGE_MIME_TYPES.has(normalizedMime)
          ? normalizedMime
          : (IMAGE_EXT_MIME[ext] ?? 'image/png'),
    };
  }

  if (
    normalizedMime.startsWith('text/') ||
    normalizedMime === 'application/json' ||
    TEXT_CODE_EXTENSIONS.has(ext)
  ) {
    return {
      category: 'code-text',
      effectiveMime: 'text/plain;charset=utf-8',
    };
  }

  return {
    category: 'unsupported',
    effectiveMime: normalizedMime || 'application/octet-stream',
  };
}

const FALLBACK_DESCRIPTIONS: Record<string, { label: string; description: string }> = {
  '.doc': {
    label: 'Legacy Word Document (.doc)',
    description: 'Binary .doc files cannot be previewed in the browser. Download to open in Word or LibreOffice.',
  },
  '.ppt': {
    label: 'Legacy PowerPoint Deck (.ppt)',
    description: 'Binary .ppt files cannot be previewed in the browser. Download to open in PowerPoint or LibreOffice.',
  },
  '.odt': {
    label: 'OpenDocument Text (.odt)',
    description: 'ODT documents are not previewed in-app yet. Download to open in LibreOffice Writer or Word.',
  },
  '.odp': {
    label: 'OpenDocument Presentation (.odp)',
    description: 'ODP slide decks are not previewed in-app yet. Download to open in LibreOffice Impress.',
  },
  '.rtf': {
    label: 'Rich Text Document (.rtf)',
    description: 'RTF files cannot be previewed in-app. Download to open locally.',
  },
  '.zip': {
    label: 'ZIP Archive (.zip)',
    description: 'Compressed archives are packaged for download rather than inline preview.',
  },
  '.tar': {
    label: 'TAR Archive (.tar)',
    description: 'Archive bundles can be downloaded and extracted locally.',
  },
  '.gz': {
    label: 'Gzip Archive (.gz)',
    description: 'Compressed archives can be downloaded and extracted locally.',
  },
  '.7z': {
    label: '7-Zip Archive (.7z)',
    description: 'Compressed archives can be downloaded and extracted locally.',
  },
  '.key': {
    label: 'Apple Keynote Deck (.key)',
    description: 'Keynote presentations require Apple Keynote or iCloud to view.',
  },
  '.djvu': {
    label: 'DjVu Document (.djvu)',
    description: 'DjVu scanned documents require a local DjVu reader.',
  },
  '.mkv': {
    label: 'Matroska Video (.mkv)',
    description: 'MKV containers are not reliably playable across browsers. Download to play in VLC or another local player.',
  },
  '.avi': {
    label: 'AVI Video (.avi)',
    description: 'AVI video containers are not supported by browsers. Download to play locally.',
  },
  '.m3u': {
    label: 'Media Playlist (.m3u)',
    description: 'Playlist index files reference external streams. Download to open in your media player.',
  },
  '.m3u8': {
    label: 'HLS Playlist (.m3u8)',
    description: 'Playlist manifest files can be downloaded to open in a local media player.',
  },
  '.pls': {
    label: 'Audio Playlist (.pls)',
    description: 'Playlist files can be downloaded to open in a local media player.',
  },
};

const FALLBACK_ONLY_EXTENSIONS = new Set(Object.keys(FALLBACK_DESCRIPTIONS));

export function describeFallbackFormat(
  fileName: string,
  mimeType: string
): { label: string; description: string } {
  const ext = extractExtension(fileName);
  if (ext && ext in FALLBACK_DESCRIPTIONS) {
    return FALLBACK_DESCRIPTIONS[ext];
  }
  const suffix = ext ? ` (${ext})` : mimeType ? ` (${mimeType})` : '';
  return {
    label: `Unsupported Format${suffix}`,
    description: 'In-app preview is not available for this file format. Download it to open locally.',
  };
}
