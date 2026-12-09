import { useLayoutEffect, useRef, useState } from 'react';
import { AlertCircle, FileArchive, FileUp, Upload } from 'lucide-react';
import { ModalShell } from '@/components/ModalShell';
import { Button } from '@/components/ui/Button';
import { DialogHeader } from '@/components/ui/DialogHeader';
import { FilePickerButton } from '@/components/ui/FilePickerButton';
import { FormField } from '@/components/ui/FormField';
import { fieldInputClass } from '@/components/ui/formFieldStyles';
import {
  parseCourseImport,
  parseCourseZipImport,
  type CourseImportProgress,
} from '@/lib/courseExchange';
import { readBlobAsText } from '@/lib/fileRead';
import { formatBytes, MAX_IMPORT_FILE_BYTES } from '@/lib/materialValidation';
import type { CourseTree } from '@/types/course';

interface ImportCourseDialogProps {
  open: boolean;
  existingSlugs: string[];
  onImported: (course: CourseTree, warnings: string[]) => void;
  onClose: () => void;
}

function isZipFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  return (
    lowerName.endsWith('.zip') ||
    file.type === 'application/zip' ||
    file.type === 'application/x-zip-compressed'
  );
}

export function ImportCourseDialog({
  open,
  existingSlugs,
  onImported,
  onClose,
}: ImportCourseDialogProps) {
  const [jsonText, setJsonText] = useState('');
  const [loadedFile, setLoadedFile] = useState<{ name: string; size: number } | null>(null);
  const [stagedZipFile, setStagedZipFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<CourseImportProgress | null>(null);

  const prevOpenRef = useRef(open);

  useLayoutEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = open;
    if (open !== wasOpen) {
      setError(null);
      setStagedZipFile(null);
      setLoadedFile(null);
      setJsonText('');
      setImportProgress(null);
    }
  }, [open]);

  const handleClose = () => {
    if (importing) return;
    onClose();
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);

    if (isZipFile(file)) {
      if (file.size <= 0) {
        setError('Selected ZIP archive is empty.');
        return;
      }
      setStagedZipFile(file);
      setLoadedFile({ name: file.name, size: file.size });
      setJsonText('');
      return;
    }

    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setError('Course JSON file exceeds the 50 MB import size limit.');
      return;
    }
    try {
      const content = await readBlobAsText(file);
      setStagedZipFile(null);
      setJsonText(content);
      setLoadedFile({ name: file.name, size: file.size });
    } catch {
      setError('Could not read the selected file.');
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setImporting(true);
    setImportProgress(
      stagedZipFile ? { phase: 'reading-archive', completed: 0, total: 0 } : null
    );
    try {
      const result = stagedZipFile
        ? await parseCourseZipImport(stagedZipFile, existingSlugs, (progress) => {
            setImportProgress(progress);
          })
        : await parseCourseImport(jsonText, existingSlugs);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStagedZipFile(null);
      setJsonText('');
      setLoadedFile(null);
      setImportProgress(null);
      onImported(result.course, result.warnings);
      onClose();
    } catch {
      setError('Failed to import course data. Please check browser storage availability.');
    } finally {
      setImporting(false);
      setImportProgress(null);
    }
  };

  const progressPercent =
    importProgress && importProgress.total > 0
      ? Math.round((importProgress.completed / importProgress.total) * 100)
      : importProgress?.phase === 'validating'
        ? 15
        : 5;

  const progressLabel =
    importProgress?.phase === 'extracting' && importProgress.total > 0
      ? `Importing & extracting files (${importProgress.completed} / ${importProgress.total})...`
      : importProgress?.phase === 'validating'
        ? 'Validating course data...'
        : 'Reading archive...';

  return (
    <ModalShell
      open={open}
      onClose={handleClose}
      closeOnBackdropClick={!importing}
      ariaLabel="Import Course"
      maxWidthClass="max-w-lg"
      panelClassName="p-5"
    >
      <DialogHeader
        icon={<Upload className="h-5 w-5" />}
        tone="accent"
        title="Import Course"
        subtitle={
          <>
            Upload a <code className="font-mono">.course.zip</code> archive, a{' '}
            <code className="font-mono">.course.json</code> export, or paste course JSON.
          </>
        }
        onClose={handleClose}
        closeLabel="Close import dialog"
      />

      <div className="space-y-3">
        <div className="dashed-box flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--surface-inset)] px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-xs text-[var(--text-secondary)]">
            {loadedFile ? (
              stagedZipFile ? (
                <FileArchive className="h-4 w-4 shrink-0 text-[var(--accent-purple)]" />
              ) : (
                <FileUp className="h-4 w-4 shrink-0 text-[var(--accent-purple)]" />
              )
            ) : (
              <FileUp className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            )}
            {loadedFile ? (
              <span className="truncate">
                Loaded: {loadedFile.name}{' '}
                <span className="text-[var(--text-muted)]">({formatBytes(loadedFile.size)})</span>
              </span>
            ) : (
              <span>Choose a .course.zip or .course.json file</span>
            )}
          </div>
          {loadedFile ? (
            <Button
              variant="secondary"
              size="xs"
              disabled={importing}
              onClick={() => {
                setLoadedFile(null);
                setStagedZipFile(null);
                setJsonText('');
                setError(null);
              }}
            >
              Remove file
            </Button>
          ) : (
            <FilePickerButton
              accept=".zip,.course.zip,.json,.course.json,application/zip,application/json"
              ariaLabel="Upload course file"
              onFileSelect={(file) => void handleFileChange(file)}
              className="gap-1 rounded px-2.5 text-[var(--text-primary)]"
            >
              <span>Browse File</span>
            </FilePickerButton>
          )}
        </div>

        {!loadedFile && (
          <FormField label="Course JSON" htmlFor="import-course-json">
            <textarea
              id="import-course-json"
              rows={7}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setError(null);
              }}
              placeholder='Paste .course.json envelope or bare course object here...'
              className={fieldInputClass({ size: 'xs', className: 'rounded-md p-2.5 font-mono' })}
            />
          </FormField>
        )}

        {importing && stagedZipFile && (
          <div
            role="status"
            aria-live="polite"
            className="space-y-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-inset)] px-3 py-2.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2 text-[var(--text-primary)]">
              <span className="font-medium">{progressLabel}</span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">
                {progressPercent}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label="Course archive import progress"
              className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]"
            >
              <div
                className="h-full rounded-full bg-[var(--accent-purple)] transition-[width] duration-150 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {importProgress?.currentFileName && (
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {importProgress.currentFileName}
              </p>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-2 text-xs text-[var(--status-danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        <Button variant="secondary" size="md" onClick={handleClose} disabled={importing}>
          Cancel
        </Button>
        <Button
          variant="primary"
          size="md"
          onClick={() => void handleSubmit()}
          disabled={(!loadedFile && !jsonText.trim()) || importing}
          className="font-semibold"
        >
          <Upload className="h-3.5 w-3.5" />
          {importing
            ? stagedZipFile
              ? 'Importing & Extracting...'
              : 'Importing...'
            : 'Import Course'}
        </Button>
      </div>
    </ModalShell>
  );
}
