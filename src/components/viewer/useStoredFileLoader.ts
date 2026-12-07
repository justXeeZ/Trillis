import { useEffect, useState } from 'react';
import { readBlobAsText } from '@/lib/fileRead';
import { getFile } from '@/lib/fileStore';
import { extractExtension } from '@/lib/materialValidation';
import {
  MAX_TEXT_PREVIEW_BYTES,
  classifyStoredFile,
  type ViewerKind,
} from '@/lib/viewerFileClassifier';
import { sniffFileMagic } from '@/lib/viewerMagicBytes';
import type { StoredViewerSource } from '@/components/viewer/viewerTypes';

export type StoredFileLoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; source: StoredViewerSource };

const TEXT_READ_CATEGORIES = new Set<ViewerKind>([
  'code-text',
  'markdown',
  'notebook',
  'web-markup',
]);

const ZIP_MAGIC_CATEGORIES = new Set<ViewerKind>(['docx', 'epub', 'pptx']);

function isCsvOrTsv(fileName: string, mimeType: string): boolean {
  const ext = extractExtension(fileName);
  const normalized = mimeType.split(';')[0].trim().toLowerCase();
  return (
    ext === '.csv' ||
    ext === '.tsv' ||
    normalized === 'text/csv' ||
    normalized === 'application/csv' ||
    normalized === 'text/tab-separated-values'
  );
}

export function useStoredFileLoader(
  isOpen: boolean,
  fileId?: string,
  fileName?: string,
  fileMime?: string
): StoredFileLoadState {
  const [state, setState] = useState<StoredFileLoadState>({ status: 'idle' });

  useEffect(() => {
    if (!isOpen || !fileId) {
      setState({ status: 'idle' });
      return;
    }

    let cancelled = false;
    let createdObjectUrl: string | null = null;
    setState({ status: 'loading' });

    getFile(fileId)
      .then(async (record) => {
        if (cancelled) return;
        if (!record) {
          setState({
            status: 'error',
            message: `"${fileName ?? fileId}" could not be found in local browser storage.`,
          });
          return;
        }

        const resolvedName = record.name || fileName || 'file';
        const resolvedMime = record.mimeType || fileMime || '';
        const classified = classifyStoredFile(resolvedName, resolvedMime);

        let magicWarning: string | undefined;
        if (classified.category === 'pdf') {
          const magic = await sniffFileMagic(record.blob);
          if (cancelled) return;
          if (magic !== 'pdf') {
            magicWarning = 'This file does not appear to have a valid PDF header.';
          }
        } else if (
          ZIP_MAGIC_CATEGORIES.has(classified.category) ||
          (classified.category === 'spreadsheet' && !isCsvOrTsv(resolvedName, resolvedMime))
        ) {
          const magic = await sniffFileMagic(record.blob);
          if (cancelled) return;
          if (magic !== 'zip') {
            magicWarning = 'This file does not appear to be a valid compressed document package.';
          }
        }

        const shouldReadText =
          TEXT_READ_CATEGORIES.has(classified.category) ||
          (classified.category === 'spreadsheet' && isCsvOrTsv(resolvedName, resolvedMime));

        let textContent: string | undefined;
        let textTooLarge = false;
        if (shouldReadText) {
          if (record.sizeBytes > MAX_TEXT_PREVIEW_BYTES) {
            textTooLarge = true;
          } else {
            textContent = await readBlobAsText(record.blob);
            if (cancelled) return;
          }
        }

        const blobForUrl =
          classified.category === 'pdf'
            ? new Blob([record.blob], { type: 'application/pdf' })
            : classified.category === 'code-text'
              ? new Blob([record.blob], { type: 'text/plain;charset=utf-8' })
              : classified.category === 'video' || classified.category === 'audio'
                ? new Blob([record.blob], { type: classified.effectiveMime })
                : !record.blob.type || record.blob.type === 'application/octet-stream'
                  ? new Blob([record.blob], { type: classified.effectiveMime })
                  : record.blob;

        createdObjectUrl = URL.createObjectURL(blobForUrl);
        if (cancelled) {
          URL.revokeObjectURL(createdObjectUrl);
          createdObjectUrl = null;
          return;
        }

        setState({
          status: 'ready',
          source: {
            kind: 'stored',
            fileId: record.id,
            blob: record.blob,
            blobUrl: createdObjectUrl,
            fileName: record.name,
            mimeType: record.mimeType || classified.effectiveMime,
            sizeBytes: record.sizeBytes,
            category: classified.category,
            isSvg: classified.isSvg,
            textContent,
            textTooLarge,
            magicWarning,
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            status: 'error',
            message: `"${fileName ?? fileId}" could not be loaded from local storage.`,
          });
        }
      });

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
        createdObjectUrl = null;
      }
    };
  }, [isOpen, fileId, fileName, fileMime]);

  if (!isOpen || !fileId) {
    return { status: 'idle' };
  }
  if (state.status === 'ready' && state.source.fileId !== fileId) {
    return { status: 'loading' };
  }
  return state;
}
