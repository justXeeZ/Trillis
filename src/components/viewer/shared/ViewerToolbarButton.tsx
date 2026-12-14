import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';

export interface ViewerToolbarButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  active?: boolean;
  variant?: 'toolbar' | 'pill';
  iconOnly?: boolean;
  className?: string;
  'data-testid'?: string;
  children: ReactNode;
}

export const ViewerToolbarButton = forwardRef<HTMLButtonElement, ViewerToolbarButtonProps>(
  function ViewerToolbarButton(
    {
      active = false,
      variant = 'toolbar',
      iconOnly = false,
      type = 'button',
      className = '',
      children,
      ...rest
    },
    ref
  ) {
    const shapeClass = 'rounded-md';
    const hasCustomPx = /\bpx-/.test(className);
    const sizeClass = iconOnly
      ? 'h-7 w-7 shrink-0 justify-center'
      : `h-7 shrink-0 justify-center gap-1 ${hasCustomPx ? '' : 'px-2'}`.trim();

    const stateClass = active
      ? 'border border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft-bg)] text-[var(--accent-purple-text)]'
      : variant === 'pill'
        ? 'border border-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
        : 'border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]';

    return (
      <button
        ref={ref}
        type={type}
        className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex items-center text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${shapeClass} ${sizeClass} ${stateClass} ${className}`.trim()}
        {...rest}
      >
        {children}
      </button>
    );
  }
);
