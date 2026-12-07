export type FormatResult =
  | { ok: true; text: string }
  | { ok: false; error: string };

export function formatJsonPretty(raw: string): FormatResult {
  try {
    const parsed: unknown = JSON.parse(raw);
    return { ok: true, text: JSON.stringify(parsed, null, 2) };
  } catch {
    return {
      ok: false,
      error: 'Unable to pretty-print invalid JSON; showing original source.',
    };
  }
}

type XmlSegment =
  | { kind: 'prolog'; raw: string }
  | { kind: 'comment'; raw: string }
  | { kind: 'cdata'; raw: string }
  | { kind: 'open'; tagName: string; raw: string }
  | { kind: 'close'; tagName: string; raw: string }
  | { kind: 'selfClose'; raw: string }
  | { kind: 'text'; raw: string };

function scanTagEnd(input: string, startIndex: number): number {
  let i = startIndex + 1;
  let quote: string | null = null;
  let bracketDepth = 0;

  while (i < input.length) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      }
      i += 1;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      i += 1;
      continue;
    }

    if (ch === '[' && input.startsWith('<!', startIndex)) {
      bracketDepth += 1;
    } else if (ch === ']' && bracketDepth > 0) {
      bracketDepth -= 1;
    } else if (ch === '>' && bracketDepth === 0) {
      return i + 1;
    }

    i += 1;
  }

  return -1;
}

function extractTagName(segment: string, offset: number): string {
  const match = /^([A-Za-z_][A-Za-z0-9_.:-]*)/.exec(segment.slice(offset));
  return match ? match[1] : '';
}

function tokenizeXmlSegments(raw: string): XmlSegment[] | null {
  const segments: XmlSegment[] = [];
  let index = 0;

  while (index < raw.length) {
    const nextLt = raw.indexOf('<', index);
    if (nextLt === -1) {
      segments.push({ kind: 'text', raw: raw.slice(index) });
      break;
    }

    if (nextLt > index) {
      segments.push({ kind: 'text', raw: raw.slice(index, nextLt) });
      index = nextLt;
    }

    if (raw.startsWith('<!--', index)) {
      const closeIdx = raw.indexOf('-->', index + 4);
      if (closeIdx === -1) return null;
      segments.push({ kind: 'comment', raw: raw.slice(index, closeIdx + 3) });
      index = closeIdx + 3;
      continue;
    }

    if (raw.startsWith('<![CDATA[', index)) {
      const closeIdx = raw.indexOf(']]>', index + 9);
      if (closeIdx === -1) return null;
      segments.push({ kind: 'cdata', raw: raw.slice(index, closeIdx + 3) });
      index = closeIdx + 3;
      continue;
    }

    const end = scanTagEnd(raw, index);
    if (end === -1) return null;
    const tag = raw.slice(index, end);
    index = end;

    if (tag.startsWith('<?') || tag.startsWith('<!')) {
      segments.push({ kind: 'prolog', raw: tag });
    } else if (tag.startsWith('</')) {
      const tagName = extractTagName(tag, 2);
      if (!tagName) return null;
      segments.push({ kind: 'close', tagName, raw: tag });
    } else if (tag.endsWith('/>')) {
      const tagName = extractTagName(tag, 1);
      if (!tagName) return null;
      segments.push({ kind: 'selfClose', raw: tag });
    } else {
      const tagName = extractTagName(tag, 1);
      if (!tagName) return null;
      segments.push({ kind: 'open', tagName, raw: tag });
    }
  }

  return segments;
}

/**
 * Pure string-based XML indentation formatter.
 * Never uses DOMParser or expands XML entities.
 */
export function formatXmlPretty(raw: string): FormatResult {
  const segments = tokenizeXmlSegments(raw);
  if (!segments) {
    return {
      ok: false,
      error: 'Unable to pretty-print malformed XML; showing original source.',
    };
  }

  const hasTags = segments.some((seg) => seg.kind !== 'text');
  if (!hasTags) {
    return {
      ok: false,
      error: 'No XML tags found; showing original source.',
    };
  }

  const stack: string[] = [];
  const out: string[] = [];
  let i = 0;

  while (i < segments.length) {
    const seg = segments[i];
    const indent = '  '.repeat(stack.length);

    if (seg.kind === 'text') {
      const trimmed = seg.raw.trim();
      if (trimmed.length > 0) {
        for (const line of trimmed.split(/\r?\n/)) {
          const clean = line.trim();
          if (clean.length > 0) {
            out.push(`${indent}${clean}`);
          }
        }
      }
      i += 1;
      continue;
    }

    if (seg.kind === 'open') {
      const next1 = segments[i + 1];
      const next2 = segments[i + 2];

      if (next1?.kind === 'close' && next1.tagName === seg.tagName) {
        out.push(`${indent}${seg.raw}${next1.raw}`);
        i += 2;
        continue;
      }

      if (
        next1?.kind === 'text' &&
        !next1.raw.includes('\n') &&
        next2?.kind === 'close' &&
        next2.tagName === seg.tagName
      ) {
        out.push(`${indent}${seg.raw}${next1.raw.trim()}${next2.raw}`);
        i += 3;
        continue;
      }

      out.push(`${indent}${seg.raw}`);
      stack.push(seg.tagName);
      i += 1;
      continue;
    }

    if (seg.kind === 'close') {
      const expected = stack.pop();
      if (expected !== seg.tagName) {
        return {
          ok: false,
          error: 'Unable to pretty-print unbalanced XML; showing original source.',
        };
      }
      out.push(`${'  '.repeat(stack.length)}${seg.raw}`);
      i += 1;
      continue;
    }

    out.push(`${indent}${seg.raw.trim()}`);
    i += 1;
  }

  if (stack.length > 0) {
    return {
      ok: false,
      error: 'Unable to pretty-print unbalanced XML; showing original source.',
    };
  }

  return { ok: true, text: out.join('\n') };
}
