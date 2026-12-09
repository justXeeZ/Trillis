import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { CodeTextViewerView } from '@/components/viewer/code/CodeTextViewerView';
import { formatJsonPretty, formatXmlPretty } from '@/components/viewer/code/xmlFormat';
import type {
  EscapeHandler,
  RegisterEscapeHandler,
  StoredViewerSource,
} from '@/components/viewer/viewerTypes';
import { MAX_TEXT_PREVIEW_LINES } from '@/lib/viewerFileClassifier';

function makeCodeSource(
  fileName: string,
  textContent: string,
  overrides: Partial<StoredViewerSource> = {}
): StoredViewerSource {
  return {
    kind: 'stored',
    fileId: `file-${fileName}`,
    blob: new Blob([textContent], { type: 'text/plain' }),
    blobUrl: `blob:${fileName}`,
    fileName,
    mimeType: 'text/plain',
    sizeBytes: textContent.length,
    category: 'code-text',
    textContent,
    ...overrides,
  };
}

function createNoopRegister(): RegisterEscapeHandler {
  return () => () => {};
}

describe('xmlFormat', () => {
  it('formats XML using pure string indentation without DOMParser or entity expansion', () => {
    const rawXml =
      '<?xml version="1.0"?><!DOCTYPE feed [<!ENTITY xxe "EXPANDED">]><feed><item id="1"><title>Algo</title><note>&xxe;</note></item><empty/></feed>';
    const result = formatXmlPretty(rawXml);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.text).toContain('  <item id="1">');
      expect(result.text).toContain('    <title>Algo</title>');
      expect(result.text).toContain('    <note>&xxe;</note>');
      expect(result.text).not.toContain('EXPANDED</note>');
    }
  });

  it('formats valid JSON and rejects malformed JSON cleanly', () => {
    expect(formatJsonPretty('{"a":1,"b":[2,3]}')).toEqual({
      ok: true,
      text: '{\n  "a": 1,\n  "b": [\n    2,\n    3\n  ]\n}',
    });
    expect(formatJsonPretty('{bad')).toMatchObject({ ok: false });
  });
});

describe('CodeTextViewerView', () => {
  it('renders extension badge, line count, tabular-nums line numbers, Wrap toggle, and dir="auto" on .txt', () => {
    render(
      <CodeTextViewerView
        source={makeCodeSource('notes.txt', 'First line\nSecond line')}
        title="Lecture Notes"
        onDownload={vi.fn()}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    expect(screen.getByText('.txt')).toBeInTheDocument();
    expect(screen.getByText('2 lines')).toBeInTheDocument();

    const lineText = screen.getByText('First line');
    expect(lineText).toHaveAttribute('dir', 'auto');

    const wrapBtn = screen.getByRole('button', { name: /Wrap/i });
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(wrapBtn);
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'true');
    expect(wrapBtn.className).toContain('--accent-purple-soft-bg');

    const scrollContainer = screen.getByTestId('code-scroll-container');
    Object.defineProperty(scrollContainer, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(scrollContainer, 'scrollHeight', { configurable: true, value: 1200 });
    Object.defineProperty(scrollContainer, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(scrollContainer, 'scrollWidth', { configurable: true, value: 900 });
    const scrollBySpy = vi.fn();
    scrollContainer.scrollBy = scrollBySpy;
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(scrollBySpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ top: 64 }));
    expect(scrollBySpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ top: -64 }));
    expect(scrollBySpy).toHaveBeenNthCalledWith(3, expect.objectContaining({ left: 64 }));
    expect(scrollBySpy).toHaveBeenNthCalledWith(4, expect.objectContaining({ left: -64 }));
  });

  it('renders .xml strictly non-executing without iframe or script execution', () => {
    const xml =
      '<feed><script>window.__xmlXss=1</script><entry><title>Syllabus</title></entry></feed>';

    const { container } = render(
      <CodeTextViewerView
        source={makeCodeSource('syllabus-feed.xml', xml)}
        title="Syllabus Feed"
        onDownload={vi.fn()}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('1 lines')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pretty-Print/i })).not.toBeInTheDocument();
  });

  it('renders raw .json files faithfully without a Pretty-Print button', () => {
    render(
      <CodeTextViewerView
        source={makeCodeSource('config.json', '{"course":"CS101","credits":4}')}
        title="Course JSON"
        registerEscapeHandler={createNoopRegister()}
      />
    );

    expect(screen.getByText('1 lines')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pretty-Print/i })).not.toBeInTheDocument();
  });

  it('supports Search-in-file match counting, Next/Prev navigation, and Escape close', () => {
    const handlers: EscapeHandler[] = [];
    const registerEscapeHandler: RegisterEscapeHandler = (fn) => {
      handlers.push(fn);
      return () => {
        const idx = handlers.lastIndexOf(fn);
        if (idx !== -1) handlers.splice(idx, 1);
      };
    };

    render(
      <CodeTextViewerView
        source={makeCodeSource(
          'app.ts',
          'const alpha = 1;\nconst beta = alpha + 2;\nreturn alpha;'
        )}
        title="app.ts"
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Search/i }));
    const searchInput = screen.getByLabelText('Search in file');
    fireEvent.change(searchInput, { target: { value: 'alpha' } });

    expect(screen.getByTestId('code-search-count')).toHaveTextContent('1/3');

    fireEvent.click(screen.getByRole('button', { name: 'Next match' }));
    expect(screen.getByTestId('code-search-count')).toHaveTextContent('2/3');

    fireEvent.click(screen.getByRole('button', { name: 'Previous match' }));
    expect(screen.getByTestId('code-search-count')).toHaveTextContent('1/3');

    expect(handlers).toHaveLength(1);
    act(() => {
      expect(handlers[0]()).toBe(true);
    });
    expect(screen.queryByLabelText('Search in file')).not.toBeInTheDocument();
  });

  it('handles >2 MB textTooLarge and >10,000 line truncation with Download CTA', () => {
    const onDownload = vi.fn();
    const { rerender } = render(
      <CodeTextViewerView
        source={makeCodeSource('huge.log', '', {
          textTooLarge: true,
          sizeBytes: 3 * 1024 * 1024,
        })}
        title="huge.log"
        onDownload={onDownload}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/exceeds the 2 MB/i);
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);

    const manyLines = Array.from({ length: MAX_TEXT_PREVIEW_LINES + 5 }, (_, i) => `line ${i + 1}`).join('\n');
    rerender(
      <CodeTextViewerView
        source={makeCodeSource('big.py', manyLines)}
        title="big.py"
        onDownload={onDownload}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    expect(screen.getByText(/Showing first 10,000 of 10,005 lines/i)).toBeInTheDocument();
  }, 15_000);

  it('renders XXE SYSTEM entity XML as non-executing React text nodes without expanding entities', () => {
    const xxeXml =
      '<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><root>&xxe;</root>';
    const { container } = render(
      <CodeTextViewerView
        source={makeCodeSource('xxe-probe.xml', xxeXml)}
        title="XXE Probe"
        onDownload={vi.fn()}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    expect(container.querySelector('iframe')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('&xxe;');
    expect(container.textContent).toContain('file:///etc/passwd');
    expect(screen.getByText('1 lines')).toBeInTheDocument();
  });
});
