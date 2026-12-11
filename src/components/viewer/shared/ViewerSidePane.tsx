import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { ModalSideDrawer } from '@/components/ui/ModalSideDrawer';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

export interface ViewerSidePaneProps {
  open: boolean;
  side: 'left' | 'right';
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  closeLabel: string;
  onClose: () => void;
  registerEscapeHandler?: RegisterEscapeHandler;
  desktopWidthClassName?: string;
  desktopTestId?: string;
  children: ReactNode;
}

export function ViewerSidePane({
  open,
  side,
  title,
  subtitle,
  icon,
  closeLabel,
  onClose,
  registerEscapeHandler,
  desktopWidthClassName = 'w-64',
  desktopTestId,
  children,
}: ViewerSidePaneProps) {
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  const handleClose = useCallback(() => {
    onCloseRef.current();
  }, []);

  useEffect(() => {
    if (!open || !registerEscapeHandler) return undefined;
    return registerEscapeHandler(() => {
      onCloseRef.current();
      return true;
    });
  }, [open, registerEscapeHandler]);

  return (
    <ModalSideDrawer
      open={open}
      side={side}
      title={title}
      subtitle={subtitle}
      icon={icon}
      closeLabel={closeLabel}
      onClose={handleClose}
      breakpointClassName=""
      panelWidthClassName={`w-[min(280px,84%)] md:${desktopWidthClassName}`}
      panelTestId={desktopTestId}
    >
      <div className="overscroll-contain">{children}</div>
    </ModalSideDrawer>
  );
}
