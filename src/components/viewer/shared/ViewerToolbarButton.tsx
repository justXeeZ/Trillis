import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { TOUCH_TARGET_44_CLASS } from '@/components/ui/buttonStyles';

export interface ViewerToolbarButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  active?: boolean;
  variant?: 'toolbar' | 'pill';
  iconOnly?: boolean;
  className?: string;
  children: ReactNode;
}

export function ViewerToolbarButton({
  active = false,
  variant = 'toolbar',
  iconOnly = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ViewerToolbarButtonProps) {
  const shapeClass = variant === 'pill' ? 'rounded-full' : 'rounded-md';
  const sizeClass = iconOnly ? 'h-7 w-7 justify-center' : 'gap-1 px-2 py-1';

  const stateClass = active
    ? variant === 'pill'
      ? 'border border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft-bg)] text-[var(--accent-purple-text)]'
      : 'border border-[var(--accent-purple-border)] bg-[var(--accent-purple-soft-bg)] text-[var(--accent-purple-text)]'
    : variant === 'pill'
      ? 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
      : 'border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]';

  return (
    <button
      type={type}
      className={`${TOUCH_TARGET_44_CLASS} inline-flex items-center text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${shapeClass} ${sizeClass} ${stateClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
