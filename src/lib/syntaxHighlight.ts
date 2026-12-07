export type SyntaxTokenType =
  | 'plain'
  | 'key'
  | 'string'
  | 'number'
  | 'keyword'
  | 'comment'
  | 'punctuation';

export interface SyntaxToken {
  type: SyntaxTokenType;
  text: string;
}

export type CodeLanguage =
  | 'json'
  | 'code'
  | 'markup'
  | 'yaml'
  | 'toml'
  | 'log'
  | 'plain';

export const SYNTAX_TOKEN_CLASS: Record<SyntaxTokenType, string> = {
  key: 'text-[var(--syntax-key)]',
  string: 'text-[var(--syntax-string)]',
  number: 'text-[var(--syntax-number)]',
  keyword: 'text-[var(--syntax-keyword)]',
  comment: 'text-[var(--syntax-comment)]',
  punctuation: 'text-[var(--syntax-punctuation)]',
  plain: '',
};

const CODE_EXTENSIONS = new Set([
  '.py',
  '.js',
  '.ts',
  '.tsx',
  '.jsx',
  '.java',
  '.c',
  '.cpp',
  '.h',
  '.hpp',
  '.cs',
  '.go',
  '.rs',
  '.sql',
  '.md',
]);

const JSON_EXTENSIONS = new Set(['.json', '.ipynb']);
const MARKUP_EXTENSIONS = new Set(['.xml', '.html', '.htm', '.svg']);
const YAML_EXTENSIONS = new Set(['.yaml', '.yml']);
const TOML_EXTENSIONS = new Set(['.toml']);
const LOG_EXTENSIONS = new Set(['.log']);

const JSON_KEYWORDS = new Set(['true', 'false', 'null']);

const CODE_KEYWORDS = new Set([
  'def',
  'class',
  'return',
  'import',
  'from',
  'export',
  'default',
  'const',
  'let',
  'var',
  'function',
  'async',
  'await',
  'if',
  'elif',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'break',
  'continue',
  'try',
  'catch',
  'finally',
  'throw',
  'raise',
  'new',
  'typeof',
  'instanceof',
  'in',
  'of',
  'as',
  'interface',
  'type',
  'enum',
  'struct',
  'impl',
  'fn',
  'pub',
  'public',
  'private',
  'protected',
  'static',
  'readonly',
  'extends',
  'implements',
  'void',
  'this',
  'super',
  'yield',
  'with',
  'pass',
  'lambda',
  'SELECT',
  'FROM',
  'WHERE',
  'JOIN',
  'LEFT',
  'RIGHT',
  'INNER',
  'OUTER',
  'ON',
  'GROUP',
  'ORDER',
  'BY',
  'HAVING',
  'LIMIT',
  'INSERT',
  'INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE',
  'CREATE',
  'TABLE',
  'ALTER',
  'DROP',
  'AS',
  'AND',
  'OR',
  'NOT',
  'NULL',
  'TRUE',
  'FALSE',
  'true',
  'false',
  'null',
  'None',
  'True',
  'False',
  'undefined',
]);

const JSON_PUNCTUATION = new Set(['{', '}', '[', ']', ':', ',']);
const CODE_PUNCTUATION = new Set([
  '{',
  '}',
  '[',
  ']',
  '(',
  ')',
  ':',
  ';',
  ',',
  '.',
  '+',
  '-',
  '*',
  '/',
  '=',
  '<',
  '>',
  '!',
  '&',
  '|',
]);

export function detectCodeLanguage(filename: string): CodeLanguage {
  const trimmed = filename.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot < 0) {
    return 'plain';
  }
  const ext = trimmed.slice(lastDot);
  if (JSON_EXTENSIONS.has(ext)) {
    return 'json';
  }
  if (MARKUP_EXTENSIONS.has(ext)) {
    return 'markup';
  }
  if (YAML_EXTENSIONS.has(ext)) {
    return 'yaml';
  }
  if (TOML_EXTENSIONS.has(ext)) {
    return 'toml';
  }
  if (LOG_EXTENSIONS.has(ext)) {
    return 'log';
  }
  if (CODE_EXTENSIONS.has(ext)) {
    return 'code';
  }
  return 'plain';
}

function pushToken(tokens: SyntaxToken[], type: SyntaxTokenType, text: string): void {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.type === type) {
    last.text += text;
    return;
  }
  tokens.push({ type, text });
}

function scanQuotedString(line: string, startIndex: number, quoteChar: string): number {
  let i = startIndex + 1;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '\\') {
      i += i + 1 < line.length ? 2 : 1;
      continue;
    }
    if (ch === quoteChar) {
      return i + 1;
    }
    i += 1;
  }
  return line.length;
}

function tokenizeJsonLine(line: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  const wsRegex = /\s+/y;
  const numRegex = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  const identRegex = /[A-Za-z_][A-Za-z0-9_]*/y;

  let index = 0;
  while (index < line.length) {
    const ch = line[index];

    wsRegex.lastIndex = index;
    const wsMatch = wsRegex.exec(line);
    if (wsMatch) {
      pushToken(tokens, 'plain', wsMatch[0]);
      index = wsRegex.lastIndex;
      continue;
    }

    if (ch === '"') {
      const end = scanQuotedString(line, index, '"');
      const text = line.slice(index, end);
      let lookahead = end;
      while (lookahead < line.length && /\s/.test(line[lookahead])) {
        lookahead += 1;
      }
      const isKey = lookahead < line.length && line[lookahead] === ':';
      pushToken(tokens, isKey ? 'key' : 'string', text);
      index = end;
      continue;
    }

    if (JSON_PUNCTUATION.has(ch)) {
      pushToken(tokens, 'punctuation', ch);
      index += 1;
      continue;
    }

    numRegex.lastIndex = index;
    const numMatch = numRegex.exec(line);
    if (numMatch) {
      pushToken(tokens, 'number', numMatch[0]);
      index = numRegex.lastIndex;
      continue;
    }

    identRegex.lastIndex = index;
    const identMatch = identRegex.exec(line);
    if (identMatch) {
      const word = identMatch[0];
      pushToken(tokens, JSON_KEYWORDS.has(word) ? 'keyword' : 'plain', word);
      index = identRegex.lastIndex;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    index += 1;
  }

  return tokens;
}

function isBoundedDoubleDashComment(line: string, index: number): boolean {
  const prevOk = index === 0 || /\s/.test(line[index - 1]);
  const nextOk = index + 2 === line.length || /\s|-/.test(line[index + 2]);
  return prevOk && nextOk;
}

function tokenizeCodeLineWithState(
  line: string,
  startInBlockComment: boolean
): { tokens: SyntaxToken[]; inBlockComment: boolean } {
  const tokens: SyntaxToken[] = [];
  const wsRegex = /\s+/y;
  const numRegex =
    /(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?)/y;
  const identRegex = /[A-Za-z_$][A-Za-z0-9_$]*/y;

  let index = 0;
  let inBlockComment = startInBlockComment;

  while (index < line.length) {
    if (inBlockComment) {
      const closeIndex = line.indexOf('*/', index);
      if (closeIndex === -1) {
        pushToken(tokens, 'comment', line.slice(index));
        index = line.length;
      } else {
        pushToken(tokens, 'comment', line.slice(index, closeIndex + 2));
        index = closeIndex + 2;
        inBlockComment = false;
      }
      continue;
    }

    const ch = line[index];

    wsRegex.lastIndex = index;
    const wsMatch = wsRegex.exec(line);
    if (wsMatch) {
      pushToken(tokens, 'plain', wsMatch[0]);
      index = wsRegex.lastIndex;
      continue;
    }

    if (ch === '/' && line[index + 1] === '*') {
      const closeIndex = line.indexOf('*/', index + 2);
      if (closeIndex === -1) {
        pushToken(tokens, 'comment', line.slice(index));
        index = line.length;
        inBlockComment = true;
      } else {
        pushToken(tokens, 'comment', line.slice(index, closeIndex + 2));
        index = closeIndex + 2;
      }
      continue;
    }

    if (
      (ch === '/' && line[index + 1] === '/') ||
      ch === '#' ||
      (ch === '-' && line[index + 1] === '-' && isBoundedDoubleDashComment(line, index))
    ) {
      pushToken(tokens, 'comment', line.slice(index));
      break;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      const end = scanQuotedString(line, index, ch);
      pushToken(tokens, 'string', line.slice(index, end));
      index = end;
      continue;
    }

    identRegex.lastIndex = index;
    const identMatch = identRegex.exec(line);
    if (identMatch) {
      const word = identMatch[0];
      pushToken(tokens, CODE_KEYWORDS.has(word) ? 'keyword' : 'plain', word);
      index = identRegex.lastIndex;
      continue;
    }

    numRegex.lastIndex = index;
    const numMatch = numRegex.exec(line);
    if (numMatch) {
      pushToken(tokens, 'number', numMatch[0]);
      index = numRegex.lastIndex;
      continue;
    }

    if (CODE_PUNCTUATION.has(ch)) {
      pushToken(tokens, 'punctuation', ch);
      index += 1;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    index += 1;
  }

  return { tokens, inBlockComment };
}

interface MarkupLineState {
  inComment: boolean;
  inTag: boolean;
}

function scanLiteralQuote(line: string, startIndex: number, quoteChar: string): number {
  const closeIdx = line.indexOf(quoteChar, startIndex + 1);
  return closeIdx === -1 ? line.length : closeIdx + 1;
}

function tokenizeMarkupLineWithState(
  line: string,
  startState: MarkupLineState
): { tokens: SyntaxToken[]; state: MarkupLineState } {
  const tokens: SyntaxToken[] = [];
  const wsRegex = /\s+/y;
  const tagNameRegex = /[A-Za-z_][A-Za-z0-9_.:-]*/y;
  const attrNameRegex = /[A-Za-z_:][A-Za-z0-9_.:-]*/y;

  let index = 0;
  let inComment = startState.inComment;
  let inTag = startState.inTag;

  while (index < line.length) {
    if (inComment) {
      const closeIdx = line.indexOf('-->', index);
      if (closeIdx === -1) {
        pushToken(tokens, 'comment', line.slice(index));
        index = line.length;
      } else {
        pushToken(tokens, 'comment', line.slice(index, closeIdx + 3));
        index = closeIdx + 3;
        inComment = false;
      }
      continue;
    }

    if (!inTag) {
      const nextLt = line.indexOf('<', index);
      if (nextLt === -1) {
        pushToken(tokens, 'plain', line.slice(index));
        break;
      }
      if (nextLt > index) {
        pushToken(tokens, 'plain', line.slice(index, nextLt));
        index = nextLt;
      }

      if (line.startsWith('<!--', index)) {
        const closeIdx = line.indexOf('-->', index + 4);
        if (closeIdx === -1) {
          pushToken(tokens, 'comment', line.slice(index));
          index = line.length;
          inComment = true;
        } else {
          pushToken(tokens, 'comment', line.slice(index, closeIdx + 3));
          index = closeIdx + 3;
        }
        continue;
      }

      if (line.startsWith('<![CDATA[', index)) {
        pushToken(tokens, 'punctuation', '<![CDATA[');
        index += 9;
        const cdataEnd = line.indexOf(']]>', index);
        if (cdataEnd === -1) {
          pushToken(tokens, 'plain', line.slice(index));
          index = line.length;
        } else {
          pushToken(tokens, 'plain', line.slice(index, cdataEnd));
          pushToken(tokens, 'punctuation', ']]>');
          index = cdataEnd + 3;
        }
        continue;
      }

      if (line.startsWith('</', index) || line.startsWith('<?', index) || line.startsWith('<!', index)) {
        pushToken(tokens, 'punctuation', line.slice(index, index + 2));
        index += 2;
        inTag = true;
        tagNameRegex.lastIndex = index;
        const nameMatch = tagNameRegex.exec(line);
        if (nameMatch) {
          pushToken(tokens, 'keyword', nameMatch[0]);
          index = tagNameRegex.lastIndex;
        }
        continue;
      }

      pushToken(tokens, 'punctuation', '<');
      index += 1;
      tagNameRegex.lastIndex = index;
      const openNameMatch = tagNameRegex.exec(line);
      if (openNameMatch) {
        pushToken(tokens, 'keyword', openNameMatch[0]);
        index = tagNameRegex.lastIndex;
        inTag = true;
      }
      continue;
    }

    wsRegex.lastIndex = index;
    const wsMatch = wsRegex.exec(line);
    if (wsMatch) {
      pushToken(tokens, 'plain', wsMatch[0]);
      index = wsRegex.lastIndex;
      continue;
    }

    if (line.startsWith('/>', index) || line.startsWith('?>', index)) {
      pushToken(tokens, 'punctuation', line.slice(index, index + 2));
      index += 2;
      inTag = false;
      continue;
    }

    const ch = line[index];
    if (ch === '>') {
      pushToken(tokens, 'punctuation', '>');
      index += 1;
      inTag = false;
      continue;
    }

    if (ch === '=') {
      pushToken(tokens, 'punctuation', '=');
      index += 1;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const end = scanLiteralQuote(line, index, ch);
      pushToken(tokens, 'string', line.slice(index, end));
      index = end;
      continue;
    }

    attrNameRegex.lastIndex = index;
    const attrMatch = attrNameRegex.exec(line);
    if (attrMatch) {
      pushToken(tokens, 'key', attrMatch[0]);
      index = attrNameRegex.lastIndex;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    index += 1;
  }

  return { tokens, state: { inComment, inTag } };
}

const YAML_KEYWORDS = new Set([
  'true',
  'false',
  'null',
  '~',
  'True',
  'False',
  'TRUE',
  'FALSE',
  'Null',
  'NULL',
  'yes',
  'no',
  'on',
  'off',
]);
const YAML_NUMBER_REGEX = /^-?(?:0x[0-9a-fA-F]+|0o[0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)$/;
const YAML_FLOW_PUNCTUATION = new Set(['[', ']', '{', '}', ',', ':']);

function tokenizeYamlValues(line: string, startIndex: number, tokens: SyntaxToken[]): void {
  const wsRegex = /\s+/y;
  let index = startIndex;

  while (index < line.length) {
    wsRegex.lastIndex = index;
    const wsMatch = wsRegex.exec(line);
    if (wsMatch) {
      pushToken(tokens, 'plain', wsMatch[0]);
      index = wsRegex.lastIndex;
      continue;
    }

    const ch = line[index];
    if (ch === '#' && (index === startIndex || /\s/.test(line[index - 1]))) {
      pushToken(tokens, 'comment', line.slice(index));
      break;
    }

    if (ch === '"' || ch === "'") {
      const end = ch === '"' ? scanQuotedString(line, index, '"') : scanLiteralQuote(line, index, "'");
      pushToken(tokens, 'string', line.slice(index, end));
      index = end;
      continue;
    }

    if (YAML_FLOW_PUNCTUATION.has(ch)) {
      pushToken(tokens, 'punctuation', ch);
      index += 1;
      continue;
    }

    let end = index;
    while (end < line.length) {
      const cur = line[end];
      if (YAML_FLOW_PUNCTUATION.has(cur)) break;
      if (cur === '#' && end > index && /\s/.test(line[end - 1])) break;
      if (/\s/.test(cur)) break;
      end += 1;
    }

    if (end === index) {
      pushToken(tokens, 'plain', ch);
      index += 1;
      continue;
    }

    const scalar = line.slice(index, end);
    if (YAML_NUMBER_REGEX.test(scalar)) {
      pushToken(tokens, 'number', scalar);
    } else if (YAML_KEYWORDS.has(scalar)) {
      pushToken(tokens, 'keyword', scalar);
    } else {
      pushToken(tokens, 'string', scalar);
    }
    index = end;
  }
}

function tokenizeYamlLine(line: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  if (line.length === 0) return tokens;

  let index = 0;
  const leadingWs = /^\s+/.exec(line);
  if (leadingWs) {
    pushToken(tokens, 'plain', leadingWs[0]);
    index = leadingWs[0].length;
  }
  if (index >= line.length) return tokens;

  if (line[index] === '#') {
    pushToken(tokens, 'comment', line.slice(index));
    return tokens;
  }

  if (
    (line.startsWith('---', index) || line.startsWith('...', index)) &&
    (index + 3 === line.length || /\s/.test(line[index + 3]))
  ) {
    pushToken(tokens, 'punctuation', line.slice(index, index + 3));
    tokenizeYamlValues(line, index + 3, tokens);
    return tokens;
  }

  if (line[index] === '-' && (index + 1 === line.length || /\s/.test(line[index + 1]))) {
    pushToken(tokens, 'punctuation', '-');
    index += 1;
    const afterDashWs = /^\s+/.exec(line.slice(index));
    if (afterDashWs) {
      pushToken(tokens, 'plain', afterDashWs[0]);
      index += afterDashWs[0].length;
    }
    if (index >= line.length) return tokens;
  }

  if (line[index] === '"' || line[index] === "'") {
    const qChar = line[index];
    const qEnd =
      qChar === '"' ? scanQuotedString(line, index, '"') : scanLiteralQuote(line, index, "'");
    const afterKey = line.slice(qEnd);
    const colonMatch = /^(\s*)(:)(?=\s|$)/.exec(afterKey);
    if (colonMatch) {
      pushToken(tokens, 'key', line.slice(index, qEnd));
      pushToken(tokens, 'plain', colonMatch[1]);
      pushToken(tokens, 'punctuation', ':');
      tokenizeYamlValues(line, qEnd + colonMatch[0].length, tokens);
      return tokens;
    }
  } else {
    const keyMatch = /^([^:#[\]{},\s][^:#[\]{},]*?)(:)(?=\s|$)/.exec(line.slice(index));
    if (keyMatch) {
      pushToken(tokens, 'key', keyMatch[1]);
      pushToken(tokens, 'punctuation', ':');
      tokenizeYamlValues(line, index + keyMatch[0].length, tokens);
      return tokens;
    }
  }

  tokenizeYamlValues(line, index, tokens);
  return tokens;
}

const TOML_PUNCTUATION = new Set(['{', '}', '[', ']', ',', '.', '=']);
const TOML_NUMBER_DATE_REGEX =
  /(?:\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?)?|\d{2}:\d{2}:\d{2}(?:\.\d+)?|[+-]?(?:0x[0-9a-fA-F_]+|0o[0-7_]+|0b[01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d[\d_]*)?|inf|nan))(?=$|[\s,}\].#])/y;

function tokenizeTomlLine(line: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  if (line.length === 0) return tokens;

  const wsRegex = /\s+/y;
  let index = 0;

  wsRegex.lastIndex = index;
  const leadingWs = wsRegex.exec(line);
  if (leadingWs) {
    pushToken(tokens, 'plain', leadingWs[0]);
    index = wsRegex.lastIndex;
  }
  if (index >= line.length) return tokens;

  if (line[index] === '#') {
    pushToken(tokens, 'comment', line.slice(index));
    return tokens;
  }

  const headerMatch = /^(\[\[?)([^\]\n]+?)(\]\]?)(\s*(?:#.*)?)?$/.exec(line.slice(index));
  if (headerMatch && !headerMatch[2].includes('=')) {
    pushToken(tokens, 'punctuation', headerMatch[1]);
    const inner = headerMatch[2];
    const parts = inner.split('.');
    parts.forEach((part, idx) => {
      if (idx > 0) pushToken(tokens, 'punctuation', '.');
      pushToken(tokens, 'keyword', part);
    });
    pushToken(tokens, 'punctuation', headerMatch[3]);
    index += headerMatch[1].length + inner.length + headerMatch[3].length;
    if (index < line.length) {
      const rest = line.slice(index);
      const commentIdx = rest.indexOf('#');
      if (commentIdx === -1) {
        pushToken(tokens, 'plain', rest);
      } else {
        pushToken(tokens, 'plain', rest.slice(0, commentIdx));
        pushToken(tokens, 'comment', rest.slice(commentIdx));
      }
    }
    return tokens;
  }

  let expectingKey = !line.slice(index).startsWith('[') && line.slice(index).includes('=');

  while (index < line.length) {
    wsRegex.lastIndex = index;
    const wsMatch = wsRegex.exec(line);
    if (wsMatch) {
      pushToken(tokens, 'plain', wsMatch[0]);
      index = wsRegex.lastIndex;
      continue;
    }

    const ch = line[index];
    if (ch === '#') {
      pushToken(tokens, 'comment', line.slice(index));
      break;
    }

    if (ch === '"' || ch === "'") {
      const end = ch === '"' ? scanQuotedString(line, index, '"') : scanLiteralQuote(line, index, "'");
      pushToken(tokens, expectingKey ? 'key' : 'string', line.slice(index, end));
      index = end;
      continue;
    }

    if (ch === '=') {
      pushToken(tokens, 'punctuation', '=');
      index += 1;
      expectingKey = false;
      continue;
    }

    if (TOML_PUNCTUATION.has(ch)) {
      pushToken(tokens, 'punctuation', ch);
      index += 1;
      continue;
    }

    if (expectingKey) {
      const keyMatch = /^[A-Za-z0-9_-]+/.exec(line.slice(index));
      if (keyMatch) {
        pushToken(tokens, 'key', keyMatch[0]);
        index += keyMatch[0].length;
        continue;
      }
    }

    TOML_NUMBER_DATE_REGEX.lastIndex = index;
    const numMatch = TOML_NUMBER_DATE_REGEX.exec(line);
    if (numMatch) {
      pushToken(tokens, 'number', numMatch[0]);
      index = TOML_NUMBER_DATE_REGEX.lastIndex;
      continue;
    }

    const wordMatch = /^[A-Za-z_][A-Za-z0-9_-]*/.exec(line.slice(index));
    if (wordMatch) {
      const word = wordMatch[0];
      pushToken(tokens, word === 'true' || word === 'false' ? 'keyword' : 'plain', word);
      index += word.length;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    index += 1;
  }

  return tokens;
}

const LOG_LEVELS = new Set(['ERROR', 'FATAL', 'WARN', 'WARNING', 'INFO', 'DEBUG', 'TRACE']);
const LOG_PUNCTUATION = new Set(['[', ']', '(', ')', ':', '=', ',']);
const LOG_TIMESTAMP_REGEX =
  /(?:\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?|\d{2}:\d{2}:\d{2}(?:[.,]\d+)?)/y;

function tokenizeLogLine(line: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  const wsRegex = /\s+/y;
  const wordRegex = /[A-Za-z_][A-Za-z0-9_-]*/y;
  const numRegex = /\d+(?:\.\d+)?/y;
  let index = 0;

  while (index < line.length) {
    wsRegex.lastIndex = index;
    const wsMatch = wsRegex.exec(line);
    if (wsMatch) {
      pushToken(tokens, 'plain', wsMatch[0]);
      index = wsRegex.lastIndex;
      continue;
    }

    const ch = line[index];
    if (ch === '"' || ch === "'") {
      const end = scanQuotedString(line, index, ch);
      pushToken(tokens, 'string', line.slice(index, end));
      index = end;
      continue;
    }

    LOG_TIMESTAMP_REGEX.lastIndex = index;
    const tsMatch = LOG_TIMESTAMP_REGEX.exec(line);
    if (tsMatch) {
      pushToken(tokens, 'number', tsMatch[0]);
      index = LOG_TIMESTAMP_REGEX.lastIndex;
      continue;
    }

    wordRegex.lastIndex = index;
    const wordMatch = wordRegex.exec(line);
    if (wordMatch) {
      const word = wordMatch[0];
      pushToken(tokens, LOG_LEVELS.has(word) ? 'keyword' : 'plain', word);
      index = wordRegex.lastIndex;
      continue;
    }

    numRegex.lastIndex = index;
    const numMatch = numRegex.exec(line);
    if (numMatch) {
      pushToken(tokens, 'number', numMatch[0]);
      index = numRegex.lastIndex;
      continue;
    }

    if (LOG_PUNCTUATION.has(ch)) {
      pushToken(tokens, 'punctuation', ch);
      index += 1;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    index += 1;
  }

  return tokens;
}

export function tokenizeCodeLine(line: string, language: CodeLanguage): SyntaxToken[] {
  if (language === 'plain' || line.length === 0) {
    return line.length === 0 ? [] : [{ type: 'plain', text: line }];
  }
  if (language === 'json') {
    return tokenizeJsonLine(line);
  }
  if (language === 'markup') {
    return tokenizeMarkupLineWithState(line, { inComment: false, inTag: false }).tokens;
  }
  if (language === 'yaml') {
    return tokenizeYamlLine(line);
  }
  if (language === 'toml') {
    return tokenizeTomlLine(line);
  }
  if (language === 'log') {
    return tokenizeLogLine(line);
  }
  return tokenizeCodeLineWithState(line, false).tokens;
}

export function tokenizeCodeLines(
  lines: readonly string[],
  language: CodeLanguage
): SyntaxToken[][] {
  if (language === 'plain') {
    return lines.map((line) => (line.length === 0 ? [] : [{ type: 'plain', text: line }]));
  }
  if (language === 'json') {
    return lines.map((line) => tokenizeJsonLine(line));
  }
  if (language === 'markup') {
    let state: MarkupLineState = { inComment: false, inTag: false };
    return lines.map((line) => {
      const result = tokenizeMarkupLineWithState(line, state);
      state = result.state;
      return result.tokens;
    });
  }
  if (language === 'yaml') {
    return lines.map((line) => tokenizeYamlLine(line));
  }
  if (language === 'toml') {
    return lines.map((line) => tokenizeTomlLine(line));
  }
  if (language === 'log') {
    return lines.map((line) => tokenizeLogLine(line));
  }

  let inBlockComment = false;
  return lines.map((line) => {
    const result = tokenizeCodeLineWithState(line, inBlockComment);
    inBlockComment = result.inBlockComment;
    return result.tokens;
  });
}
