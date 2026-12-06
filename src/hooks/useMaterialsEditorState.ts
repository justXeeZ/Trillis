import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { AssessmentImportResult } from '@/lib/assessmentExchange';
import { buildAssessmentExport, parseAssessmentImport } from '@/lib/assessmentExchange';
import { downloadBlob } from '@/lib/browserDownload';
import { deriveFileId, slugify } from '@/lib/courseIds';
import { readBlobAsText } from '@/lib/fileRead';
import { deleteFile, putFile } from '@/lib/fileStore';
import {
  EXPECTED_EXTENSIONS_BY_KIND,
  MAX_IMPORT_FILE_BYTES,
  extractExtension,
  validateMaterialFile,
} from '@/lib/materialValidation';
import type { AssessmentBuilderSaveResult } from '@/components/assessment/AssessmentBuilderModal';
import type { LessonResource, ResourceKind } from '@/types/course';

export interface RowFeedback {
  error?: string;
  warning?: string;
  suggestedKind?: ResourceKind;
  autoSuggested?: boolean;
}

export type ResourceMode = 'link' | 'upload' | 'interactive';

export interface PendingModeSwitch {
  index: number;
  key: string;
  nextMode: ResourceMode;
  what: string;
}

function getWarningForExistingFile(
  fileName: string,
  kind: ResourceKind
): { warning?: string; suggestedKind?: ResourceKind } {
  const ext = extractExtension(fileName);
  if (!ext || !EXPECTED_EXTENSIONS_BY_KIND[kind].includes(ext)) {
    const result = validateMaterialFile({ name: fileName, size: 1, type: '' }, kind);
    if (result.ok) return { warning: result.warning, suggestedKind: result.suggestedKind };
  }
  return {};
}

interface UseMaterialsEditorStateOptions {
  resources: LessonResource[];
  courseCode: string;
  onChange: (nextResources: LessonResource[]) => void;
}

export function useMaterialsEditorState({
  resources,
  courseCode,
  onChange,
}: UseMaterialsEditorStateOptions) {
  const rowIdCounterRef = useRef(0);
  const [rowKeys, setRowKeys] = useState<string[]>(() => resources.map((_, idx) => `row-init-${idx}`));
  const [modes, setModes] = useState<Record<string, ResourceMode>>({});
  const [touchedKinds, setTouchedKinds] = useState<Record<string, boolean>>({});
  const [feedbackByRow, setFeedbackByRow] = useState<Record<string, RowFeedback>>({});
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [builderRowIndex, setBuilderRowIndex] = useState<number | null>(null);
  const [pendingModeSwitch, setPendingModeSwitch] = useState<PendingModeSwitch | null>(null);

  const resolvedRowKeys =
    rowKeys.length === resources.length
      ? rowKeys
      : resources.map((_, idx) => rowKeys[idx] ?? `row-sync-${idx}`);

  const resourcesRef = useRef(resources);
  const resolvedRowKeysRef = useRef(resolvedRowKeys);
  const isMountedRef = useRef(true);
  const rowOpSeqRef = useRef<Record<string, number>>({});

  useEffect(() => {
    resourcesRef.current = resources;
    resolvedRowKeysRef.current = resolvedRowKeys;
  }, [resources, resolvedRowKeys]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const getMode = (key: string, res: LessonResource): ResourceMode => {
    if (modes[key]) return modes[key];
    if (res.assessment) return 'interactive';
    if (res.file) return 'upload';
    return 'link';
  };

  const updateRow = (index: number, patch: Partial<LessonResource>) => {
    onChange(resources.map((r, idx) => (idx === index ? { ...r, ...patch } : r)));
  };

  const updateRowByKey = (key: string, patch: Partial<LessonResource>): boolean => {
    const liveIdx = resolvedRowKeysRef.current.indexOf(key);
    if (liveIdx === -1) return false;
    onChange(
      resourcesRef.current.map((r, idx) => (idx === liveIdx ? { ...r, ...patch } : r))
    );
    return true;
  };

  const handleAddMaterial = () => {
    rowIdCounterRef.current += 1;
    const newKey = `row-${rowIdCounterRef.current}`;
    setRowKeys([...resolvedRowKeys, newKey]);
    setModes((prev) => ({ ...prev, [newKey]: 'link' }));
    onChange([...resources, { title: '', kind: 'document', url: '' }]);
  };

  const handleRemoveMaterial = (index: number) => {
    const key = resolvedRowKeys[index];
    setRowKeys(resolvedRowKeys.filter((_, idx) => idx !== index));
    if (builderRowIndex === index) setBuilderRowIndex(null);
    else if (builderRowIndex !== null && builderRowIndex > index) setBuilderRowIndex(builderRowIndex - 1);
    if (key) {
      const omitKey = <T,>(prev: Record<string, T>): Record<string, T> => {
        const next = { ...prev };
        delete next[key];
        return next;
      };
      setModes(omitKey);
      setTouchedKinds(omitKey);
      setFeedbackByRow(omitKey);
    }
    onChange(resources.filter((_, idx) => idx !== index));
  };

  const handleSwapMaterials = (indexA: number, indexB: number) => {
    if (indexA < 0 || indexB < 0 || indexA >= resources.length || indexB >= resources.length || indexA === indexB) return;
    setRowKeys(() => {
      const next = [...resolvedRowKeys];
      [next[indexA], next[indexB]] = [next[indexB], next[indexA]];
      return next;
    });
    const nextResources = [...resources];
    [nextResources[indexA], nextResources[indexB]] = [nextResources[indexB], nextResources[indexA]];
    onChange(nextResources);
  };

  const performSwitchMode = (index: number, key: string, nextMode: ResourceMode) => {
    setModes((prev) => ({ ...prev, [key]: nextMode }));
    setFeedbackByRow((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    const current = resources[index];
    if (!current) return;
    if (nextMode === 'link') {
      updateRow(index, { url: current.url ?? '', file: undefined, assessment: undefined });
    } else if (nextMode === 'upload') {
      updateRow(index, { url: undefined, file: current.file, assessment: undefined });
    } else {
      const nextKind: ResourceKind =
        current.kind === 'exam' || current.kind === 'assignment'
          ? current.kind
          : current.assessment?.mode ?? 'exam';
      updateRow(index, { kind: nextKind, url: undefined, file: undefined, assessment: current.assessment });
    }
  };

  const handleSwitchMode = (index: number, key: string, nextMode: ResourceMode) => {
    const current = resources[index];
    if (!current) return;
    const currentMode = getMode(key, current);
    if (currentMode === nextMode) return;
    if (currentMode === 'interactive' && current.assessment) {
      const count = current.assessment.questions.length;
      setPendingModeSwitch({ index, key, nextMode, what: `interactive assessment (${count} question${count === 1 ? '' : 's'})` });
      return;
    }
    if (currentMode === 'upload' && current.file) {
      setPendingModeSwitch({ index, key, nextMode, what: `uploaded file ("${current.file.name}")` });
      return;
    }
    performSwitchMode(index, key, nextMode);
  };

  const handleKindChange = (index: number, key: string, nextKind: ResourceKind) => {
    setTouchedKinds((prev) => ({ ...prev, [key]: true }));
    const current = resources[index];
    if (!current) return;
    const isInteractiveEligible = nextKind === 'exam' || nextKind === 'assignment';
    if (!isInteractiveEligible && getMode(key, current) === 'interactive') {
      setModes((prev) => ({ ...prev, [key]: 'link' }));
      updateRow(index, { kind: nextKind, assessment: undefined, url: current.url ?? '' });
    } else if (isInteractiveEligible && current.assessment) {
      const nextAssessment =
        nextKind === 'exam'
          ? {
              ...current.assessment,
              mode: nextKind,
              questions: current.assessment.questions.map(({ hint: _hint, ...rest }) => rest),
            }
          : { ...current.assessment, mode: nextKind };
      updateRow(index, {
        kind: nextKind,
        assessment: nextAssessment,
      });
    } else {
      updateRow(index, { kind: nextKind });
    }

    if (current.file) {
      const check = getWarningForExistingFile(current.file.name, nextKind);
      setFeedbackByRow((prev) => ({
        ...prev,
        [key]: check.warning ? { warning: check.warning, suggestedKind: check.suggestedKind } : {},
      }));
    } else {
      setFeedbackByRow((prev) => ({ ...prev, [key]: { ...prev[key], autoSuggested: false } }));
    }
  };

  const applyImportedAssessment = (
    key: string,
    result: Extract<AssessmentImportResult, { ok: true }>
  ) => {
    const liveIdx = resolvedRowKeysRef.current.indexOf(key);
    const current = liveIdx >= 0 ? resourcesRef.current[liveIdx] : undefined;
    if (!current) return;
    const nextKind: ResourceKind = result.kind ?? result.assessment.mode;
    const defaultTitle =
      result.assessment.mode === 'exam' ? 'Interactive Exam' : 'Interactive Assignment';
    const nextTitle = current.title.trim() || result.title?.trim() || defaultTitle;
    const applied = updateRowByKey(key, {
      title: nextTitle,
      kind: nextKind,
      url: undefined,
      file: undefined,
      assessment: result.assessment,
    });
    if (!applied) return;
    setModes((prev) => ({ ...prev, [key]: 'interactive' }));
    setTouchedKinds((prev) => ({ ...prev, [key]: true }));
    setFeedbackByRow((prev) => ({
      ...prev,
      [key]: result.warnings.length > 0 ? { warning: result.warnings.join(' ') } : {},
    }));
  };

  const isRowOpStale = (key: string, seq: number): boolean =>
    !isMountedRef.current ||
    rowOpSeqRef.current[key] !== seq ||
    resolvedRowKeysRef.current.indexOf(key) === -1;

  const processFileUpload = async (index: number, key: string, file: File) => {
    const initial = resources[index];
    if (!initial) return;
    const seq = (rowOpSeqRef.current[key] ?? 0) + 1;
    rowOpSeqRef.current[key] = seq;

    const ext = extractExtension(file.name);
    const looksLikeJson = ext === '.json' || file.type.toLowerCase().includes('json');
    if (looksLikeJson && file.size > 0 && file.size <= MAX_IMPORT_FILE_BYTES) {
      try {
        const content = await readBlobAsText(file);
        if (isRowOpStale(key, seq)) return;
        const imported = await parseAssessmentImport(content, courseCode);
        if (isRowOpStale(key, seq)) return;
        if (imported.ok) {
          applyImportedAssessment(key, imported);
          return;
        }
      } catch {
        if (isRowOpStale(key, seq)) return;
        // Fall through to standard file upload handling for non-assessment or unreadable JSONs
      }
    }

    const liveIdx = resolvedRowKeysRef.current.indexOf(key);
    const current = liveIdx >= 0 ? resourcesRef.current[liveIdx] : undefined;
    if (!current) return;

    const kindWasTouched = Boolean(touchedKinds[key]);
    const validation = validateMaterialFile(file, current.kind);
    if (!validation.ok) {
      setFeedbackByRow((prev) => ({ ...prev, [key]: { error: validation.error } }));
      return;
    }

    const mimeType = file.type || 'application/octet-stream';
    const fileId = deriveFileId(courseCode);
    try {
      await putFile(fileId, file, file.name, mimeType);
    } catch (err) {
      if (isRowOpStale(key, seq)) return;
      const msg = err instanceof Error ? err.message : 'Failed to store uploaded file in IndexedDB.';
      setFeedbackByRow((prev) => ({ ...prev, [key]: { error: msg } }));
      return;
    }

    if (isRowOpStale(key, seq)) {
      void deleteFile(fileId);
      return;
    }

    const latestIdx = resolvedRowKeysRef.current.indexOf(key);
    const latest = latestIdx >= 0 ? resourcesRef.current[latestIdx] : undefined;
    if (!latest) {
      void deleteFile(fileId);
      return;
    }

    const nextKind = kindWasTouched ? latest.kind : validation.suggestedKind;
    const nextTitle = latest.title.trim() ? latest.title : file.name;
    const updated = updateRowByKey(key, {
      title: nextTitle,
      kind: nextKind,
      url: undefined,
      assessment: undefined,
      file: { id: fileId, name: file.name, mimeType, sizeBytes: file.size },
    });
    if (!updated) {
      void deleteFile(fileId);
      return;
    }
    setModes((prev) => ({ ...prev, [key]: 'upload' }));

    if (!kindWasTouched) {
      setFeedbackByRow((prev) => ({ ...prev, [key]: { autoSuggested: true, suggestedKind: validation.suggestedKind } }));
    } else {
      setFeedbackByRow((prev) => ({
        ...prev,
        [key]: validation.warning ? { warning: validation.warning, suggestedKind: validation.suggestedKind } : {},
      }));
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, index: number, key: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingKey(null);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) void processFileUpload(index, key, droppedFile);
  };

  const handleImportFileChange = async (index: number, key: string, file: File | undefined) => {
    const current = resources[index];
    if (!current || !file) return;
    const seq = (rowOpSeqRef.current[key] ?? 0) + 1;
    rowOpSeqRef.current[key] = seq;
    setFeedbackByRow((prev) => ({ ...prev, [key]: {} }));
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setFeedbackByRow((prev) => ({
        ...prev,
        [key]: { error: 'Assessment JSON file exceeds the 50 MB import size limit.' },
      }));
      return;
    }
    let content: string;
    try {
      content = await readBlobAsText(file);
    } catch {
      if (isRowOpStale(key, seq)) return;
      setFeedbackByRow((prev) => ({
        ...prev,
        [key]: { error: 'Could not read the selected assessment JSON file.' },
      }));
      return;
    }
    if (isRowOpStale(key, seq)) return;
    let result;
    try {
      result = await parseAssessmentImport(content, courseCode);
    } catch {
      if (isRowOpStale(key, seq)) return;
      setFeedbackByRow((prev) => ({
        ...prev,
        [key]: { error: 'Failed to import assessment data. Please check browser storage availability.' },
      }));
      return;
    }
    if (isRowOpStale(key, seq)) return;
    if (!result.ok) {
      setFeedbackByRow((prev) => ({ ...prev, [key]: { error: result.error } }));
      return;
    }

    applyImportedAssessment(key, result);
  };

  const handleExportAssessment = async (index: number, key: string) => {
    const current = resources[index];
    if (!current?.assessment) return;
    const warnings: string[] = [];
    try {
      const envelope = await buildAssessmentExport({
        title: current.title.trim() || undefined,
        kind: current.kind === 'exam' || current.kind === 'assignment' ? current.kind : current.assessment.mode,
        assessment: current.assessment,
        onWarning: (warning) => warnings.push(warning),
      });
      const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
      downloadBlob(blob, `${slugify(current.title.trim() || current.assessment.mode) || 'assessment'}.assessment.json`);
      if (warnings.length > 0) setFeedbackByRow((prev) => ({ ...prev, [key]: { warning: warnings.join(' ') } }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to export assessment JSON.';
      setFeedbackByRow((prev) => ({ ...prev, [key]: { error: msg } }));
    }
  };

  const handleBuilderSave = (result: AssessmentBuilderSaveResult) => {
    if (builderRowIndex === null) return;
    const rowKey = resolvedRowKeys[builderRowIndex];
    const current = resources[builderRowIndex];
    if (!current) {
      setBuilderRowIndex(null);
      return;
    }
    const nextKind: ResourceKind = result.suggestedKind ?? result.assessment.mode;
    const defaultTitle = result.assessment.mode === 'exam' ? 'Interactive Exam' : 'Interactive Assignment';
    const nextTitle = result.suggestedTitle?.trim() || current.title.trim() || defaultTitle;
    if (rowKey) {
      setModes((prev) => ({ ...prev, [rowKey]: 'interactive' }));
      setTouchedKinds((prev) => ({ ...prev, [rowKey]: true }));
      setFeedbackByRow((prev) => ({ ...prev, [rowKey]: {} }));
    }
    updateRow(builderRowIndex, { title: nextTitle, kind: nextKind, url: undefined, file: undefined, assessment: result.assessment });
    setBuilderRowIndex(null);
  };

  return {
    resolvedRowKeys, feedbackByRow, draggingKey, setDraggingKey, builderRowIndex, setBuilderRowIndex,
    pendingModeSwitch, getMode,
    handleAddMaterial, handleRemoveMaterial, updateRow, handleSwapMaterials,
    handleSwitchMode, handleKindChange, processFileUpload, handleDrop,
    handleImportFileChange, handleExportAssessment,
    handleRemoveFile: (index: number, key: string) => {
      updateRow(index, { file: undefined });
      setFeedbackByRow((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    handleUseSuggestedKind: (index: number, key: string, nextKind: ResourceKind) => {
      setTouchedKinds((prev) => ({ ...prev, [key]: true }));
      updateRow(index, { kind: nextKind });
      setFeedbackByRow((prev) => ({ ...prev, [key]: {} }));
    },
    handleBuilderSave,
    confirmPendingModeSwitch: () => {
      if (pendingModeSwitch) performSwitchMode(pendingModeSwitch.index, pendingModeSwitch.key, pendingModeSwitch.nextMode);
      setPendingModeSwitch(null);
    },
    cancelPendingModeSwitch: () => setPendingModeSwitch(null),
  };
}
