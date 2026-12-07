import DOMPurify from 'dompurify';

export interface HtmlSanitizeOptions {
  allowTables?: boolean;
  allowImages?: boolean;
}

const FORBIDDEN_TAGS = [
  'script',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'textarea',
  'select',
  'button',
  'style',
  'meta',
  'link',
  'base',
  'svg',
  'math',
];

const FORBIDDEN_ATTR = [
  'onerror',
  'onload',
  'onclick',
  'onmouseover',
  'onfocus',
  'onblur',
  'srcdoc',
  'formaction',
];

const SAFE_URI_REGEX =
  /^(?:(?:https?|mailto):|#|data:image\/(?:png|jpeg|jpg|webp|gif);base64,|blob:)/i;

let hooksRegistered = false;

function ensureDomPurifyHooks(): void {
  if (hooksRegistered || typeof DOMPurify.addHook !== 'function') return;
  hooksRegistered = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    const tagName = node.tagName?.toUpperCase();
    if (node.hasAttribute('src')) {
      const rawSrc = (node.getAttribute('src') ?? '').trim();
      if (!rawSrc || !SAFE_URI_REGEX.test(rawSrc)) {
        node.removeAttribute('src');
      }
    }
    if (node.hasAttribute('srcset')) {
      const rawSrcset = node.getAttribute('srcset') ?? '';
      const candidates = rawSrcset
        .split(',')
        .map((part) => part.trim().split(/\s+/)[0] ?? '')
        .filter(Boolean);
      if (
        candidates.length === 0 ||
        candidates.some((candidate) => !SAFE_URI_REGEX.test(candidate))
      ) {
        node.removeAttribute('srcset');
      }
    }
    if (tagName === 'A') {
      node.setAttribute('rel', 'noopener noreferrer');
      if (node.getAttribute('target') === '_blank') {
        node.setAttribute('target', '_blank');
      }
    } else if (tagName === 'IMG') {
      node.setAttribute('referrerpolicy', 'no-referrer');
    }
  });
}

/**
 * Sanitizes untrusted HTML fragments from Markdown, EPUB, DOCX, or Notebook outputs.
 */
export function sanitizeViewerHtml(
  dirtyHtml: string,
  options: HtmlSanitizeOptions = {}
): string {
  ensureDomPurifyHooks();
  const { allowTables = true, allowImages = true } = options;

  const forbidTags = [...FORBIDDEN_TAGS];
  if (!allowImages) {
    forbidTags.push('img', 'picture', 'source');
  }
  if (!allowTables) {
    forbidTags.push('table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td');
  }

  return DOMPurify.sanitize(dirtyHtml, {
    FORBID_TAGS: forbidTags,
    FORBID_ATTR: FORBIDDEN_ATTR,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    ALLOWED_URI_REGEXP: SAFE_URI_REGEX,
  });
}

const SANDBOX_CSP_META =
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:;">';

/**
 * Prepends a strict CSP meta tag inside an HTML document intended exclusively
 * for `<iframe sandbox="" srcDoc={...} referrerPolicy="no-referrer" />`.
 */
export function buildSandboxedHtmlSrcDoc(rawHtml: string): string {
  const tokenRegex = /<!--[\s\S]*?-->|<head(?:\s[^>]*)?>/gi;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(rawHtml)) !== null) {
    if (match[0].startsWith('<!--')) continue;
    const insertAt = match.index + match[0].length;
    return `${rawHtml.slice(0, insertAt)}${SANDBOX_CSP_META}${rawHtml.slice(insertAt)}`;
  }
  return `${SANDBOX_CSP_META}${rawHtml}`;
}
