import { Plus, Trash2 } from 'lucide-react';
import { MathFieldFeedback } from '@/components/assessment/MathFieldFeedback';
import { Button } from '@/components/ui/Button';
import { DangerButton } from '@/components/ui/DangerButton';
import { fieldInputClass } from '@/components/ui/formFieldStyles';
import { validateMathText } from '@/lib/mathRender';
import type { AssessmentQuestion } from '@/types/course';

export interface QuestionAnswerOptionsEditorProps {
  question: AssessmentQuestion;
  touchedFields: Record<string, boolean>;
  onMarkFieldTouched: (fieldKey: string) => void;
  onClearFieldTouched: (fieldKey: string) => void;
  registerOptionInputRef?: (optionIndex: number, el: HTMLInputElement | null) => void;
  registerAcceptedAnswerInputRef?: (answerIndex: number, el: HTMLInputElement | null) => void;
  onUpdateQuestion: (updater: (prev: AssessmentQuestion) => AssessmentQuestion) => void;
}

export function QuestionAnswerOptionsEditor({
  question,
  touchedFields,
  onMarkFieldTouched,
  onClearFieldTouched,
  registerOptionInputRef,
  registerAcceptedAnswerInputRef,
  onUpdateQuestion,
}: QuestionAnswerOptionsEditorProps) {
  if (question.type === 'mcq' || question.type === 'multi-select') {
    return (
      <div className="space-y-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            {question.type === 'mcq'
              ? 'Options (select 1 correct answer)'
              : 'Options (select all correct answers)'}
          </span>
          <Button
            variant="secondary"
            size="xs"
            onClick={() =>
              onUpdateQuestion((prev) => ({
                ...prev,
                options: [
                  ...(prev.options ?? []),
                  `Option ${(prev.options?.length ?? 0) + 1}`,
                ],
              }))
            }
            className="gap-1"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Add Option
          </Button>
        </div>

        {(question.options ?? []).map((opt, optIdx) => {
          const isChecked = (question.correctIndices ?? []).includes(optIdx);
          const keycap = String.fromCharCode(65 + optIdx);
          const touchKey = `${question.id}:option:${optIdx}`;
          const issue = touchedFields[touchKey] ? validateMathText(opt) : null;

          return (
            <div key={optIdx} className="space-y-1">
              <div
                className={`flex items-center gap-2 rounded-md border p-1.5 transition-colors ${
                  isChecked
                    ? 'border-[var(--recommended-border)] bg-[var(--accent-purple-soft-bg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-1)]'
                }`}
              >
                <input
                  type={question.type === 'mcq' ? 'radio' : 'checkbox'}
                  name={`correct-${question.id}`}
                  checked={isChecked}
                  aria-label={`Mark option ${optIdx + 1} as correct`}
                  onChange={() =>
                    onUpdateQuestion((prev) => {
                      if (prev.type === 'mcq') {
                        return { ...prev, correctIndices: [optIdx] };
                      }
                      const current = new Set(prev.correctIndices ?? []);
                      if (current.has(optIdx)) {
                        current.delete(optIdx);
                      } else {
                        current.add(optIdx);
                      }
                      return {
                        ...prev,
                        correctIndices: Array.from(current).sort((a, b) => a - b),
                      };
                    })
                  }
                  className="ml-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--cta-bg)]"
                />
                <span
                  aria-hidden="true"
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold ${
                    isChecked
                      ? 'border-[var(--recommended-border)] bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)]'
                  }`}
                >
                  {keycap}
                </span>
                <input
                  ref={(el) => registerOptionInputRef?.(optIdx, el)}
                  type="text"
                  aria-label={`Option ${optIdx + 1}`}
                  value={opt}
                  onChange={(e) => {
                    const val = e.target.value;
                    onClearFieldTouched(touchKey);
                    onUpdateQuestion((prev) => ({
                      ...prev,
                      options: (prev.options ?? []).map((o, i) =>
                        i === optIdx ? val : o
                      ),
                    }));
                  }}
                  onBlur={() => onMarkFieldTouched(touchKey)}
                  className={fieldInputClass({ hasError: Boolean(issue) })}
                />
                <DangerButton
                  size="xs"
                  touchTargetCompact
                  aria-label={`Remove option ${optIdx + 1}`}
                  disabled={(question.options?.length ?? 0) <= 2}
                  onClick={() =>
                    onUpdateQuestion((prev) => {
                      const nextOpts = (prev.options ?? []).filter(
                        (_, i) => i !== optIdx
                      );
                      const nextIndices = (prev.correctIndices ?? [])
                        .filter((i) => i !== optIdx)
                        .map((i) => (i > optIdx ? i - 1 : i));
                      return {
                        ...prev,
                        options: nextOpts,
                        correctIndices:
                          prev.type === 'mcq' && nextIndices.length === 0
                            ? [0]
                            : nextIndices,
                      };
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </DangerButton>
              </div>

              <div className="pl-2">
                <MathFieldFeedback value={opt} issue={issue} compact />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (question.type === 'true-false') {
    return (
      <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
        <span className="block text-xs font-semibold text-[var(--text-secondary)]">
          True / False Answer
        </span>
        {[0, 1].map((idx) => {
          const label = question.options?.[idx] ?? (idx === 0 ? 'True' : 'False');
          const checked = (question.correctIndices?.[0] ?? 0) === idx;
          const keycap = String.fromCharCode(65 + idx);
          const touchKey = `${question.id}:option:${idx}`;
          const issue = touchedFields[touchKey] ? validateMathText(label) : null;

          return (
            <div key={idx} className="space-y-1">
              <div
                className={`flex items-center gap-2 rounded-md border p-1.5 transition-colors ${
                  checked
                    ? 'border-[var(--recommended-border)] bg-[var(--accent-purple-soft-bg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-1)]'
                }`}
              >
                <input
                  type="radio"
                  name={`tf-correct-${question.id}`}
                  checked={checked}
                  aria-label={`Mark option ${idx + 1} as correct`}
                  onChange={() =>
                    onUpdateQuestion((prev) => ({
                      ...prev,
                      correctIndices: [idx],
                    }))
                  }
                  className="ml-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--cta-bg)]"
                />
                <span
                  aria-hidden="true"
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold ${
                    checked
                      ? 'border-[var(--recommended-border)] bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)]'
                  }`}
                >
                  {keycap}
                </span>
                <input
                  ref={(el) => registerOptionInputRef?.(idx, el)}
                  type="text"
                  aria-label={`Option ${idx + 1}`}
                  value={label}
                  onChange={(e) => {
                    const val = e.target.value;
                    onClearFieldTouched(touchKey);
                    onUpdateQuestion((prev) => {
                      const current =
                        prev.options && prev.options.length === 2
                          ? [...prev.options]
                          : ['True', 'False'];
                      current[idx] = val;
                      return { ...prev, options: current };
                    });
                  }}
                  onBlur={() => onMarkFieldTouched(touchKey)}
                  className={fieldInputClass({ hasError: Boolean(issue) })}
                />
              </div>
              <div className="pl-2">
                <MathFieldFeedback value={label} issue={issue} compact />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">
          Accepted Answers
        </span>
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              aria-label="Case-sensitive"
              checked={Boolean(question.caseSensitive)}
              onChange={(e) =>
                onUpdateQuestion((prev) => ({
                  ...prev,
                  caseSensitive: e.target.checked,
                }))
              }
              className="h-3.5 w-3.5 rounded accent-[var(--cta-bg)]"
            />
            Case-sensitive
          </label>
          <Button
            variant="secondary"
            size="xs"
            onClick={() =>
              onUpdateQuestion((prev) => ({
                ...prev,
                acceptedAnswers: [...(prev.acceptedAnswers ?? []), ''],
              }))
            }
            className="gap-1"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Add Accepted Answer
          </Button>
        </div>
      </div>

      {(question.acceptedAnswers ?? []).map((ans, ansIdx) => (
        <div key={ansIdx} className="flex items-center gap-2">
          <input
            ref={(el) => registerAcceptedAnswerInputRef?.(ansIdx, el)}
            type="text"
            aria-label={`Accepted answer ${ansIdx + 1}`}
            value={ans}
            placeholder="Accepted answer text"
            onChange={(e) => {
              const val = e.target.value;
              onUpdateQuestion((prev) => ({
                ...prev,
                acceptedAnswers: (prev.acceptedAnswers ?? []).map((a, i) =>
                  i === ansIdx ? val : a
                ),
              }));
            }}
            className={fieldInputClass()}
          />
          <DangerButton
            size="xs"
            touchTargetCompact
            aria-label={`Remove accepted answer ${ansIdx + 1}`}
            disabled={(question.acceptedAnswers?.length ?? 0) <= 1}
            onClick={() =>
              onUpdateQuestion((prev) => ({
                ...prev,
                acceptedAnswers: (prev.acceptedAnswers ?? []).filter(
                  (_, i) => i !== ansIdx
                ),
              }))
            }
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </DangerButton>
        </div>
      ))}
    </div>
  );
}
