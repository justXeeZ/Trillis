import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ModalShell } from '@/components/ModalShell';
import { ModalSideDrawer } from '@/components/ui/ModalSideDrawer';
import { PreviewSourceTabs } from '@/components/viewer/shared/PreviewSourceTabs';
import { ReadingTintToggle } from '@/components/viewer/shared/ReadingTintToggle';
import { useStageFullscreen } from '@/components/viewer/shared/useStageFullscreen';
import { useViewerKeyboardScroll } from '@/components/viewer/shared/useViewerKeyboardScroll';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerFloatingPill } from '@/components/viewer/shared/ViewerFloatingPill';
import { ViewerPageNav } from '@/components/viewer/shared/ViewerPageNav';
import { ViewerRangeSlider } from '@/components/viewer/shared/ViewerRangeSlider';
import { ViewerSearchBar } from '@/components/viewer/shared/ViewerSearchBar';
import { ViewerShell } from '@/components/viewer/shared/ViewerShell';
import { ViewerSidePane } from '@/components/viewer/shared/ViewerSidePane';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { ViewerZoomControls } from '@/components/viewer/shared/ViewerZoomControls';
import type { RegisterEscapeHandler } from '@/components/viewer/viewerTypes';

function StageFullscreenHarness({
  registerEscapeHandler,
}: {
  registerEscapeHandler: RegisterEscapeHandler;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { isStageFullscreen, toggleStageFullscreen } = useStageFullscreen(
    stageRef,
    registerEscapeHandler
  );
  return (
    <div ref={stageRef} data-testid="stage" data-fullscreen={isStageFullscreen}>
      <button type="button" onClick={toggleStageFullscreen}>
        {isStageFullscreen ? 'Exit stage fullscreen' : 'Enter stage fullscreen'}
      </button>
    </div>
  );
}

function KeyboardScrollHarness({
  onPrevPage,
  onNextPage,
  onPanStep,
  allowHorizontalScroll = true,
}: {
  onPrevPage?: () => void;
  onNextPage?: () => void;
  onPanStep?: (dx: number, dy: number) => void;
  allowHorizontalScroll?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  useViewerKeyboardScroll({
    enabled: true,
    scrollElement: scrollRef,
    onPrevPage,
    onNextPage,
    enablePageKeys: true,
    allowHorizontalScroll,
    onPanStep,
  });
  return (
    <div>
      <input aria-label="Typing target" />
      <div ref={scrollRef} data-testid="scroll-target" />
    </div>
  );
}

describe('Viewer shared primitives', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('ViewerShell runs LIFO Escape handlers before un-expanding or closing', () => {
    const onClose = vi.fn();
    render(
      <ViewerShell
        open
        title="Test File"
        kind="document"
        metadataLine="test.pdf · 1 KB"
        onClose={onClose}
        onDownload={vi.fn()}
      >
        {({ registerEscapeHandler }) => (
          <StageFullscreenHarness registerEscapeHandler={registerEscapeHandler} />
        )}
      </ViewerShell>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Enter stage fullscreen' }));
    expect(screen.getByTestId('stage')).toHaveAttribute('data-fullscreen', 'true');

    // First Escape exits stage fullscreen without closing modal
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByTestId('stage')).toHaveAttribute('data-fullscreen', 'false');
    expect(onClose).not.toHaveBeenCalled();

    // Second Escape closes modal
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders capability-driven ViewerToolbar in natural DOM Tab order without overflow-x-auto or CSS order-*', () => {
    const onPageChange = vi.fn();
    const onResetZoom = vi.fn();
    const onCopy = vi.fn();
    const onTabChange = vi.fn();
    const onTintChange = vi.fn();
    const onDownload = vi.fn();

    render(
      <div>
        <ViewerToolbar
          primaryPaneToggle={{
            active: false,
            onToggle: vi.fn(),
            label: 'Outline',
            ariaLabel: 'Toggle outline',
            icon: 'outline',
          }}
          pageNav={{
            current: 2,
            total: 5,
            onChange: onPageChange,
            editable: true,
            ariaLabelPrefix: 'Page',
          }}
          zoom={{
            label: '125%',
            onZoomOut: vi.fn(),
            onZoomIn: vi.fn(),
            onResetZoom,
            canZoomOut: true,
            canZoomIn: true,
            onFitWidth: vi.fn(),
            isFitWidth: false,
            fitWidthLabel: 'Fit Width',
            fitWidthCompactLabel: 'Fit W',
            onFitPage: vi.fn(),
            isFitPage: false,
            fitPageLabel: 'Fit Page',
            fitPageCompactLabel: 'Fit P',
          }}
          search={{
            open: false,
            onOpenChange: vi.fn(),
            query: '',
            onQueryChange: vi.fn(),
            matchCount: 0,
            activeMatchIndex: 0,
            onStepMatch: vi.fn(),
          }}
          wrap={{ active: false, onToggle: vi.fn() }}
          copy={{ copied: false, onCopy }}
          tint={{ value: 'original', onChange: onTintChange }}
        />
        <ViewerFloatingPill ariaLabel="Image controls" visible>
          <span>Zoom 100%</span>
        </ViewerFloatingPill>
        <ViewerRangeSlider aria-label="Seek" value={25} max={100} bufferedValue={50} readOnly />
        <PreviewSourceTabs mode="preview" onChange={onTabChange} />
        <ReadingTintToggle tint="original" onChange={onTintChange} />
        <ViewerErrorCard title="Error" message="Failed to load" onDownload={onDownload} />
      </div>
    );

    const toolbar = screen.getByRole('toolbar', { name: 'Viewer controls' });
    expect(toolbar.className).toContain('flex-wrap');
    expect(toolbar.className).toContain('justify-between');
    expect(toolbar.className).toContain('md:justify-start');
    expect(toolbar.className).not.toContain('flex-col');
    expect(toolbar.className).not.toContain('justify-center');
    expect(toolbar.className).not.toContain('overflow-x-auto');
    expect(toolbar.innerHTML).not.toMatch(/\border-\d/);

    const buttons = Array.from(toolbar.querySelectorAll('button'));
    const outlineIdx = buttons.findIndex((b) => b.getAttribute('aria-label') === 'Toggle outline');
    const resetIdx = buttons.findIndex((b) => b.getAttribute('aria-label') === 'Reset zoom to 100%');
    const copyIdx = buttons.findIndex((b) => b.getAttribute('aria-label') === 'Copy');
    expect(outlineIdx).toBeGreaterThanOrEqual(0);
    expect(resetIdx).toBeGreaterThan(outlineIdx);
    expect(copyIdx).toBeGreaterThan(resetIdx);

    fireEvent.click(screen.getByRole('button', { name: 'Reset zoom to 100%' }));
    expect(onResetZoom).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(onCopy).toHaveBeenCalledTimes(1);

    expect(screen.getByRole('toolbar', { name: 'Image controls' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Seek' })).toHaveValue('25');

    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    expect(onTabChange).toHaveBeenCalledWith('source');

    fireEvent.click(screen.getAllByRole('button', { name: 'Cream' })[0]);
    expect(onTintChange).toHaveBeenCalledWith('cream');

    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('ViewerZoomControls renders clickable % reset, compact Fit labels, and mobile-visible Fit Page', () => {
    const onReset = vi.fn();
    render(
      <ViewerZoomControls
        zoomLabel="150%"
        onZoomOut={vi.fn()}
        onZoomIn={vi.fn()}
        onResetZoom={onReset}
        isResetActive={false}
        onFitWidth={vi.fn()}
        fitWidthLabel="Fit Width"
        fitWidthCompactLabel="Fit W"
        onFitPage={vi.fn()}
        fitPageLabel="Fit Page"
        fitPageCompactLabel="Fit P"
        readoutTestId="zoom-readout"
      />
    );

    const fitPageBtn = screen.getByRole('button', { name: 'Fit Page' });
    expect(fitPageBtn.className).not.toContain('hidden sm:inline-flex');
    expect(fitPageBtn).toHaveTextContent('Fit PFit Page');
    expect(fitPageBtn.querySelector('svg')).not.toBeNull();

    const zoomOutBtn = screen.getByRole('button', { name: 'Zoom out' });
    expect(zoomOutBtn.className).toContain('w-6');
    expect(zoomOutBtn.parentElement?.className).toContain('gap-0.5');

    const resetBtn = screen.getByTestId('zoom-readout');
    expect(resetBtn.tagName).toBe('BUTTON');
    expect(resetBtn.className).toContain('min-w-[2.45rem]');
    expect(resetBtn).toHaveAttribute('aria-label', 'Reset zoom to 100%');
    fireEvent.click(resetBtn);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('ViewerToolbar layout="two-row" renders spaced top row, single cycling Fit toggle, always-labeled tint filters, and full Search button', () => {
    const onFitWidth = vi.fn();
    const onFitPage = vi.fn();

    render(
      <ViewerToolbar
        layout="two-row"
        primaryPaneToggle={{
          active: false,
          onToggle: vi.fn(),
          label: 'Outline',
          ariaLabel: 'Toggle outline',
          icon: 'outline',
        }}
        pageNav={{
          current: 1,
          total: 5,
          onChange: vi.fn(),
          ariaLabelPrefix: 'Page',
        }}
        zoom={{
          label: '100%',
          onZoomOut: vi.fn(),
          onZoomIn: vi.fn(),
          onResetZoom: vi.fn(),
          canZoomOut: true,
          canZoomIn: true,
          onFitWidth,
          isFitWidth: false,
          fitWidthLabel: 'Fit Width',
          onFitPage,
          isFitPage: true,
          fitPageLabel: 'Fit Page',
        }}
        rotate={{ onRotate: vi.fn() }}
        tint={{ value: 'original', onChange: vi.fn() }}
        search={{
          open: false,
          onOpenChange: vi.fn(),
          query: '',
          onQueryChange: vi.fn(),
          matchCount: 0,
          activeMatchIndex: 0,
          onStepMatch: vi.fn(),
        }}
      />
    );

    const toolbar = screen.getByRole('toolbar', { name: 'Viewer controls' });
    expect(toolbar.className).toContain('flex-col');

    // Single cycling Fit toggle keeps "Fit" label + icon and starts on Fit Page -> switches to Fit Width
    const fitToggle = screen.getByRole('button', { name: 'Fit Page (click for Fit Width)' });
    expect(fitToggle).toHaveTextContent('Fit');
    expect(fitToggle).toHaveAttribute('aria-pressed', 'true');
    expect(fitToggle.querySelector('svg')).not.toBeNull();
    fireEvent.click(fitToggle);
    expect(onFitWidth).toHaveBeenCalledTimes(1);

    // Bottom row shows full filter labels and uncompacted Search label across all viewports
    for (const label of ['Original', 'Cream', 'Dark']) {
      const btn = screen.getByRole('button', { name: label });
      expect(btn.querySelector('span')?.className ?? '').not.toContain('hidden');
    }
    const searchBtn = screen.getByRole('button', { name: 'Search in document' });
    expect(searchBtn.querySelector('span')?.className ?? '').not.toContain('hidden');
  });

  it('ViewerPageNav handles click-to-edit clamping, Escape revert, and non-editable counters', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ViewerPageNav
        current={2}
        total={10}
        onChange={onChange}
        ariaLabelPrefix="Page"
        counterTestId="page-counter"
      />
    );

    // Renders compact click-to-edit readout button at rest
    const counterBtn = screen.getByTestId('page-counter');
    expect(counterBtn.tagName).toBe('BUTTON');
    expect(counterBtn).toHaveTextContent('2 / 10');

    // Click readout to open inline numeric input
    fireEvent.click(counterBtn);
    const input = screen.getByLabelText('Current page') as HTMLInputElement;
    expect(input.value).toBe('2');
    expect(input.className).toContain('w-9');
    expect(input.className).toContain('sm:w-11');

    // Typing Escape reverts without calling onChange and closes editor
    fireEvent.change(input, { target: { value: '9' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Current page')).not.toBeInTheDocument();
    expect(screen.getByTestId('page-counter')).toHaveTextContent('2 / 10');

    // Out-of-bounds submit clamps to [1, total]
    fireEvent.click(screen.getByTestId('page-counter'));
    const input2 = screen.getByLabelText('Current page') as HTMLInputElement;
    fireEvent.change(input2, { target: { value: '99' } });
    fireEvent.submit(input2.closest('form') as HTMLFormElement);
    expect(onChange).toHaveBeenCalledWith(10);

    // Explicit non-editable counter mode & mobile-compact classes
    rerender(
      <ViewerPageNav
        current={3}
        total={7}
        onChange={onChange}
        editable={false}
        ariaLabelPrefix="Slide"
        counterTestId="slide-counter"
      />
    );
    expect(screen.getByTestId('slide-counter').tagName).toBe('SPAN');
    expect(screen.getByTestId('slide-counter')).toHaveTextContent('3 / 7');
    expect(screen.getByRole('button', { name: 'Next slide' }).className).toContain('w-6');
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('ViewerSidePane delegates to overlay ModalSideDrawer across all viewports and ModalSideDrawer uses preventScroll focus', () => {
    vi.useFakeTimers();
    const origFocus = HTMLElement.prototype.focus;
    const focusSpy = vi.fn();
    HTMLElement.prototype.focus = focusSpy;

    try {
      const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }));
      vi.stubGlobal('matchMedia', matchMediaMock);

      const registeredHandlers: Array<() => boolean> = [];
      const registerEscapeHandler = (handler: () => boolean) => {
        registeredHandlers.push(handler);
        return () => {
          const idx = registeredHandlers.indexOf(handler);
          if (idx >= 0) registeredHandlers.splice(idx, 1);
        };
      };

      function SidePaneHarness() {
        const [open, setOpen] = useState(false);
        return (
          <div>
            <button type="button" onClick={() => setOpen((p) => !p)}>
              Toggle Pane
            </button>
            <ViewerSidePane
              open={open}
              side="left"
              title="Outline"
              closeLabel="Close outline"
              onClose={() => setOpen(false)}
              registerEscapeHandler={registerEscapeHandler}
              desktopTestId="viewer-overlay-pane"
            >
              <button type="button">Heading 1</button>
            </ViewerSidePane>
          </div>
        );
      }

      render(<SidePaneHarness />);
      expect(screen.queryByTestId('viewer-overlay-pane')).not.toBeInTheDocument();
      expect(screen.queryByRole('complementary', { name: 'Outline' })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Toggle Pane' }));
      const overlayPane = screen.getByTestId('viewer-overlay-pane');
      expect(overlayPane).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Outline' })).toBe(overlayPane);
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });

      // Escape closes the overlay pane unconditionally
      expect(registeredHandlers.length).toBeGreaterThan(0);
      act(() => {
        expect(registeredHandlers[registeredHandlers.length - 1]()).toBe(true);
      });
      // Reduced motion unmounts ModalSideDrawer immediately
      expect(screen.queryByRole('region', { name: 'Outline' })).not.toBeInTheDocument();

      // Non-reduced motion keeps ModalSideDrawer mounted for 200ms slide-out animation
      matchMediaMock.mockImplementation(() => ({
        matches: false,
        media: '',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }));
      const { rerender } = render(
        <ModalSideDrawer open side="right" title="Questions" onClose={vi.fn()}>
          <div>Item</div>
        </ModalSideDrawer>
      );
      expect(screen.getByRole('region', { name: 'Questions' })).toBeInTheDocument();
      rerender(
        <ModalSideDrawer open={false} side="right" title="Questions" onClose={vi.fn()}>
          <div>Item</div>
        </ModalSideDrawer>
      );
      expect(screen.queryByRole('region', { name: 'Questions' })).not.toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(220);
      });
      expect(screen.queryByText('Item')).not.toBeInTheDocument();
    } finally {
      HTMLElement.prototype.focus = origFocus;
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it('useViewerKeyboardScroll handles vertical/horizontal scroll, page callbacks, pan steps, typing guard, and modifier guard', () => {
    const onPrevPage = vi.fn();
    const onNextPage = vi.fn();
    const onPanStep = vi.fn();

    const { rerender } = render(
      <KeyboardScrollHarness onPrevPage={onPrevPage} onNextPage={onNextPage} />
    );
    const scrollTarget = screen.getByTestId('scroll-target');
    Object.defineProperty(scrollTarget, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(scrollTarget, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(scrollTarget, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(scrollTarget, 'scrollWidth', { configurable: true, value: 900 });
    const scrollBySpy = vi.fn();
    scrollTarget.scrollBy = scrollBySpy;

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(scrollBySpy).toHaveBeenCalledWith(expect.objectContaining({ top: 64, left: 0 }));

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(scrollBySpy).toHaveBeenCalledWith(expect.objectContaining({ top: -64, left: 0 }));

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onNextPage).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(onPrevPage).toHaveBeenCalledTimes(1);

    // Ignored inside typing targets and with modifier keys
    const input = screen.getByLabelText('Typing target');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'ArrowDown', ctrlKey: true });
    expect(scrollBySpy).toHaveBeenCalledTimes(2);

    // Horizontal scroll fallback when page callbacks absent
    rerender(<KeyboardScrollHarness />);
    const scrollTarget2 = screen.getByTestId('scroll-target');
    Object.defineProperty(scrollTarget2, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(scrollTarget2, 'scrollWidth', { configurable: true, value: 900 });
    const horizSpy = vi.fn();
    scrollTarget2.scrollBy = horizSpy;
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(horizSpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ left: 64, top: 0 }));
    expect(horizSpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ left: -64, top: 0 }));

    // Pan mode for ImageViewerView
    rerender(<KeyboardScrollHarness onPanStep={onPanStep} />);
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onPanStep).toHaveBeenNthCalledWith(1, 0, 64);
    expect(onPanStep).toHaveBeenNthCalledWith(2, 0, -64);
    expect(onPanStep).toHaveBeenNthCalledWith(3, 64, 0);
    expect(onPanStep).toHaveBeenNthCalledWith(4, -64, 0);
  });

  it('locks and restores document.body overflow across nested ModalShell instances', () => {
    document.body.style.overflow = 'auto';
    const { rerender } = render(
      <>
        <ModalShell open onClose={vi.fn()} ariaLabel="Outer Modal">
          <div>Outer</div>
        </ModalShell>
        <ModalShell open onClose={vi.fn()} ariaLabel="Inner Modal">
          <div>Inner</div>
        </ModalShell>
      </>
    );

    expect(document.body.style.overflow).toBe('hidden');

    rerender(
      <>
        <ModalShell open onClose={vi.fn()} ariaLabel="Outer Modal">
          <div>Outer</div>
        </ModalShell>
        <ModalShell open={false} onClose={vi.fn()} ariaLabel="Inner Modal">
          <div>Inner</div>
        </ModalShell>
      </>
    );
    expect(document.body.style.overflow).toBe('hidden');

    rerender(
      <>
        <ModalShell open={false} onClose={vi.fn()} ariaLabel="Outer Modal">
          <div>Outer</div>
        </ModalShell>
        <ModalShell open={false} onClose={vi.fn()} ariaLabel="Inner Modal">
          <div>Inner</div>
        </ModalShell>
      </>
    );
    expect(document.body.style.overflow).toBe('auto');
  });

  it('ViewerSearchBar keeps its toolbar toggle button and renders a floating top search pill when open', () => {
    function SearchHarness() {
      const [open, setOpen] = useState(false);
      const [query, setQuery] = useState('alpha');
      return (
        <div className="relative">
          <ViewerSearchBar
            open={open}
            onOpenChange={setOpen}
            query={query}
            onQueryChange={setQuery}
            matchCount={3}
            activeMatchIndex={1}
            onStepMatch={vi.fn()}
            countTestId="search-count"
          />
        </div>
      );
    }

    render(<SearchHarness />);

    const toggleBtn = screen.getByRole('button', { name: 'Search in document' });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('search')).not.toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toBeInTheDocument();
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    const searchPill = screen.getByRole('search', { name: 'Search document bar' });
    expect(searchPill.className).toContain('w-64');
    expect(searchPill.parentElement?.className).toContain('top-full');
    expect(searchPill.parentElement?.className).toContain('justify-end');
    expect(screen.getByTestId('search-count')).toHaveTextContent('2/3');

    // Escape closes the pill while preserving query
    fireEvent.keyDown(screen.getByLabelText('Search document'), { key: 'Escape' });
    expect(screen.queryByRole('search')).not.toBeInTheDocument();

    // Re-open and close via Close search clears query
    fireEvent.click(toggleBtn);
    expect(screen.getByLabelText('Search document')).toHaveValue('alpha');
    fireEvent.click(screen.getByRole('button', { name: 'Close search' }));
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
    fireEvent.click(toggleBtn);
    expect(screen.getByLabelText('Search document')).toHaveValue('');
  });

  it('ViewerSearchBar supports hideStepControls, countLabel, and custom button labels', () => {
    function FilterHarness() {
      const [open, setOpen] = useState(false);
      const [query, setQuery] = useState('bob');
      return (
        <div className="relative">
          <ViewerSearchBar
            open={open}
            onOpenChange={setOpen}
            query={query}
            onQueryChange={setQuery}
            matchCount={1}
            activeMatchIndex={0}
            onStepMatch={vi.fn()}
            hideStepControls
            countLabel="1/5"
            buttonLabel="Filter"
            buttonAriaLabel="Filter rows"
            ariaLabel="Filter spreadsheet rows"
            countTestId="filter-count"
          />
        </div>
      );
    }

    render(<FilterHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Filter rows' }));
    expect(screen.getByTestId('filter-count')).toHaveTextContent('1/5');
    expect(screen.queryByRole('button', { name: 'Previous match' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next match' })).not.toBeInTheDocument();
  });
});
