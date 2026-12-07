import { useCallback, useEffect, useState } from 'react';
import {
  getDocument,
  PasswordException,
  PasswordResponses,
  type PDFDocumentLoadingTask,
  type PDFDocumentProxy,
} from 'pdfjs-dist';
import type { ViewerSource } from '@/components/viewer/viewerTypes';
import { blobToUint8Array } from '@/lib/fileRead';
import { ensurePdfWorkerConfigured } from './pdfWorkerSetup';

export type PdfLoadStatus =
  | 'loading'
  | 'password-required'
  | 'cors-error'
  | 'error'
  | 'ready';

export interface PdfOutlineNode {
  id: string;
  title: string;
  dest: string | Array<unknown> | null;
  url: string | null;
  items: PdfOutlineNode[];
}

export interface PdfSearchMatch {
  pageNumber: number;
  matchIndexOnPage: number;
}

export interface PdfCanvasPool {
  touch: (pageNumber: number, evict: () => void) => void;
  release: (pageNumber: number) => void;
  clear: () => void;
  size: () => number;
}

export const MAX_RENDERED_PDF_CANVASES = 7;

export function createPdfCanvasPool(maxActive = MAX_RENDERED_PDF_CANVASES): PdfCanvasPool {
  const active = new Map<number, () => void>();

  return {
    touch(pageNumber: number, evict: () => void) {
      if (active.has(pageNumber)) {
        active.delete(pageNumber);
      }
      active.set(pageNumber, evict);

      while (active.size > maxActive) {
        const oldest = active.entries().next().value;
        if (!oldest) break;
        const [oldPage, oldEvict] = oldest;
        active.delete(oldPage);
        oldEvict();
      }
    },
    release(pageNumber: number) {
      active.delete(pageNumber);
    },
    clear() {
      const callbacks = Array.from(active.values());
      active.clear();
      for (const evict of callbacks) {
        evict();
      }
    },
    size() {
      return active.size;
    },
  };
}

interface RawOutlineNode {
  title: string;
  dest: string | Array<unknown> | null;
  url: string | null;
  items?: RawOutlineNode[];
}

function normalizeOutlineTree(
  rawItems: RawOutlineNode[] | null | undefined,
  prefix = 'outline'
): PdfOutlineNode[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return [];
  return rawItems.map((item, idx) => {
    const id = `${prefix}-${idx}`;
    return {
      id,
      title: typeof item.title === 'string' && item.title.trim() ? item.title : 'Untitled section',
      dest: item.dest ?? null,
      url: typeof item.url === 'string' ? item.url : null,
      items: normalizeOutlineTree(item.items, id),
    };
  });
}

function isRefProxy(value: unknown): value is { num: number; gen: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'num' in value &&
    'gen' in value &&
    typeof value.num === 'number' &&
    typeof value.gen === 'number'
  );
}

export async function resolvePdfDestinationToPage(
  pdfDoc: PDFDocumentProxy,
  dest: string | Array<unknown> | null
): Promise<number | null> {
  if (!dest) return null;
  try {
    const explicit = typeof dest === 'string' ? await pdfDoc.getDestination(dest) : dest;
    if (!Array.isArray(explicit) || explicit.length === 0) return null;
    const target: unknown = explicit[0];
    if (typeof target === 'number' && Number.isInteger(target)) {
      return Math.min(Math.max(target + 1, 1), pdfDoc.numPages);
    }
    if (isRefProxy(target)) {
      const pageIndex = await pdfDoc.getPageIndex(target);
      if (typeof pageIndex === 'number' && Number.isInteger(pageIndex)) {
        return Math.min(Math.max(pageIndex + 1, 1), pdfDoc.numPages);
      }
    }
    return null;
  } catch {
    return null;
  }
}

function isPasswordError(err: unknown): { matched: boolean; incorrect: boolean } {
  if (err instanceof PasswordException) {
    return {
      matched: true,
      incorrect: err.code === PasswordResponses.INCORRECT_PASSWORD,
    };
  }
  if (typeof err === 'object' && err !== null && 'name' in err && err.name === 'PasswordException') {
    const code = 'code' in err ? err.code : undefined;
    return {
      matched: true,
      incorrect: code === PasswordResponses.INCORRECT_PASSWORD,
    };
  }
  return { matched: false, incorrect: false };
}

function isLikelyCorsOrNetworkError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  if (err instanceof TypeError) return true;
  const name = 'name' in err && typeof err.name === 'string' ? err.name : '';
  if (name === 'ResponseException' || name === 'UnknownErrorException') return true;
  const message = 'message' in err && typeof err.message === 'string' ? err.message : '';
  return /cors|network|fetch|unexpected server response|failed to fetch|cross-origin/i.test(message);
}

export interface UsePdfDocumentResult {
  status: PdfLoadStatus;
  pdfDoc: PDFDocumentProxy | null;
  numPages: number;
  outline: PdfOutlineNode[];
  errorMessage: string | null;
  passwordError: string | null;
  magicWarning: string | undefined;
  submitPassword: (password: string) => void;
}

function destroyPdfResources(
  loadingTask: PDFDocumentLoadingTask | null,
  doc: PDFDocumentProxy | null
): void {
  if (doc) {
    void Promise.resolve(doc.cleanup()).catch(() => {});
  }
  const taskToDestroy = loadingTask ?? doc?.loadingTask ?? null;
  if (taskToDestroy) {
    void Promise.resolve(taskToDestroy.destroy()).catch(() => {});
  }
}

export function usePdfDocument(source: ViewerSource): UsePdfDocumentResult {
  const [passwordState, setPasswordState] = useState<{
    forSource: ViewerSource;
    password: string;
    attempt: number;
  } | null>(null);

  const [state, setState] = useState<{
    status: PdfLoadStatus;
    pdfDoc: PDFDocumentProxy | null;
    numPages: number;
    outline: PdfOutlineNode[];
    errorMessage: string | null;
    passwordError: string | null;
  }>({
    status: 'loading',
    pdfDoc: null,
    numPages: 0,
    outline: [],
    errorMessage: null,
    passwordError: null,
  });

  const activePassword =
    passwordState && passwordState.forSource === source ? passwordState.password : undefined;
  const passwordAttempt =
    passwordState && passwordState.forSource === source ? passwordState.attempt : 0;

  const submitPassword = useCallback(
    (password: string) => {
      setPasswordState((prev) => ({
        forSource: source,
        password,
        attempt: (prev && prev.forSource === source ? prev.attempt : 0) + 1,
      }));
    },
    [source]
  );

  useEffect(() => {
    ensurePdfWorkerConfigured();

    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    let loadedDoc: PDFDocumentProxy | null = null;

    setState({
      status: 'loading',
      pdfDoc: null,
      numPages: 0,
      outline: [],
      errorMessage: null,
      passwordError: null,
    });

    const load = async () => {
      try {
        if (source.kind === 'stored') {
          const bytes = await blobToUint8Array(source.blob);
          if (cancelled) return;
          loadingTask = getDocument({
            data: bytes,
            password: activePassword,
            enableXfa: false,
          });
        } else {
          loadingTask = getDocument({
            url: source.url,
            password: activePassword,
            enableXfa: false,
          });
        }

        const doc = await loadingTask.promise;
        if (cancelled) {
          destroyPdfResources(loadingTask, doc);
          return;
        }
        loadedDoc = doc;

        const rawOutline = await doc.getOutline().catch(() => null);
        if (cancelled) {
          destroyPdfResources(loadingTask, doc);
          loadedDoc = null;
          return;
        }

        setState({
          status: 'ready',
          pdfDoc: doc,
          numPages: doc.numPages,
          outline: normalizeOutlineTree(rawOutline as RawOutlineNode[] | null),
          errorMessage: null,
          passwordError: null,
        });
      } catch (err) {
        if (cancelled) return;

        const pw = isPasswordError(err);
        if (pw.matched) {
          setState({
            status: 'password-required',
            pdfDoc: null,
            numPages: 0,
            outline: [],
            errorMessage: null,
            passwordError:
              pw.incorrect || activePassword !== undefined
                ? 'Incorrect password. Please check and try again.'
                : null,
          });
          return;
        }

        if (source.kind === 'external-direct' && isLikelyCorsOrNetworkError(err)) {
          setState({
            status: 'cors-error',
            pdfDoc: null,
            numPages: 0,
            outline: [],
            errorMessage: 'This PDF host restricts cross-origin in-app preview.',
            passwordError: null,
          });
          return;
        }

        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to open this PDF file. It may be corrupted or unsupported.';
        setState({
          status: 'error',
          pdfDoc: null,
          numPages: 0,
          outline: [],
          errorMessage: message,
          passwordError: null,
        });
      }
    };

    void load();

    return () => {
      cancelled = true;
      destroyPdfResources(loadingTask, loadedDoc);
    };
  }, [source, activePassword, passwordAttempt]);

  const magicWarning = source.kind === 'stored' ? source.magicWarning : undefined;

  return {
    status: state.status,
    pdfDoc: state.pdfDoc,
    numPages: state.numPages,
    outline: state.outline,
    errorMessage: state.errorMessage,
    passwordError: state.passwordError,
    magicWarning,
    submitPassword,
  };
}
