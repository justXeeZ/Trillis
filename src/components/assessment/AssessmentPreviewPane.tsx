import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  ListChecks,
  XCircle,
} from 'lucide-react';
import { RichMathText } from '@/components/RichMathText';
import { QuestionHeaderImage } from '@/components/assessment/QuestionHeaderImage';
import { Button } from '@/components/ui/Button';
import { DisclosureButton } from '@/components/ui/DisclosureButton';
import { fieldInputClass } from '@/components/ui/formFieldStyles';
import {
  getQuestionMathIssues,
  hasQuestionMathIssues,
  type BuilderJumpTarget,
} from '@/lib/assessmentBuilderUtils';
import {
  formatCorrectAnswerLabel,
  formatPointsLabel,
  getTrueFalseOptions,
  gradeQuestion,
  isQuestionAnswered,
  type UserAnswer,
} from '@/lib/assessmentGrading';
import type { MathValidationIssue } from '@/lib/mathRender';
import type { AssessmentData } from '@/types/course';

export interface AssessmentPreviewPaneProps {
  draft: AssessmentData;
  activeIndex: number;
  navOpenMobile: boolean;
  onToggleNavMobile: () => void;
  onSelectQuestion: (idx: number) => void;
  onJumpToError: (target: BuilderJumpTarget) => void;
}

export function PreviewNavigatorGrid({
  questions,
  mode,
  currentIndex,
  onSelectQuestion,
}: {
  questions: AssessmentData['questions'];
  mode: AssessmentData['mode'];
  currentIndex: number;
  onSelectQuestion: (idx: number) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {questions.map((q, idx) => {
        const isCurrent = idx === currentIndex;
        const hasIssue = hasQuestionMathIssues(q, mode);

        const pillStyle = hasIssue
          ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]'
          : 'border-[var(--border-subtle)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]';

        return (
          <button
            key={q.id}
            type="button"
            aria-label={`Preview question ${idx + 1}${hasIssue ? ' (has LaTeX error)' : ''}`}
            aria-current={isCurrent ? 'step' : undefined}
            onClick={() => onSelectQuestion(idx)}
            className={`inline-flex h-8 items-center justify-center gap-0.5 rounded-md border px-1.5 font-mono text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] ${pillStyle} ${
              isCurrent
                ? 'ring-2 ring-[var(--border-focus)] ring-offset-1 ring-offset-[var(--surface-1)]'
                : ''
            }`}
          >
            <span>{idx + 1}</span>
            {hasIssue && <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

function PreviewLatexErrorButton({
  fieldLabel,
  issue,
  onClick,
}: {
  fieldLabel: string;
  issue: MathValidationIssue;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer items-start gap-2 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-left text-xs text-[var(--status-danger-text)] transition-colors hover:bg-[var(--surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        <div className="font-semibold">
          LaTeX error in {fieldLabel}: {issue.message}
        </div>
        {issue.offendingText && (
          <div className="break-words font-mono text-[11px] text-[var(--text-primary)]">
            <span className="underline decoration-[var(--status-danger-text)] decoration-wavy underline-offset-4">
              {issue.offendingText}
            </span>
          </div>
        )}
      </div>
    </button>
  );
}

export function AssessmentPreviewPane({
  draft,
  activeIndex,
  navOpenMobile,
  onToggleNavMobile,
  onSelectQuestion,
  onJumpToError,
}: AssessmentPreviewPaneProps) {
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [answers, setAnswers] = useState<Record<string, UserAnswer>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [hintOpenIds, setHintOpenIds] = useState<Record<string, boolean>>({});

  const questions = draft.questions;
  const currentIndex = Math.min(activeIndex, Math.max(0, questions.length - 1));
  const currentQuestion = questions[currentIndex] ?? questions[0];
  if (!currentQuestion) return null;

  const isExam = draft.mode === 'exam';
  const isMultiSelect = currentQuestion.type === 'multi-select';
  const isChoiceQuestion =
    currentQuestion.type === 'mcq' ||
    currentQuestion.type === 'true-false' ||
    isMultiSelect;
  const optionsForCurrent =
    currentQuestion.type === 'true-false'
      ? getTrueFalseOptions(currentQuestion)
      : (currentQuestion.options ?? []);

  const currentAnswer = Object.prototype.hasOwnProperty.call(answers, currentQuestion.id)
    ? answers[currentQuestion.id]
    : undefined;
  const isChecked =
    !isExam &&
    Boolean(
      Object.prototype.hasOwnProperty.call(checkedIds, currentQuestion.id)
        ? checkedIds[currentQuestion.id]
        : false
    );
  const isHintOpen =
    !isExam &&
    Boolean(
      Object.prototype.hasOwnProperty.call(hintOpenIds, currentQuestion.id)
        ? hintOpenIds[currentQuestion.id]
        : false
    );
  const revealAnswers = showAnswerKey || isChecked;
  const currentGrade = isChecked
    ? gradeQuestion(currentQuestion, currentAnswer)
    : null;

  const issues = getQuestionMathIssues(currentQuestion, draft.mode);

  const handleToggleMultiSelect = (optionIdx: number) => {
    setAnswers((prev) => {
      const prevArr = Array.isArray(prev[currentQuestion.id])
        ? (prev[currentQuestion.id] as number[])
        : [];
      const nextArr = prevArr.includes(optionIdx)
        ? prevArr.filter((i) => i !== optionIdx)
        : [...prevArr, optionIdx].sort((a, b) => a - b);
      return { ...prev, [currentQuestion.id]: nextArr };
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Sub-header */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-2.5">
        <div className="flex flex-nowrap items-center justify-between gap-2">
          <span className="min-w-0 truncate whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-secondary)]">
            <span className="sm:hidden">Q</span>
            <span className="hidden sm:inline">Question</span>{' '}
            {currentIndex + 1} of {questions.length}
            <span className="hidden sm:inline">
              {' '}
              · {formatPointsLabel(currentQuestion.points ?? 1)}
            </span>
          </span>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="secondary"
              size="xs"
              touchTarget44
              aria-pressed={showAnswerKey}
              onClick={() => setShowAnswerKey((v) => !v)}
              className={`gap-1.5 px-2.5 ${
                showAnswerKey
                  ? 'border-[var(--accent-purple-border)]! bg-[var(--accent-purple-soft-bg)]! text-[var(--accent-purple-text)]! hover:bg-[var(--accent-purple-soft-bg)]!'
                  : ''
              }`.trim()}
            >
              {showAnswerKey ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {showAnswerKey ? 'Hide Answer Key' : 'Show Answer Key'}
            </Button>

            <DisclosureButton
              variant="secondary"
              size="xs"
              touchTarget44
              expanded={navOpenMobile}
              direction="left"
              onClick={onToggleNavMobile}
              className="border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5 lg:hidden"
            >
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              Questions
            </DisclosureButton>
          </div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_240px]">
        <div className="min-h-0 space-y-4 overflow-y-auto bg-[var(--surface-1)] p-4 sm:p-6">
          {!isExam && currentQuestion.hint?.trim() && (
            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="xs"
                touchTarget44
                onClick={() =>
                  setHintOpenIds((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                aria-expanded={isHintOpen}
                className="border-[var(--border-subtle)] bg-[var(--surface-inset)] px-2.5"
              >
                <HelpCircle
                  className="h-3.5 w-3.5 text-[var(--status-warning-text)]"
                  aria-hidden="true"
                />
                {isHintOpen ? 'Hide Hint' : 'Show Hint'}
              </Button>
            </div>
          )}

          <div className="space-y-3">
            <QuestionHeaderImage
              imageFile={currentQuestion.header.imageFile}
              imageUrl={currentQuestion.header.imageUrl}
            />

            {issues.prompt ? (
              <PreviewLatexErrorButton
                fieldLabel="Prompt"
                issue={issues.prompt}
                onClick={() =>
                  onJumpToError({
                    tab: 'edit',
                    questionIndex: currentIndex,
                    field: 'prompt',
                  })
                }
              />
            ) : currentQuestion.header.text?.trim() ? (
              <RichMathText
                text={currentQuestion.header.text}
                as="div"
                className="text-base font-medium leading-relaxed text-[var(--text-primary)]"
              />
            ) : currentQuestion.header.imageFile || currentQuestion.header.imageUrl ? null : (
              <p className="text-sm italic text-[var(--text-muted)]">
                Untitled question (enter prompt text or add a header image in Edit).
              </p>
            )}
          </div>

          {!isExam && issues.hint && (
            <PreviewLatexErrorButton
              fieldLabel="Hint"
              issue={issues.hint}
              onClick={() =>
                onJumpToError({
                  tab: 'edit',
                  questionIndex: currentIndex,
                  field: 'hint',
                })
              }
            />
          )}

          {!isExam &&
            !issues.hint &&
            (isHintOpen || showAnswerKey) &&
            currentQuestion.hint?.trim() && (
              <div className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-xs text-[var(--status-warning-text)]">
                <span className="font-semibold">Hint: </span>
                <RichMathText text={currentQuestion.hint} />
              </div>
            )}

          {isChoiceQuestion && (
            <div className="space-y-2">
              {optionsForCurrent.map((opt, idx) => {
                const selected = isMultiSelect
                  ? Array.isArray(currentAnswer) && currentAnswer.includes(idx)
                  : currentAnswer === idx;
                const isOptionCorrect = isMultiSelect
                  ? (currentQuestion.correctIndices ?? []).includes(idx)
                  : currentQuestion.correctIndices?.[0] === idx;
                const keycap = String.fromCharCode(65 + idx);
                const optIssue = issues.options[idx] ?? null;

                let cardStyle =
                  'border-[var(--border-subtle)] bg-[var(--surface-inset)] hover:bg-[var(--surface-hover)]';
                let keycapStyle =
                  'border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)]';

                if (revealAnswers && isOptionCorrect) {
                  cardStyle =
                    'border-[var(--status-done-border)] bg-[var(--status-done-bg)] text-[var(--status-done-text)]';
                  keycapStyle =
                    'border-[var(--status-done-border)] bg-[var(--status-done-bg)] text-[var(--status-done-text)]';
                } else if (isChecked && selected && !isOptionCorrect) {
                  cardStyle =
                    'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]';
                  keycapStyle =
                    'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]';
                } else if (selected) {
                  cardStyle =
                    'border-[var(--recommended-border)] bg-[var(--accent-purple-soft-bg)]';
                  keycapStyle =
                    'border-[var(--recommended-border)] bg-[var(--cta-bg)] text-[var(--cta-text)]';
                }

                return (
                  <div key={idx} className="space-y-1.5">
                    {optIssue ? (
                      <PreviewLatexErrorButton
                        fieldLabel={`Option ${idx + 1}`}
                        issue={optIssue}
                        onClick={() =>
                          onJumpToError({
                            tab: 'edit',
                            questionIndex: currentIndex,
                            field: 'option',
                            optionIndex: idx,
                          })
                        }
                      />
                    ) : (
                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors ${cardStyle}`}
                      >
                        <input
                          type={isMultiSelect ? 'checkbox' : 'radio'}
                          name={
                            isMultiSelect
                              ? undefined
                              : `preview-answer-${currentQuestion.id}`
                          }
                          checked={selected}
                          disabled={isChecked}
                          onChange={() =>
                            isMultiSelect
                              ? handleToggleMultiSelect(idx)
                              : setAnswers((prev) => ({
                                  ...prev,
                                  [currentQuestion.id]: idx,
                                }))
                          }
                          className={
                            isMultiSelect
                              ? 'mt-1 h-4 w-4 shrink-0 rounded accent-[var(--cta-bg)]'
                              : 'sr-only'
                          }
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold ${keycapStyle}`}
                        >
                          {keycap}
                        </span>
                        <RichMathText text={opt} className="flex-1 pt-0.5" />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {currentQuestion.type === 'short-answer' && (
            <div className="space-y-2">
              <input
                type="text"
                aria-label="Preview your answer"
                disabled={isChecked}
                value={typeof currentAnswer === 'string' ? currentAnswer : ''}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [currentQuestion.id]: e.target.value,
                  }))
                }
                placeholder="Type your answer to test..."
                className={fieldInputClass({
                  className: 'rounded-lg border-[var(--border-subtle)] px-3 py-2',
                })}
              />
              {revealAnswers && (
                <div className="rounded-lg border border-[var(--status-done-border)] bg-[var(--status-done-bg)] p-2.5 text-xs text-[var(--status-done-text)]">
                  <span className="font-semibold">Accepted answers: </span>
                  {formatCorrectAnswerLabel(currentQuestion)}
                </div>
              )}
            </div>
          )}

          {!isExam && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="solid"
                size="sm"
                disabled={isChecked || !isQuestionAnswered(currentQuestion, currentAnswer)}
                onClick={() =>
                  setCheckedIds((prev) => ({ ...prev, [currentQuestion.id]: true }))
                }
                className="px-3.5 font-semibold"
              >
                Check Answer
              </Button>
              {isChecked && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setCheckedIds((prev) => ({ ...prev, [currentQuestion.id]: false }));
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentQuestion.id];
                      return next;
                    });
                  }}
                >
                  Reset Preview Answer
                </Button>
              )}
            </div>
          )}

          {isChecked && currentGrade && (
            <div
              className={`rounded-lg border p-3 text-xs ${
                currentGrade.isCorrect
                  ? 'border-[var(--status-done-border)] bg-[var(--status-done-bg)] text-[var(--status-done-text)]'
                  : 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold">
                {currentGrade.isCorrect ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                )}
                {currentGrade.isCorrect ? 'Correct' : 'Incorrect'}
              </div>
              {!currentGrade.isCorrect && (
                <div className="mt-1">
                  <span className="font-semibold">Accepted / Correct: </span>
                  <RichMathText text={formatCorrectAnswerLabel(currentQuestion)} />
                </div>
              )}
            </div>
          )}

          {issues.explanation && (
            <PreviewLatexErrorButton
              fieldLabel="Explanation"
              issue={issues.explanation}
              onClick={() =>
                onJumpToError({
                  tab: 'edit',
                  questionIndex: currentIndex,
                  field: 'explanation',
                })
              }
            />
          )}

          {!issues.explanation && revealAnswers && currentQuestion.explanation?.trim() && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3 text-xs text-[var(--text-secondary)]">
              <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Explanation
              </div>
              <RichMathText text={currentQuestion.explanation} as="div" />
            </div>
          )}

          {questions.length > 1 && (
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <Button
                variant="secondary"
                size="xs"
                disabled={currentIndex === 0}
                onClick={() => onSelectQuestion(Math.max(0, currentIndex - 1))}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </Button>
              <Button
                variant="secondary"
                size="xs"
                disabled={currentIndex >= questions.length - 1}
                onClick={() =>
                  onSelectQuestion(Math.min(questions.length - 1, currentIndex + 1))
                }
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>

        <aside className="hidden border-l border-[var(--border-subtle)] bg-[var(--surface-2)] p-4 lg:flex lg:flex-col lg:gap-4 lg:overflow-y-auto">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Question Navigator
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              Step through questions to preview student view.
            </p>
          </div>
          <PreviewNavigatorGrid
            questions={questions}
            mode={draft.mode}
            currentIndex={currentIndex}
            onSelectQuestion={onSelectQuestion}
          />
        </aside>
      </div>
    </div>
  );
}
