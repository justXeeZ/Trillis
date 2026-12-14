import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AssessmentBuilderModal } from '@/components/assessment/AssessmentBuilderModal';
import { ASSESSMENT_EXPORT_FORMAT, ASSESSMENT_EXPORT_VERSION } from '@/lib/assessmentExchange';
import { deleteFile, listFileIds } from '@/lib/fileStore';
import { MAX_IMPORT_FILE_BYTES } from '@/lib/materialValidation';
import type { AssessmentData } from '@/types/course';

function switchTab(name: 'Edit' | 'Preview' | 'Settings') {
  fireEvent.click(screen.getByRole('tab', { name: new RegExp(`^${name}`, 'i') }));
}

describe('AssessmentBuilderModal', () => {
  let origCreateObjectURL: typeof URL.createObjectURL;
  let origRevokeObjectURL: typeof URL.revokeObjectURL;
  let createObjectURLSpy: ReturnType<typeof vi.fn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.fn>;
  let anchorClickSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    localStorage.clear();
    const ids = await listFileIds();
    await Promise.all(ids.map((id) => deleteFile(id)));

    origCreateObjectURL = URL.createObjectURL;
    origRevokeObjectURL = URL.revokeObjectURL;
    let urlCounter = 0;
    createObjectURLSpy = vi.fn(() => `blob:builder-${++urlCounter}`);
    revokeObjectURLSpy = vi.fn();

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURLSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURLSpy,
    });

    anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    anchorClickSpy.mockRestore();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: origCreateObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: origRevokeObjectURL,
    });
  });

  it('renders nothing when closed, loads initialAssessment across Edit/Settings tabs, and dismisses cleanly when unchanged', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    const { rerender } = render(
      <AssessmentBuilderModal
        isOpen={false}
        courseCode="CS101"
        onSave={onSave}
        onClose={onClose}
      />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const initialAssessment: AssessmentData = {
      mode: 'assignment',
      instructions: 'Solve $x^2 = 9$.',
      timeLimitMinutes: 25,
      passingScorePercent: 80,
      shuffleQuestions: true,
      questions: [
        {
          id: 'q-init',
          type: 'true-false',
          header: { text: 'Initial statement' },
          options: ['True', 'False'],
          correctIndices: [0],
          points: 2,
        },
      ],
    };

    rerender(
      <AssessmentBuilderModal
        isOpen
        initialTitle="Homework 1"
        initialKind="assignment"
        initialAssessment={initialAssessment}
        courseCode="CS101"
        onSave={onSave}
        onClose={onClose}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog.className).toContain('bg-[var(--surface-1)]');
    expect(dialog.className).toContain('h-[92dvh]');
    expect(dialog.className).toContain('sm:h-[min(90dvh,780px)]');
    expect(dialog).toHaveFocus();
    expect(screen.getByRole('heading', { name: 'Homework 1' })).toBeInTheDocument();
    expect(screen.queryByText('Builder')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Question Header/i)).toHaveValue('Initial statement');

    // Tab order: Edit | Preview | Settings
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      'Edit1',
      'Preview',
      'Settings',
    ]);

    switchTab('Settings');
    expect(screen.getByLabelText('Assessment mode')).toHaveValue('assignment');
    const timeLimitInput = screen.getByLabelText('Time limit (minutes)');
    expect(timeLimitInput).toHaveAttribute(
      'placeholder',
      'Leave blank for untimed'
    );
    expect(timeLimitInput).toHaveValue(25);
    const passingScoreInput = screen.getByLabelText('Passing score (%)');
    expect(passingScoreInput).toHaveValue(80);
    expect(passingScoreInput).toHaveAttribute('placeholder', '70%');
    expect(screen.getByText('Passing Score')).toBeInTheDocument();
    expect(screen.queryByText('Passing Score (%)')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Shuffle questions')).toBeChecked();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('omits Hint input in Exam mode and shows it in Assignment mode, while keeping Instructions in both', () => {
    render(
      <AssessmentBuilderModal
        isOpen
        initialKind="exam"
        courseCode="MATH101"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    // Exam mode: Hint field is completely omitted
    expect(screen.queryByLabelText('Hint')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Explanation')).toBeInTheDocument();

    // Instructions available in Exam mode
    switchTab('Settings');
    expect(screen.getByLabelText('Instructions')).toBeInTheDocument();

    // Switch to Assignment mode -> Hint appears, Instructions remains
    fireEvent.change(screen.getByLabelText('Assessment mode'), {
      target: { value: 'assignment' },
    });
    expect(screen.getByLabelText('Instructions')).toBeInTheDocument();

    switchTab('Edit');
    expect(screen.getByLabelText('Hint')).toBeInTheDocument();
  });

  it('updates settings and renders inline KaTeX previews only when math delimiters are entered', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <AssessmentBuilderModal
        isOpen
        courseCode="MATH101"
        onSave={onSave}
        onClose={onClose}
      />
    );

    // Plain text does not mount KaTeX preview boxes
    fireEvent.change(screen.getByLabelText(/Question Header/i), {
      target: { value: 'Plain question without math' },
    });
    expect(document.querySelectorAll('.katex')).toHaveLength(0);

    fireEvent.change(screen.getByLabelText(/Question Header/i), {
      target: { value: 'Integrate $\\int_0^1 x^2 dx$.' },
    });
    fireEvent.change(screen.getByLabelText('Option 1'), {
      target: { value: '$\\frac{1}{3}$' },
    });

    switchTab('Settings');
    fireEvent.change(screen.getByLabelText('Instructions'), {
      target: { value: 'Compute $\\alpha + \\beta$.' },
    });
    fireEvent.change(screen.getByLabelText('Assessment mode'), {
      target: { value: 'assignment' },
    });
    fireEvent.change(screen.getByLabelText('Time limit (minutes)'), {
      target: { value: '40' },
    });
    fireEvent.change(screen.getByLabelText('Passing score (%)'), {
      target: { value: '75' },
    });
    fireEvent.click(screen.getByLabelText('Shuffle questions'));

    expect(document.querySelectorAll('.katex').length).toBeGreaterThanOrEqual(1);

    switchTab('Edit');
    expect(document.querySelectorAll('.katex').length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0];
    expect(saved.assessment.mode).toBe('assignment');
    expect(saved.assessment.timeLimitMinutes).toBe(40);
    expect(saved.assessment.passingScorePercent).toBe(75);
    expect(saved.assessment.shuffleQuestions).toBe(true);
    expect(saved.suggestedKind).toBe('assignment');
  });

  it('raises LaTeX errors on blur with red wavy underline and jumps from Preview error to exact Edit/Settings field', () => {
    render(
      <AssessmentBuilderModal
        isOpen
        initialKind="assignment"
        courseCode="MATH201"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const promptInput = screen.getByLabelText(/Question Header/i);
    // Typing malformed LaTeX does not raise an alert before blur
    fireEvent.change(promptInput, { target: { value: 'Compute $\\frac{1}{$.' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Blur raises user-readable error with wavy red underline on offending text
    fireEvent.blur(promptInput);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/\$\\frac\{1\}\{\$/);
    const wavySpan = alert.querySelector('.decoration-wavy');
    expect(wavySpan).not.toBeNull();
    expect(wavySpan?.textContent).toBe('$\\frac{1}{$');

    // Add malformed LaTeX in Option 2 and Instructions without blurring
    fireEvent.change(screen.getByLabelText('Option 2'), {
      target: { value: '$\\unknowncmd$' },
    });
    switchTab('Settings');
    fireEvent.change(screen.getByLabelText('Instructions'), {
      target: { value: 'Check $$x^2' },
    });

    // Switch to Preview: shows clickable error cards without "Fix in Edit" badge and without Instructions
    switchTab('Preview');
    expect(screen.queryByRole('button', { name: 'Instructions' })).not.toBeInTheDocument();
    const fixPromptBtn = screen.getByRole('button', { name: /LaTeX error in Prompt/i });
    expect(fixPromptBtn.querySelector('.decoration-wavy')).not.toBeNull();
    expect(screen.queryByText(/Fix in Edit/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Fix in Settings/i)).not.toBeInTheDocument();

    const fixOptionBtn = screen.getByRole('button', { name: /LaTeX error in Option 2/i });
    expect(fixOptionBtn).toBeInTheDocument();

    // Clicking Option 2 error jumps to Edit tab and focuses Option 2 input
    fireEvent.click(fixOptionBtn);
    expect(screen.getByRole('tab', { name: /^Edit/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByLabelText('Option 2')).toHaveFocus();

    // Back to Preview -> click Prompt error -> jumps to Edit tab & focuses Question Header
    switchTab('Preview');
    fireEvent.click(screen.getByRole('button', { name: /LaTeX error in Prompt/i }));
    expect(screen.getByRole('tab', { name: /^Edit/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByLabelText(/Question Header/i)).toHaveFocus();
  });

  it('supports interactive Preview mode and Show Answer Key toggle', () => {
    const initialAssessment: AssessmentData = {
      mode: 'assignment',
      instructions: 'Read carefully.',
      questions: [
        {
          id: 'q-1',
          type: 'mcq',
          header: { text: 'What is $1+1$?' },
          options: ['1', '2'],
          correctIndices: [1],
          hint: 'Think of pairs.',
          explanation: 'One plus one equals two.',
        },
      ],
    };

    render(
      <AssessmentBuilderModal
        isOpen
        initialAssessment={initialAssessment}
        courseCode="MATH101"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    switchTab('Preview');
    expect(screen.queryByText('Assignment Preview')).not.toBeInTheDocument();

    // Toggle Hint
    fireEvent.click(screen.getByRole('button', { name: /Show Hint/i }));
    expect(screen.getByText('Think of pairs.')).toBeInTheDocument();

    // Select option B ("2") and Check Answer
    fireEvent.click(screen.getByLabelText(/2/));
    fireEvent.click(screen.getByRole('button', { name: 'Check Answer' }));
    expect(screen.getByText('Correct')).toBeInTheDocument();
    expect(screen.getByText('One plus one equals two.')).toBeInTheDocument();

    // Toggle Show Answer Key
    const answerKeyBtn = screen.getByRole('button', { name: /Show Answer Key/i });
    fireEvent.click(answerKeyBtn);
    expect(answerKeyBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('supports adding, duplicating, reordering up/down, and deleting questions (protecting last question)', () => {
    render(
      <AssessmentBuilderModal
        isOpen
        courseCode="CS201"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const deleteFirst = screen.getByRole('button', { name: 'Delete question 1' });
    expect(deleteFirst).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Question Header/i), {
      target: { value: 'First Q' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Question/i }));

    expect(screen.getByLabelText(/Question Header/i)).toHaveValue('');
    fireEvent.change(screen.getByLabelText(/Question Header/i), {
      target: { value: 'Second Q' },
    });

    // Duplicate question 2
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate question 2' }));
    expect(screen.getByLabelText(/Question Header/i)).toHaveValue('Second Q');

    // Move question 1 down
    fireEvent.click(screen.getByRole('button', { name: 'Move question 1 down' }));
    expect(screen.getAllByText('Second Q').length).toBeGreaterThanOrEqual(1);

    // Delete question 3
    fireEvent.click(screen.getByRole('button', { name: 'Delete question 3' }));
    expect(screen.queryByRole('button', { name: 'Delete question 3' })).not.toBeInTheDocument();
  });

  it('supports mobile Questions drawer toggle in Edit tab', () => {
    render(
      <AssessmentBuilderModal
        isOpen
        courseCode="CS201"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const toggleBtn = screen.getByRole('button', { name: /^Questions$/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: 'Questions (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close questions drawer' })).toBeInTheDocument();

    // Escape closes mobile Questions drawer before closing the modal
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Preview tab Questions button opens right-side Question Navigator drawer
    switchTab('Preview');
    const previewToggleBtn = screen.getByRole('button', { name: /^Questions$/i });
    fireEvent.click(previewToggleBtn);
    expect(screen.getByRole('region', { name: 'Question Navigator' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close questions drawer' }));
    expect(previewToggleBtn).toHaveAttribute('aria-expanded', 'false');
  });

  it('switches across all 4 question types, transforms Header Image empty->filled, opens Lightbox zoom, and revokes blob URLs', async () => {
    const { unmount } = render(
      <AssessmentBuilderModal
        isOpen
        courseCode="PHYS101"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const typeSelect = screen.getByLabelText('Question type');
    fireEvent.change(typeSelect, { target: { value: 'multi-select' } });
    expect(screen.getByLabelText('Mark option 1 as correct')).toHaveAttribute(
      'type',
      'checkbox'
    );

    fireEvent.change(typeSelect, { target: { value: 'true-false' } });
    expect(screen.getByLabelText('Option 1')).toHaveValue('True');
    expect(screen.getByLabelText('Option 2')).toHaveValue('False');

    fireEvent.change(typeSelect, { target: { value: 'short-answer' } });
    fireEvent.change(screen.getByLabelText('Accepted answer 1'), {
      target: { value: 'Newton' },
    });
    fireEvent.click(screen.getByLabelText('Case-sensitive'));

    // Reject dangerous .svg header image
    const fileInput = screen.getByLabelText('Upload question image') as HTMLInputElement;
    const svgFile = new File(['<svg></svg>'], 'bad.svg', { type: 'image/svg+xml' });
    fireEvent.change(fileInput, { target: { files: [svgFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/raster image files/i);
    expect(await listFileIds()).toEqual([]);

    // Reject 0-byte image
    const emptyFile = new File([], 'empty.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [emptyFile] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/Empty files/i);

    // Reject non-http(s) imageUrl after switching to Link mode
    fireEvent.click(screen.getByRole('button', { name: /^Link$/i }));
    fireEvent.change(screen.getByLabelText('Or Image URL'), {
      target: { value: 'javascript:alert(1)' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/http:\/\/ or https:\/\//i);

    // Switch back to Upload mode and upload valid PNG image -> empty container transforms into filled preview
    fireEvent.click(screen.getByRole('button', { name: /^Upload$/i }));
    const uploadInputAgain = screen.getByLabelText('Upload question image') as HTMLInputElement;
    const pngFile = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1])], 'diagram.png', {
      type: 'image/png',
    });
    fireEvent.change(uploadInputAgain, { target: { files: [pngFile] } });

    await waitFor(async () => {
      const ids = await listFileIds();
      expect(ids).toHaveLength(1);
      expect(ids[0]).toMatch(/^phys101-file-[0-9a-f]{8}$/);
    });

    await waitFor(() => {
      expect(screen.getByAltText('diagram.png')).toHaveAttribute('src', 'blob:builder-1');
    });
    expect(screen.queryByLabelText('Or Image URL')).not.toBeInTheDocument();
    expect(screen.getByText('diagram.png')).toBeInTheDocument();

    // Clicking image preview opens lightweight ImageLightboxModal with zoom controls
    fireEvent.click(screen.getByRole('button', { name: /View diagram\.png full size/i }));
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close image viewer' }));

    // Removing image restores empty state and revokes object URL
    fireEvent.click(screen.getByRole('button', { name: /Remove Image/i }));
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:builder-1');
    expect(screen.getByRole('button', { name: /^Link$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Upload$/i })).toBeInTheDocument();

    const reuploadInput = screen.getByLabelText('Upload question image') as HTMLInputElement;
    fireEvent.change(reuploadInput, { target: { files: [pngFile] } });
    await waitFor(() => {
      expect(screen.getByAltText('diagram.png')).toHaveAttribute('src', 'blob:builder-2');
    });
    unmount();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:builder-2');
  });

  it('blocks invalid drafts before onSave and supports direct Import and Export in Settings', async () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <AssessmentBuilderModal
        isOpen
        courseCode="CS301"
        onSave={onSave}
        onClose={onClose}
      />
    );

    // Empty header should block Save, focus Question Header, and allow dismissing alert
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByLabelText(/Question Header/i)).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss validation error' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Direct Import via FilePickerButton in Settings tab
    switchTab('Settings');
    const importPayload = JSON.stringify({
      format: ASSESSMENT_EXPORT_FORMAT,
      version: ASSESSMENT_EXPORT_VERSION,
      title: 'Imported Quiz',
      kind: 'assignment',
      assessment: {
        mode: 'assignment',
        questions: [
          {
            id: 'q-imp',
            type: 'mcq',
            header: { text: 'What is $2+2$?' },
            options: ['3', '4'],
            correctIndices: [1],
          },
        ],
      },
    });
    const jsonFile = new File([importPayload], 'quiz.assessment.json', {
      type: 'application/json',
    });
    fireEvent.change(screen.getByLabelText('Import assessment JSON file'), {
      target: { files: [jsonFile] },
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Imported Quiz' })).toBeInTheDocument();
    });
    const importedNotice = screen.getByText('Assessment JSON imported.').closest('[role="status"]');
    expect(importedNotice?.className).toContain('--status-done-bg');
    expect(screen.queryByText('Builder')).not.toBeInTheDocument();

    // Export triggers download and revokes URL
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: /^Export$/i }));
    await vi.waitFor(() => {
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    });
    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:builder-1');
    vi.useRealTimers();

    switchTab('Edit');
    expect(screen.getByLabelText(/Question Header/i)).toHaveValue('What is $2+2$?');

    // Save succeeds
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledWith({
      assessment: expect.objectContaining({
        mode: 'assignment',
        questions: [
          expect.objectContaining({
            id: 'q-imp',
            header: { text: 'What is $2+2$?' },
          }),
        ],
      }),
      suggestedTitle: 'Imported Quiz',
      suggestedKind: 'assignment',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('rejects > 50 MB assessment JSON files before reading on file input', async () => {
    render(
      <AssessmentBuilderModal
        isOpen
        courseCode="CS301"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    switchTab('Settings');
    const fileInput = screen.getByLabelText('Import assessment JSON file');

    const oversizedFile = new File(['{}'], 'huge.assessment.json', { type: 'application/json' });
    Object.defineProperty(oversizedFile, 'size', { value: MAX_IMPORT_FILE_BYTES + 1 });
    const textSpy = vi.fn().mockResolvedValue('{}');
    Object.defineProperty(oversizedFile, 'text', { value: textSpy });

    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/50 MB/i);
    });
    expect(textSpy).not.toHaveBeenCalled();
  });

  it('sets referrerPolicy="no-referrer" on external imageUrl, shows non-blocking http:// mixed-content warning, and rejects image/svg upload', async () => {
    render(
      <AssessmentBuilderModal
        isOpen
        courseCode="CS301"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /^Link$/i }));
    const urlInput = screen.getByLabelText('Or Image URL');
    fireEvent.change(urlInput, { target: { value: 'http://example.com/diagram.png' } });

    const img = screen.getByAltText('Question header');
    expect(img).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.getByRole('status')).toHaveTextContent(/insecure http:\/\//i);

    fireEvent.click(screen.getByRole('button', { name: /Remove Image/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Upload$/i }));
    const uploadInput = screen.getByLabelText('Upload question image');
    const svgSpoof = new File(['<svg/>'], 'diagram.png', { type: 'image/svg' });
    fireEvent.change(uploadInput, { target: { files: [svgSpoof] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/blocked/i);
  });

  it('opens UnsavedChangesDialog (Keep Editing / Discard Edits / Save) on dirty close', async () => {
    const onClose = vi.fn();
    render(
      <AssessmentBuilderModal
        isOpen
        courseCode="CS301"
        onSave={vi.fn()}
        onClose={onClose}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveFocus();

    // Backdrop click does NOT close AssessmentBuilderModal (closeOnBackdropClick={false})
    fireEvent.click(dialog.parentElement!);
    expect(onClose).not.toHaveBeenCalled();

    // Clean state -> Escape closes immediately
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Edit a field -> closing opens UnsavedChangesDialog matching Course Edit
    fireEvent.change(screen.getByLabelText(/Question Header/i), {
      target: { value: 'Unsaved change' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Close assessment builder' }));
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep Editing' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Discard Edits' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save and leave' })).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);

    // Discard Edits -> closes
    fireEvent.click(screen.getByRole('button', { name: 'Discard Edits' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('resets draftTitle and edited question state back to initialTitle when closed and reopened', () => {
    const onSave = vi.fn();
    const onClose = vi.fn();

    const { rerender } = render(
      <AssessmentBuilderModal
        isOpen
        initialTitle="Original Title"
        initialKind="exam"
        courseCode="CS101"
        onSave={onSave}
        onClose={onClose}
      />
    );

    expect(screen.getByRole('heading', { name: 'Original Title' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Question Header/i), {
      target: { value: 'Edited prompt' },
    });
    expect(screen.getByLabelText(/Question Header/i)).toHaveValue('Edited prompt');

    rerender(
      <AssessmentBuilderModal
        isOpen={false}
        initialTitle="Original Title"
        initialKind="exam"
        courseCode="CS101"
        onSave={onSave}
        onClose={onClose}
      />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <AssessmentBuilderModal
        isOpen
        initialTitle="Original Title"
        initialKind="exam"
        courseCode="CS101"
        onSave={onSave}
        onClose={onClose}
      />
    );

    expect(screen.getByRole('heading', { name: 'Original Title' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Question Header/i)).toHaveValue('');
  });

  it('preserves selected question when deleting an earlier question, keeps imported drafts dirty & synced to mode, persists Instructions touch state across tabs, and omits Untitled placeholder on image-only Preview', async () => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    render(
      <AssessmentBuilderModal
        isOpen
        initialKind="assignment"
        courseCode="CS301"
        onSave={onSave}
        onClose={onClose}
      />
    );

    // Build 3 questions: Q1, Q2, Q3; select Q3, delete Q1 -> Q3 stays selected
    fireEvent.change(screen.getByLabelText(/Question Header/i), { target: { value: 'First Q' } });
    fireEvent.click(screen.getByRole('button', { name: /Add question/i }));
    fireEvent.change(screen.getByLabelText(/Question Header/i), { target: { value: 'Second Q' } });
    fireEvent.click(screen.getByRole('button', { name: /Add question/i }));
    fireEvent.change(screen.getByLabelText(/Question Header/i), { target: { value: 'Third Q' } });

    fireEvent.click(screen.getByRole('button', { name: /Delete question 1/i }));
    expect(screen.getByLabelText(/Question Header/i)).toHaveValue('Third Q');

    // Settings: invalid LaTeX in Instructions persists error feedback after switching tabs
    switchTab('Settings');
    const instructions = screen.getByLabelText(/Instructions/i);
    fireEvent.change(instructions, { target: { value: 'Solve $x + 1' } });
    fireEvent.blur(instructions);
    expect(screen.getByText(/Unclosed inline math delimiter/i)).toBeInTheDocument();

    switchTab('Edit');
    switchTab('Settings');
    expect(screen.getByText(/Unclosed inline math delimiter/i)).toBeInTheDocument();

    // Importing raw JSON (no top-level kind) with mode: 'exam' syncs suggestedKind & marks dirty
    const rawExamJson = JSON.stringify({
      mode: 'exam',
      shuffleQuestions: false,
      questions: [
        {
          id: 'img-q1',
          type: 'true-false',
          header: { imageUrl: 'https://example.com/only-image.png' },
          correctIndices: [0],
        },
      ],
    });
    const importFile = new File([rawExamJson], 'raw-exam.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('Import assessment JSON file'), {
      target: { files: [importFile] },
    });
    await waitFor(() => {
      expect(screen.getByText(/Assessment JSON imported\./i)).toBeInTheDocument();
    });

    // Image-only question in Preview should NOT display "Untitled question"
    switchTab('Preview');
    expect(screen.getByAltText('Question illustration')).toBeInTheDocument();
    expect(screen.queryByText(/Untitled question/i)).not.toBeInTheDocument();

    // Imported draft is dirty -> Cancel opens UnsavedChangesDialog
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(screen.getByText(/Unsaved Changes/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Keep Editing/i }));

    // Save emits suggestedKind: 'exam' matching imported mode
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        suggestedKind: 'exam',
        assessment: expect.objectContaining({ mode: 'exam' }),
      })
    );
  });
});
