import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WebMarkupViewerView } from '@/components/viewer/web/WebMarkupViewerView';
import type { RegisterEscapeHandler, StoredViewerSource } from '@/components/viewer/viewerTypes';

function createNoopRegister(): RegisterEscapeHandler {
  return () => () => {};
}

function makeHtmlSource(
  html: string,
  overrides: Partial<StoredViewerSource> = {}
): StoredViewerSource {
  return {
    kind: 'stored',
    fileId: 'html-1',
    blob: new Blob([html], { type: 'text/html' }),
    blobUrl: 'blob:handout.html',
    fileName: 'handout.html',
    mimeType: 'text/html',
    sizeBytes: html.length,
    category: 'web-markup',
    textContent: html,
    ...overrides,
  };
}

describe('WebMarkupViewerView', () => {
  it('renders sandboxed iframe with empty sandbox="" and CSP srcDoc on Preview tab', () => {
    const rawHtml =
      '<!doctype html><html><head><title>Handout</title></head><body><h1>Hello</h1><script>alert(1)</script></body></html>';

    const { container } = render(
      <WebMarkupViewerView
        source={makeHtmlSource(rawHtml)}
        title="Course Handout"
        onDownload={vi.fn()}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Sandboxed (no scripts)')).toBeInTheDocument();

    const iframe = screen.getByTitle('Course Handout') as HTMLIFrameElement;
    expect(iframe.tagName).toBe('IFRAME');
    expect(iframe.getAttribute('sandbox')).toBe('');
    expect(iframe.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(iframe.getAttribute('srcdoc')).toContain(
      'http-equiv="Content-Security-Policy"'
    );
    expect(iframe.getAttribute('srcdoc')).toContain("default-src 'none'");
    expect(container.querySelector('script')).toBeNull();
  });

  it('switches to Source tab with syntax-highlighted markup, wrap toggle, and copy', () => {
    const rawHtml = '<div class="card">Hello</div>';

    render(
      <WebMarkupViewerView
        source={makeHtmlSource(rawHtml)}
        title="Course Handout"
        registerEscapeHandler={createNoopRegister()}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.queryByRole('button', { name: 'Search in HTML source' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    expect(screen.queryByTitle('Course Handout')).not.toBeInTheDocument();
    expect(screen.getAllByText('div').length).toBeGreaterThan(0);
    expect(screen.getByText('"card"')).toBeInTheDocument();

    const searchToggle = screen.getByRole('button', { name: 'Search in document' });
    fireEvent.click(searchToggle);
    const searchInput = screen.getByLabelText('Search in HTML source');
    fireEvent.change(searchInput, { target: { value: 'div' } });
    expect(screen.getByTestId('web-search-count')).toHaveTextContent('1/2');
    fireEvent.click(screen.getByRole('button', { name: 'Next match' }));
    expect(screen.getByTestId('web-search-count')).toHaveTextContent('2/2');
    fireEvent.keyDown(searchInput, { key: 'Escape' });
    expect(screen.queryByLabelText('Search in HTML source')).not.toBeInTheDocument();

    const wrapBtn = screen.getByRole('button', { name: /Wrap/i });
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(wrapBtn);
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Copy/i })).toBeInTheDocument();

    const sourceScroll = screen.getByTestId('web-source-scroll');
    Object.defineProperty(sourceScroll, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(sourceScroll, 'scrollHeight', { configurable: true, value: 1200 });
    Object.defineProperty(sourceScroll, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(sourceScroll, 'scrollWidth', { configurable: true, value: 900 });
    const scrollBySpy = vi.fn();
    sourceScroll.scrollBy = scrollBySpy;
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(scrollBySpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ top: 64 }));
    expect(scrollBySpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ left: 64 }));
  });

  it('renders ViewerErrorCard with Download CTA when textTooLarge is true', () => {
    const onDownload = vi.fn();
    render(
      <WebMarkupViewerView
        source={makeHtmlSource('', { textTooLarge: true, sizeBytes: 3 * 1024 * 1024 })}
        title="Huge Page"
        onDownload={onDownload}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/exceeds the 2 MB/i);
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('keeps sandbox="" and strict CSP meta even when raw HTML includes <img onerror=...> and commented <head>', () => {
    const html =
      '<!-- <head> --><html><head><title>Trap</title></head><body><img src="x" onerror="alert(1)"><img src="https://evil.test/track.png"></body></html>';

    render(
      <WebMarkupViewerView
        source={makeHtmlSource(html)}
        title="Adversarial HTML"
        registerEscapeHandler={createNoopRegister()}
      />
    );

    const iframe = screen.getByTitle('Adversarial HTML') as HTMLIFrameElement;
    expect(iframe.getAttribute('sandbox')).toBe('');
    const srcDoc = iframe.getAttribute('srcdoc') ?? '';
    const parsed = new DOMParser().parseFromString(srcDoc, 'text/html');
    const cspMeta = parsed.querySelector('meta[http-equiv="Content-Security-Policy"]');
    expect(cspMeta).not.toBeNull();
    expect(cspMeta?.getAttribute('content')).toContain("default-src 'none'");
  });
});
