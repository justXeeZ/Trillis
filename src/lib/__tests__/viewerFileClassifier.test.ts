import { describe, expect, it } from 'vitest';
import {
  classifyStoredFile,
  describeFallbackFormat,
} from '@/lib/viewerFileClassifier';

describe('classifyStoredFile', () => {
  it('maps all 11 format groups to canonical ViewerKind categories', () => {
    expect(classifyStoredFile('a.m4a', 'audio/x-m4a')).toEqual({
      category: 'audio',
      effectiveMime: 'audio/mp4',
    });
    expect(classifyStoredFile('a.m4a', '')).toEqual({
      category: 'audio',
      effectiveMime: 'audio/mp4',
    });
    expect(classifyStoredFile('a.flac', 'audio/x-flac')).toEqual({
      category: 'audio',
      effectiveMime: 'audio/flac',
    });
    expect(classifyStoredFile('a.mp3', 'application/octet-stream')).toEqual({
      category: 'audio',
      effectiveMime: 'audio/mpeg',
    });
    expect(classifyStoredFile('a.opus', '')).toEqual({
      category: 'audio',
      effectiveMime: 'audio/ogg',
    });
    expect(classifyStoredFile('a.weba', '')).toEqual({
      category: 'audio',
      effectiveMime: 'audio/webm',
    });
    expect(classifyStoredFile('a.mp4', 'video/mp4')).toEqual({
      category: 'video',
      effectiveMime: 'video/mp4',
    });
    expect(classifyStoredFile('a.ogv', '')).toEqual({
      category: 'video',
      effectiveMime: 'video/ogg',
    });
    expect(classifyStoredFile('diagram.svg', 'image/svg+xml')).toEqual({
      category: 'image',
      effectiveMime: 'image/svg+xml',
      isSvg: true,
    });
    expect(classifyStoredFile('photo.avif', '')).toEqual({
      category: 'image',
      effectiveMime: 'image/avif',
    });
    expect(classifyStoredFile('guide.pdf', 'application/pdf')).toEqual({
      category: 'pdf',
      effectiveMime: 'application/pdf',
    });
    expect(classifyStoredFile('syllabus.docx', '')).toMatchObject({ category: 'docx' });
    expect(classifyStoredFile('book.epub', '')).toMatchObject({ category: 'epub' });
    expect(classifyStoredFile('slides.pptx', '')).toMatchObject({ category: 'pptx' });
    expect(classifyStoredFile('grades.xlsx', '')).toMatchObject({ category: 'spreadsheet' });
    expect(classifyStoredFile('grades.ods', '')).toMatchObject({ category: 'spreadsheet' });
    expect(classifyStoredFile('grades.csv', '')).toMatchObject({ category: 'spreadsheet' });
    expect(classifyStoredFile('grades.tsv', '')).toMatchObject({ category: 'spreadsheet' });
    expect(classifyStoredFile('notes.md', '')).toMatchObject({ category: 'markdown' });
    expect(classifyStoredFile('bench.ipynb', '')).toMatchObject({ category: 'notebook' });
    expect(classifyStoredFile('handout.html', 'text/html')).toMatchObject({
      category: 'web-markup',
    });
    expect(classifyStoredFile('feed.xml', 'application/xml')).toMatchObject({
      category: 'code-text',
    });
    expect(classifyStoredFile('config.yaml', '')).toMatchObject({ category: 'code-text' });
    expect(classifyStoredFile('run.log', '')).toMatchObject({ category: 'code-text' });
    expect(classifyStoredFile('clip.mkv', 'video/x-matroska')).toMatchObject({
      category: 'unsupported',
    });
    expect(classifyStoredFile('lectures.m3u', 'audio/x-mpegurl')).toEqual({
      category: 'unsupported',
      effectiveMime: 'audio/x-mpegurl',
    });
    expect(classifyStoredFile('stream.m3u8', 'audio/mpegurl')).toEqual({
      category: 'unsupported',
      effectiveMime: 'audio/mpegurl',
    });
    expect(classifyStoredFile('radio.pls', 'audio/x-scpls')).toEqual({
      category: 'unsupported',
      effectiveMime: 'audio/x-scpls',
    });
    expect(classifyStoredFile('policy.rtf', 'text/rtf')).toEqual({
      category: 'unsupported',
      effectiveMime: 'text/rtf',
    });
    expect(classifyStoredFile('a.exe', 'application/x-msdownload')).toEqual({
      category: 'unsupported',
      effectiveMime: 'application/x-msdownload',
    });
  });

  it('describes fallback formats cleanly', () => {
    expect(describeFallbackFormat('legacy.doc', 'application/msword').label).toContain('.doc');
    expect(describeFallbackFormat('archive.zip', 'application/zip').label).toContain('ZIP');
    expect(describeFallbackFormat('unknown.xyz', 'application/octet-stream').description).toContain(
      'Download'
    );
  });
});
