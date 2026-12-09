export class WorkbookParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkbookParseError';
  }
}

export function parseXmlDocument(xmlText: string): Document {
  if (typeof DOMParser === 'undefined') {
    throw new WorkbookParseError('XML parser is unavailable in this environment.');
  }
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const parserErrors = doc.getElementsByTagName('parsererror');
  if (parserErrors.length > 0) {
    throw new WorkbookParseError(
      'Workbook contains malformed XML and could not be parsed.'
    );
  }
  return doc;
}

export function matchesLocalName(node: Element, localName: string): boolean {
  if (node.localName === localName) return true;
  if (node.nodeName === localName) return true;
  return node.nodeName.endsWith(`:${localName}`);
}

export function childrenByLocalName(parent: Element, localName: string): Element[] {
  const result: Element[] = [];
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (matchesLocalName(child, localName)) {
      result.push(child);
    }
  }
  return result;
}

export function firstChildByLocalName(parent: Element, localName: string): Element | null {
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (matchesLocalName(child, localName)) {
      return child;
    }
  }
  return null;
}

export function descendantsByLocalName(root: Document | Element, localName: string): Element[] {
  const all = root.getElementsByTagName('*');
  const result: Element[] = [];
  for (let i = 0; i < all.length; i += 1) {
    const el = all[i];
    if (matchesLocalName(el, localName)) {
      result.push(el);
    }
  }
  return result;
}

export function getAttr(
  el: Element,
  localName: string,
  ...qualifiedNames: string[]
): string | null {
  for (const qName of qualifiedNames) {
    const direct = el.getAttribute(qName);
    if (direct !== null) return direct;
  }
  const byLocal = el.getAttribute(localName);
  if (byLocal !== null) return byLocal;
  for (let i = 0; i < el.attributes.length; i += 1) {
    const attr = el.attributes[i];
    if (attr.localName === localName || attr.name.endsWith(`:${localName}`)) {
      return attr.value;
    }
  }
  return null;
}

export function parsePositiveIntAttr(raw: string | null, fallback = 1): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}
