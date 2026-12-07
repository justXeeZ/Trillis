import { Loader2 } from 'lucide-react';

export interface ViewerLoadingStateProps {
  label?: string;
}

export function ViewerLoadingState({ label = 'Loading file...' }: ViewerLoadingStateProps) {
  return (
    <div
      role="status"
      className="flex min-h-[320px] flex-1 flex-col items-center justify-center gap-2 p-6 text-sm text-[var(--text-secondary)]"
    >
      <Loader2 className="h-6 w-6 animate-spin shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
