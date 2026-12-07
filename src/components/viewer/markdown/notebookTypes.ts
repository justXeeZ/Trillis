import { z } from 'zod';
import { isReservedPrototypeKey } from '@/types/course';
import { detectCodeLanguage, type CodeLanguage } from '@/lib/syntaxHighlight';

const StringOrLinesSchema = z.union([z.string(), z.array(z.string())]);

const SafeMetadataSchema = z.record(z.string(), z.unknown()).optional();

const StreamOutputSchema = z.object({
  output_type: z.literal('stream'),
  name: z.string().default('stdout'),
  text: StringOrLinesSchema.default(''),
});

const DisplayOutputSchema = z.object({
  output_type: z.enum(['display_data', 'execute_result']),
  execution_count: z.number().int().nullable().optional(),
  data: z.record(z.string(), z.unknown()).default({}),
  metadata: SafeMetadataSchema,
});

const ErrorOutputSchema = z.object({
  output_type: z.literal('error'),
  ename: z.string().default('Error'),
  evalue: z.string().default(''),
  traceback: z.array(z.string()).default([]),
});

export const NotebookOutputSchema = z.discriminatedUnion('output_type', [
  StreamOutputSchema,
  DisplayOutputSchema,
  ErrorOutputSchema,
]);

export type NotebookOutput = z.infer<typeof NotebookOutputSchema>;

const MarkdownCellSchema = z.object({
  cell_type: z.literal('markdown'),
  id: z.string().optional(),
  source: StringOrLinesSchema.default(''),
  metadata: SafeMetadataSchema,
});

const CodeCellSchema = z.object({
  cell_type: z.literal('code'),
  id: z.string().optional(),
  execution_count: z.number().int().nullable().optional(),
  source: StringOrLinesSchema.default(''),
  outputs: z.array(NotebookOutputSchema).default([]),
  metadata: SafeMetadataSchema,
});

const RawCellSchema = z.object({
  cell_type: z.literal('raw'),
  id: z.string().optional(),
  source: StringOrLinesSchema.default(''),
  metadata: SafeMetadataSchema,
});

export const NotebookCellSchema = z.discriminatedUnion('cell_type', [
  MarkdownCellSchema,
  CodeCellSchema,
  RawCellSchema,
]);

export type NotebookCell = z.infer<typeof NotebookCellSchema>;

const KernelSpecSchema = z
  .object({
    display_name: z.string().optional(),
    language: z.string().optional(),
    name: z.string().optional(),
  })
  .passthrough();

const LanguageInfoSchema = z
  .object({
    name: z.string().optional(),
    file_extension: z.string().optional(),
  })
  .passthrough();

export const NotebookDocumentSchema = z.object({
  nbformat: z.literal(4),
  nbformat_minor: z.number().int().nonnegative().optional(),
  metadata: z
    .object({
      kernelspec: KernelSpecSchema.optional(),
      language_info: LanguageInfoSchema.optional(),
    })
    .passthrough()
    .default({}),
  cells: z.array(NotebookCellSchema),
});

export type NotebookDocument = z.infer<typeof NotebookDocumentSchema>;

export type NotebookParseResult =
  | { ok: true; notebook: NotebookDocument }
  | { ok: false; error: string };

const ALLOWED_RASTER_MIMES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

const BASE64_PAYLOAD_RE = /^[A-Za-z0-9+/]+={0,2}$/;

const LANGUAGE_NAME_TO_EXT = new Map<string, string>([
  ['python', '.py'],
  ['python3', '.py'],
  ['javascript', '.js'],
  ['typescript', '.ts'],
  ['java', '.java'],
  ['c', '.c'],
  ['cpp', '.cpp'],
  ['c++', '.cpp'],
  ['csharp', '.cs'],
  ['go', '.go'],
  ['rust', '.rs'],
  ['sql', '.sql'],
  ['r', '.py'],
  ['julia', '.py'],
  ['json', '.json'],
  ['yaml', '.yaml'],
  ['toml', '.toml'],
  ['xml', '.xml'],
  ['html', '.html'],
]);

export function joinNotebookLines(value: string | readonly string[] | undefined): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.join('');
  return '';
}

export function toSafeMimeMap(
  record: Record<string, unknown> | undefined
): Map<string, unknown> {
  const map = new Map<string, unknown>();
  if (!record) return map;
  for (const key of Object.keys(record)) {
    if (!Object.hasOwn(record, key) || isReservedPrototypeKey(key)) {
      continue;
    }
    map.set(key.toLowerCase(), record[key]);
  }
  return map;
}

export function extractMimeText(mimeMap: Map<string, unknown>, mime: string): string | null {
  const val = mimeMap.get(mime);
  if (typeof val === 'string') return val;
  if (Array.isArray(val) && val.every((item) => typeof item === 'string')) {
    return val.join('');
  }
  return null;
}

export function extractSafeRasterDataUri(
  mimeMap: Map<string, unknown>
): { mime: string; dataUri: string } | null {
  for (const mime of ALLOWED_RASTER_MIMES) {
    const raw = mimeMap.get(mime);
    let rawStr: string | null = null;
    if (typeof raw === 'string') {
      rawStr = raw;
    } else if (Array.isArray(raw) && raw.every((item) => typeof item === 'string')) {
      rawStr = raw.join('');
    }
    if (!rawStr) continue;
    const cleaned = rawStr.replace(/\s+/g, '');
    if (cleaned.length > 0 && BASE64_PAYLOAD_RE.test(cleaned)) {
      return {
        mime,
        dataUri: `data:${mime};base64,${cleaned}`,
      };
    }
  }
  return null;
}

export function getNotebookKernelLabel(notebook: NotebookDocument): string {
  const displayName = notebook.metadata.kernelspec?.display_name?.trim();
  if (displayName) return displayName;
  const langName = notebook.metadata.language_info?.name?.trim();
  if (langName) return langName;
  const kernelLang = notebook.metadata.kernelspec?.language?.trim();
  if (kernelLang) return kernelLang;
  return 'Notebook';
}

export function getNotebookCodeLanguage(notebook: NotebookDocument): CodeLanguage {
  const fileExt = notebook.metadata.language_info?.file_extension?.trim().toLowerCase();
  if (fileExt && fileExt.startsWith('.')) {
    const detected = detectCodeLanguage(`cell${fileExt}`);
    if (detected !== 'plain') return detected;
  }

  const candidates = [
    notebook.metadata.language_info?.name,
    notebook.metadata.kernelspec?.language,
    notebook.metadata.kernelspec?.name,
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const normalized = candidate.trim().toLowerCase();
    const ext = LANGUAGE_NAME_TO_EXT.get(normalized);
    if (ext) {
      return detectCodeLanguage(`cell${ext}`);
    }
  }

  return 'code';
}

export function parseNotebookJson(rawJson: string): NotebookParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'Invalid Jupyter Notebook JSON. The file may be corrupted or truncated.',
    };
  }

  const result = NotebookDocumentSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      error:
        'Unsupported or malformed notebook format. Only nbformat 4.x Jupyter notebooks are supported.',
    };
  }

  return { ok: true, notebook: result.data };
}
