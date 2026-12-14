import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render as renderView, screen, waitFor } from '@testing-library/react';
import { MaterialViewerModal } from '@/components/viewer/MaterialViewerModal';
import { ExternalEmbedView } from '@/components/viewer/ViewerEmbedContent';
import { resolveEmbedUrl } from '@/lib/embedResolver';
import * as fileStore from '@/lib/fileStore';
import type { StoredFileRecord } from '@/lib/storage/types';
import type { LessonResource } from '@/types/course';

const { mockGetDocument } = vi.hoisted(() => ({
  mockGetDocument: vi.fn(),
}));

vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({
  default: '/assets/pdf.worker.min.mock.mjs',
}));

vi.mock('pdfjs-dist', () => {
  class PasswordExceptionMock extends Error {
    code: number;
    constructor(message: string, code: number) {
      super(message);
      this.name = 'PasswordException';
      this.code = code;
    }
  }

  class RenderingCancelledExceptionMock extends Error {
    constructor(message = 'Rendering cancelled') {
      super(message);
      this.name = 'RenderingCancelledException';
    }
  }

  class TextLayerMock {
    container: HTMLElement;
    constructor(params: {
      container: HTMLElement;
      textContentSource: { items: Array<{ str?: string }> };
    }) {
      this.container = params.container;
      for (const item of params.textContentSource.items) {
        if (typeof item.str === 'string') {
          const span = document.createElement('span');
          span.textContent = item.str;
          this.container.appendChild(span);
        }
      }
    }
    render = vi.fn().mockResolvedValue(undefined);
    cancel = vi.fn();
  }

  return {
    GlobalWorkerOptions: { workerSrc: '' },
    getDocument: mockGetDocument,
    TextLayer: TextLayerMock,
    PasswordException: PasswordExceptionMock,
    PasswordResponses: {
      NEED_PASSWORD: 1,
      INCORRECT_PASSWORD: 2,
    },
    RenderingCancelledException: RenderingCancelledExceptionMock,
    AnnotationType: {
      LINK: 2,
    },
  };
});

function createMockPdfDoc() {
  const pageObj = {
    pageNumber: 1,
    rotate: 0,
    getViewport: vi.fn(({ scale }: { scale: number }) => ({
      scale,
      width: 600 * scale,
      height: 800 * scale,
      convertToViewportPoint: (x: number, y: number) => [x * scale, (800 - y) * scale],
    })),
    render: vi.fn(() => ({
      promise: Promise.resolve(),
      cancel: vi.fn(),
    })),
    getTextContent: vi.fn().mockResolvedValue({
      items: [{ str: 'Mock PDF content' }],
      styles: {},
      lang: null,
    }),
    getAnnotations: vi.fn().mockResolvedValue([]),
    cleanup: vi.fn(),
  };

  return {
    numPages: 1,
    getPage: vi.fn(async () => pageObj),
    getOutline: vi.fn().mockResolvedValue([]),
    getDestination: vi.fn().mockResolvedValue(null),
    getPageIndex: vi.fn().mockResolvedValue(0),
    cleanup: vi.fn().mockResolvedValue(undefined),
  };
}

describe('MaterialViewerModal', () => {
  let origCreateObjectURL: typeof URL.createObjectURL;
  let origRevokeObjectURL: typeof URL.revokeObjectURL;
  let createObjectURLSpy: ReturnType<typeof vi.fn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.fn>;
  let anchorClickSpy: ReturnType<typeof vi.spyOn>;
  let clipboardWriteSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const ids = await fileStore.listFileIds();
    await Promise.all(ids.map((id) => fileStore.deleteFile(id)));

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    mockGetDocument.mockImplementation(
      () =>
        ({
          promise: Promise.resolve(createMockPdfDoc() as never),
          destroy: vi.fn().mockResolvedValue(undefined),
        }) as never
    );

    origCreateObjectURL = URL.createObjectURL;
    origRevokeObjectURL = URL.revokeObjectURL;
    let count = 0;
    createObjectURLSpy = vi.fn(() => `blob:viewer-${++count}`);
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

    clipboardWriteSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: clipboardWriteSpy },
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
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

  it('returns null when closed or resource is null, and dismisses via Escape, backdrop, and Close button', () => {
    const onClose = vi.fn();
    const resource: LessonResource = {
      title: 'Syllabus Link',
      kind: 'document',
      url: 'https://example.com/syllabus',
    };

    const { rerender } = renderView(
      <MaterialViewerModal isOpen={false} resource={resource} onClose={onClose} />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(<MaterialViewerModal isOpen resource={null} onClose={onClose} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(<MaterialViewerModal isOpen resource={resource} onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'Syllabus Link' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close viewer' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('dialog').parentElement!);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('renders uploaded PDF via PdfViewerView and revokes blob object URL on close and unmount', async () => {
    const pdfBytes = new TextEncoder().encode('%PDF-1.4');
    await fileStore.putFile(
      'cs101-file-pdf1',
      new Blob([pdfBytes], { type: 'application/pdf' }),
      'notes.pdf',
      'application/pdf'
    );

    const resource: LessonResource = {
      title: 'Lecture Notes PDF',
      kind: 'document',
      file: {
        id: 'cs101-file-pdf1',
        name: 'notes.pdf',
        mimeType: 'application/pdf',
        sizeBytes: pdfBytes.byteLength,
      },
    };

    const { rerender, unmount } = renderView(
      <MaterialViewerModal isOpen resource={resource} onClose={vi.fn()} />
    );

    expect(await screen.findByTestId('pdf-page-1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Toggle outline' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search in document' })).toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.queryByRole('link', { name: /Open in new tab/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download/i })).toBeInTheDocument();

    rerender(<MaterialViewerModal isOpen={false} resource={resource} onClose={vi.fn()} />);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:viewer-1');

    rerender(<MaterialViewerModal isOpen resource={resource} onClose={vi.fn()} />);
    expect(await screen.findByTestId('pdf-page-1')).toBeInTheDocument();
    unmount();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:viewer-2');
  });

  it('renders uploaded video with MIME fallback, playback speeds, and guarded keyboard shortcuts', async () => {
    const movBytes = new Uint8Array([0, 0, 0, 20, 102, 116, 121, 112]);
    await fileStore.putFile(
      'cs101-file-vid1',
      new Blob([movBytes]),
      'lecture.mov',
      ''
    );

    const resource: LessonResource = {
      title: 'Recorded Lecture',
      kind: 'video',
      file: {
        id: 'cs101-file-vid1',
        name: 'lecture.mov',
        mimeType: '',
        sizeBytes: movBytes.byteLength,
      },
    };

    renderView(<MaterialViewerModal isOpen resource={resource} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(document.querySelector('video')).not.toBeNull();
    });
    const video = document.querySelector('video') as HTMLVideoElement;
    expect(video).toHaveAttribute('src', 'blob:viewer-1');
    expect(createObjectURLSpy.mock.calls[0][0].type).toBe('video/quicktime');

    const playSpy = vi.spyOn(video, 'play').mockResolvedValue(undefined);
    const pauseSpy = vi.spyOn(video, 'pause').mockImplementation(() => {});
    Object.defineProperty(video, 'duration', { configurable: true, value: 100 });
    Object.defineProperty(video, 'paused', { configurable: true, value: true });

    // Speed menu
    const speedTrigger = screen.getByRole('button', { name: /Playback speed/i });
    fireEvent.click(speedTrigger);
    const speed15 = screen.getByRole('menuitemradio', { name: '1.5x' });
    fireEvent.click(speed15);
    expect(screen.getByRole('button', { name: /Playback speed 1\.5x/i })).toBeInTheDocument();
    expect(video.playbackRate).toBe(1.5);

    // Space plays when target is not a button
    fireEvent.keyDown(window, { key: ' ' });
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Space is ignored when focused on a button
    fireEvent.keyDown(screen.getByRole('button', { name: /Playback speed/i }), { key: ' ' });
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(pauseSpy).not.toHaveBeenCalled();

    // ArrowRight / ArrowLeft seek +/- 5s
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(video.currentTime).toBe(5);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(video.currentTime).toBe(0);

    // M toggles mute
    expect(video.muted).toBe(false);
    fireEvent.keyDown(window, { key: 'm' });
    expect(video.muted).toBe(true);

    // F toggles fullscreen CSS fallback
    fireEvent.keyDown(window, { key: 'f' });
    expect(screen.getAllByRole('button', { name: 'Exit fullscreen' }).length).toBeGreaterThan(0);
  });

  it('renders uploaded audio studio deck and zoomable images', async () => {
    const audioBytes = new Uint8Array([1, 2, 3, 4]);
    await fileStore.putFile(
      'cs101-file-aud1',
      new Blob([audioBytes], { type: 'audio/mp4' }),
      'podcast.m4a',
      'audio/mp4'
    );

    const audioResource: LessonResource = {
      title: 'Audio Episode',
      kind: 'video',
      file: {
        id: 'cs101-file-aud1',
        name: 'podcast.m4a',
        mimeType: 'audio/mp4',
        sizeBytes: audioBytes.byteLength,
      },
    };

    const { rerender } = renderView(
      <MaterialViewerModal isOpen resource={audioResource} onClose={vi.fn()} />
    );

    await waitFor(() => {
      expect(document.querySelector('audio')).toHaveAttribute('src', 'blob:viewer-1');
    });
    expect(screen.getByText('Audio Material')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play audio' })).toBeInTheDocument();
    expect(document.querySelector('canvas')).not.toBeNull();

    const audio = document.querySelector('audio') as HTMLAudioElement;
    const audioPlaySpy = vi.spyOn(audio, 'play').mockResolvedValue(undefined);
    Object.defineProperty(audio, 'duration', { configurable: true, value: 60 });
    Object.defineProperty(audio, 'paused', { configurable: true, value: true });

    fireEvent.keyDown(window, { key: ' ' });
    expect(audioPlaySpy).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(audio.currentTime).toBe(5);
    fireEvent.keyDown(window, { key: 'm' });
    expect(audio.muted).toBe(true);
    fireEvent.keyDown(window, { key: 'f' });
    expect(screen.queryByRole('button', { name: 'Exit fullscreen' })).not.toBeInTheDocument();

    const imgBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1]);
    await fileStore.putFile(
      'cs101-file-img1',
      new Blob([imgBytes], { type: 'image/png' }),
      'architecture.png',
      'image/png'
    );

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Architecture Diagram',
          kind: 'slides',
          file: {
            id: 'cs101-file-img1',
            name: 'architecture.png',
            mimeType: 'image/png',
            sizeBytes: imgBytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );

    const img = await screen.findByAltText('Architecture Diagram');
    expect(img).toHaveAttribute('src', 'blob:viewer-2');
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('100%');
    expect(screen.getByRole('button', { name: 'Fit' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('125%');
    expect(img.style.transform).toContain('scale(1.25)');

    expect(screen.queryByRole('button', { name: '100%' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset zoom to 100%' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('100%');
    expect(img.style.transform).toContain('scale(1)');

    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('75%');
    expect(img.style.transform).toContain('scale(0.75)');

    fireEvent.click(screen.getByRole('button', { name: 'Fit' }));
    expect(screen.getByTestId('image-zoom-readout')).toHaveTextContent('100%');
    expect(screen.getByRole('button', { name: 'Fit' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('hands off audio-only .mp4 to AudioViewerView cleanly and resets on resource switch', async () => {
    const mp4Bytes = new Uint8Array([0, 0, 0, 20, 102, 116, 121, 112]);
    await fileStore.putFile(
      'cs101-file-mp4-audio',
      new Blob([mp4Bytes], { type: 'video/mp4' }),
      'lecture-audio-only.mp4',
      'video/mp4'
    );
    await fileStore.putFile(
      'cs101-file-mp4-video',
      new Blob([mp4Bytes], { type: 'video/mp4' }),
      'lecture-with-video.mp4',
      'video/mp4'
    );

    const { rerender } = renderView(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Audio Only MP4',
          kind: 'video',
          file: {
            id: 'cs101-file-mp4-audio',
            name: 'lecture-audio-only.mp4',
            mimeType: 'video/mp4',
            sizeBytes: mp4Bytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(document.querySelector('video')).not.toBeNull();
    });
    const videoEl = document.querySelector('video') as HTMLVideoElement;
    Object.defineProperty(videoEl, 'videoWidth', { configurable: true, value: 0 });
    Object.defineProperty(videoEl, 'videoHeight', { configurable: true, value: 0 });

    fireEvent.loadedMetadata(videoEl);

    await waitFor(() => {
      expect(document.querySelector('video')).toBeNull();
      expect(document.querySelector('audio')).not.toBeNull();
    });
    expect(screen.getByText('Audio Material')).toBeInTheDocument();
    expect(screen.getByText(/lecture-audio-only\.mp4 · 8 B · Audio/)).toBeInTheDocument();

    // Switching to another video resets cleanly back to VideoViewerView
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Full Video MP4',
          kind: 'video',
          file: {
            id: 'cs101-file-mp4-video',
            name: 'lecture-with-video.mp4',
            mimeType: 'video/mp4',
            sizeBytes: mp4Bytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(document.querySelector('video')).not.toBeNull();
      expect(document.querySelector('audio')).toBeNull();
    });

    // External direct-video .mp4 audio-only handoff
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'External Audio Only MP4',
          kind: 'video',
          url: 'https://cdn.example.org/audio-only.mp4',
        }}
        onClose={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(document.querySelector('video')).not.toBeNull();
    });
    const extVideo = document.querySelector('video') as HTMLVideoElement;
    Object.defineProperty(extVideo, 'videoWidth', { configurable: true, value: 0 });
    Object.defineProperty(extVideo, 'videoHeight', { configurable: true, value: 0 });

    fireEvent.loadedMetadata(extVideo);

    await waitFor(() => {
      expect(document.querySelector('video')).toBeNull();
      expect(document.querySelector('audio')).not.toBeNull();
    });
    expect(screen.getByText('Audio Material')).toBeInTheDocument();
  });

  it('renders UTF-8 text/code via CodeTextViewerView with line numbers, wrap toggle, and copy', async () => {
    const code = 'def hello():\n    return "<script>safe</script>"\nprint(hello())';
    const blob = new Blob([code], { type: 'text/x-python' });
    await fileStore.putFile('cs101-file-py1', blob, 'hello.py', 'text/x-python');

    renderView(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Python Starter',
          kind: 'lab',
          file: {
            id: 'cs101-file-py1',
            name: 'hello.py',
            mimeType: 'text/x-python',
            sizeBytes: blob.size,
          },
        }}
        onClose={vi.fn()}
      />
    );

    expect(await screen.findByText('3 lines')).toBeInTheDocument();
    expect(
      screen.getByText((_, el) => el?.tagName === 'SPAN' && el.textContent === 'def hello():')
    ).toBeInTheDocument();
    expect(screen.getByText('def').className).toContain('text-[var(--syntax-keyword)]');
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(document.querySelector('script')).toBeNull();
    expect(createObjectURLSpy.mock.calls[0][0].type).toBe('text/plain;charset=utf-8');

    const wrapBtn = screen.getByRole('button', { name: 'Wrap' });
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(wrapBtn);
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(clipboardWriteSpy).toHaveBeenCalledWith(code);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
    });
  });

  it('renders .svg via ImageViewerView with Preview/Source tabs, error card for truncated .pptx, and download card for unsupported binaries', async () => {
    const svgText = '<svg onload="alert(1)"></svg>';
    const svgBytes = new TextEncoder().encode(svgText);
    await fileStore.putFile(
      'cs101-file-svg1',
      new Blob([svgBytes], { type: 'image/svg+xml' }),
      'diagram.svg',
      'image/svg+xml'
    );

    const { rerender } = renderView(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Vector File',
          kind: 'document',
          file: {
            id: 'cs101-file-svg1',
            name: 'diagram.svg',
            mimeType: 'image/svg+xml',
            sizeBytes: svgBytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );

    const svgImg = await screen.findByAltText('Vector File');
    expect(svgImg).toHaveAttribute('src', 'blob:viewer-1');
    expect(svgImg).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Source' })).toHaveAttribute('aria-selected', 'false');
    expect(document.querySelector('iframe')).toBeNull();
    expect(document.querySelector('svg[onload]')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Source' })).toHaveAttribute('aria-selected', 'true');
      expect(
        screen.getByText((_, el) => el?.tagName === 'SPAN' && el.textContent === svgText)
      ).toBeInTheDocument();
    });
    expect(document.querySelector('script')).toBeNull();

    // Truncated .pptx shows SlideDeckViewerView error card with Download CTA
    const pptxBytes = new Uint8Array([80, 75, 3, 4]);
    await fileStore.putFile(
      'cs101-file-ppt1',
      new Blob([pptxBytes], {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      }),
      'slides.pptx',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Deck',
          kind: 'slides',
          file: {
            id: 'cs101-file-ppt1',
            name: 'slides.pptx',
            mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            sizeBytes: pptxBytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );

    expect(await screen.findByText('Unable to preview PowerPoint deck')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Download' })[0]);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);

    // Unsupported binaries (.doc, .zip) render UnsupportedFileCard
    const docBytes = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]);
    await fileStore.putFile(
      'cs101-file-doc1',
      new Blob([docBytes], { type: 'application/msword' }),
      'legacy.doc',
      'application/msword'
    );

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Legacy Doc',
          kind: 'document',
          file: {
            id: 'cs101-file-doc1',
            name: 'legacy.doc',
            mimeType: 'application/msword',
            sizeBytes: docBytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );

    expect(await screen.findByText('Legacy Word Document (.doc)')).toBeInTheDocument();
    expect(screen.getByText('legacy.doc')).toBeInTheDocument();

    const zipBytes = new Uint8Array([80, 75, 3, 4]);
    await fileStore.putFile(
      'cs101-file-zip1',
      new Blob([zipBytes], { type: 'application/zip' }),
      'archive.zip',
      'application/zip'
    );

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Course Bundle',
          kind: 'document',
          file: {
            id: 'cs101-file-zip1',
            name: 'archive.zip',
            mimeType: 'application/zip',
            sizeBytes: zipBytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );

    expect(await screen.findByText('ZIP Archive (.zip)')).toBeInTheDocument();
    expect(screen.getByText('archive.zip')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Download' })[0]);
    expect(anchorClickSpy).toHaveBeenCalledTimes(2);
  });

  it('handles missing files and prevents leaked URLs during async getFile race conditions and rapid file switching', async () => {
    let resolveDeferred!: (rec: StoredFileRecord | undefined) => void;
    const deferred = new Promise<StoredFileRecord | undefined>((res) => {
      resolveDeferred = res;
    });
    const getFileSpy = vi.spyOn(fileStore, 'getFile').mockReturnValueOnce(deferred);

    const resourceA: LessonResource = {
      title: 'Slow PDF',
      kind: 'document',
      file: {
        id: 'cs101-file-slow',
        name: 'slow.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 10,
      },
    };

    const { rerender } = renderView(
      <MaterialViewerModal isOpen resource={resourceA} onClose={vi.fn()} />
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading file...');

    // Close before deferred resolves
    rerender(<MaterialViewerModal isOpen={false} resource={resourceA} onClose={vi.fn()} />);
    resolveDeferred({
      id: 'cs101-file-slow',
      name: 'slow.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 10,
      blob: new Blob(['%PDF'], { type: 'application/pdf' }),
      createdAt: Date.now(),
    });
    await Promise.resolve();
    expect(createObjectURLSpy).not.toHaveBeenCalled();

    // Rapid switching from File A to File B revokes File A's URL
    getFileSpy.mockRestore();
    await fileStore.putFile(
      'cs101-file-switch-a',
      new Blob(['hello a'], { type: 'text/plain' }),
      'a.txt',
      'text/plain'
    );
    await fileStore.putFile(
      'cs101-file-switch-b',
      new Blob(['hello b'], { type: 'text/plain' }),
      'b.txt',
      'text/plain'
    );

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Switch A',
          kind: 'document',
          file: {
            id: 'cs101-file-switch-a',
            name: 'a.txt',
            mimeType: 'text/plain',
            sizeBytes: 7,
          },
        }}
        onClose={vi.fn()}
      />
    );
    expect(await screen.findByText('hello a')).toBeInTheDocument();

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Switch B',
          kind: 'document',
          file: {
            id: 'cs101-file-switch-b',
            name: 'b.txt',
            mimeType: 'text/plain',
            sizeBytes: 7,
          },
        }}
        onClose={vi.fn()}
      />
    );
    expect(await screen.findByText('hello b')).toBeInTheDocument();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:viewer-1');

    // Missing file renders alert
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Missing PDF',
          kind: 'document',
          file: {
            id: 'cs101-file-missing',
            name: 'missing.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 10,
          },
        }}
        onClose={vi.fn()}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /could not be found in local browser storage/i
    );
  });

  it('renders embeddable links, fallback cards for non-embeddable links, and blocks unsafe URLs', () => {
    const { rerender } = renderView(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Lecture Video',
          kind: 'video',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        }}
        onClose={vi.fn()}
      />
    );

    const ytIframe = screen.getByTitle('Lecture Video');
    expect(ytIframe).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
    );
    expect(screen.getByText('Loading preview...')).toBeInTheDocument();
    fireEvent.load(ytIframe);
    expect(screen.queryByText('Loading preview...')).not.toBeInTheDocument();

    // Non-embeddable OneDrive share link
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'OneDrive Handout',
          kind: 'document',
          url: 'https://1drv.ms/w/s!AbCdEf',
        }}
        onClose={vi.fn()}
      />
    );
    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.getByText(/cannot be embedded directly/i)).toBeInTheDocument();
    const openLinks = screen.getAllByRole('link', { name: /Open in new tab/i });
    expect(openLinks[0]).toHaveAttribute('rel', 'noopener noreferrer');

    // General external webpage no longer renders inside an iframe (R2)
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Notion Notes',
          kind: 'document',
          url: 'https://www.notion.so/course-notes-123',
        }}
        onClose={vi.fn()}
      />
    );
    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.queryByTestId('external-embed-header-warning')).not.toBeInTheDocument();
    expect(screen.getByText(/cannot be embedded directly/i)).toBeInTheDocument();

    // Unsafe javascript: URL
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Bad Link',
          kind: 'document',
          url: 'javascript:alert(1)',
        }}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/Unsafe or unsupported URL/i);
    expect(document.querySelector('a')).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('hardens PDF via PdfViewerView, sets referrerPolicy on external images, restricts allow= on Drive/OneDrive, and renders .xml safely', async () => {
    const createdBlobs: Blob[] = [];
    createObjectURLSpy.mockImplementation((obj: Blob | MediaSource) => {
      if (obj instanceof Blob) createdBlobs.push(obj);
      return `blob:hardened-${createdBlobs.length}`;
    });

    // 1. Uploaded PDF stored with text/html MIME is forced to application/pdf and rendered via PdfViewerView (zero iframe, zero blob: new-tab link)
    await fileStore.putFile(
      'cs101-file-pdfhard1',
      new Blob(['%PDF-1.4'], { type: 'text/html' }),
      'handout.pdf',
      'application/pdf'
    );

    const { rerender } = renderView(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Hardened PDF',
          kind: 'document',
          file: {
            id: 'cs101-file-pdfhard1',
            name: 'handout.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 8,
          },
        }}
        onClose={vi.fn()}
      />
    );

    expect(await screen.findByTestId('pdf-page-1')).toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
    expect(createdBlobs.some((b) => b.type === 'application/pdf')).toBe(true);
    expect(screen.queryByRole('link', { name: /Open in new tab/i })).not.toBeInTheDocument();
    expect(document.querySelector('a[href^="blob:"]')).toBeNull();
    expect(screen.getAllByRole('button', { name: /Download/i })).toHaveLength(1);

    // 2. External direct-pdf routes through PdfViewerView with enableXfa: false and falls back on CORS error
    mockGetDocument.mockImplementationOnce(
      () =>
        ({
          promise: Promise.reject(new TypeError('Failed to fetch')),
          destroy: vi.fn().mockResolvedValue(undefined),
        }) as never
    );

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'External PDF',
          kind: 'slides',
          url: 'https://example.com/slides.pdf',
        }}
        onClose={vi.fn()}
      />
    );
    expect(await screen.findByText(/cannot be embedded directly/i)).toBeInTheDocument();
    expect(mockGetDocument).toHaveBeenLastCalledWith(
      expect.objectContaining({
        url: 'https://example.com/slides.pdf',
        enableXfa: false,
      })
    );
    expect(document.querySelector('iframe')).toBeNull();

    // 3. Direct external image uses referrerPolicy="no-referrer"
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Diagram Image',
          kind: 'document',
          url: 'https://example.com/diagram.png',
        }}
        onClose={vi.fn()}
      />
    );
    const extImg = await screen.findByAltText('Diagram Image');
    expect(extImg).toHaveAttribute('referrerpolicy', 'no-referrer');

    // 4. YouTube retains allow= & allowFullScreen; Google Drive preview omits allow= & allowFullScreen
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'YT Lecture',
          kind: 'video',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        }}
        onClose={vi.fn()}
      />
    );
    const ytFrame = screen.getByTitle('YT Lecture');
    expect(ytFrame.getAttribute('allow')).toContain('autoplay');
    expect(ytFrame).toHaveAttribute('allowfullscreen');

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Drive Doc',
          kind: 'document',
          url: 'https://drive.google.com/file/d/abc123XYZ/view',
        }}
        onClose={vi.fn()}
      />
    );
    const driveFrame = screen.getByTitle('Drive Doc');
    expect(driveFrame).not.toHaveAttribute('allow');
    expect(driveFrame).not.toHaveAttribute('allowfullscreen');

    // 5. XML renders safely as non-executing syntax-highlighted text nodes
    await fileStore.putFile(
      'cs101-file-xmlhard1',
      new Blob(['<xml/>'], { type: 'application/xml' }),
      'feed.xml',
      'application/xml'
    );
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'XML Feed',
          kind: 'document',
          file: {
            id: 'cs101-file-xmlhard1',
            name: 'feed.xml',
            mimeType: 'application/xml',
            sizeBytes: 6,
          },
        }}
        onClose={vi.fn()}
      />
    );
    expect(await screen.findByText('1 lines')).toBeInTheDocument();
    expect(
      screen.getByText((_, el) => el?.tagName === 'SPAN' && el.textContent === '<xml/>')
    ).toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('focuses dialog container on open, exits CSS fullscreen before closing on Escape, and renders exact External Link copy', () => {
    const onClose = vi.fn();
    renderView(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'External Site',
          kind: 'document',
          url: 'https://example.com/article',
        }}
        onClose={onClose}
      />
    );

    const dialog = screen.getByRole('dialog', { name: 'External Site' });
    expect(dialog).toHaveFocus();
    expect(
      screen.getByText('This External Link cannot be embedded directly inside the app.')
    ).toBeInTheDocument();

    // Compact header buttons carry 44px mobile touch targets
    expect(screen.getByRole('button', { name: 'Expand viewer' }).className).toContain(
      'max-sm:after:h-[44px]'
    );
    expect(screen.getByRole('button', { name: 'Close viewer' }).className).toContain(
      'max-sm:after:h-[44px]'
    );
    expect(screen.getAllByRole('link', { name: 'Open in new tab' })[0].className).toContain(
      'max-sm:after:h-[44px]'
    );

    // Enter CSS expand -> first Escape restores size, second Escape closes modal
    fireEvent.click(screen.getByRole('button', { name: 'Expand viewer' }));
    expect(dialog.className).toContain('!rounded-none');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Expand viewer' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ignores video shortcuts in select/contentEditable targets, preserves bg-black on video & embeds, and uses info/purple CSS tokens', async () => {
    const videoBytes = new Uint8Array([0, 0, 0, 20, 102, 116, 121, 112]);
    await fileStore.putFile(
      'cs101-file-vid-tokens',
      new Blob([videoBytes], { type: 'video/mp4' }),
      'clip.mp4',
      'video/mp4'
    );

    const { rerender } = renderView(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Video Clip',
          kind: 'video',
          file: {
            id: 'cs101-file-vid-tokens',
            name: 'clip.mp4',
            mimeType: 'video/mp4',
            sizeBytes: videoBytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(document.querySelector('video')).not.toBeNull();
    });
    const video = document.querySelector('video') as HTMLVideoElement;
    expect(video.className).toContain('bg-black');

    const playSpy = vi.spyOn(video, 'play').mockResolvedValue(undefined);
    const select = document.createElement('select');
    const editable = document.createElement('div');
    editable.contentEditable = 'true';
    document.body.append(select, editable);

    fireEvent.keyDown(select, { key: ' ' });
    fireEvent.keyDown(editable, { key: 'ArrowRight' });
    expect(playSpy).not.toHaveBeenCalled();
    expect(video.currentTime).toBe(0);
    select.remove();
    editable.remove();

    // Audio circle uses --accent-purple-* tokens
    const audioBytes = new Uint8Array([1, 2, 3, 4]);
    await fileStore.putFile(
      'cs101-file-aud-tokens',
      new Blob([audioBytes], { type: 'audio/mpeg' }),
      'track.mp3',
      'audio/mpeg'
    );
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Audio Track',
          kind: 'video',
          file: {
            id: 'cs101-file-aud-tokens',
            name: 'track.mp3',
            mimeType: 'audio/mpeg',
            sizeBytes: audioBytes.byteLength,
          },
        }}
        onClose={vi.fn()}
      />
    );
    await waitFor(() => {
      expect(document.querySelector('audio')).not.toBeNull();
    });
    const playAudioBtn = screen.getByRole('button', { name: 'Play audio' });
    expect(playAudioBtn.className).toContain('bg-[var(--cta-bg)]');
    expect(document.querySelector('[style*="--accent-purple-soft-bg"]')).not.toBeNull();
    expect(document.querySelector('svg.lucide-music')).toBeNull();

    // Text viewer resets Copied state on resource change and uses --status-info-* on active Wrap
    const textBlobA = new Blob(['line 1'], { type: 'text/plain' });
    const textBlobB = new Blob(['line 2'], { type: 'text/plain' });
    await fileStore.putFile('cs101-file-txt-a', textBlobA, 'a.txt', 'text/plain');
    await fileStore.putFile('cs101-file-txt-b', textBlobB, 'b.txt', 'text/plain');

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Text A',
          kind: 'document',
          file: {
            id: 'cs101-file-txt-a',
            name: 'a.txt',
            mimeType: 'text/plain',
            sizeBytes: textBlobA.size,
          },
        }}
        onClose={vi.fn()}
      />
    );

    const wrapBtn = await screen.findByRole('button', { name: 'Wrap' });
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(wrapBtn);
    expect(wrapBtn).toHaveAttribute('aria-pressed', 'true');
    expect(wrapBtn.className).toContain('bg-[var(--accent-purple-soft-bg)]');
    expect(wrapBtn.className).toContain('border-[var(--accent-purple-border)]');
    expect(wrapBtn.className).toContain('text-[var(--accent-purple-text)]');

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
    });

    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Text B',
          kind: 'document',
          file: {
            id: 'cs101-file-txt-b',
            name: 'b.txt',
            mimeType: 'text/plain',
            sizeBytes: textBlobB.size,
          },
        }}
        onClose={vi.fn()}
      />
    );
    await screen.findByText('line 2');
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();

    // YouTube embed preserves bg-black letterbox
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'YouTube Video',
          kind: 'video',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        }}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByTitle('YouTube Video').className).toContain('bg-black');
  });

  it('exits native fullscreen on Escape without calling onClose when document.fullscreenElement is non-null', () => {
    const onClose = vi.fn();
    const origFullscreenDescriptor = Object.getOwnPropertyDescriptor(document, 'fullscreenElement');
    const origExitFullscreen = document.exitFullscreen;
    const exitFullscreenMock = vi.fn().mockResolvedValue(undefined);

    const videoPlaceholder = document.createElement('div');
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => videoPlaceholder,
    });
    Object.defineProperty(document, 'exitFullscreen', {
      configurable: true,
      writable: true,
      value: exitFullscreenMock,
    });

    try {
      renderView(
        <MaterialViewerModal
          isOpen
          resource={{
            title: 'Fullscreen Video',
            kind: 'video',
            url: 'https://example.com/lecture.mp4',
          }}
          onClose={onClose}
        />
      );

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(exitFullscreenMock).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();
    } finally {
      if (origFullscreenDescriptor) {
        Object.defineProperty(document, 'fullscreenElement', origFullscreenDescriptor);
      } else {
        Reflect.deleteProperty(document, 'fullscreenElement');
      }
      Object.defineProperty(document, 'exitFullscreen', {
        configurable: true,
        writable: true,
        value: origExitFullscreen,
      });
    }
  });

  it('detaches old video listeners, attaches listeners to new audio element, and skips AudioContext for cross-origin external-direct handoff', async () => {
    const createMediaElementSourceMock = vi.fn();
    class FakeAudioContext {
      destination = {};
      createMediaElementSource = createMediaElementSourceMock;
      createAnalyser = vi.fn();
      resume = vi.fn().mockResolvedValue(undefined);
      close = vi.fn().mockResolvedValue(undefined);
    }
    vi.stubGlobal('AudioContext', FakeAudioContext);

    try {
      const mp4Bytes = new Uint8Array([0, 0, 0, 20, 102, 116, 121, 112]);
      await fileStore.putFile(
        'cs101-file-mp4-race',
        new Blob([mp4Bytes], { type: 'video/mp4' }),
        'race-check.mp4',
        'video/mp4'
      );

      const { rerender } = renderView(
        <MaterialViewerModal
          isOpen
          resource={{
            title: 'Race Check MP4',
            kind: 'video',
            file: {
              id: 'cs101-file-mp4-race',
              name: 'race-check.mp4',
              mimeType: 'video/mp4',
              sizeBytes: mp4Bytes.byteLength,
            },
          }}
          onClose={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(document.querySelector('video')).not.toBeNull();
      });
      const oldVideo = document.querySelector('video') as HTMLVideoElement;
      Object.defineProperty(oldVideo, 'videoWidth', { configurable: true, value: 0 });
      Object.defineProperty(oldVideo, 'videoHeight', { configurable: true, value: 0 });

      fireEvent.loadedMetadata(oldVideo);

      await waitFor(() => {
        expect(document.querySelector('video')).toBeNull();
        expect(document.querySelector('audio')).not.toBeNull();
      });

      const newAudio = document.querySelector('audio') as HTMLAudioElement;
      let audioCurrentTime = 0;
      let audioPaused = true;
      Object.defineProperty(newAudio, 'duration', { configurable: true, value: 90 });
      Object.defineProperty(newAudio, 'paused', {
        configurable: true,
        get: () => audioPaused,
      });
      Object.defineProperty(newAudio, 'currentTime', {
        configurable: true,
        get: () => audioCurrentTime,
        set: (v: number) => {
          audioCurrentTime = v;
        },
      });
      vi.spyOn(newAudio, 'play').mockImplementation(async () => {
        audioPaused = false;
        newAudio.dispatchEvent(new Event('play'));
      });

      // Events on detached old <video> must NOT trigger error or play state on new <audio>
      fireEvent(oldVideo, new Event('play'));
      fireEvent(oldVideo, new Event('error'));
      expect(screen.getByRole('button', { name: 'Play audio' })).toBeInTheDocument();
      expect(screen.queryByText(/Your browser can't play/i)).not.toBeInTheDocument();

      // Listeners attached cleanly to new <audio> element
      fireEvent(newAudio, new Event('loadedmetadata'));
      fireEvent.change(screen.getByRole('slider', { name: 'Seek' }), { target: { value: '25' } });
      expect(audioCurrentTime).toBe(25);
      fireEvent.click(screen.getByRole('button', { name: 'Play audio' }));
      expect(screen.getByRole('button', { name: 'Pause audio' })).toBeInTheDocument();
      expect(createMediaElementSourceMock).toHaveBeenCalledTimes(1);

      // External direct-video cross-origin audio-only handoff skips createMediaElementSource
      rerender(
        <MaterialViewerModal
          isOpen
          resource={{
            title: 'CDN Audio MP4',
            kind: 'video',
            url: 'https://cdn.example.com/audio.mp4',
          }}
          onClose={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(document.querySelector('video')).not.toBeNull();
      });
      const extVideo = document.querySelector('video') as HTMLVideoElement;
      Object.defineProperty(extVideo, 'videoWidth', { configurable: true, value: 0 });
      Object.defineProperty(extVideo, 'videoHeight', { configurable: true, value: 0 });
      fireEvent.loadedMetadata(extVideo);

      await waitFor(() => {
        expect(document.querySelector('video')).toBeNull();
        expect(document.querySelector('audio')).not.toBeNull();
      });

      const extAudio = document.querySelector('audio') as HTMLAudioElement;
      expect(extAudio).toHaveAttribute('src', 'https://cdn.example.com/audio.mp4');
      fireEvent(extAudio, new Event('play'));
      // Still 1 from the stored blob: above — NOT called for cross-origin https://cdn.example.com/audio.mp4
      expect(createMediaElementSourceMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('loads and renders a > 2 MB (<= 25 MB) .ipynb notebook end-to-end despite textTooLarge flag from useStoredFileLoader', async () => {
    const padding = 'x'.repeat(2_150_000);
    const nbJson = JSON.stringify({
      nbformat: 4,
      nbformat_minor: 5,
      metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' } },
      cells: [
        { cell_type: 'markdown', source: ['# Large Notebook\n', 'Loaded above 2 MB threshold.'] },
        { cell_type: 'code', execution_count: 1, source: [`s = "${padding}"\n`], outputs: [] },
      ],
    });
    const nbBlob = new Blob([nbJson], { type: 'application/x-ipynb+json' });
    expect(nbBlob.size).toBeGreaterThan(2 * 1024 * 1024);

    await fileStore.putFile(
      'cs101-file-nb-over2mb',
      nbBlob,
      'large-lab.ipynb',
      'application/x-ipynb+json'
    );

    renderView(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Large Lab Notebook',
          kind: 'lab',
          file: {
            id: 'cs101-file-nb-over2mb',
            name: 'large-lab.ipynb',
            mimeType: 'application/x-ipynb+json',
            sizeBytes: nbBlob.size,
          },
        }}
        onClose={vi.fn()}
      />
    );

    expect(await screen.findByRole('heading', { name: 'Large Notebook' })).toBeInTheDocument();
    expect(screen.queryByText('Python 3')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Preview' })).toBeInTheDocument();
  });

  it('sets strict-origin-when-cross-origin on YouTube/Vimeo, keeps valid embeds clean, resets loading on reopen, and handles timeout/error/auth-redirect fallbacks', async () => {
    const ytResource: LessonResource = {
      title: 'YT Playlist',
      kind: 'playlist',
      url: 'https://www.youtube.com/playlist?list=PLUl4u3cNGP63EdVPNLG3ToM6LaEUuStEY',
    };

    const { rerender } = renderView(
      <MaterialViewerModal isOpen resource={ytResource} onClose={vi.fn()} />
    );

    const ytFrame = screen.getByTitle('YT Playlist');
    expect(ytFrame).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/videoseries?list=PLUl4u3cNGP63EdVPNLG3ToM6LaEUuStEY'
    );
    expect(ytFrame).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    expect(screen.queryByTestId('embed-problematic-helper')).not.toBeInTheDocument();
    fireEvent.load(ytFrame);
    expect(screen.queryByText('Loading preview...')).not.toBeInTheDocument();

    // Closing and reopening the same embed resets the loading indicator instead of retaining stale loaded state
    rerender(<MaterialViewerModal isOpen={false} resource={ytResource} onClose={vi.fn()} />);
    rerender(<MaterialViewerModal isOpen resource={ytResource} onClose={vi.fn()} />);
    expect(screen.getByText('Loading preview...')).toBeInTheDocument();

    // Drive keeps no-referrer and clean UI when not flagged problematic
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'Public Drive Video',
          kind: 'video',
          url: 'https://drive.google.com/file/d/publicVid123/view',
        }}
        onClose={vi.fn()}
      />
    );
    const driveFrame = screen.getByTitle('Public Drive Video');
    expect(driveFrame).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.queryByTestId('embed-problematic-helper')).not.toBeInTheDocument();

    // SharePoint & authkey-less OneDrive surface the slim problematic-embed helper bar with dismiss
    rerender(
      <MaterialViewerModal
        isOpen
        resource={{
          title: 'SharePoint PDF',
          kind: 'document',
          url: 'https://contoso.sharepoint.com/sites/cs/_layouts/15/embed.aspx?id=%2Fsites%2Fcs%2Flab.pdf',
        }}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByTestId('embed-problematic-helper')).toHaveTextContent(/SharePoint/i);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notice' }));
    expect(screen.queryByTestId('embed-problematic-helper')).not.toBeInTheDocument();

    // Timeout banner with Retry + Open in new tab + Dismiss, plus onError ViewerErrorCard recovery
    vi.useFakeTimers();
    try {
      rerender(
        <ExternalEmbedView
          title="Slow Embed"
          resolvedUrl={resolveEmbedUrl('https://vimeo.com/12345678')}
          registerEscapeHandler={() => () => false}
          loadTimeoutMs={50}
        />
      );
      expect(screen.getByText('Loading preview...')).toBeInTheDocument();
      await act(async () => {
        vi.advanceTimersByTime(60);
      });
      expect(screen.getByTestId('embed-timeout-banner')).toHaveTextContent(
        /taking longer than expected/i
      );
      expect(screen.queryByText('Loading preview...')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Dismiss warning' }));
      expect(screen.queryByTestId('embed-timeout-banner')).not.toBeInTheDocument();

      // Re-open with a fresh key via Retry isn't visible after dismiss, so test Retry directly on a fresh mount
      rerender(
        <ExternalEmbedView
          title="Slow Embed 2"
          resolvedUrl={resolveEmbedUrl('https://vimeo.com/87654321')}
          registerEscapeHandler={() => () => false}
          loadTimeoutMs={50}
        />
      );
      await act(async () => {
        vi.advanceTimersByTime(60);
      });
      expect(screen.getByTestId('embed-timeout-banner')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(screen.queryByTestId('embed-timeout-banner')).not.toBeInTheDocument();
      expect(screen.getByText('Loading preview...')).toBeInTheDocument();

      fireEvent.error(screen.getByTitle('Slow Embed 2'));
      expect(screen.getByRole('alert')).toHaveTextContent(/Preview unavailable/i);
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(screen.getByTitle('Slow Embed 2')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
