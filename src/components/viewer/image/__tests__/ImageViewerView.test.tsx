import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ImageLightboxModal } from '@/components/viewer/ImageLightboxModal';
import { ImageViewerView } from '@/components/viewer/image/ImageViewerView';
import type { EscapeHandler, RegisterEscapeHandler, StoredViewerSource } from '@/components/viewer/viewerTypes';

function createNoopRegister(): RegisterEscapeHandler {
  return () => () => {};
}

function makeRasterSource(overrides: Partial<StoredViewerSource> = {}): StoredViewerSource {
  return {
    kind: 'stored',
    fileId: 'img-1',
    blob: new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }),
    blobUrl: 'blob:test-image-1',
    fileName: 'diagram.png',
    mimeType: 'image/png',
    sizeBytes: 128,
    category: 'image',
    ...overrides,
  };
}

function makeSvgSource(svgText: string, overrides: Partial<StoredViewerSource> = {}): StoredViewerSource {
  return {
    kind: 'stored',
    fileId: 'svg-1',
    blob: new Blob([svgText], { type: 'image/svg+xml' }),
    blobUrl: 'blob:test-svg-1',
    fileName: 'dag-xss-probe.svg',
    mimeType: 'image/svg+xml',
    sizeBytes: svgText.length,
    category: 'image',
    isSvg: true,
    ...overrides,
  };
}

describe('ImageViewerView', () => {
  it('supports zoom, pan, rotate, backdrop toggle, and keyboard shortcuts on raster images', () => {
    render(
      <ImageViewerView
        source={makeRasterSource()}
        title="Algorithm Diagram"
        onDownload={vi.fn()}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    const img = screen.getByAltText('Algorithm Diagram') as HTMLImageElement;
    expect(img).toHaveAttribute('src', 'blob:test-image-1');
    expect(img).toHaveAttribute('referrerPolicy', 'no-referrer');
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('Fit');

    // Zoom in -> 125%
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('125%');
    expect(img.style.transform).toContain('scale(1.25)');

    // 100% -> 100%
    fireEvent.click(screen.getByRole('button', { name: '100%' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('100%');

    // Zoom out -> 75%, then back to 125% to drag-to-pan while zoomed
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('75%');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('125%');

    // Drag to pan while in scale mode
    const stage = screen.getByTestId('image-stage');
    fireEvent.mouseDown(stage, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.mouseMove(stage, { clientX: 140, clientY: 120 });
    fireEvent.mouseUp(stage, { clientX: 140, clientY: 120 });
    expect(img.style.transform).toContain('translate3d(40px, 20px, 0)');

    // Rotate 90° monotonically via button and R key (including 270 -> 360 without reversing)
    fireEvent.click(screen.getByRole('button', { name: 'Rotate 90 degrees' }));
    expect(img.style.transform).toContain('rotate(90deg)');
    fireEvent.keyDown(window, { key: 'r' });
    expect(img.style.transform).toContain('rotate(180deg)');
    fireEvent.keyDown(window, { key: 'r' });
    expect(img.style.transform).toContain('rotate(270deg)');
    fireEvent.keyDown(window, { key: 'r' });
    expect(img.style.transform).toContain('rotate(360deg)');

    // Dotted grid canvas (no backdrop toggle button)
    expect(stage.className).toContain('viewer-dotted-canvas');
    expect(screen.queryByRole('button', { name: /Backdrop:/i })).not.toBeInTheDocument();

    // Fit resets zoom & pan
    fireEvent.click(screen.getByRole('button', { name: 'Fit' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('Fit');
    expect(img.style.transform).toContain('translate3d(0px, 0px, 0)');
  });

  it('isolates SVG preview strictly inside <img> and renders markup source in Source tab', async () => {
    const maliciousSvg =
      '<svg xmlns="http://www.w3.org/2000/svg"><script>window.__xss=1</script><circle cx="10" cy="10" r="5" /></svg>';

    const { container } = render(
      <ImageViewerView
        source={makeSvgSource(maliciousSvg)}
        title="DAG Probe"
        onDownload={vi.fn()}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    // Defaults to Preview tab
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
    const img = screen.getByAltText('DAG Probe');
    expect(img.tagName).toBe('IMG');
    expect(img).toHaveAttribute('src', 'blob:test-svg-1');
    expect(img).toHaveAttribute('referrerPolicy', 'no-referrer');

    // Never injects raw <svg><script> or <iframe> into DOM
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('iframe')).toBeNull();

    // Switch to Source tab
    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    await waitFor(() => {
      expect(screen.getByText('window.__xss=1')).toBeInTheDocument();
    });
    expect(screen.getAllByText('svg').length).toBeGreaterThan(0);
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByRole('button', { name: /Copy/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Wrap/i })).toBeInTheDocument();
  });

  it('shows ViewerErrorCard with Download CTA when SVG source exceeds 2 MB limit', () => {
    const onDownload = vi.fn();
    render(
      <ImageViewerView
        source={makeSvgSource('<svg />', { textTooLarge: true, sizeBytes: 3 * 1024 * 1024 })}
        title="Huge Diagram"
        onDownload={onDownload}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/exceeds the 2 MB/i);
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('mounts ImageLightboxModal synchronously when open=true and exits stage fullscreen on Escape before closing modal', () => {
    const onClose = vi.fn();
    render(
      <ImageLightboxModal
        open
        srcUrl="https://example.com/diagram.png"
        altText="Lightbox Diagram"
        onClose={onClose}
      />
    );

    // Synchronous mount: image & controls are immediately present without async waitFor
    const img = screen.getByAltText('Lightbox Diagram');
    expect(img).toHaveAttribute('src', 'https://example.com/diagram.png');
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('Fit');

    // Enter stage fullscreen via F shortcut
    fireEvent.keyDown(window, { key: 'f' });
    expect(screen.getByRole('button', { name: 'Exit fullscreen' })).toBeInTheDocument();

    // First Escape exits stage fullscreen without closing modal
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Enter fullscreen' })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // Second Escape closes modal
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls registered escape handler LIFO when fullscreen is active directly in ImageViewerView', () => {
    const handlers: EscapeHandler[] = [];
    const registerEscapeHandler: RegisterEscapeHandler = (fn) => {
      handlers.push(fn);
      return () => {
        const idx = handlers.lastIndexOf(fn);
        if (idx !== -1) handlers.splice(idx, 1);
      };
    };

    render(
      <ImageViewerView
        source={makeRasterSource()}
        title="Stage Test"
        registerEscapeHandler={registerEscapeHandler}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Enter fullscreen' }));
    expect(handlers).toHaveLength(1);
    act(() => {
      expect(handlers[0]()).toBe(true);
    });
    expect(screen.getByRole('button', { name: 'Enter fullscreen' })).toBeInTheDocument();
  });

  it('isolates <svg onload="alert(1)"><script>...</script></svg> strictly via <img> in Preview and React text nodes in Source', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    const maliciousSvg = '<svg onload="alert(1)" xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
    const { container } = render(
      <ImageViewerView
        source={makeSvgSource(maliciousSvg, { textContent: maliciousSvg })}
        title="Adversarial SVG"
        onDownload={vi.fn()}
        registerEscapeHandler={createNoopRegister()}
      />
    );

    const img = screen.getByAltText('Adversarial SVG');
    expect(img.tagName).toBe('IMG');
    expect(container.querySelector('svg[onload]')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(alertSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    await waitFor(() => {
      expect(screen.getByText('onload')).toBeInTheDocument();
    });
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('svg[onload]')).toBeNull();
    alertSpy.mockRestore();
  });
});
