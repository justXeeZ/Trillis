import { describe, expect, it } from 'vitest';
import { renderMarkdownToHtml } from '@/components/viewer/markdown/markdownRenderer';

describe('markdownRenderer', () => {
  it('renders GFM tables, task lists, strikethrough, and headings with ids', () => {
    const md = [
      '# Study Guide',
      '',
      '| Algo | Time |',
      '| :--- | :---: |',
      '| Merge Sort | $O(n \\log n)$ |',
      '',
      '- [x] Completed task',
      '- [ ] Pending task',
      '',
      '~~deprecated~~',
    ].join('\n');

    const html = renderMarkdownToHtml(md);
    expect(html).toContain('<h1 id="study-guide">Study Guide</h1>');
    expect(html).toContain('<table>');
    expect(html).toContain('<th>Algo</th>');
    expect(html).toContain('<td>Merge Sort</td>');
    expect(html).toContain('class="katex"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('disabled checked');
    expect(html).toContain('<del>deprecated</del>');
  });

  it('protects inline and display math from marked emphasis mangling and renders KaTeX', () => {
    const md = [
      'Inline subscript $x_{i_1} * y_{j_2}$ stays intact.',
      '',
      '$$T(n) = 2T(n/2) + \\Theta(n)$$',
      '',
      'And bracketed \\[a_1 + b_2\\] and inline \\(c_1 + d_2\\).',
    ].join('\n');

    const html = renderMarkdownToHtml(md);
    expect(html).not.toContain('<em>i_1</em>');
    expect(html).not.toContain('TRILLISMATH');
    expect(html).toContain('class="katex"');
    expect(html).toContain('class="katex-display"');
  });

  it('does not treat dollar signs inside fenced or inline code blocks as math', () => {
    const md = [
      'Use `$HOME` or `$$not_math$$` in shell.',
      '',
      '```python',
      'price = "$100" # $x_1$',
      '```',
    ].join('\n');

    const html = renderMarkdownToHtml(md);
    expect(html).not.toContain('class="katex"');
    expect(html).toContain('$HOME');
    expect(html).toContain('$$not_math$$');
    expect(html).toContain('class="language-python"');
    expect(html).toContain('text-[var(--syntax-string)]');
  });

  it('strips scripts, event handlers, and javascript: URIs via DOMPurify', () => {
    const md = [
      '# Probe',
      '',
      '<script>window.__xss = true;</script>',
      '',
      '<img src="https://example.com/a.png" onerror="alert(1)" />',
      '',
      '[Click me](javascript:alert(1))',
      '',
      '[Safe](https://example.com)',
    ].join('\n');

    const html = renderMarkdownToHtml(md);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('__xss');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('referrerpolicy="no-referrer"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('href="https://example.com"');
  });

  it('prevents placeholder collision when markdown contains TRILLISMATH-like strings', () => {
    const md = 'Literal text TRILLISMATH123X0Z and $a + b$.';
    const html = renderMarkdownToHtml(md);
    expect(html).toContain('TRILLISMATH123X0Z');
    expect(html).toContain('class="katex"');
  });

  it('strips raw <svg onload=...> and blocks KaTeX \\href{javascript:...} and placeholder injection probes', () => {
    const md = [
      '<svg onload="alert(1)"><script>alert(2)</script><circle cx="5" cy="5" r="5"/></svg>',
      '',
      'TRILLIS_MATH_0 TRILLISMATH0Z $x + y$',
      '',
      'Inline math href probe: $\\href{javascript:alert(1)}{x}$',
      '',
      'Entity-obfuscated link: [click](&#106;avascript:alert(1))',
    ].join('\n');

    const html = renderMarkdownToHtml(md);
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('onload');
    expect(html).not.toContain('<script');
    expect(html).not.toMatch(/href\s*=/i);
    expect(html).toContain('TRILLIS_MATH_0');
    expect(html).toContain('TRILLISMATH0Z');
    expect(html).toContain('class="katex"');
  });
});
