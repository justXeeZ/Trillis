import type { ReactNode } from 'react';

interface ContentSectionProps {
  id: string;
  className?: string;
  children: ReactNode;
}

export function ContentSection({ id, className = '', children }: ContentSectionProps) {
  return (
    <section
      id={id}
      className={`space-y-5 scroll-mt-32 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 shadow-xs sm:p-6 lg:scroll-mt-24 ${className}`.trim()}
    >
      {children}
    </section>
  );
}
