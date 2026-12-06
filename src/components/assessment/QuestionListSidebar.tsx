import { AlertCircle, Copy, Plus, Trash2 } from 'lucide-react';
import { ReorderButtons } from '@/components/editor/ReorderButtons';
import { Button } from '@/components/ui/Button';
import { DangerButton } from '@/components/ui/DangerButton';
import { TOUCH_TARGET_COMPACT_CLASS } from '@/components/ui/buttonStyles';
import {
  QUESTION_TYPE_LABELS,
  hasQuestionMathIssues,
} from '@/lib/assessmentBuilderUtils';
import type { AssessmentQuestion } from '@/types/course';

export interface QuestionListSidebarProps {
  questions: AssessmentQuestion[];
  mode: 'exam' | 'assignment';
  activeIndex: number;
  variant?: 'sidebar' | 'mobile-drawer';
  onSelectQuestion: (idx: number) => void;
  onAddQuestion: () => void;
  onMoveQuestion: (idx: number, direction: -1 | 1) => void;
  onDuplicateQuestion: (idx: number) => void;
  onDeleteQuestion: (idx: number) => void;
}

export function QuestionListSidebar({
  questions,
  mode,
  activeIndex,
  variant = 'sidebar',
  onSelectQuestion,
  onAddQuestion,
  onMoveQuestion,
  onDuplicateQuestion,
  onDeleteQuestion,
}: QuestionListSidebarProps) {
  const isMobileDrawer = variant === 'mobile-drawer';

  const content = (
    <>
      <Button
        variant="solid"
        size="sm"
        onClick={onAddQuestion}
        className="mb-3 w-full py-2 font-semibold"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add Question
      </Button>

      <div className={isMobileDrawer ? 'space-y-2' : 'flex-1 space-y-2 overflow-y-auto pr-0.5'}>
        {questions.map((q, idx) => {
          const isSelected = idx === activeIndex;
          const hasLatexIssue = hasQuestionMathIssues(q, mode);
          const preview =
            q.header.text?.trim() ||
            (q.header.imageFile || q.header.imageUrl
              ? '[Image question]'
              : 'Untitled question');

          return (
            <div
              key={q.id}
              className={`rounded-lg border p-2.5 text-left transition-colors ${
                isSelected
                  ? 'border-[var(--recommended-border)] bg-[var(--surface-1)] ring-1 ring-[var(--recommended-border)] shadow-xs'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-1)]/75 hover:bg-[var(--surface-1)]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectQuestion(idx)}
                aria-current={isSelected ? 'true' : undefined}
                className="w-full rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-[var(--text-secondary)]">
                      #{idx + 1}
                    </span>
                    <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                      {QUESTION_TYPE_LABELS[q.type]}
                    </span>
                    {hasLatexIssue && (
                      <span
                        title="LaTeX syntax issue"
                        aria-label={`Question ${idx + 1} has a LaTeX syntax issue`}
                        className="inline-flex items-center text-[var(--status-danger-text)]"
                      >
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {q.points ?? 1} pt
                  </span>
                </div>

                <p className="mt-1 truncate text-xs text-[var(--text-primary)]">
                  {preview}
                </p>
              </button>

              <div className="mt-2 flex items-center justify-end gap-1 max-sm:gap-1.5">
                <ReorderButtons
                  canMoveUp={idx > 0}
                  canMoveDown={idx < questions.length - 1}
                  onMove={(dir) => onMoveQuestion(idx, dir)}
                  upLabel={`Move question ${idx + 1} up`}
                  downLabel={`Move question ${idx + 1} down`}
                />
                <button
                  type="button"
                  aria-label={`Duplicate question ${idx + 1}`}
                  title="Duplicate question"
                  onClick={() => onDuplicateQuestion(idx)}
                  className={`${TOUCH_TARGET_COMPACT_CLASS} inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]`}
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                </button>
                <DangerButton
                  size="xs"
                  touchTargetCompact
                  aria-label={`Delete question ${idx + 1}`}
                  disabled={questions.length <= 1}
                  onClick={() => onDeleteQuestion(idx)}
                  className="h-6 w-6 justify-center !p-0"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </DangerButton>
              </div>
            </div>
          );
        })}
      </div>

      {questions.length === 1 && (
        <p className="mt-2 text-[11px] text-[var(--text-muted)]">
          At least 1 question is required.
        </p>
      )}
    </>
  );

  if (isMobileDrawer) {
    return <div>{content}</div>;
  }

  return (
    <aside className="hidden min-h-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--surface-2)] p-3 md:flex">
      {content}
    </aside>
  );
}
