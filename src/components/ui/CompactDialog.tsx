import type { ReactNode } from 'react';
import { ModalShell } from '@/components/ModalShell';
import { DialogHeader, type DialogHeaderTone } from '@/components/ui/DialogHeader';
import { PinnedPanelLayout } from '@/components/ui/PinnedPanelLayout';

export interface CompactDialogProps {
  open: boolean;
  onClose: () => void;
  closeOnBackdropClick?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  maxWidthClass?: string;
  backdropClassName?: string;
  panelClassName?: string;
  icon: ReactNode;
  tone?: DialogHeaderTone;
  title: string;
  titleId?: string;
  subtitle?: ReactNode;
  showCloseButton?: boolean;
  closeLabel?: string;
  footer?: ReactNode;
  bodyClassName?: string;
  footerClassName?: string;
  children: ReactNode;
}

/**
 * Archetype A compact/utility modal built on ModalShell, DialogHeader, and
 * PinnedPanelLayout. Caps height at 90dvh with a pinned header/footer and an
 * isolated scrollable body.
 */
export function CompactDialog({
  open,
  onClose,
  closeOnBackdropClick = true,
  ariaLabel,
  ariaLabelledBy,
  maxWidthClass = 'max-w-md',
  backdropClassName = '',
  panelClassName = '',
  icon,
  tone = 'accent',
  title,
  titleId,
  subtitle,
  showCloseButton = true,
  closeLabel,
  footer,
  bodyClassName = '',
  footerClassName = 'flex items-center justify-end gap-2',
  children,
}: CompactDialogProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      closeOnBackdropClick={closeOnBackdropClick}
      ariaLabel={ariaLabelledBy ? undefined : (ariaLabel ?? title)}
      ariaLabelledBy={ariaLabelledBy}
      maxWidthClass={maxWidthClass}
      backdropClassName={backdropClassName}
      panelClassName={`flex max-h-[90dvh] flex-col overflow-hidden ${panelClassName}`.trim()}
    >
      <PinnedPanelLayout
        header={
          <DialogHeader
            icon={icon}
            tone={tone}
            title={title}
            titleId={titleId}
            subtitle={subtitle}
            onClose={showCloseButton ? onClose : undefined}
            closeLabel={closeLabel}
            className="mb-0"
          />
        }
        headerClassName="px-4 pt-4 pb-2 sm:px-5 sm:pt-5 sm:pb-2.5 [@media(max-height:540px)]:pt-3 [@media(max-height:540px)]:pb-1.5"
        bodyClassName={`px-4 pt-1 sm:px-5 ${
          footer
            ? 'pb-1'
            : 'pb-4 sm:pb-5 [@media(max-height:540px)]:pb-3'
        } ${bodyClassName}`.trim()}
        footer={footer}
        footerClassName={`px-4 pt-3 pb-4 sm:px-5 sm:pt-3.5 sm:pb-5 [@media(max-height:540px)]:pt-2.5 [@media(max-height:540px)]:pb-3 ${footerClassName}`.trim()}
      >
        {children}
      </PinnedPanelLayout>
    </ModalShell>
  );
}
