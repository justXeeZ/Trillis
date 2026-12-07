import { describe, expect, it } from 'vitest';
import { parseAnsiSegments } from '@/components/viewer/markdown/ansiParser';

describe('ansiParser', () => {
  it('returns empty array for empty input', () => {
    expect(parseAnsiSegments('')).toEqual([]);
  });

  it('parses standard SGR colors, bold, background, and reset codes into semantic classes', () => {
    const input =
      '\u001b[0;31mRecursionError\u001b[0m: \u001b[1;32mLine 8\u001b[0m \u001b[43mhighlight\u001b[49m';
    const segments = parseAnsiSegments(input);

    expect(segments).toEqual([
      { text: 'RecursionError', styleClass: 'text-[var(--status-danger-text)]' },
      { text: ': ', styleClass: '' },
      { text: 'Line 8', styleClass: 'font-semibold text-[var(--status-done-text)]' },
      { text: ' ', styleClass: '' },
      { text: 'highlight', styleClass: 'bg-[var(--status-warning-bg)]' },
    ]);
  });

  it('strips non-SGR CSI and OSC control sequences without leaking escape bytes', () => {
    const input = '\u001b[2J\u001b[1;1H\u001b]0;Title\u0007Hello\u001b[K World';
    const segments = parseAnsiSegments(input);
    expect(segments).toEqual([{ text: 'Hello World', styleClass: '' }]);
  });

  it('handles 256-color and truecolor SGR parameters without misparsing trailing codes', () => {
    const input = '\u001b[38;5;196;1mBoldText\u001b[0m \u001b[38;2;255;0;0;4mUnder\u001b[0m';
    const segments = parseAnsiSegments(input);
    expect(segments).toEqual([
      { text: 'BoldText', styleClass: 'font-semibold' },
      { text: ' ', styleClass: '' },
      { text: 'Under', styleClass: 'underline' },
    ]);
  });
});
