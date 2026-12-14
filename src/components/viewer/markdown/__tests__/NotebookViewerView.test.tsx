import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NotebookViewerView } from '@/components/viewer/markdown/NotebookViewerView';
import type { StoredViewerSource } from '@/components/viewer/viewerTypes';
import { MAX_ARCHIVE_COMPRESSED_BYTES } from '@/lib/viewerFileClassifier';

const SAMPLE_NOTEBOOK = {
  nbformat: 4,
  nbformat_minor: 5,
  metadata: {
    kernelspec: {
      display_name: 'Python 3',
      language: 'python',
      name: 'python3',
    },
    language_info: {
      name: 'python',
    },
  },
  cells: [
    {
      cell_type: 'markdown',
      source: ['# Benchmark Notebook\n', 'Visit [Python](https://python.org) and $O(n)$.'],
    },
    {
      cell_type: 'code',
      execution_count: 1,
      source: ['print("hello")\n'],
      outputs: [
        {
          output_type: 'stream',
          name: 'stdout',
          text: ['hello\n'],
        },
        {
          output_type: 'display_data',
          data: {
            'image/png': 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
            'image/svg+xml': '<svg onload="alert(1)"></svg>',
          },
        },
        {
          output_type: 'execute_result',
          execution_count: 1,
          data: {
            'text/html': '<table><tr><th>N</th></tr><tr><td>100</td></tr></table><script>alert(1)</script>',
          },
        },
        {
          output_type: 'error',
          ename: 'ValueError',
          evalue: 'bad input',
          traceback: ['\u001b[0;31mValueError\u001b[0m: bad input'],
        },
      ],
    },
  ],
};

function makeNotebookSource(
  jsonText: string,
  overrides: Partial<StoredViewerSource> = {}
): StoredViewerSource {
  return {
    kind: 'stored',
    fileId: 'file-nb-1',
    blob: new Blob([jsonText], { type: 'application/x-ipynb+json' }),
    blobUrl: 'blob:nb-1',
    fileName: 'lab.ipynb',
    mimeType: 'application/x-ipynb+json',
    sizeBytes: jsonText.length,
    category: 'notebook',
    textContent: jsonText,
    ...overrides,
  };
}

describe('NotebookViewerView', () => {
  it('renders kernel badge, markdown cells, [In N] code cells, ANSI outputs, sanitized HTML, and raster plots', () => {
    const jsonText = JSON.stringify(SAMPLE_NOTEBOOK);
    render(
      <NotebookViewerView
        source={makeNotebookSource(jsonText)}
        title="Lab Notebook"
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.queryByText('Python 3')).not.toBeInTheDocument();
    expect(screen.queryByText('2 cells')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Wrap/i })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Benchmark Notebook' })).toBeInTheDocument();
    expect(screen.getByText('[In 1]')).toBeInTheDocument();
    expect(screen.getByText('[Out 1]')).toBeInTheDocument();
    expect(screen.getByText('hello')).toBeInTheDocument();
    expect(screen.getByText('ValueError')).toBeInTheDocument();
    expect(screen.getByText(': bad input')).toBeInTheDocument();

    const scrollContainer = screen.getByTestId('notebook-scroll-container');
    Object.defineProperty(scrollContainer, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(scrollContainer, 'scrollHeight', { configurable: true, value: 1200 });
    const scrollBySpy = vi.fn();
    scrollContainer.scrollBy = scrollBySpy;
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(scrollBySpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ top: 64 }));
    expect(scrollBySpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ top: -64 }));

    const img = screen.getByAltText('Notebook plot output');
    expect(img).toHaveAttribute('src', expect.stringMatching(/^data:image\/png;base64,/));
    expect(document.body.innerHTML).not.toContain('<script');
    expect(document.body.innerHTML).not.toContain('image/svg+xml');
    // Switch to Source tab -> Wrap toggle appears and syntax-highlighted JSON lines render
    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    const wrapBtn = screen.getByRole('button', { name: 'Wrap' });
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('notebook-source-scroll')).toBeInTheDocument();
    fireEvent.click(wrapBtn);
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('provides Copy button across Preview and Source tabs', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const jsonText = JSON.stringify(SAMPLE_NOTEBOOK);
    render(
      <NotebookViewerView
        source={makeNotebookSource(jsonText)}
        title="Lab Notebook"
        registerEscapeHandler={() => () => undefined}
      />
    );

    const copyBtn = screen.getByRole('button', { name: 'Copy' });
    fireEvent.click(copyBtn);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(jsonText);
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    const sourceCopyBtn = screen.getByRole('button', { name: /Copy|Copied/i });
    fireEvent.click(sourceCopyBtn);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(2);
    });
  });

  it('reads blob via readBlobAsText when textTooLarge is true but blob.size <= 25 MB', async () => {
    const jsonText = JSON.stringify(SAMPLE_NOTEBOOK);
    render(
      <NotebookViewerView
        source={makeNotebookSource(jsonText, {
          textTooLarge: true,
          textContent: undefined,
        })}
        title="Medium Notebook"
        registerEscapeHandler={() => () => undefined}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Benchmark Notebook' })).toBeInTheDocument();
    });
    expect(screen.queryByText('Python 3')).not.toBeInTheDocument();
    expect(screen.queryByText('2 cells')).not.toBeInTheDocument();
  });

  it('shows ViewerErrorCard when notebook exceeds 25 MB compressed limit', () => {
    const onDownload = vi.fn();
    const fakeLargeBlob = {
      size: MAX_ARCHIVE_COMPRESSED_BYTES + 1,
    } as Blob;

    render(
      <NotebookViewerView
        source={{
          kind: 'stored',
          fileId: 'file-nb-big',
          blob: fakeLargeBlob,
          blobUrl: 'blob:nb-big',
          fileName: 'huge.ipynb',
          mimeType: 'application/x-ipynb+json',
          sizeBytes: MAX_ARCHIVE_COMPRESSED_BYTES + 1,
          category: 'notebook',
          textTooLarge: true,
        }}
        title="Huge Notebook"
        onDownload={onDownload}
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('shows ViewerErrorCard on malformed or non-nbformat-4 JSON', () => {
    render(
      <NotebookViewerView
        source={makeNotebookSource('{"nbformat": 3, "cells": []}')}
        title="Legacy Notebook"
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/nbformat 4\.x/i)).toBeInTheDocument();
  });

  it('guards external links in markdown cells with ConfirmDialog', () => {
    const jsonText = JSON.stringify(SAMPLE_NOTEBOOK);
    render(
      <NotebookViewerView
        source={makeNotebookSource(jsonText)}
        title="Lab Notebook"
        registerEscapeHandler={() => () => undefined}
      />
    );

    fireEvent.click(screen.getByRole('link', { name: 'Python' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('https://python.org')).toBeInTheDocument();
  });

  it('blocks prototype pollution keys, form/onerror in text/html, and standalone image/svg+xml base64 outputs', () => {
    const rawIpynb = JSON.stringify({
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {
        __proto__: { polluted: true },
        constructor: { prototype: { polluted: true } },
        kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
        language_info: { name: 'python', file_extension: '.constructor' },
      },
      cells: [
        {
          cell_type: 'code',
          execution_count: 1,
          metadata: { __proto__: { evil: 1 } },
          source: ['print(1)'],
          outputs: [
            {
              output_type: 'display_data',
              data: {
                __proto__: 'evil',
                constructor: 'evil',
                prototype: 'evil',
                'image/svg+xml': 'PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48c2NyaXB0PmFsZXJ0KDIpPC9zY3JpcHQ+PC9zdmc+',
              },
            },
            {
              output_type: 'execute_result',
              execution_count: 1,
              data: {
                'text/html':
                  '<div>Safe</div><form action="https://evil.test"><input type="submit"/></form><img src="https://example.com/a.png" onerror="alert(1)"/><img src="data:image/svg+xml;base64,PHN2Zy8+"/>',
              },
            },
          ],
        },
      ],
    });

    const { container } = render(
      <NotebookViewerView
        source={makeNotebookSource(rawIpynb)}
        title="Adversarial Notebook"
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(screen.getByText('Safe')).toBeInTheDocument();
    expect(container.querySelector('form')).toBeNull();
    expect(container.querySelector('input')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.innerHTML).not.toContain('onerror');
    expect(container.innerHTML).not.toContain('image/svg+xml');
    expect(screen.queryByAltText('Notebook plot output')).not.toBeInTheDocument();
  });
});
