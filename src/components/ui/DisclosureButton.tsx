import type { ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/Button';

export interface DisclosureButtonProps extends Omit<ButtonProps, 'children'> {
  expanded: boolean;
  direction?: 'vertical' | 'left' | 'right';
  children: ReactNode;
}

export function DisclosureButton({
  expanded,
  direction = 'vertical',
  children,
  className = '',
  ...rest
}: DisclosureButtonProps) {
  let icon: ReactNode;
  if (direction === 'left') {
    icon = <ChevronLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  } else if (direction === 'right') {
    icon = <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  } else {
    icon = expanded ? (
      <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    ) : (
      <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    );
  }

  return (
    <Button
      aria-expanded={expanded}
      className={`gap-1 ${className}`.trim()}
      {...rest}
    >
      {children}
      {icon}
    </Button>
  );
}
