import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UnsupportedViewerView } from '@/components/viewer/UnsupportedViewerView';
import { CodeTextViewerView } from '@/components/viewer/code/CodeTextViewerView';
import { sanitizeDocxContainer, validateDocxArchive } from '@/components/viewer/document/docxSanitize';
import { parseEpubArchive } from '@/components/viewer/document/epubParser';
import { EpubViewerView } from '@/components/viewer/document/EpubViewerView';
import { ImageViewerView } from '@/components/viewer/image/ImageViewerView';
import { MarkdownViewerView } from '@/components/viewer/markdown/MarkdownViewerView';
import { NotebookViewerView } from '@/components/viewer/markdown/NotebookViewerView';
import { parseAnsiSegments } from '@/components/viewer/markdown/ansiParser';
import { renderMarkdownToHtml } from '@/components/viewer/markdown/markdownRenderer';
import { NotebookDocumentSchema, parseNotebookJson } from '@/components/viewer/markdown/notebookTypes';
import { AudioViewerView } from '@/components/viewer/player/AudioViewerView';
import { VideoViewerView } from '@/components/viewer/player/VideoViewerView';
import { SlideDeckViewerView } from '@/components/viewer/slides/SlideDeckViewerView';
import { parsePptxArchive } from '@/components/viewer/slides/pptxParser';
import { parseDelimitedText } from '@/components/viewer/spreadsheet/csvParser';
import { parseWorkbookBlob } from '@/components/viewer/spreadsheet/workbookParser';
import { SpreadsheetViewerView } from '@/components/viewer/spreadsheet/SpreadsheetViewerView';
import type { RegisterEscapeHandler, StoredViewerSource } from '@/components/viewer/viewerTypes';
import { WebMarkupViewerView } from '@/components/viewer/web/WebMarkupViewerView';
import { isAllowedRasterImage, validateMaterialFile } from '@/lib/materialValidation';
import { detectCodeLanguage, tokenizeCodeLines, type CodeLanguage } from '@/lib/syntaxHighlight';
import { classifyStoredFile, describeFallbackFormat } from '@/lib/viewerFileClassifier';
import { sniffFileMagic } from '@/lib/viewerMagicBytes';

const FIXTURES_DIR = path.resolve(process.cwd(), 'test-fixtures');
const HAS_FIXTURES = existsSync(FIXTURES_DIR);

const noopRegisterEscape: RegisterEscapeHandler = () => () => false;

function readFixtureBytes(relPath: string): Uint8Array<ArrayBuffer> {
  const buf = readFileSync(path.join(FIXTURES_DIR, relPath));
  const out = new Uint8Array(new ArrayBuffer(buf.byteLength));
  out.set(buf);
  return out;
}

function readFixtureText(relPath: string): string {
  return readFileSync(path.join(FIXTURES_DIR, relPath), 'utf-8');
}

function makeFixtureBlob(relPath: string, mimeType: string): Blob {
  return new Blob([readFixtureBytes(relPath)], { type: mimeType });
}

function makeStoredSource(
  relPath: string,
  overrides: Partial<StoredViewerSource> = {}
): StoredViewerSource {
  const fileName = path.basename(relPath);
  const classified = classifyStoredFile(fileName, overrides.mimeType ?? '');
  const blob = makeFixtureBlob(relPath, overrides.mimeType ?? classified.effectiveMime);
  return {
    kind: 'stored',
    fileId: `fixture-${relPath}`,
    blob,
    blobUrl: `blob:fixture/${relPath}`,
    fileName,
    mimeType: classified.effectiveMime,
    sizeBytes: blob.size,
    category: classified.category,
    isSvg: classified.isSvg,
    ...overrides,
  };
}

describe.skipIf(!HAS_FIXTURES)('Viewer local test fixtures integration (test-fixtures)', () => {
  let blobUrlCounter = 0;
  let createdUrls: string[] = [];
  let revokedUrls: string[] = [];
  let createObjectUrlSpy: { mockRestore: () => void } | null = null;
  let revokeObjectUrlSpy: { mockRestore: () => void } | null = null;

  beforeEach(() => {
    blobUrlCounter = 0;
    createdUrls = [];
    revokedUrls = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      blobUrlCounter += 1;
      const url = `blob:fixture-generated-${blobUrlCounter}`;
      createdUrls.push(url);
      return url;
    });
    revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url: string) => {
      revokedUrls.push(url);
    });
  });

  afterEach(() => {
    cleanup();
    createObjectUrlSpy?.mockRestore();
    revokeObjectUrlSpy?.mockRestore();
    vi.restoreAllMocks();
  });

  describe('1 & 2. Video & Audio fixtures + audio-only .mp4 handoff', () => {
    const expectedVideoFiles = [
      'cs101-lecture-clip.mp4',
      'cs101-lecture-clip.webm',
      'cs101-lecture-clip.mov',
      'cs101-lecture-clip.m4v',
      'cs101-lecture-clip.ogv',
      'cs101-audio-only.mp4',
    ];

    const expectedAudioFiles = [
      'cs101-sorting-melody.mp3',
      'cs101-sorting-melody.wav',
      'cs101-sorting-melody.m4a',
      'cs101-sorting-melody.ogg',
      'cs101-sorting-melody.oga',
      'cs101-sorting-melody.opus',
      'cs101-sorting-melody.aac',
      'cs101-sorting-melody.flac',
      'cs101-sorting-melody.weba',
    ];

    it('classifies and validates all 6 video files and all 9 audio files', () => {
      const videoDirFiles = readdirSync(path.join(FIXTURES_DIR, '01-video')).sort();
      expect(videoDirFiles).toEqual([...expectedVideoFiles].sort());

      for (const fileName of expectedVideoFiles) {
        const bytes = readFixtureBytes(`video/${fileName}`);
        expect(bytes.byteLength).toBeGreaterThan(0);

        const classified = classifyStoredFile(fileName, '');
        expect(classified.category).toBe('video');

        const validation = validateMaterialFile(
          { name: fileName, size: bytes.byteLength, type: classified.effectiveMime },
          'video'
        );
        expect(validation.ok).toBe(true);
        if (validation.ok) {
          expect(validation.suggestedKind).toBe('video');
          expect(validation.warning).toBeUndefined();
        }
      }

      const audioDirFiles = readdirSync(path.join(FIXTURES_DIR, '02-audio')).sort();
      expect(audioDirFiles).toEqual([...expectedAudioFiles].sort());

      for (const fileName of expectedAudioFiles) {
        const bytes = readFixtureBytes(`audio/${fileName}`);
        expect(bytes.byteLength).toBeGreaterThan(0);

        const classified = classifyStoredFile(fileName, '');
        expect(classified.category).toBe('audio');

        const validation = validateMaterialFile(
          { name: fileName, size: bytes.byteLength, type: classified.effectiveMime },
          'audio'
        );
        expect(validation.ok).toBe(true);
        if (validation.ok) {
          expect(validation.suggestedKind).toBe('audio');
          expect(validation.warning).toBeUndefined();
        }
      }
    });

    it('triggers audio-only handoff for cs101-audio-only.mp4 in VideoViewerView and renders AudioViewerView', () => {
      const onAudioOnlyDetected = vi.fn();
      const source = makeStoredSource('01-video/cs101-audio-only.mp4');

      const { container, unmount } = render(
        createElement(VideoViewerView, {
          source,
          title: 'Audio-Only MP4',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
          onAudioOnlyDetected,
        })
      );

      const videoEl = container.querySelector('video');
      expect(videoEl).not.toBeNull();
      if (videoEl) {
        Object.defineProperty(videoEl, 'videoWidth', { configurable: true, value: 0 });
        Object.defineProperty(videoEl, 'videoHeight', { configurable: true, value: 0 });
        fireEvent.loadedMetadata(videoEl);
      }

      expect(onAudioOnlyDetected).toHaveBeenCalledTimes(1);
      unmount();

      // Standalone VideoViewerView without parent handoff swaps internally from <video> to <audio>
      const standalone = render(
        createElement(VideoViewerView, {
          source,
          title: 'Audio-Only MP4 Standalone',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );

      const standaloneVideo = standalone.container.querySelector('video');
      expect(standaloneVideo).not.toBeNull();
      if (standaloneVideo) {
        Object.defineProperty(standaloneVideo, 'videoWidth', { configurable: true, value: 0 });
        Object.defineProperty(standaloneVideo, 'videoHeight', { configurable: true, value: 0 });
        fireEvent.loadedMetadata(standaloneVideo);
      }

      expect(standalone.container.querySelector('video')).toBeNull();
      expect(standalone.container.querySelector('audio')).not.toBeNull();
      standalone.unmount();

      // AudioViewerView mounts cleanly with real audio fixture
      const audioSource = makeStoredSource('02-audio/cs101-sorting-melody.mp3');
      const audioRender = render(
        createElement(AudioViewerView, {
          source: audioSource,
          title: 'Sorting Melody',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );
      const audioEl = audioRender.container.querySelector('audio');
      expect(audioEl).not.toBeNull();
      expect(audioEl?.getAttribute('src')).toBe(audioSource.blobUrl);
    });
  });

  describe('3. Image & SVG XSS probe fixtures', () => {
    const rasterFiles = [
      'cs101-hash-table.png',
      'cs101-hash-table.jpg',
      'cs101-hash-table.jpeg',
      'cs101-hash-table.webp',
      'cs101-hash-table.bmp',
      'cs101-hash-table.avif',
      'cs101-bubble-sort-anim.gif',
    ];

    it('classifies all 8 images and restricts isAllowedRasterImage to the 7 raster images', () => {
      const actualFiles = readdirSync(path.join(FIXTURES_DIR, '03-image')).sort();
      expect(actualFiles).toEqual([...rasterFiles, 'cs101-dag-xss-probe.svg'].sort());

      for (const fileName of rasterFiles) {
        const classified = classifyStoredFile(fileName, '');
        expect(classified.category).toBe('image');
        expect(classified.isSvg).toBeUndefined();
        expect(isAllowedRasterImage(fileName, classified.effectiveMime)).toBe(true);
      }

      const svgClassified = classifyStoredFile('cs101-dag-xss-probe.svg', '03-image/svg+xml');
      expect(svgClassified.category).toBe('image');
      expect(svgClassified.isSvg).toBe(true);
      expect(isAllowedRasterImage('cs101-dag-xss-probe.svg', '03-image/svg+xml')).toBe(false);
    });

    it('renders cs101-dag-xss-probe.svg strictly as <img> in Preview and syntax-highlighted text in Source', async () => {
      const svgText = readFixtureText('03-image/cs101-dag-xss-probe.svg');
      expect(svgText).toContain('<script');
      expect(svgText).toContain('onload=');

      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
      const source = makeStoredSource('03-image/cs101-dag-xss-probe.svg', {
        mimeType: '03-image/svg+xml',
      });

      const { container } = render(
        createElement(ImageViewerView, {
          source,
          title: 'DAG XSS Probe',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );

      const img = screen.getByRole('img', { name: 'DAG XSS Probe' });
      expect(img).toHaveAttribute('src', source.blobUrl);
      expect(img).toHaveAttribute('referrerPolicy', 'no-referrer');
      expect(container.querySelector('svg[onload]')).toBeNull();
      expect(container.querySelector('script')).toBeNull();
      expect(alertSpy).not.toHaveBeenCalled();

      // Switch to Source tab and ensure markup is highlighted as text without DOM SVG/script injection
      fireEvent.click(screen.getByRole('tab', { name: 'Source' }));

      await waitFor(() => {
        expect(screen.getByText(/CS101: Course Prerequisite DAG/)).toBeInTheDocument();
      });

      expect(container.querySelector('script')).toBeNull();
      expect(container.querySelector('svg:not(.lucide)')).toBeNull();
      expect(container.querySelector('[class*="--syntax-keyword"]')).not.toBeNull();
      expect(alertSpy).not.toHaveBeenCalled();
    });
  });

  describe('4. PDF fixture', () => {
    it('passes %PDF- magic check, classifies as pdf, and parses 5 pages and 5 outline bookmarks', async () => {
      const pdfSource = makeStoredSource('04-pdf/cs101-algorithms-guide.pdf', {
        mimeType: 'application/pdf',
      });

      expect(pdfSource.category).toBe('pdf');
      expect(await sniffFileMagic(pdfSource.blob)).toBe('pdf');

      const validation = validateMaterialFile(
        { name: pdfSource.fileName, size: pdfSource.sizeBytes, type: pdfSource.mimeType },
        'document'
      );
      expect(validation.ok).toBe(true);

      const pdfjsLegacy = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const data = readFixtureBytes('04-pdf/cs101-algorithms-guide.pdf');
      const standardFontDataUrl = pathToFileURL(
        path.resolve(process.cwd(), 'node_modules/pdfjs-dist/standard_fonts') + path.sep
      ).href;
      const loadingTask = pdfjsLegacy.getDocument({
        data,
        enableXfa: false,
        standardFontDataUrl,
      });
      try {
        const pdfDoc = await loadingTask.promise;
        expect(pdfDoc.numPages).toBe(5);

        const outline = await pdfDoc.getOutline();
        expect(Array.isArray(outline)).toBe(true);
        expect(outline?.length).toBe(5);

        const page1 = await pdfDoc.getPage(1);
        const textContent = await page1.getTextContent();
        const page1Text = textContent.items
          .map((item) => ('str' in item && typeof item.str === 'string' ? item.str : ''))
          .join(' ');
        expect(page1Text).toMatch(/CS101/i);
        page1.cleanup();
        await pdfDoc.cleanup();
      } finally {
        await loadingTask.destroy();
      }
    });
  });

  describe('5. Rich Document fixtures (.docx & .epub)', () => {
    it('validates cs101-syllabus.docx ZIP magic/archive and strips injected XSS via sanitizeDocxContainer', async () => {
      const docxSource = makeStoredSource('05-rich-document/cs101-syllabus.docx');
      expect(docxSource.category).toBe('docx');
      expect(await sniffFileMagic(docxSource.blob)).toBe('zip');

      const validation = await validateDocxArchive(docxSource.blob);
      expect(validation.ok).toBe(true);
      expect(validation.entryCount).toBeGreaterThan(0);
      expect(validation.totalUncompressedBytes).toBeGreaterThan(0);

      const docxPreview = await import('docx-preview');
      const container = document.createElement('div');
      await docxPreview.renderAsync(docxSource.blob, container, undefined, {
        inWrapper: true,
        ignoreWidth: false,
        breakPages: true,
        useBase64URL: true,
      });

      expect(container.textContent).toContain('CS101');

      // Inject benign XSS probes to verify sanitizeDocxContainer strips all of them
      const script = document.createElement('script');
      script.textContent = 'window.__cs101_docx_xss = true;';
      container.appendChild(script);

      const badLink = document.createElement('a');
      badLink.setAttribute('href', 'javascript:alert(1)');
      badLink.setAttribute('onclick', 'alert(2)');
      badLink.textContent = 'Malicious Link';
      container.appendChild(badLink);

      const badImg = document.createElement('img');
      badImg.setAttribute('src', 'data:image/svg+xml;base64,PHN2Zz4=');
      badImg.setAttribute('onerror', 'alert(3)');
      container.appendChild(badImg);

      sanitizeDocxContainer(container);

      expect(container.querySelector('script')).toBeNull();
      expect(badLink.getAttribute('href')).toBe('#');
      expect(badLink.hasAttribute('onclick')).toBe(false);
      expect(badLink.getAttribute('rel')).toBe('noopener noreferrer');
      expect(badImg.hasAttribute('onerror')).toBe(false);
      expect(badImg.hasAttribute('src')).toBe(false);
      expect(badImg.getAttribute('referrerpolicy')).toBe('no-referrer');
    });

    it('parses cs101-mini-textbook.epub (EPUB 3+2 hybrid, 3 chapters, images) and revokes every Blob URL', async () => {
      const epubSource = makeStoredSource('05-rich-document/cs101-mini-textbook.epub');
      expect(epubSource.category).toBe('epub');
      expect(await sniffFileMagic(epubSource.blob)).toBe('zip');

      const book = await parseEpubArchive(epubSource.blob);
      expect(book.metadata.title).toBeTruthy();
      expect(book.chapters.map((ch) => ch.path)).toEqual([
        'OEBPS/cover.xhtml',
        'OEBPS/ch1.xhtml',
        'OEBPS/ch2.xhtml',
        'OEBPS/ch3.xhtml',
      ]);
      expect(book.toc.length).toBeGreaterThanOrEqual(3);
      expect(book.blobUrls.length).toBe(2);

      for (const chapter of book.chapters) {
        expect(chapter.html).not.toMatch(/<script/i);
      }

      // Clean up direct parse Blob URLs
      for (const url of book.blobUrls) {
        URL.revokeObjectURL(url);
      }
      expect(revokedUrls).toEqual(expect.arrayContaining(book.blobUrls));

      // Verify EpubViewerView mounts, renders chapter content, and revokes all Blob URLs on unmount
      createdUrls = [];
      revokedUrls = [];
      const { unmount } = render(
        createElement(EpubViewerView, {
          source: epubSource,
          title: 'CS101 Mini Textbook',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );

      await waitFor(() => {
        expect(screen.getByTestId('epub-chapter-indicator')).toHaveTextContent('Chapter 1 of 4');
      });
      expect(createdUrls.length).toBeGreaterThan(0);

      unmount();
      expect(revokedUrls).toEqual(expect.arrayContaining(createdUrls));
    });
  });

  describe('6. Slide Deck fixture (.pptx)', () => {
    it('parses cs101-lecture04-trees.pptx (5 slides, notes, media Blob URLs) and revokes Blob URLs cleanly', async () => {
      const pptxSource = makeStoredSource('06-slide-deck/cs101-lecture04-trees.pptx');
      expect(pptxSource.category).toBe('pptx');
      expect(await sniffFileMagic(pptxSource.blob)).toBe('zip');

      const deck = await parsePptxArchive(pptxSource.blob);
      expect(deck.slides.length).toBe(5);
      expect(deck.aspectRatio).toBeCloseTo(16 / 9, 1);
      expect(deck.slides.some((slide) => slide.notes.length > 0)).toBe(true);
      expect(deck.slides.some((slide) => slide.elements.some((el) => el.kind === 'table'))).toBe(true);
      expect(deck.blobUrls.length).toBeGreaterThan(0);

      // Verify EMU-to-px fallbacks are realistic pixel values (<100px padding, never 91440px)
      for (const slide of deck.slides) {
        for (const el of slide.elements) {
          if (el.kind === 'shape' && el.text) {
            expect(el.text.paddingLeftPx).toBeLessThan(100);
            expect(el.text.paddingRightPx).toBeLessThan(100);
            expect(el.text.paddingTopPx).toBeLessThan(100);
            expect(el.text.paddingBottomPx).toBeLessThan(100);
            for (const p of el.text.paragraphs) {
              expect(p.marginLeftPx).toBeLessThan(200);
            }
          }
        }
      }

      for (const url of deck.blobUrls) {
        URL.revokeObjectURL(url);
      }
      expect(revokedUrls).toEqual(expect.arrayContaining(deck.blobUrls));

      createdUrls = [];
      revokedUrls = [];
      const { unmount } = render(
        createElement(SlideDeckViewerView, {
          source: pptxSource,
          title: 'Lecture 04: Trees',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );

      await waitFor(() => {
        expect(screen.getByText('1 / 5')).toBeInTheDocument();
      });
      expect(createdUrls.length).toBeGreaterThan(0);

      unmount();
      expect(revokedUrls).toEqual(expect.arrayContaining(createdUrls));
    });
  });

  describe('7. Spreadsheet fixtures (.xlsx, .ods, .csv, .tsv)', () => {
    it('parses cs101-gradebook-schedule.xlsx and .ods with Grades & Schedule sheets, dates, and percentages', async () => {
      for (const relPath of [
        '07-spreadsheet-table/cs101-gradebook-schedule.xlsx',
        '07-spreadsheet-table/cs101-gradebook-schedule.ods',
      ]) {
        const source = makeStoredSource(relPath);
        expect(source.category).toBe('spreadsheet');
        expect(await sniffFileMagic(source.blob)).toBe('zip');

        const workbook = await parseWorkbookBlob(source.blob);
        expect(workbook.sheets.length).toBeGreaterThanOrEqual(2);
        const sheetNames = workbook.sheets.map((s) => s.name);
        expect(sheetNames).toContain('Grades');
        expect(sheetNames).toContain('Schedule');

        const gradesSheet = workbook.sheets.find((s) => s.name === 'Grades');
        expect(gradesSheet).toBeDefined();
        expect(gradesSheet?.rows.length).toBeGreaterThan(10);

        const flatGrades = gradesSheet?.rows.flat().join(' ') ?? '';
        expect(flatGrades).toMatch(/%/);

        const scheduleSheet = workbook.sheets.find((s) => s.name === 'Schedule');
        expect(scheduleSheet).toBeDefined();
        const flatSchedule = scheduleSheet?.rows.flat().join(' ') ?? '';
        expect(flatSchedule).toMatch(/2026-\d{2}-\d{2}/);
      }

      const xlsxSource = makeStoredSource('07-spreadsheet-table/cs101-gradebook-schedule.xlsx');
      render(
        createElement(SpreadsheetViewerView, {
          source: xlsxSource,
          title: 'Gradebook & Schedule',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );

      await waitFor(() => {
        expect(screen.getByRole('tab', { name: 'Grades' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Schedule' })).toBeInTheDocument();
      });
    });

    it('parses cs101-student-submissions.csv and .tsv preserving quoted commas, newlines, and Unicode', () => {
      const csvText = readFixtureText('07-spreadsheet-table/cs101-student-submissions.csv');
      const tsvText = readFixtureText('07-spreadsheet-table/cs101-student-submissions.tsv');

      const csvSheet = parseDelimitedText(csvText, ',', 'CSV');
      const tsvSheet = parseDelimitedText(tsvText, '\t', 'TSV');

      for (const sheet of [csvSheet, tsvSheet]) {
        expect(sheet.totalRows).toBe(26); // 1 header + 25 student rows
        expect(sheet.totalCols).toBe(6);

        const flat = sheet.rows.flat().join(' | ');
        expect(flat).toContain('Al-Mansoor, Layla');
        expect(flat).toContain('Müller, Lukas');
        expect(flat).toContain('Sørensen, Freja');
        expect(flat).toContain('田中 健太');
        expect(flat).toContain('O(n²)');
        expect(flat).toContain('✓');
        // Embedded newline inside grader_notes
        expect(sheet.rows[1][5]).toContain('\n');
      }
    });
  });

  describe('8. Markdown & Jupyter Notebook fixtures', () => {
    it('renders cs101-study-guide.md with GFM tables, task lists, KaTeX, code blocks, and neutralized <script> probe', () => {
      const mdText = readFixtureText('08-markdown-notebook/cs101-study-guide.md');
      expect(mdText).toContain('window.__cs101_md_xss_probe');

      const html = renderMarkdownToHtml(mdText);
      expect(html).toContain('<table');
      expect(html).toContain('type="checkbox"');
      expect(html).toContain('katex');
      expect(html).toContain('<pre><code');
      expect(html).not.toMatch(/<script/i);
      expect(html).not.toContain('SHOULD_NOT_EXECUTE');

      const source = makeStoredSource('08-markdown-notebook/cs101-study-guide.md', {
        textContent: mdText,
      });
      render(
        createElement(MarkdownViewerView, {
          source,
          title: 'CS101 Study Guide',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );

      expect(screen.getByText(/Asymptotic Complexity/i)).toBeInTheDocument();
      expect('__cs101_md_xss_probe' in window).toBe(false);
    });

    it('parses and renders cs101-sorting-benchmark.ipynb with Markdown/LaTeX, Python, PNG plot, and ANSI RecursionError', () => {
      const ipynbText = readFixtureText('08-markdown-notebook/cs101-sorting-benchmark.ipynb');
      const parsed = parseNotebookJson(ipynbText);
      expect(parsed.ok).toBe(true);

      const schemaResult = NotebookDocumentSchema.safeParse(JSON.parse(ipynbText));
      expect(schemaResult.success).toBe(true);

      if (parsed.ok) {
        const errorCell = parsed.notebook.cells.find(
          (cell) =>
            cell.cell_type === 'code' &&
            cell.outputs.some((out) => out.output_type === 'error')
        );
        expect(errorCell).toBeDefined();
        if (errorCell && errorCell.cell_type === 'code') {
          const errOut = errorCell.outputs.find((out) => out.output_type === 'error');
          if (errOut && errOut.output_type === 'error') {
            expect(errOut.ename).toBe('RecursionError');
            const segments = parseAnsiSegments(errOut.traceback.join('\n'));
            expect(segments.some((seg) => seg.text.includes('RecursionError'))).toBe(true);
            expect(segments.some((seg) => seg.styleClass.length > 0)).toBe(true);
          }
        }
      }

      const source = makeStoredSource('08-markdown-notebook/cs101-sorting-benchmark.ipynb', {
        textContent: ipynbText,
      });
      const { container } = render(
        createElement(NotebookViewerView, {
          source,
          title: 'Sorting Benchmark',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );

      expect(screen.queryByText('Python 3')).not.toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Preview' })).toBeInTheDocument();
      expect(screen.getByText(/Empirical Sorting Benchmark/)).toBeInTheDocument();
      expect(container.querySelector('.katex')).not.toBeNull();
      const plotImg = screen.getByRole('img', { name: 'Notebook plot output' });
      expect(plotImg.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
      expect(screen.getByRole('region', { name: 'Execution error: RecursionError' })).toBeInTheDocument();
    });
  });

  describe('9. Sandboxed Web Markup fixtures (.html & .htm)', () => {
    it.each(['09-sandboxed-web-markup/cs101-handout.html', '09-sandboxed-web-markup/cs101-handout.htm'])(
      'renders %s inside empty sandbox="" iframe with strict CSP meta and highlights Source tab',
      (relPath) => {
        const rawHtml = readFixtureText(relPath);
        expect(rawHtml).toContain('<script>');
        expect(rawHtml).toContain('<form');
        expect(rawHtml).toContain('target="_top"');

        const source = makeStoredSource(relPath, {
          mimeType: 'text/html',
          textContent: rawHtml,
        });
        expect(source.category).toBe('web-markup');

        const { container } = render(
          createElement(WebMarkupViewerView, {
            source,
            title: path.basename(relPath),
            onDownload: vi.fn(),
            registerEscapeHandler: noopRegisterEscape,
          })
        );

        const iframe = screen.getByTitle(path.basename(relPath));
        expect(iframe.tagName).toBe('IFRAME');
        expect(iframe).toHaveAttribute('sandbox', '');
        expect(iframe).toHaveAttribute('referrerPolicy', 'no-referrer');

        const srcDoc = iframe.getAttribute('srcdoc') ?? '';
        expect(srcDoc).toContain('http-equiv="Content-Security-Policy"');
        expect(srcDoc).toContain("default-src 'none'");
        expect('__cs101_html_sandbox_breach' in window).toBe(false);

        // Switch to Source tab -> syntax-highlighted markup text, zero iframe/script execution
        fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
        expect(container.querySelector('iframe')).toBeNull();
        expect(container.querySelector('script')).toBeNull();
        expect(screen.getByText(/Graph Traversal/)).toBeInTheDocument();
      }
    );
  });

  describe('10. Code & Plain Text fixtures (all 20 files)', () => {
    const expectedCodeLanguages: ReadonlyArray<readonly [string, CodeLanguage]> = [
      ['cs101-course-catalog.json', 'json'],
      ['cs101-syllabus-feed.xml', 'markup'],
      ['autograder-config.yaml', 'yaml'],
      ['cs101-bench.toml', 'toml'],
      ['autograder-run.log', 'log'],
      ['lecture03-amortized-notes.txt', 'plain'],
      ['dijkstra.py', 'code'],
      ['bfs.js', 'code'],
      ['min_heap.ts', 'code'],
      ['ComplexityBadge.tsx', 'code'],
      ['TreeNodeView.jsx', 'code'],
      ['UnionFind.java', 'code'],
      ['ring_buffer.c', 'code'],
      ['ring_buffer.h', 'code'],
      ['merge_sort.cpp', 'code'],
      ['bst.hpp', 'code'],
      ['TopologicalSort.cs', 'code'],
      ['quicksort.go', 'code'],
      ['binary_search.rs', 'code'],
      ['cs101-gradebook.sql', 'code'],
    ];

    it('classifies and losslessly tokenizes all 20 code-text files and renders XML non-executing', () => {
      const actualFiles = readdirSync(path.join(FIXTURES_DIR, '10-code-plain-text')).sort();
      expect(actualFiles.length).toBe(20);
      expect(actualFiles).toEqual(expectedCodeLanguages.map(([name]) => name).sort());

      for (const [fileName, expectedLang] of expectedCodeLanguages) {
        const classified = classifyStoredFile(fileName, '');
        expect(classified.category).toBe('code-text');

        const lang = detectCodeLanguage(fileName);
        expect(lang).toBe(expectedLang);

        const content = readFixtureText(`code-text/${fileName}`);
        const lines = content.replace(/\r\n/g, '\n').split('\n');
        const tokenized = tokenizeCodeLines(lines, lang);
        expect(tokenized.length).toBe(lines.length);

        const reconstructed = tokenized.map((lineTokens) =>
          lineTokens.map((tok) => tok.text).join('')
        );
        expect(reconstructed).toEqual(lines);
      }

      const xmlText = readFixtureText('10-code-plain-text/cs101-syllabus-feed.xml');
      const xmlSource = makeStoredSource('10-code-plain-text/cs101-syllabus-feed.xml', {
        textContent: xmlText,
      });
      const { container } = render(
        createElement(CodeTextViewerView, {
          source: xmlSource,
          title: 'Syllabus Feed XML',
          onDownload: vi.fn(),
          registerEscapeHandler: noopRegisterEscape,
        })
      );

      expect(container.querySelector('iframe')).toBeNull();
      expect(container.querySelector('script')).toBeNull();
      expect(screen.getByText(/Intro to Algorithms/)).toBeInTheDocument();
    });
  });

  describe('11. Graceful Fallback fixtures (all 7 files)', () => {
    const fallbackFiles = [
      'cs101-legacy-syllabus.doc',
      'cs101-legacy-slides.ppt',
      'cs101-notes.odt',
      'cs101-slides.odp',
      'cs101-policy.rtf',
      'cs101-lab04-starter.zip',
      'cs101-lectures.m3u',
    ];

    it('classifies all 7 fallback samples as unsupported and renders UnsupportedViewerView cleanly', () => {
      const actualFiles = readdirSync(path.join(FIXTURES_DIR, '11-graceful-fallback')).sort();
      expect(actualFiles).toEqual([...fallbackFiles].sort());

      for (const fileName of fallbackFiles) {
        const source = makeStoredSource(`fallback-samples/${fileName}`);
        expect(source.category).toBe('unsupported');

        const desc = describeFallbackFormat(fileName, source.mimeType);
        expect(desc.label).not.toMatch(/^Unsupported Format/);
        expect(desc.description.length).toBeGreaterThan(10);

        const onDownload = vi.fn();
        const { unmount } = render(
          createElement(UnsupportedViewerView, {
            source,
            title: fileName,
            onDownload,
            registerEscapeHandler: noopRegisterEscape,
          })
        );

        expect(screen.getByText(desc.label)).toBeInTheDocument();
        expect(screen.getByText(fileName)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Download' }));
        expect(onDownload).toHaveBeenCalledTimes(1);
        unmount();
      }
    });
  });
});
