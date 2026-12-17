import { AlertTriangle, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CompactDialog } from '@/components/ui/CompactDialog';
import { DangerButton } from '@/components/ui/DangerButton';

interface UnsavedChangesDialogProps {
  open: boolean;
  courseCode?: string;
  subjectLabel?: string;
  onKeepEditing: () => void;
  onDiscardEdits: () => void;
  onSaveAndLeave: () => void;
}

export function UnsavedChangesDialog({
  open,
  courseCode,
  subjectLabel,
  onKeepEditing,
  onDiscardEdits,
  onSaveAndLeave,
}: UnsavedChangesDialogProps) {
  const targetLabel = subjectLabel || courseCode || 'this course';
  return (
    <CompactDialog
      open={open}
      onClose={onKeepEditing}
      ariaLabel="Unsaved changes"
      maxWidthClass="max-w-md"
      backdropClassName="backdrop-blur-xs"
      panelClassName="shadow-xl"
      icon={<AlertTriangle className="h-5 w-5" />}
      tone="warning"
      title="Unsaved changes"
      showCloseButton={false}
      footerClassName="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2"
      footer={
        <>
          <Button variant="secondary" size="md" onClick={onKeepEditing}>
            Keep Editing
          </Button>
          <DangerButton size="md" onClick={onDiscardEdits}>
            Discard Edits
          </DangerButton>
          <Button
            variant="primary"
            size="md"
            aria-label="Save and leave"
            onClick={onSaveAndLeave}
          >
            <Save className="hidden h-3.5 w-3.5 shrink-0 sm:inline-block" />
            <span>
              Save<span className="hidden sm:inline"> &amp; Leave</span>
            </span>
          </Button>
        </>
      }
    >
      <p className="text-sm text-[var(--text-secondary)]">
        You have unsaved edits to{' '}
        <strong className="font-semibold text-[var(--text-primary)]">
          {targetLabel}
        </strong>
        . Would you like to save your changes or discard them before leaving?
      </p>
    </CompactDialog>
  );
}
