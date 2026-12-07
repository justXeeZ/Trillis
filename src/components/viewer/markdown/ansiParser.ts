export interface AnsiSegment {
  text: string;
  styleClass: string;
}

interface AnsiStyleState {
  bold: boolean;
  dim: boolean;
  italic: boolean;
  underline: boolean;
  fgClass: string;
  bgClass: string;
}

const DEFAULT_STATE: AnsiStyleState = {
  bold: false,
  dim: false,
  italic: false,
  underline: false,
  fgClass: '',
  bgClass: '',
};

const FG_CLASSES = new Map<number, string>([
  [30, 'text-[var(--text-muted)]'],
  [31, 'text-[var(--status-danger-text)]'],
  [32, 'text-[var(--status-done-text)]'],
  [33, 'text-[var(--status-warning-text)]'],
  [34, 'text-[var(--syntax-keyword)]'],
  [35, 'text-[var(--syntax-key)]'],
  [36, 'text-[var(--syntax-string)]'],
  [37, 'text-[var(--text-primary)]'],
  [90, 'text-[var(--text-muted)]'],
  [91, 'text-[var(--status-danger-text)]'],
  [92, 'text-[var(--status-done-text)]'],
  [93, 'text-[var(--status-warning-text)]'],
  [94, 'text-[var(--syntax-keyword)]'],
  [95, 'text-[var(--syntax-key)]'],
  [96, 'text-[var(--syntax-string)]'],
  [97, 'text-[var(--text-primary)]'],
]);

const BG_CLASSES = new Map<number, string>([
  [40, 'bg-[var(--surface-2)]'],
  [41, 'bg-[var(--status-danger-bg)]'],
  [42, 'bg-[var(--status-done-bg)]'],
  [43, 'bg-[var(--status-warning-bg)]'],
  [44, 'bg-[var(--status-info-bg)]'],
  [45, 'bg-[var(--status-learning-bg)]'],
  [46, 'bg-[var(--tag-teal-bg)]'],
  [47, 'bg-[var(--surface-2)]'],
  [100, 'bg-[var(--surface-2)]'],
  [101, 'bg-[var(--status-danger-bg)]'],
  [102, 'bg-[var(--status-done-bg)]'],
  [103, 'bg-[var(--status-warning-bg)]'],
  [104, 'bg-[var(--status-info-bg)]'],
  [105, 'bg-[var(--status-learning-bg)]'],
  [106, 'bg-[var(--tag-teal-bg)]'],
  [107, 'bg-[var(--surface-2)]'],
]);

function buildStyleClass(state: AnsiStyleState): string {
  const classes: string[] = [];
  if (state.bold) classes.push('font-semibold');
  if (state.dim) classes.push('opacity-75');
  if (state.italic) classes.push('italic');
  if (state.underline) classes.push('underline');
  if (state.fgClass) classes.push(state.fgClass);
  if (state.bgClass) classes.push(state.bgClass);
  return classes.join(' ');
}

function applySgrParams(state: AnsiStyleState, rawParams: string): AnsiStyleState {
  const trimmed = rawParams.trim();
  const codes =
    trimmed.length === 0
      ? [0]
      : trimmed.split(';').map((part) => {
          const parsed = Number.parseInt(part, 10);
          return Number.isNaN(parsed) ? 0 : parsed;
        });

  let next: AnsiStyleState = { ...state };
  let i = 0;

  while (i < codes.length) {
    const code = codes[i];
    if (code === 0) {
      next = { ...DEFAULT_STATE };
    } else if (code === 1) {
      next.bold = true;
    } else if (code === 2) {
      next.dim = true;
    } else if (code === 3) {
      next.italic = true;
    } else if (code === 4) {
      next.underline = true;
    } else if (code === 22) {
      next.bold = false;
      next.dim = false;
    } else if (code === 23) {
      next.italic = false;
    } else if (code === 24) {
      next.underline = false;
    } else if (code === 39) {
      next.fgClass = '';
    } else if (code === 49) {
      next.bgClass = '';
    } else if (code === 38 || code === 48) {
      const mode = codes[i + 1];
      if (mode === 5) {
        i += 2;
      } else if (mode === 2) {
        i += 4;
      }
    } else {
      const fg = FG_CLASSES.get(code);
      if (fg !== undefined) {
        next.fgClass = fg;
      } else {
        const bg = BG_CLASSES.get(code);
        if (bg !== undefined) {
          next.bgClass = bg;
        }
      }
    }
    i += 1;
  }

  return next;
}

export function parseAnsiSegments(input: string): AnsiSegment[] {
  if (!input) return [];

  const segments: AnsiSegment[] = [];
  let state: AnsiStyleState = { ...DEFAULT_STATE };
  let buf = '';
  let i = 0;

  const flush = () => {
    if (!buf) return;
    const styleClass = buildStyleClass(state);
    const prev = segments[segments.length - 1];
    if (prev && prev.styleClass === styleClass) {
      prev.text += buf;
    } else {
      segments.push({ text: buf, styleClass });
    }
    buf = '';
  };

  while (i < input.length) {
    const ch = input[i];

    if (ch === '\u001b') {
      const nextChar = input[i + 1];

      // CSI sequence: ESC [ <params> <final 0x40..0x7E>
      if (nextChar === '[') {
        let j = i + 2;
        while (j < input.length) {
          const code = input.charCodeAt(j);
          if (code >= 0x40 && code <= 0x7e) {
            break;
          }
          j += 1;
        }
        if (j < input.length) {
          flush();
          const finalChar = input[j];
          const params = input.slice(i + 2, j);
          if (finalChar === 'm') {
            state = applySgrParams(state, params);
          }
          i = j + 1;
          continue;
        }
      }

      // OSC sequence: ESC ] ... (BEL or ESC \)
      if (nextChar === ']') {
        let j = i + 2;
        while (j < input.length) {
          if (input[j] === '\u0007') {
            j += 1;
            break;
          }
          if (input[j] === '\u001b' && input[j + 1] === '\\') {
            j += 2;
            break;
          }
          j += 1;
        }
        i = j;
        continue;
      }

      i += 1;
      continue;
    }

    buf += ch;
    i += 1;
  }

  flush();
  return segments;
}
