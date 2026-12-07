import { Marked, type Tokens } from 'marked';
import { sanitizeViewerHtml } from '@/lib/htmlSanitize';
import { renderMathToHtml, tokenizeMathText } from '@/lib/mathRender';
import {
  SYNTAX_TOKEN_CLASS,
  detectCodeLanguage,
  tokenizeCodeLines,
} from '@/lib/syntaxHighlight';
import { isReservedPrototypeKey } from '@/types/course';

interface MathReplacement {
  placeholder: string;
  expr: string;
  displayMode: boolean;
}

interface MarkdownSegment {
  isCode: boolean;
  text: string;
}

const FENCE_OPEN_RE = /^[ ]{0,3}(`{3,}|~{3,})(.*)$/;

const LANG_EXTENSION_ALIASES = new Map<string, string>([
  ['python', '.py'],
  ['py', '.py'],
  ['javascript', '.js'],
  ['js', '.js'],
  ['typescript', '.ts'],
  ['ts', '.ts'],
  ['tsx', '.tsx'],
  ['jsx', '.jsx'],
  ['java', '.java'],
  ['c', '.c'],
  ['cpp', '.cpp'],
  ['c++', '.cpp'],
  ['h', '.h'],
  ['hpp', '.hpp'],
  ['csharp', '.cs'],
  ['cs', '.cs'],
  ['go', '.go'],
  ['golang', '.go'],
  ['rust', '.rs'],
  ['rs', '.rs'],
  ['sql', '.sql'],
  ['json', '.json'],
  ['md', '.md'],
  ['markdown', '.md'],
  ['xml', '.xml'],
  ['html', '.html'],
  ['svg', '.svg'],
  ['yaml', '.yaml'],
  ['yml', '.yml'],
  ['toml', '.toml'],
  ['log', '.log'],
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createCollisionFreePrefix(source: string): string {
  let prefix = '';
  do {
    const token =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').toUpperCase()
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`.toUpperCase();
    prefix = `TRILLISMATH${token}X`;
  } while (source.includes(prefix));
  return prefix;
}

function splitInlineCodeSpans(text: string): MarkdownSegment[] {
  const segments: MarkdownSegment[] = [];
  let proseBuf = '';
  let i = 0;

  const flushProse = () => {
    if (proseBuf.length > 0) {
      segments.push({ isCode: false, text: proseBuf });
      proseBuf = '';
    }
  };

  while (i < text.length) {
    if (text[i] === '\\' && text[i + 1] === '`') {
      proseBuf += '\\`';
      i += 2;
      continue;
    }

    if (text[i] === '`') {
      let openLen = 0;
      while (i + openLen < text.length && text[i + openLen] === '`') {
        openLen += 1;
      }
      const openEnd = i + openLen;
      let searchIdx = openEnd;
      let closeStart = -1;

      while (searchIdx < text.length) {
        if (
          text[searchIdx] === '\n' &&
          (text[searchIdx + 1] === '\n' ||
            (text[searchIdx + 1] === '\r' && text[searchIdx + 2] === '\n'))
        ) {
          break;
        }
        if (text[searchIdx] === '`') {
          let runLen = 0;
          while (searchIdx + runLen < text.length && text[searchIdx + runLen] === '`') {
            runLen += 1;
          }
          if (runLen === openLen) {
            closeStart = searchIdx;
            break;
          }
          searchIdx += runLen;
          continue;
        }
        searchIdx += 1;
      }

      if (closeStart !== -1) {
        flushProse();
        segments.push({
          isCode: true,
          text: text.slice(i, closeStart + openLen),
        });
        i = closeStart + openLen;
        continue;
      }

      proseBuf += text.slice(i, openEnd);
      i = openEnd;
      continue;
    }

    proseBuf += text[i];
    i += 1;
  }

  flushProse();
  return segments;
}

function protectMathOutsideCode(markdown: string): {
  protectedMarkdown: string;
  replacements: MathReplacement[];
} {
  const prefix = createCollisionFreePrefix(markdown);
  const replacements: MathReplacement[] = [];
  const lines = markdown.split('\n');

  // Preserve exact newline separation by tracking line-group boundaries.
  const outBlocks: string[] = [];
  let nonFenceLines: string[] = [];
  let fenceLines: string[] = [];
  let fenceChar: '`' | '~' | null = null;
  let fenceLen = 0;

  const transformNonCodeText = (rawText: string): string => {
    const mathSegs = tokenizeMathText(rawText);
    return mathSegs
      .map((seg) => {
        if (seg.type === 'text') {
          return seg.value;
        }
        const placeholder = `${prefix}${replacements.length}Z`;
        replacements.push({
          placeholder,
          expr: seg.value,
          displayMode: seg.type === 'display-math',
        });
        return placeholder;
      })
      .join('');
  };

  const flushNonFence = () => {
    if (nonFenceLines.length === 0) return;
    const block = nonFenceLines.join('\n');
    nonFenceLines = [];
    const inlineSegs = splitInlineCodeSpans(block);
    outBlocks.push(
      inlineSegs
        .map((seg) => (seg.isCode ? seg.text : transformNonCodeText(seg.text)))
        .join('')
    );
  };

  for (const line of lines) {
    const normalized = line.endsWith('\r') ? line.slice(0, -1) : line;
    if (fenceChar === null) {
      const openMatch = FENCE_OPEN_RE.exec(normalized);
      if (openMatch) {
        const marker = openMatch[1];
        const info = openMatch[2];
        const markerChar = marker[0] as '`' | '~';
        const validBacktickInfo = markerChar !== '`' || !info.includes('`');
        if (validBacktickInfo) {
          flushNonFence();
          fenceChar = markerChar;
          fenceLen = marker.length;
          fenceLines = [line];
          continue;
        }
      }
      nonFenceLines.push(line);
    } else {
      fenceLines.push(line);
      const trimmed = normalized.trimStart();
      const indent = normalized.length - trimmed.length;
      if (indent <= 3 && trimmed.startsWith(fenceChar.repeat(fenceLen))) {
        let count = 0;
        while (count < trimmed.length && trimmed[count] === fenceChar) {
          count += 1;
        }
        if (count >= fenceLen && trimmed.slice(count).trim() === '') {
          outBlocks.push(fenceLines.join('\n'));
          fenceLines = [];
          fenceChar = null;
          fenceLen = 0;
        }
      }
    }
  }

  if (fenceChar !== null && fenceLines.length > 0) {
    outBlocks.push(fenceLines.join('\n'));
  }
  flushNonFence();

  return {
    protectedMarkdown: outBlocks.join('\n'),
    replacements,
  };
}

function resolveCodeLanguage(lang?: string) {
  const normalized = (lang ?? '').trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  if (!normalized) return 'plain' as const;
  const mappedExt = LANG_EXTENSION_ALIASES.get(normalized);
  if (mappedExt) {
    return detectCodeLanguage(`file${mappedExt}`);
  }
  return detectCodeLanguage(`file.${normalized}`);
}

function slugifyHeading(rawText: string, seenCounts: Map<string, number>): string {
  const plain = rawText
    .replace(/<[^>]+>/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const base = plain && !isReservedPrototypeKey(plain) ? plain : 'section';
  const count = seenCounts.get(base) ?? 0;
  seenCounts.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

export function renderMarkdownToHtml(markdown: string): string {
  if (!markdown) return '';

  const { protectedMarkdown, replacements } = protectMathOutsideCode(markdown);
  const checkboxPrefix = createCollisionFreePrefix(protectedMarkdown + 'CB');
  const checkboxCheckedToken = `${checkboxPrefix}CB1Z`;
  const checkboxUncheckedToken = `${checkboxPrefix}CB0Z`;
  const headingSlugCounts = new Map<string, number>();

  const markedInstance = new Marked({
    gfm: true,
    breaks: false,
  });

  markedInstance.use({
    renderer: {
      code({ text, lang }: Tokens.Code): string {
        const safeLang = (lang ?? '').trim().split(/\s+/)[0] ?? '';
        const codeLang = resolveCodeLanguage(safeLang);
        const lines = text.replace(/\r\n/g, '\n').split('\n');
        const tokenized = tokenizeCodeLines(lines, codeLang);
        const highlighted = tokenized
          .map((lineTokens) =>
            lineTokens
              .map((token) => {
                const tokenClass = SYNTAX_TOKEN_CLASS[token.type];
                const escaped = escapeHtml(token.text);
                return tokenClass ? `<span class="${tokenClass}">${escaped}</span>` : escaped;
              })
              .join('')
          )
          .join('\n');
        const langClass = safeLang
          ? ` class="language-${escapeHtml(safeLang.toLowerCase())}"`
          : '';
        return `<pre><code${langClass}>${highlighted}</code></pre>\n`;
      },
      checkbox({ checked }: Tokens.Checkbox): string {
        return checked ? checkboxCheckedToken : checkboxUncheckedToken;
      },
      heading({ tokens, text, depth }: Tokens.Heading): string {
        const innerHtml = this.parser.parseInline(tokens);
        const id = slugifyHeading(text, headingSlugCounts);
        return `<h${depth} id="${escapeHtml(id)}">${innerHtml}</h${depth}>\n`;
      },
    },
  });

  const dirtyHtml = markedInstance.parse(protectedMarkdown, { async: false });
  let sanitizedHtml = sanitizeViewerHtml(dirtyHtml, {
    allowTables: true,
    allowImages: true,
  });

  sanitizedHtml = sanitizedHtml
    .split(checkboxCheckedToken)
    .join('<input type="checkbox" disabled checked />')
    .split(checkboxUncheckedToken)
    .join('<input type="checkbox" disabled />');

  for (const item of replacements) {
    const mathHtml = renderMathToHtml(item.expr, item.displayMode);
    sanitizedHtml = sanitizedHtml.split(item.placeholder).join(mathHtml);
  }

  return sanitizedHtml;
}
