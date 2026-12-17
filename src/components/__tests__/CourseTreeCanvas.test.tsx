import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { COURSES } from '@/data/courses';
import { layoutCourseTree } from '@/lib/layoutTree';
import { CourseTreeCanvas } from '@/components/CourseTreeCanvas';

describe('CourseTreeCanvas', () => {
  const demoCourse = COURSES[1]; // DEMO201: Ch1 & Ch2 multi-lesson, Ch3 & Ch4 leaf chapters
  const layout = layoutCourseTree(demoCourse);

  it('animates zoom in up to 250%, zoom out, reset, and uses GPU transform scaling on fixed intrinsic dimensions', () => {
    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{}}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;
    expect(zoomWrapper).toHaveClass(
      'transition-transform',
      'duration-150',
      'ease-out'
    );
    expect(zoomWrapper.style.width).toBe(`${layout.width}px`);
    expect(zoomWrapper.style.height).toBe(`${layout.height}px`);
    expect(zoomWrapper.style.transformOrigin).toBe('0 0');
    expect(zoomWrapper.style.transform).toContain('scale(1)');

    const zoomInBtn = screen.getByRole('button', { name: 'Zoom in' });
    const zoomOutBtn = screen.getByRole('button', { name: 'Zoom out' });
    const resetBtn = screen.getByRole('button', { name: 'Reset zoom' });
    const fitBtn = screen.getByRole('button', { name: 'Fit tree to screen' });

    for (const btn of [zoomInBtn, zoomOutBtn, fitBtn]) {
      expect(btn).toHaveClass(
        'bg-[var(--surface-1)]',
        'border-[var(--border-strong)]',
        'max-sm:after:h-[44px]',
        'max-sm:after:w-[44px]'
      );
      expect(btn.className).not.toMatch(/(?:^|\s|dark:)(?:bg-white|border-slate-|text-slate-|bg-slate-|#121926|#1b2436)/);
    }

    // Roomy canvas button proportions (w-7 icon buttons, gap-1 max-sm:gap-2)
    expect(zoomOutBtn).toHaveClass('w-7');
    expect(zoomInBtn).toHaveClass('w-7');
    expect(fitBtn.querySelector('svg')).not.toBeNull();
    expect(zoomOutBtn.parentElement).toHaveClass('gap-1', 'max-sm:gap-2');

    // At initial 100%, Reset zoom is active with Option A purple fill and Fit is inactive
    expect(resetBtn).toHaveAttribute('aria-pressed', 'true');
    expect(resetBtn).toHaveClass(
      'bg-[var(--accent-purple-soft-bg)]',
      'border-[var(--accent-purple-border)]',
      'text-[var(--accent-purple-text)]',
      'max-sm:after:h-[44px]',
      'max-sm:after:w-[44px]'
    );
    expect(fitBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(zoomInBtn);
    expect(resetBtn).toHaveTextContent('110%');
    expect(resetBtn).toHaveAttribute('aria-pressed', 'false');
    expect(zoomWrapper.style.transform).toContain('scale(1.1)');
    const scrollContainer = container.querySelector('[data-testid="tree-scroll-container"]') as HTMLElement;
    expect(scrollContainer).toHaveClass('roadmap-canvas-frame');
    expect(scrollContainer.style.getPropertyValue('--canvas-grid-size')).toBe('');

    // Zoom all the way up to 250%
    for (let i = 0; i < 20; i++) {
      fireEvent.click(zoomInBtn);
    }
    expect(resetBtn).toHaveTextContent('250%');
    expect(zoomWrapper.style.transform).toContain('scale(2.5)');

    fireEvent.click(resetBtn);
    expect(resetBtn).toHaveTextContent('100%');
    expect(resetBtn).toHaveAttribute('aria-pressed', 'true');
    expect(zoomWrapper.style.transform).toContain('scale(1)');

    fireEvent.click(zoomOutBtn);
    expect(resetBtn).toHaveTextContent('90%');
    expect(zoomWrapper.style.transform).toContain('scale(0.9)');
  });

  it('supports free 2D click-and-drag panning (both sideways and up/down), resets pan on Reset zoom, and suppresses accidental node click after drag', () => {
    const onSelectChapter = vi.fn();
    const ch1 = demoCourse.chapters[0];

    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{}}
        onSelectLesson={vi.fn()}
        onSelectChapter={onSelectChapter}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const scrollEl = container.querySelector('[data-testid="tree-scroll-container"]') as HTMLElement;
    const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;
    expect(scrollEl).toHaveClass('cursor-grab', 'touch-none', 'roadmap-canvas-frame');
    expect(zoomWrapper.style.transform).toBe('translate3d(0px, 0px, 0) scale(1)');

    fireEvent.mouseDown(scrollEl, { button: 0, clientX: 200, clientY: 200 });
    expect(scrollEl).toHaveClass('cursor-grabbing');

    fireEvent.mouseMove(scrollEl, { clientX: 160, clientY: 150 });
    expect(zoomWrapper.style.transform).toBe('translate3d(-40px, -50px, 0) scale(1)');
    expect(scrollEl.style.getPropertyValue('--canvas-pan-x')).toBe('');
    expect(scrollEl.style.getPropertyValue('--canvas-pan-y')).toBe('');

    fireEvent.mouseUp(scrollEl);
    expect(scrollEl).toHaveClass('cursor-grab');

    // Clicking a node immediately after a drag (>5px) is suppressed once
    const ch1Group = container.querySelector(`g[data-node-id="${ch1.id}"]`) as SVGGElement;
    fireEvent.click(ch1Group);
    expect(onSelectChapter).not.toHaveBeenCalled();

    // Next normal click works as expected
    fireEvent.click(ch1Group);
    expect(onSelectChapter).toHaveBeenCalledWith(ch1);

    // Touch swipe gestures also pan freely in 2D
    fireEvent.touchStart(scrollEl, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchMove(scrollEl, { touches: [{ clientX: 130, clientY: 145 }] });
    expect(zoomWrapper.style.transform).toBe('translate3d(-10px, -5px, 0) scale(1)');
    fireEvent.touchEnd(scrollEl);

    // Reset zoom button resets pan to (0, 0)
    fireEvent.click(screen.getByRole('button', { name: 'Reset zoom' }));
    expect(zoomWrapper.style.transform).toBe('translate3d(0px, 0px, 0) scale(1)');

    // Panning is clamped to container + tree boundaries (cannot pan endlessly off-screen)
    Object.defineProperty(scrollEl, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(scrollEl, 'clientHeight', { configurable: true, value: 500 });

    fireEvent.mouseDown(scrollEl, { button: 0, clientX: 0, clientY: 0 });
    fireEvent.mouseMove(scrollEl, { clientX: -5000, clientY: -5000 });
    const expectedMinX = -(layout.width - 400) - 64;
    const expectedMinY = -(layout.height - 500) - 64;
    expect(zoomWrapper.style.transform).toBe(
      `translate3d(${expectedMinX}px, ${expectedMinY}px, 0) scale(1)`
    );

    fireEvent.mouseMove(scrollEl, { clientX: 5000, clientY: 5000 });
    expect(zoomWrapper.style.transform).toBe('translate3d(64px, 64px, 0) scale(1)');
    fireEvent.mouseUp(scrollEl);
  });

  it('omits framed dot-grid class when framed is false', () => {
    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{}}
        framed={false}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const scrollEl = container.querySelector('[data-testid="tree-scroll-container"]') as HTMLElement;
    expect(scrollEl).not.toHaveClass('roadmap-canvas-frame');
  });

  it('dims multi-lesson chapters when statusFilter matches none of their lessons', () => {
    const ch1 = demoCourse.chapters[0];
    const ch2 = demoCourse.chapters[1];

    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{
          [ch1.lessons[0].id]: 'done',
        }}
        statusFilter="done"
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const ch1Group = container.querySelector(`g[data-node-id="${ch1.id}"]`) as SVGGElement;
    const ch2Group = container.querySelector(`g[data-node-id="${ch2.id}"]`) as SVGGElement;

    expect(ch1Group.style.opacity).toBe('1');
    expect(ch2Group.style.opacity).toBe('0.3');
  });

  it('hides status badge completely on todo leaf chapters and renders circular badges when non-todo', () => {
    const leafCh3 = demoCourse.chapters[2];
    const leafCh4 = demoCourse.chapters[3];

    const { container, rerender } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{}}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const ch3Group = container.querySelector(`g[data-node-id="${leafCh3.id}"]`) as SVGGElement;
    expect(ch3Group.querySelector('[data-status-badge]')).toBeNull();
    expect(ch3Group.textContent).not.toContain('○');

    rerender(
      <CourseTreeCanvas
        layout={layout}
        statuses={{
          [leafCh3.id]: 'done',
          [leafCh4.id]: 'learning',
        }}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const doneBadge = ch3Group.querySelector('[data-status-badge="done"]');
    expect(doneBadge).not.toBeNull();
    expect(doneBadge?.querySelector('circle')).toHaveAttribute('fill', '#15803d');

    const ch4Group = container.querySelector(`g[data-node-id="${leafCh4.id}"]`) as SVGGElement;
    const learningBadge = ch4Group.querySelector('[data-status-badge="learning"]');
    expect(learningBadge).not.toBeNull();
    expect(learningBadge?.querySelector('circle')).toHaveAttribute('fill', '#7c3aed');
  });

  it('renders all-skipped multi-lesson chapter 0/0 pill in slate #64748b instead of green #16a34a', () => {
    const ch1 = demoCourse.chapters[0];
    const ch2 = demoCourse.chapters[1];
    const allSkippedStatuses = Object.fromEntries(ch1.lessons.map((l) => [l.id, 'skipped' as const]));

    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{
          ...allSkippedStatuses,
          [ch2.lessons[0].id]: 'done',
          ...Object.fromEntries(
            (ch2.lessons[0].supplements ?? []).map((cn) => [cn.id, 'skipped' as const])
          ),
          ...Object.fromEntries(ch2.lessons.slice(1).map((l) => [l.id, 'skipped' as const])),
        }}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const ch1Group = container.querySelector(`g[data-node-id="${ch1.id}"]`) as SVGGElement;
    expect(ch1Group.textContent).toContain('0/0');
    const ch1Pills = ch1Group.querySelectorAll('rect[rx="10"]');
    expect(ch1Pills[0]).toHaveAttribute('fill', '#64748b');

    const ch2Group = container.querySelector(`g[data-node-id="${ch2.id}"]`) as SVGGElement;
    expect(ch2Group.textContent).toContain('1/1');
    const ch2Pills = ch2Group.querySelectorAll('rect[rx="10"]');
    expect(ch2Pills[0]).toHaveAttribute('fill', '#15803d');
  });

  it('handles Shift+Click and context menu on leaf chapters & lessons, and ignores context menu on multi-lesson chapters', () => {
    const onQuickToggleDone = vi.fn();
    const onContextMenuLesson = vi.fn();
    const ch1 = demoCourse.chapters[0];
    const lesson1 = ch1.lessons[0];
    const leafCh3 = demoCourse.chapters[2];

    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{}}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={onQuickToggleDone}
        onContextMenuLesson={onContextMenuLesson}
      />
    );

    const lessonGroup = container.querySelector(`g[data-node-id="${lesson1.id}"]`) as SVGGElement;
    fireEvent.click(lessonGroup, { shiftKey: true });
    expect(onQuickToggleDone).toHaveBeenCalledWith(lesson1.id);

    const ch3Group = container.querySelector(`g[data-node-id="${leafCh3.id}"]`) as SVGGElement;
    fireEvent.click(ch3Group, { shiftKey: true });
    expect(onQuickToggleDone).toHaveBeenCalledWith(leafCh3.id);

    fireEvent.contextMenu(ch3Group);
    expect(onContextMenuLesson).toHaveBeenCalledTimes(1);
    expect(onContextMenuLesson.mock.calls[0][0]).toBe(leafCh3.id);

    const ch1Group = container.querySelector(`g[data-node-id="${ch1.id}"]`) as SVGGElement;
    fireEvent.contextMenu(ch1Group);
    expect(onContextMenuLesson).toHaveBeenCalledTimes(1);
  });

  it('updates zoom on two-finger pinch anchored at the pinch midpoint and disables transition while pinching', () => {
    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{}}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const canvasContainer = container.querySelector('.touch-none') as HTMLDivElement;
    const zoomWrapper = canvasContainer.firstElementChild as HTMLDivElement;
    Object.defineProperty(canvasContainer, 'clientWidth', { configurable: true, value: 800 });
    Object.defineProperty(canvasContainer, 'clientHeight', { configurable: true, value: 600 });
    expect(zoomWrapper.className).toContain('transition-transform');

    // Pinch centered at (200, 150) — off-spine — scaling from 100px to 150px (1.5x)
    fireEvent.touchStart(canvasContainer, {
      touches: [
        { identifier: 1, clientX: 150, clientY: 150 },
        { identifier: 2, clientX: 250, clientY: 150 },
      ],
    });
    expect(zoomWrapper.className).not.toContain('transition-transform');

    fireEvent.touchMove(canvasContainer, {
      touches: [
        { identifier: 1, clientX: 125, clientY: 150 },
        { identifier: 2, clientX: 275, clientY: 150 },
      ],
    });
    expect(screen.getByText('150%')).toBeInTheDocument();
    // Point (200, 150) at pan=(0,0), zoom=1 -> at zoom=1.5 pan becomes (-100, -75) so content(200,150) stays at screen(200,150)
    expect(zoomWrapper.style.transform).toBe('translate3d(-100px, -75px, 0) scale(1.5)');

    // Lifting one finger transitions smoothly to 1-finger panning without losing position
    fireEvent.touchEnd(canvasContainer, {
      touches: [{ identifier: 1, clientX: 125, clientY: 150 }],
    });
    fireEvent.touchMove(canvasContainer, {
      touches: [{ identifier: 1, clientX: 145, clientY: 160 }],
    });
    expect(zoomWrapper.style.transform).toBe('translate3d(-80px, -65px, 0) scale(1.5)');

    fireEvent.touchEnd(canvasContainer, { touches: [] });
    expect(zoomWrapper.className).toContain('transition-transform');
  });

  it('centers geometrically on Fit and centers on spine at 100% on Reset zoom', () => {
    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{}}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onQuickToggleDone={vi.fn()}
        onContextMenuLesson={vi.fn()}
      />
    );

    const scrollEl = container.querySelector('.touch-none') as HTMLDivElement;
    const zoomWrapper = scrollEl.firstElementChild as HTMLDivElement;
    Object.defineProperty(scrollEl, 'clientWidth', { configurable: true, value: 360 });

    fireEvent.click(screen.getByRole('button', { name: 'Fit tree to screen' }));
    const expectedFit = Math.max(0.25, Math.min(1, Number(((360 - 16) / layout.width).toFixed(2))));
    const expectedGeoPanX = Math.round((360 - layout.width * expectedFit) / 2);
    expect(zoomWrapper.style.transform).toBe(
      `translate3d(${expectedGeoPanX}px, 0px, 0) scale(${expectedFit})`
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reset zoom' }));
    const expectedBase = Math.min(1, Number((Math.max(Math.min(layout.width, 640), 360) / layout.width).toFixed(4)));
    const expectedScale = Math.round(expectedBase * 1000) / 1000;
    const expectedSpinePanX = Math.round(360 / 2 - layout.spineCenterX * expectedBase);
    expect(zoomWrapper.style.transform).toBe(
      `translate3d(${expectedSpinePanX}px, 0px, 0) scale(${expectedScale})`
    );
  });

  it('renders supplements with Teal fill, --svg-node-stroke outline, dashed stroke for informational supplements, and Shift+Click only on trackable leaves', () => {
    const onQuickToggleDone = vi.fn();
    const onSelectSupplement = vi.fn();
    const { container } = render(
      <CourseTreeCanvas
        layout={layout}
        statuses={{}}
        onSelectLesson={vi.fn()}
        onSelectChapter={vi.fn()}
        onSelectSupplement={onSelectSupplement}
        onQuickToggleDone={onQuickToggleDone}
        onContextMenuLesson={vi.fn()}
      />
    );

    const trackableLeaf = container.querySelector(
      'g[data-node-id="demo201-s1-s1-office-hours-prep"]'
    ) as SVGGElement;
    expect(trackableLeaf).toHaveAttribute('data-node-kind', 'supplement');
    expect(trackableLeaf.querySelector('rect.node-rect')).toHaveAttribute(
      'fill',
      'var(--svg-supplement-fill)'
    );
    expect(trackableLeaf.querySelector('rect.node-rect')).toHaveAttribute(
      'stroke',
      'var(--svg-node-stroke)'
    );
    fireEvent.click(trackableLeaf, { shiftKey: true });
    expect(onQuickToggleDone).toHaveBeenCalledWith('demo201-s1-s1-office-hours-prep');

    const infoNode = container.querySelector(
      'g[data-node-id="demo201-ch1-s1-syllabus-reference-card"]'
    ) as SVGGElement;
    expect(infoNode).toHaveAttribute('data-status', 'info');
    expect(infoNode.querySelector('rect.node-rect')).toHaveAttribute('stroke-dasharray', '6 3');
    fireEvent.click(infoNode, { shiftKey: true });
    expect(onQuickToggleDone).toHaveBeenCalledTimes(1);
    expect(onSelectSupplement).toHaveBeenCalledWith('demo201-ch1-s1-syllabus-reference-card');
  });

  describe('default 100% spine-centered viewport behavior & unbalanced trees', () => {
    const origInnerWidth = window.innerWidth;

    afterEach(() => {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: origInnerWidth,
      });
      vi.restoreAllMocks();
    });

    it('starts at 100% zoom centered on the spine on mobile (< 640px, clientWidth = 360) and supports Fit', () => {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: 375,
      });
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(360);

      const { container } = render(
        <CourseTreeCanvas
          layout={layout}
          statuses={{}}
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
        />
      );

      const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;
      const expectedBase = Math.min(1, Number((Math.max(Math.min(layout.width, 640), 360) / layout.width).toFixed(4)));
      const expectedScale = Math.round(expectedBase * 1000) / 1000;
      const expectedSpinePanX = Math.round(360 / 2 - layout.spineCenterX * expectedBase);

      expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveTextContent('100%');
      expect(zoomWrapper.style.width).toBe(`${layout.width}px`);
      expect(zoomWrapper.style.transform).toBe(
        `translate3d(${expectedSpinePanX}px, 0px, 0) scale(${expectedScale})`
      );

      fireEvent.click(screen.getByRole('button', { name: 'Fit tree to screen' }));
      const expectedFit = Math.max(0.25, Math.min(1, Number(((360 - 16) / layout.width).toFixed(2))));
      const expectedPct = `${Math.round((expectedFit / expectedBase) * 100)}%`;
      const expectedGeoPanX = Math.round((360 - layout.width * expectedFit) / 2);
      expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveTextContent(expectedPct);
      expect(zoomWrapper.style.transform).toBe(
        `translate3d(${expectedGeoPanX}px, 0px, 0) scale(${expectedFit})`
      );
    });

    it('starts at 100% zoom centered on the spine on tablet (768px) and desktop (1280px)', () => {
      for (const [winW, cw] of [
        [768, 700],
        [1280, 960],
      ] as const) {
        Object.defineProperty(window, 'innerWidth', {
          configurable: true,
          writable: true,
          value: winW,
        });
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(cw);

        const { container, unmount } = render(
          <CourseTreeCanvas
            layout={layout}
            statuses={{}}
            onSelectLesson={vi.fn()}
            onSelectChapter={vi.fn()}
            onQuickToggleDone={vi.fn()}
            onContextMenuLesson={vi.fn()}
          />
        );

        const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;
        const expectedBase = Math.min(1, Number((Math.max(Math.min(layout.width, 640), cw) / layout.width).toFixed(4)));
        const expectedScale = Math.round(expectedBase * 1000) / 1000;
        expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveTextContent('100%');
        expect(zoomWrapper.style.transform).toContain(`scale(${expectedScale})`);
        unmount();
      }
    });

    it('centers an unbalanced right-heavy tree on its spine across mount, random zooms, random pans, Fit, and 100% reset', () => {
      const unbalancedCourse = {
        ...demoCourse,
        chapters: demoCourse.chapters.map((ch) => ({
          ...ch,
          lessons: ch.lessons.map((l) => ({ ...l, side: 'right' as const })),
        })),
      };
      const unbalancedLayout = layoutCourseTree(unbalancedCourse);
      expect(unbalancedLayout.spineCenterX).toBeLessThan(unbalancedLayout.width / 2);

      const cw = 900;
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(cw);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);

      const { container } = render(
        <CourseTreeCanvas
          layout={unbalancedLayout}
          statuses={{}}
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
        />
      );

      const scrollEl = container.querySelector('[data-testid="tree-scroll-container"]') as HTMLElement;
      const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;
      const expectedBase = Math.min(1, Number((Math.max(Math.min(unbalancedLayout.width, 640), cw) / unbalancedLayout.width).toFixed(4)));
      const expectedScale = Math.round(expectedBase * 1000) / 1000;
      const expectedSpinePanX = Math.round(cw / 2 - unbalancedLayout.spineCenterX * expectedBase);
      expect(expectedSpinePanX).not.toBe(0);
      expect(zoomWrapper.style.transform).toBe(
        `translate3d(${expectedSpinePanX}px, 0px, 0) scale(${expectedScale})`
      );

      // Zoom in and out, then pan to an arbitrary offset
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
      expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveTextContent('120%');

      fireEvent.mouseDown(scrollEl, { button: 0, clientX: 250, clientY: 250 });
      fireEvent.mouseMove(scrollEl, { clientX: 180, clientY: 160 });
      fireEvent.mouseUp(scrollEl);
      expect(zoomWrapper.style.transform).not.toBe(
        `translate3d(${expectedSpinePanX}px, 0px, 0) scale(${expectedScale})`
      );

      // Fit centers geometrically, then 100% Reset snaps back to spine-centered
      fireEvent.click(screen.getByRole('button', { name: 'Fit tree to screen' }));
      const resetBtn = screen.getByRole('button', { name: 'Reset zoom' });
      fireEvent.click(resetBtn);
      expect(resetBtn).toHaveTextContent('100%');
      expect(zoomWrapper.style.transform).toBe(
        `translate3d(${expectedSpinePanX}px, 0px, 0) scale(${expectedScale})`
      );
    });
  });

  describe('M2 dimming & unified container progress badge', () => {
    it('keeps multi-lesson chapters un-dimmed when a child chapter/lesson supplement matches statusFilter, dims non-trackable & unmatched spine parents, and uses unified container badge on spine parents', () => {
      const ch1 = demoCourse.chapters[0];
      const ch2 = demoCourse.chapters[1];
      const ch2L1Sup = ch2.lessons[0].supplements![0];
      const ch1RefCard = ch1.supplements![0]; // trackable: false
      const spineParent = demoCourse.supplements![0]; // demo201-s1-midterm-checkpoint
      const spineChild = spineParent.children![0];

      // 1. All-skipped spine parent renders 0/0 pill in slate #64748b; default uncompleted renders #0f172b
      const { container, rerender } = render(
        <CourseTreeCanvas
          layout={layout}
          statuses={{}}
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onSelectSupplement={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
        />
      );

      const spineGroup = container.querySelector(`g[data-node-id="${spineParent.id}"]`) as SVGGElement;
      expect(spineGroup.textContent).toContain('0/1');
      expect(spineGroup.querySelector('rect[rx="10"]')).toHaveAttribute('fill', '#0f172b');

      rerender(
        <CourseTreeCanvas
          layout={layout}
          statuses={{
            [spineChild.id]: 'skipped',
            [ch2L1Sup.id]: 'done',
          }}
          statusFilter="done"
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onSelectSupplement={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
        />
      );

      // All-skipped spine parent pill turns slate #64748b with 0/0 and dims under Done filter
      expect(spineGroup.textContent).toContain('0/0');
      expect(spineGroup.querySelector('rect[rx="10"]')).toHaveAttribute('fill', '#64748b');
      expect(spineGroup.style.opacity).toBe('0.3');

      // Non-trackable supplement dims under Done filter
      const nonTrackableGroup = container.querySelector(
        `g[data-node-id="${ch1RefCard.id}"]`
      ) as SVGGElement;
      expect(nonTrackableGroup.style.opacity).toBe('0.3');

      // Multi-lesson Ch2 stays un-dimmed because ch2L1Sup matches 'done'
      const ch2Group = container.querySelector(`g[data-node-id="${ch2.id}"]`) as SVGGElement;
      expect(ch2Group.style.opacity).toBe('1');
    });
  });

  describe('M4 pan/hover memoization & unmount timer cleanup', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it('updates zoomWrapper.style.transform live during mouseMove and commits pan on mouseUp without recreating SVG nodes', () => {
      const ch1 = demoCourse.chapters[0];
      const l1 = ch1.lessons[0];

      const { container } = render(
        <CourseTreeCanvas
          layout={layout}
          statuses={{}}
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onSelectSupplement={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
        />
      );

      const scrollEl = container.querySelector('[data-testid="tree-scroll-container"]') as HTMLElement;
      const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;
      const svgBefore = container.querySelector('svg[role="img"]');
      const edgesBefore = svgBefore?.querySelector('g');
      const ch1Before = container.querySelector(`g[data-node-id="${ch1.id}"]`);
      const l1Before = container.querySelector(`g[data-node-id="${l1.id}"]`);

      fireEvent.mouseDown(scrollEl, { button: 0, clientX: 200, clientY: 200 });
      fireEvent.mouseMove(scrollEl, { clientX: 160, clientY: 150 });
      expect(zoomWrapper.style.transform).toBe('translate3d(-40px, -50px, 0) scale(1)');

      // During drag: exact SVG and node DOM identity preserved
      expect(container.querySelector('svg[role="img"]')).toBe(svgBefore);
      expect(svgBefore?.querySelector('g')).toBe(edgesBefore);
      expect(container.querySelector(`g[data-node-id="${ch1.id}"]`)).toBe(ch1Before);
      expect(container.querySelector(`g[data-node-id="${l1.id}"]`)).toBe(l1Before);

      // On mouseUp: setPan commits final dragged position and still preserves SVG node identity
      fireEvent.mouseUp(scrollEl);
      expect(zoomWrapper.style.transform).toBe('translate3d(-40px, -50px, 0) scale(1)');
      expect(container.querySelector('svg[role="img"]')).toBe(svgBefore);
      expect(container.querySelector(`g[data-node-id="${ch1.id}"]`)).toBe(ch1Before);
      expect(container.querySelector(`g[data-node-id="${l1.id}"]`)).toBe(l1Before);
    });

    it('preserves dragged pan offset when transitioning from 1-finger drag to 2-finger pinch', () => {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: 1280,
      });
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(960);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);

      const { container } = render(
        <CourseTreeCanvas
          layout={layout}
          statuses={{}}
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onSelectSupplement={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
        />
      );

      const scrollEl = container.querySelector('[data-testid="tree-scroll-container"]') as HTMLElement;
      const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;
      const initialMatch = zoomWrapper.style.transform.match(/translate3d\((-?\d+(?:\.\d+)?)px,\s*0px,\s*0\)\s*scale\(([\d.]+)\)/);
      const initialPanX = initialMatch ? Number(initialMatch[1]) : 0;
      const initialScale = initialMatch ? Number(initialMatch[2]) : 1;

      // 1-finger drag (-30px, -20px)
      fireEvent.touchStart(scrollEl, { touches: [{ clientX: 100, clientY: 100 }] });
      fireEvent.touchMove(scrollEl, { touches: [{ clientX: 70, clientY: 80 }] });
      expect(zoomWrapper.style.transform).toBe(
        `translate3d(${initialPanX - 30}px, -20px, 0) scale(${initialScale})`
      );

      // 2-finger pinch takeover commits pan (-30, -20) before scaling around midpoint (150, 100)
      fireEvent.touchStart(scrollEl, {
        touches: [
          { clientX: 100, clientY: 100 },
          { clientX: 200, clientY: 100 },
        ],
      });
      fireEvent.touchMove(scrollEl, {
        touches: [
          { clientX: 75, clientY: 100 },
          { clientX: 225, clientY: 100 },
        ],
      });
      fireEvent.touchEnd(scrollEl, { touches: [] });

      expect(screen.getByRole('button', { name: 'Reset zoom' })).toHaveTextContent('150%');
      // Pinch midpoint is at y=100; pan.y scales from -20 around y=100 -> 100 - 1.5*(100 - (-20)) = -80px
      expect(zoomWrapper.style.transform).toContain('-80px, 0)');
    });

    it('keeps SVG node identity when hovering nodes without prerequisites and toggles node-highlighted on prerequisites when hovering dependent nodes', () => {
      const ch1 = demoCourse.chapters[0];
      const l1 = ch1.lessons[0]; // no prerequisites
      const l2 = ch1.lessons[1]; // prerequisites: [l1.id]

      const { container, rerender } = render(
        <CourseTreeCanvas
          layout={layout}
          statuses={{}}
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
        />
      );

      const svgBefore = container.querySelector('svg[role="img"]');
      const l1El = container.querySelector(`g[data-node-id="${l1.id}"]`) as SVGGElement;
      const l2El = container.querySelector(`g[data-node-id="${l2.id}"]`) as SVGGElement;

      // Hovering node without prerequisites leaves all nodes untouched and non-highlighted
      fireEvent.mouseEnter(l1El);
      expect(container.querySelectorAll('g.node-highlighted')).toHaveLength(0);
      expect(container.querySelector(`g[data-node-id="${l1.id}"]`)).toBe(l1El);
      expect(container.querySelector(`g[data-node-id="${l2.id}"]`)).toBe(l2El);
      fireEvent.mouseLeave(l1El);

      // Hovering node with prerequisites highlights l1 only and removes on mouseLeave
      fireEvent.mouseEnter(l2El);
      expect(l1El).toHaveClass('node-highlighted');
      expect(l2El).not.toHaveClass('node-highlighted');
      fireEvent.mouseLeave(l2El);
      expect(l1El).not.toHaveClass('node-highlighted');

      // Re-rendering with fresh callback identities preserves SVG and node DOM identity
      const sameStatuses = {};
      rerender(
        <CourseTreeCanvas
          layout={layout}
          statuses={sameStatuses}
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
          onHoverLesson={vi.fn()}
          onLeaveLesson={vi.fn()}
        />
      );
      expect(container.querySelector('svg[role="img"]')).toBe(svgBefore);
      expect(container.querySelector(`g[data-node-id="${l1.id}"]`)).toBe(l1El);
      expect(container.querySelector(`g[data-node-id="${l2.id}"]`)).toBe(l2El);
    });

    it('pans on plain wheel, chains to parent page at vertical bounds, zooms on Ctrl+wheel, and chains touch drag past bounds', () => {
      const scrollBySpy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);

      const { container } = render(
        <CourseTreeCanvas
          layout={layout}
          statuses={{}}
          onSelectLesson={vi.fn()}
          onSelectChapter={vi.fn()}
          onQuickToggleDone={vi.fn()}
          onContextMenuLesson={vi.fn()}
        />
      );

      const scrollEl = container.querySelector('[data-testid="tree-scroll-container"]') as HTMLElement;
      const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;

      // Plain wheel down pans the canvas vertically and prevents default page scroll
      const downWheel = new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true });
      act(() => {
        scrollEl.dispatchEvent(downWheel);
      });
      expect(downWheel.defaultPrevented).toBe(true);
      expect(zoomWrapper.style.transform).toContain('-80px, 0)');

      // Plain wheel up past maxY (64px) leaves defaultPrevented false so parent page scrolls natively
      const upWheel1 = new WheelEvent('wheel', { deltaY: -200, bubbles: true, cancelable: true });
      act(() => {
        scrollEl.dispatchEvent(upWheel1);
      });
      expect(upWheel1.defaultPrevented).toBe(true); // hits maxY = 64
      const upWheel2 = new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true });
      act(() => {
        scrollEl.dispatchEvent(upWheel2);
      });
      expect(upWheel2.defaultPrevented).toBe(false); // chained to parent page!

      // Ctrl+wheel zooms toward cursor
      const ctrlWheel = new WheelEvent('wheel', {
        deltaY: -50,
        ctrlKey: true,
        clientX: 300,
        clientY: 200,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        scrollEl.dispatchEvent(ctrlWheel);
      });
      expect(ctrlWheel.defaultPrevented).toBe(true);
      expect(screen.getByRole('button', { name: 'Reset zoom' })).not.toHaveTextContent('100%');

      // Touch drag pulling down past top boundary chains scroll to parent page
      fireEvent.touchStart(scrollEl, { touches: [{ identifier: 1, clientX: 200, clientY: 100 }] });
      fireEvent.touchMove(scrollEl, { touches: [{ identifier: 1, clientX: 200, clientY: 250 }] });
      fireEvent.touchEnd(scrollEl, { touches: [] });
      expect(scrollBySpy).toHaveBeenCalled();
    });

    it('does not capture pointer on node click when PointerEvent is supported, and captures only after drag threshold', () => {
      const originalPointerEvent = window.PointerEvent;
      class MockPointerEvent extends MouseEvent {
        pointerId: number;
        pointerType: string;
        constructor(type: string, params: PointerEventInit = {}) {
          super(type, params);
          this.pointerId = params.pointerId ?? 1;
          this.pointerType = params.pointerType ?? 'mouse';
        }
      }
      vi.stubGlobal('PointerEvent', MockPointerEvent);

      try {
        const onSelectLesson = vi.fn();
        const lesson = demoCourse.chapters[0].lessons[0];

        const { container } = render(
          <CourseTreeCanvas
            layout={layout}
            statuses={{}}
            onSelectLesson={onSelectLesson}
            onSelectChapter={vi.fn()}
            onQuickToggleDone={vi.fn()}
            onContextMenuLesson={vi.fn()}
          />
        );

        const scrollEl = container.querySelector('[data-testid="tree-scroll-container"]') as HTMLElement;
        const zoomWrapper = container.querySelector('svg[role="img"]')?.parentElement as HTMLElement;
        const lessonGroup = container.querySelector(`g[data-node-id="${lesson.id}"]`) as SVGGElement;

        let capturedPointerId: number | null = null;
        const setPointerCapture = vi.fn((id: number) => {
          capturedPointerId = id;
        });
        const hasPointerCapture = vi.fn((id: number) => capturedPointerId === id);
        const releasePointerCapture = vi.fn((id: number) => {
          if (capturedPointerId === id) capturedPointerId = null;
        });
        Object.defineProperty(scrollEl, 'setPointerCapture', { configurable: true, value: setPointerCapture });
        Object.defineProperty(scrollEl, 'hasPointerCapture', { configurable: true, value: hasPointerCapture });
        Object.defineProperty(scrollEl, 'releasePointerCapture', { configurable: true, value: releasePointerCapture });

        // Clicking a node (pointerdown -> pointerup -> click without drag) must not capture pointer
        fireEvent.pointerDown(lessonGroup, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 });
        expect(setPointerCapture).not.toHaveBeenCalled();

        fireEvent.pointerUp(lessonGroup, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 });
        fireEvent.click(lessonGroup);
        expect(onSelectLesson).toHaveBeenCalledWith(lesson.id);

        // Dragging past threshold captures pointer, pans, and releases on pointerup
        fireEvent.pointerDown(lessonGroup, { pointerId: 2, pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 });
        expect(setPointerCapture).not.toHaveBeenCalled();

        fireEvent.pointerMove(scrollEl, { pointerId: 2, pointerType: 'mouse', clientX: 130, clientY: 120 });
        expect(setPointerCapture).toHaveBeenCalledWith(2);
        expect(zoomWrapper.style.transform).toBe('translate3d(30px, 20px, 0) scale(1)');

        fireEvent.pointerUp(scrollEl, { pointerId: 2, pointerType: 'mouse', button: 0, clientX: 130, clientY: 120 });
        expect(releasePointerCapture).toHaveBeenCalledWith(2);
      } finally {
        vi.stubGlobal('PointerEvent', originalPointerEvent);
      }
    });
  });
});
