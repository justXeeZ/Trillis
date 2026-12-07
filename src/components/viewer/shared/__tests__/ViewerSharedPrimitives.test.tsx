import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ModalShell } from '@/components/ModalShell';
import { PreviewSourceTabs } from '@/components/viewer/shared/PreviewSourceTabs';
import { ReadingTintToggle } from '@/components/viewer/shared/ReadingTintToggle';
import { ViewerErrorCard } from '@/components/viewer/shared/ViewerErrorCard';
import { ViewerFloatingPill } from '@/components/viewer/shared/ViewerFloatingPill';
import { ViewerRangeSlider } from '@/components/viewer/shared/ViewerRangeSlider';
import { ViewerShell } from '@/components/viewer/shared/ViewerShell';
import { ViewerToolbar } from '@/components/viewer/shared/ViewerToolbar';
import { useStageFullscreen } from '@/components/viewer/shared/useStageFullscreen';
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

describe('Viewer shared primitives', () => {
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

  it('renders ViewerToolbar, ViewerFloatingPill, ViewerRangeSlider, PreviewSourceTabs, ReadingTintToggle, and ViewerErrorCard', () => {
    const onTabChange = vi.fn();
    const onTintChange = vi.fn();
    const onDownload = vi.fn();

    render(
      <div>
        <ViewerToolbar left={<span>Left</span>} right={<span>Right</span>} />
        <ViewerFloatingPill ariaLabel="Image controls" visible>
          <span>Zoom 100%</span>
        </ViewerFloatingPill>
        <ViewerRangeSlider aria-label="Seek" value={25} max={100} bufferedValue={50} readOnly />
        <PreviewSourceTabs mode="preview" onChange={onTabChange} />
        <ReadingTintToggle tint="original" onChange={onTintChange} />
        <ViewerErrorCard title="Error" message="Failed to load" onDownload={onDownload} />
      </div>
    );

    expect(screen.getByText('Left')).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Image controls' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Seek' })).toHaveValue('25');

    fireEvent.click(screen.getByRole('tab', { name: 'Source' }));
    expect(onTabChange).toHaveBeenCalledWith('source');

    fireEvent.click(screen.getByRole('button', { name: 'Cream' }));
    expect(onTintChange).toHaveBeenCalledWith('cream');

    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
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
});
