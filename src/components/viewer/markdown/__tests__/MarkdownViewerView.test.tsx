import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MarkdownViewerView } from '@/components/viewer/markdown/MarkdownViewerView';
import type { StoredViewerSource } from '@/components/viewer/viewerTypes';

function makeMdSource(overrides: Partial<StoredViewerSource> = {}): StoredViewerSource {
  const content = '# Heading One\n\nJump to [Heading One](#heading-one) or [Docs](https://example.com/docs).\n\n`code` and $E = mc^2$.';
  return {
    kind: 'stored',
    fileId: 'file-md-1',
    blob: new Blob([content], { type: 'text/markdown' }),
    blobUrl: 'blob:md-1',
    fileName: 'notes.md',
    mimeType: 'text/markdown',
    sizeBytes: content.length,
    category: 'markdown',
    textContent: content,
    ...overrides,
  };
}

describe('MarkdownViewerView', () => {
  it('renders Preview and Source tabs and toggles between rendered markdown and source lines', () => {
    render(
      <MarkdownViewerView
        source={makeMdSource()}
        title="Lecture Notes"
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByRole('heading', { name: 'Heading One' })).toBeInTheDocument();

    const previewScroll = screen.getByTestId('markdown-preview-scroll');
    Object.defineProperty(previewScroll, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(previewScroll, 'scrollHeight', { configurable: true, value: 1200 });
    const previewScrollSpy = vi.fn();
    previewScroll.scrollBy = previewScrollSpy;
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(previewScrollSpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ top: 64 }));
    expect(previewScrollSpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ top: -64 }));

    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    expect(screen.getByRole('tab', { name: 'Source' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText(/# Heading One/)).toBeInTheDocument();

    const sourceScroll = screen.getByTestId('markdown-source-scroll');
    Object.defineProperty(sourceScroll, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(sourceScroll, 'scrollWidth', { configurable: true, value: 900 });
    const sourceScrollSpy = vi.fn();
    sourceScroll.scrollBy = sourceScrollSpy;
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(sourceScrollSpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ left: 64 }));
    expect(sourceScrollSpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ left: -64 }));
  });

  it('smooth-scrolls #hash anchors inside preview and opens ConfirmDialog for external http(s) links', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const scrollIntoViewMock = vi.fn();

    render(
      <MarkdownViewerView
        source={makeMdSource()}
        title="Lecture Notes"
        registerEscapeHandler={() => () => undefined}
      />
    );

    const heading = screen.getByRole('heading', { name: 'Heading One' });
    heading.scrollIntoView = scrollIntoViewMock;

    fireEvent.click(screen.getByRole('link', { name: 'Heading One' }));
    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Docs' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('https://example.com/docs')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open in new tab' }));
    expect(openSpy).toHaveBeenCalledWith(
      'https://example.com/docs',
      '_blank',
      'noopener,noreferrer'
    );

    openSpy.mockRestore();
  });

  it('renders ViewerErrorCard with Download CTA when source.textTooLarge is true', () => {
    const onDownload = vi.fn();
    render(
      <MarkdownViewerView
        source={makeMdSource({ textTooLarge: true, textContent: undefined })}
        title="Huge Notes"
        onDownload={onDownload}
        registerEscapeHandler={() => () => undefined}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });
});
