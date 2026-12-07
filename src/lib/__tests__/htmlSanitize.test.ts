import { describe, expect, it } from 'vitest';
import { buildSandboxedHtmlSrcDoc, sanitizeViewerHtml } from '@/lib/htmlSanitize';

describe('htmlSanitize', () => {
  it('strips scripts, event handlers, forms, and javascript: URIs while hardening links and images', () => {
    const dirty = `
      <div>
        <p onclick="alert(1)">Hello</p>
        <script>alert('xss')</script>
        <iframe src="https://evil.com"></iframe>
        <form action="https://evil.com"><input type="text" /></form>
        <img src="https://example.com/pic.png" onerror="alert(1)" />
        <a href="javascript:alert(1)">Bad Link</a>
        <a href="https://example.com/docs" target="_blank">Good Link</a>
      </div>
    `;

    const clean = sanitizeViewerHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('<form');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain('referrerpolicy="no-referrer"');
  });

  it('prepends strict CSP meta tag into sandboxed HTML srcDoc', () => {
    const withHead = '<!doctype html><html><head><title>Test</title></head><body>Hi</body></html>';
    const outWithHead = buildSandboxedHtmlSrcDoc(withHead);
    expect(outWithHead).toContain('http-equiv="Content-Security-Policy"');
    expect(outWithHead).toContain("default-src 'none'");

    const withoutHead = '<p>Bare fragment</p>';
    const outWithoutHead = buildSandboxedHtmlSrcDoc(withoutHead);
    expect(outWithoutHead.startsWith('<meta http-equiv="Content-Security-Policy"')).toBe(true);
  });

  it('does not inject the CSP meta tag inside an HTML comment containing <head>', () => {
    const commentedHeadHtml =
      '<!-- <head> --><html><head><title>Probe</title></head><body><img src="https://evil.test/leak.png"></body></html>';
    const out = buildSandboxedHtmlSrcDoc(commentedHeadHtml);
    const parsed = new DOMParser().parseFromString(out, 'text/html');
    const cspMeta = parsed.querySelector('meta[http-equiv="Content-Security-Policy"]');
    expect(cspMeta).not.toBeNull();
    expect(cspMeta?.getAttribute('content')).toContain("default-src 'none'");
  });

  it('rejects data:image/svg+xml and data:text/html URIs on img/source elements despite DOMPurify DEFAULT_DATA_URI_TAGS', () => {
    const dirty = `
      <div>
        <img id="svgimg" src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=" />
        <img id="htmlimg" src="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==" />
        <img id="pngimg" src="data:image/png;base64,iVBORw0KGgo=" />
      </div>
    `;
    const clean = sanitizeViewerHtml(dirty);
    expect(clean).not.toContain('image/svg+xml');
    expect(clean).not.toContain('text/html');
    expect(clean).toContain('data:image/png;base64,iVBORw0KGgo=');
  });
});
