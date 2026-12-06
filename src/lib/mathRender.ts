import katex from 'katex';

export type MathSegment =
  | { type: 'text'; value: string }
  | { type: 'inline-math'; value: string }
  | { type: 'display-math'; value: string };

function isEscaped(str: string, idx: number): boolean {
  let backslashes = 0;
  let pos = idx - 1;
  while (pos >= 0 && str[pos] === '\\') {
    backslashes += 1;
    pos -= 1;
  }
  return backslashes % 2 === 1;
}

export function tokenizeMathText(input: string): MathSegment[] {
  if (!input) return [];

  const segments: MathSegment[] = [];
  let textBuf = '';

  const flushText = () => {
    if (textBuf.length > 0) {
      segments.push({ type: 'text', value: textBuf });
      textBuf = '';
    }
  };

  let noMoreDoubleDollar = false;
  let noMoreBracketClose = false;
  let noMoreParenClose = false;

  let i = 0;
  while (i < input.length) {
    // Escaped \$ outside math renders as literal '$'
    if (input[i] === '\\' && input[i + 1] === '$' && !isEscaped(input, i)) {
      textBuf += '$';
      i += 2;
      continue;
    }

    // Display math: $$...$$
    if (input[i] === '$' && input[i + 1] === '$' && !isEscaped(input, i)) {
      let closeIdx = -1;
      if (!noMoreDoubleDollar) {
        for (let j = i + 2; j < input.length - 1; j += 1) {
          if (input[j] === '$' && input[j + 1] === '$' && !isEscaped(input, j)) {
            closeIdx = j;
            break;
          }
        }
        if (closeIdx === -1) {
          noMoreDoubleDollar = true;
        }
      }
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx);
        if (expr.trim().length > 0) {
          flushText();
          segments.push({ type: 'display-math', value: expr.trim() });
          i = closeIdx + 2;
          continue;
        }
      }
      textBuf += '$$';
      i += 2;
      continue;
    }

    // Display math: \[...\]
    if (input[i] === '\\' && input[i + 1] === '[' && !isEscaped(input, i)) {
      let closeIdx = -1;
      if (!noMoreBracketClose) {
        for (let j = i + 2; j < input.length - 1; j += 1) {
          if (input[j] === '\\' && input[j + 1] === ']' && !isEscaped(input, j)) {
            closeIdx = j;
            break;
          }
        }
        if (closeIdx === -1) {
          noMoreBracketClose = true;
        }
      }
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx);
        if (expr.trim().length > 0) {
          flushText();
          segments.push({ type: 'display-math', value: expr.trim() });
          i = closeIdx + 2;
          continue;
        }
      }
      textBuf += '\\[';
      i += 2;
      continue;
    }

    // Inline math: \(...\)
    if (input[i] === '\\' && input[i + 1] === '(' && !isEscaped(input, i)) {
      let closeIdx = -1;
      if (!noMoreParenClose) {
        for (let j = i + 2; j < input.length - 1; j += 1) {
          if (input[j] === '\\' && input[j + 1] === ')' && !isEscaped(input, j)) {
            closeIdx = j;
            break;
          }
        }
        if (closeIdx === -1) {
          noMoreParenClose = true;
        }
      }
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx);
        if (expr.trim().length > 0) {
          flushText();
          segments.push({ type: 'inline-math', value: expr.trim() });
          i = closeIdx + 2;
          continue;
        }
      }
      textBuf += '\\(';
      i += 2;
      continue;
    }

    // Inline math: $...$
    if (input[i] === '$' && !isEscaped(input, i)) {
      const nextChar = input[i + 1];
      if (
        nextChar !== undefined &&
        nextChar !== '$' &&
        nextChar !== '\r' &&
        nextChar !== '\n' &&
        !/\s/.test(nextChar)
      ) {
        let matched = false;
        for (let j = i + 1; j < input.length; j += 1) {
          if (input[j] === '\r' || input[j] === '\n') {
            break;
          }
          if (input[j] === '$' && !isEscaped(input, j)) {
            const prevChar = input[j - 1];
            const afterChar = input[j + 1] ?? '';
            const expr = input.slice(i + 1, j);
            const validClosing =
              !/\s/.test(prevChar) &&
              !/[0-9]/.test(afterChar) &&
              expr.trim().length > 0;
            if (validClosing) {
              flushText();
              segments.push({ type: 'inline-math', value: expr });
              i = j + 1;
              matched = true;
            }
            break;
          }
        }
        if (matched) continue;
      }

      textBuf += '$';
      i += 1;
      continue;
    }

    textBuf += input[i];
    i += 1;
  }

  flushText();
  return segments;
}

export function renderMathToHtml(expr: string, displayMode: boolean): string {
  return katex.renderToString(expr, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
    trust: false,
    maxSize: 20,
    maxExpand: 1000,
  });
}

export interface MathValidationIssue {
  message: string;
  offendingText: string;
}

export function hasMathDelimiters(input: string): boolean {
  if (!input) return false;
  return tokenizeMathText(input).some((seg) => seg.type !== 'text');
}

function cleanKatexErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Invalid LaTeX syntax.';
  return raw.replace(/^KaTeX parse error:\s*/i, '').trim() || 'Invalid LaTeX syntax.';
}

function findUnclosedSingleDollar(text: string): string | null {
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    for (let i = 0; i < line.length; i += 1) {
      if (line[i] === '$' && !isEscaped(line, i)) {
        const nextChar = line[i + 1];
        if (nextChar && nextChar !== '$' && !/[\s\d]/.test(nextChar)) {
          return line.slice(i).trim();
        }
      }
    }
  }
  return null;
}

function findUnclosedMathSnippet(segments: MathSegment[]): MathValidationIssue | null {
  for (const seg of segments) {
    if (seg.type !== 'text') continue;
    const text = seg.value;
    const doubleDollarIdx = text.indexOf('$$');
    if (doubleDollarIdx !== -1) {
      return {
        message: 'Unclosed display math delimiter "$$". Add a matching "$$" to close it.',
        offendingText: text.slice(doubleDollarIdx).trim(),
      };
    }
    const bracketIdx = text.indexOf('\\[');
    if (bracketIdx !== -1) {
      return {
        message: 'Unclosed display math delimiter "\\[". Add a matching "\\]" to close it.',
        offendingText: text.slice(bracketIdx).trim(),
      };
    }
    const parenIdx = text.indexOf('\\(');
    if (parenIdx !== -1) {
      return {
        message: 'Unclosed inline math delimiter "\\(". Add a matching "\\)" to close it.',
        offendingText: text.slice(parenIdx).trim(),
      };
    }
    const unclosedDollar = findUnclosedSingleDollar(text);
    if (unclosedDollar) {
      return {
        message: 'Unclosed inline math delimiter "$". Add a matching "$" or escape currency with "\\$".',
        offendingText: unclosedDollar,
      };
    }
  }
  return null;
}

export function validateMathText(input: string): MathValidationIssue | null {
  if (!input || !input.trim()) return null;

  const segments = tokenizeMathText(input);
  for (const seg of segments) {
    if (seg.type === 'text') continue;
    try {
      katex.renderToString(seg.value, {
        displayMode: seg.type === 'display-math',
        throwOnError: true,
        strict: 'ignore',
        trust: false,
        maxSize: 20,
        maxExpand: 1000,
      });
    } catch (err) {
      const wrapped =
        seg.type === 'display-math' ? `$$${seg.value}$$` : `$${seg.value}$`;
      return {
        message: cleanKatexErrorMessage(err),
        offendingText: wrapped,
      };
    }
  }

  return findUnclosedMathSnippet(segments);
}
