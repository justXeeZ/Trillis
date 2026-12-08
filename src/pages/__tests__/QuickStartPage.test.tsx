import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QuickStartPage } from '@/pages/QuickStartPage';

describe('QuickStartPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('uses ContentPageLayout with sticky TOC, inline mobile TOC, scroll-revealed jumper, and zero nested <header> inside <main>', () => {
    const { container } = render(
      <MemoryRouter>
        <QuickStartPage />
      </MemoryRouter>
    );

    const main = container.querySelector('main');
    expect(main).not.toBeNull();
    expect(main?.querySelector('header')).toBeNull();

    const backLink = screen.getByRole('link', { name: /All Courses/i });
    expect(backLink).toHaveAttribute('href', '/');

    const desktopToc = screen.getByRole('navigation', { name: 'Table of contents' });
    expect(desktopToc.className).toContain('sticky');
    expect(desktopToc.className).toContain('top-20');

    const inlineToc = screen.getByRole('navigation', { name: 'On this page' });
    expect(inlineToc.className).toContain('lg:hidden');

    const breadcrumbBar = container.querySelector(
      'nav[aria-label="Page location"]'
    ) as HTMLElement;
    expect(breadcrumbBar).not.toBeNull();
    expect(breadcrumbBar).toHaveAttribute('aria-hidden', 'true');
    expect(within(breadcrumbBar).getByText('Quick Start')).toBeInTheDocument();

    // All 7 sections render as consistent surface-1 cards across all breakpoints
    const sectionIds = [
      'catalog',
      'tree-checklist',
      'progress-drawers',
      'assessments',
      'editor',
      'backup-export',
      'shortcuts',
    ];
    for (const id of sectionIds) {
      const section = document.getElementById(id) as HTMLElement;
      expect(section).not.toBeNull();
      expect(section.className).toContain('bg-[var(--surface-1)]');
      expect(section.className).toContain('scroll-mt-32');
      expect(section.className).not.toContain('lg:bg-[var(--surface-1)]');
    }
  });

  it('renders 6 theme-aware Light/Dark screenshot pairs and a link to /docs/data-formats without hardcoded slate or bg-white', () => {
    const { container } = render(
      <MemoryRouter>
        <QuickStartPage />
      </MemoryRouter>
    );

    const images = Array.from(container.querySelectorAll('img'));
    expect(images).toHaveLength(12);

    const lightImages = images.filter((img) => img.className.includes('dark:hidden'));
    const darkImages = images.filter((img) => img.className.includes('hidden w-full dark:block'));
    expect(lightImages).toHaveLength(6);
    expect(darkImages).toHaveLength(6);

    for (const img of images) {
      expect(img.getAttribute('src')).toContain('screenshots/quick-start/');
      expect(img.getAttribute('alt')).toBeTruthy();
    }

    const dataFormatsLink = screen.getByRole('link', { name: /Open Data Formats Guide/i });
    expect(dataFormatsLink).toHaveAttribute('href', '/docs/data-formats');

    const sampleCourseLink = screen.getByRole('link', { name: /Try Sample Course/i });
    expect(sampleCourseLink).toHaveAttribute('href', '/course/guide101-quick-start');

    const createCourseLink = screen.getByRole('link', { name: /Create Course/i });
    expect(createCourseLink).toHaveAttribute('href', '/editor/new');

    for (const el of Array.from(container.querySelectorAll('*'))) {
      const cls = el.getAttribute('class') ?? '';
      expect(cls).not.toMatch(/\bslate-|\bdark:bg-\[#|\bbg-white\b/);
    }
  });

  it('supports desktop TOC navigation with accent highlight', () => {
    render(
      <MemoryRouter>
        <QuickStartPage />
      </MemoryRouter>
    );

    const editorSection = document.getElementById('editor') as HTMLElement;
    const scrollIntoViewMock = vi.fn();
    editorSection.scrollIntoView = scrollIntoViewMock;

    const desktopToc = screen.getByRole('navigation', { name: 'Table of contents' });
    const editorLink = within(desktopToc).getByRole('link', {
      name: '5. Creating & Editing Courses',
    });
    fireEvent.click(editorLink);

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(editorLink).toHaveAttribute('aria-current', 'location');
    expect(editorLink).toHaveClass('text-[var(--accent-purple-text)]');
  });
});
