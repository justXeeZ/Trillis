import {
  Check,
  Copy,
  LayoutGrid,
  Maximize,
  Minimize,
  PanelLeft,
  RotateCw,
  StickyNote,
  WrapText,
} from 'lucide-react';
import { PreviewSourceTabs } from './PreviewSourceTabs';
import { ReadingTintToggle } from './ReadingTintToggle';
import { ViewerPageNav } from './ViewerPageNav';
import { ViewerSearchBar } from './ViewerSearchBar';
import { ViewerToolbarButton } from './ViewerToolbarButton';
import { ViewerZoomControls } from './ViewerZoomControls';
import type {
  PaneToggleCapability,
  PaneToggleIcon,
  ViewerToolbarCapabilities,
} from './viewerToolbarTypes';

export type ViewerToolbarProps = ViewerToolbarCapabilities;

export function ViewerToolbarDivider() {
  return (
    <span aria-hidden="true" className="mx-0 h-4 w-px shrink-0 bg-[var(--border-subtle)] sm:mx-0.5" />
  );
}

function renderPaneToggleIcon(icon: PaneToggleIcon) {
  if (icon === 'notes') {
    return <StickyNote className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (icon === 'thumbnails') {
    return <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  return <PanelLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

function PaneToggleControl({ toggle }: { toggle: PaneToggleCapability }) {
  return (
    <ViewerToolbarButton
      active={toggle.active}
      aria-pressed={toggle.active}
      aria-expanded={toggle.ariaExpanded}
      aria-label={toggle.ariaLabel}
      title={toggle.title ?? toggle.label}
      data-testid={toggle.testId}
      onClick={toggle.onToggle}
      className="px-1.5 sm:px-2"
    >
      {renderPaneToggleIcon(toggle.icon)}
      {toggle.compactLabel ? (
        <>
          <span className="sm:hidden">{toggle.compactLabel}</span>
          <span className="hidden sm:inline">{toggle.label}</span>
        </>
      ) : (
        <span className="hidden sm:inline">{toggle.label}</span>
      )}
    </ViewerToolbarButton>
  );
}

export function ViewerToolbar({
  layout = 'adaptive',
  viewMode,
  primaryPaneToggle,
  meta,
  pageNav,
  zoom,
  fontScale,
  rotate,
  search,
  secondaryPaneToggles,
  wrap,
  copy,
  tint,
  fullscreen,
  className = '',
  ariaLabel = 'Viewer controls',
}: ViewerToolbarProps) {
  const hasLeadingCluster = Boolean(
    viewMode || primaryPaneToggle || (meta && meta.length > 0) || pageNav
  );
  const hasSecondary = Boolean(
    search ||
      (secondaryPaneToggles && secondaryPaneToggles.length > 0) ||
      wrap ||
      copy ||
      tint ||
      fullscreen
  );

  const copyLabel = copy?.label ?? 'Copy';
  const copiedLabel = copy?.copiedLabel ?? 'Copied';

  const rotateButton = rotate ? (
    <ViewerToolbarButton
      iconOnly
      onClick={rotate.onRotate}
      aria-label={rotate.ariaLabel ?? 'Rotate clockwise'}
      title={rotate.title ?? 'Rotate 90° (R)'}
    >
      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
    </ViewerToolbarButton>
  ) : null;

  const splitFitGroup = Boolean(zoom?.onFitWidth && zoom?.onFitPage);

  if (layout === 'two-row') {
    const hasTopLeft = Boolean(primaryPaneToggle || pageNav);
    const hasTopRight = Boolean(zoom || rotateButton);
    const hasBottomRow = Boolean(tint || search);

    return (
      <div
        role="toolbar"
        aria-label={ariaLabel}
        className={`relative z-20 flex flex-col gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs md:px-3 ${className}`.trim()}
      >
        {(hasTopLeft || hasTopRight) && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
            {hasTopLeft ? (
              <div className="flex min-w-0 items-center gap-1.5">
                {primaryPaneToggle ? <PaneToggleControl toggle={primaryPaneToggle} /> : null}
                {pageNav ? (
                  <ViewerPageNav
                    current={pageNav.current}
                    total={pageNav.total}
                    onChange={pageNav.onChange}
                    editable={pageNav.editable}
                    ariaLabelPrefix={pageNav.ariaLabelPrefix}
                    counterTestId={pageNav.counterTestId}
                  />
                ) : null}
              </div>
            ) : null}

            {hasTopRight ? (
              <div className="ml-auto flex flex-wrap items-center justify-end gap-1 sm:gap-1.5">
                {zoom ? (
                  <ViewerZoomControls
                    zoomLabel={zoom.label}
                    onZoomOut={zoom.onZoomOut}
                    onZoomIn={zoom.onZoomIn}
                    onResetZoom={zoom.onResetZoom}
                    isResetActive={zoom.isResetActive}
                    canZoomOut={zoom.canZoomOut}
                    canZoomIn={zoom.canZoomIn}
                    onFitWidth={zoom.onFitWidth}
                    isFitWidth={zoom.isFitWidth}
                    fitWidthLabel={zoom.fitWidthLabel}
                    fitWidthCompactLabel={zoom.fitWidthCompactLabel}
                    onFitPage={zoom.onFitPage}
                    isFitPage={zoom.isFitPage}
                    fitPageLabel={zoom.fitPageLabel}
                    fitPageCompactLabel={zoom.fitPageCompactLabel}
                    readoutTestId={zoom.readoutTestId}
                    singleFitToggle
                    splitFitGroup={false}
                    trailing={rotateButton}
                  />
                ) : (
                  rotateButton
                )}
              </div>
            ) : null}
          </div>
        )}

        {hasBottomRow && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {tint ? (
              <ReadingTintToggle tint={tint.value} onChange={tint.onChange} alwaysShowLabels />
            ) : (
              <span />
            )}

            {search ? (
              <div className="ml-auto flex shrink-0 items-center">
                <ViewerSearchBar
                  open={search.open}
                  onOpenChange={search.onOpenChange}
                  query={search.query}
                  onQueryChange={search.onQueryChange}
                  matchCount={search.matchCount}
                  activeMatchIndex={search.activeMatchIndex}
                  onStepMatch={search.onStepMatch}
                  placeholder={search.placeholder}
                  ariaLabel={search.ariaLabel}
                  buttonLabel={search.buttonLabel}
                  buttonAriaLabel={search.buttonAriaLabel}
                  countLabel={search.countLabel}
                  hideStepControls={search.hideStepControls}
                  alwaysShowButtonLabel
                  countTestId={search.countTestId}
                  registerEscapeHandler={search.registerEscapeHandler}
                />
              </div>
            ) : null}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      role="toolbar"
      aria-label={ariaLabel}
      className={`relative z-20 flex min-h-11 flex-wrap items-center justify-between gap-x-1 gap-y-1.5 border-b border-[var(--border-subtle)] bg-[var(--surface-2)] px-2 py-1.5 text-xs sm:gap-x-2 sm:px-2.5 md:justify-start md:gap-2 md:px-3 ${className}`.trim()}
    >
      {hasLeadingCluster ? (
        <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5">
          {viewMode ? (
            <PreviewSourceTabs mode={viewMode.mode} onChange={viewMode.onChange} />
          ) : null}

          {primaryPaneToggle ? <PaneToggleControl toggle={primaryPaneToggle} /> : null}

          {meta?.map((item) => (
            <div key={item.key} className="flex shrink-0 items-center">
              {item.content}
            </div>
          ))}

          {pageNav ? (
            <ViewerPageNav
              current={pageNav.current}
              total={pageNav.total}
              onChange={pageNav.onChange}
              editable={pageNav.editable}
              ariaLabelPrefix={pageNav.ariaLabelPrefix}
              counterTestId={pageNav.counterTestId}
            />
          ) : null}
        </div>
      ) : null}

      {zoom ? (
        <ViewerZoomControls
          zoomLabel={zoom.label}
          onZoomOut={zoom.onZoomOut}
          onZoomIn={zoom.onZoomIn}
          onResetZoom={zoom.onResetZoom}
          isResetActive={zoom.isResetActive}
          canZoomOut={zoom.canZoomOut}
          canZoomIn={zoom.canZoomIn}
          onFitWidth={zoom.onFitWidth}
          isFitWidth={zoom.isFitWidth}
          fitWidthLabel={zoom.fitWidthLabel}
          fitWidthCompactLabel={zoom.fitWidthCompactLabel}
          onFitPage={zoom.onFitPage}
          isFitPage={zoom.isFitPage}
          fitPageLabel={zoom.fitPageLabel}
          fitPageCompactLabel={zoom.fitPageCompactLabel}
          readoutTestId={zoom.readoutTestId}
          splitFitGroup={splitFitGroup}
          trailing={rotateButton}
        />
      ) : null}

      {fontScale ? (
        <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Font size">
          <ViewerToolbarButton
            onClick={fontScale.onDecrease}
            disabled={fontScale.sizePx <= fontScale.minPx}
            aria-label="Decrease font size"
            title="Decrease font size"
            className="font-semibold"
          >
            A-
          </ViewerToolbarButton>
          <ViewerToolbarButton
            active={fontScale.sizePx === fontScale.defaultPx}
            onClick={fontScale.onReset}
            aria-label={`Reset font size to ${fontScale.defaultPx}px`}
            title={`Reset to ${fontScale.defaultPx}px`}
            className="min-w-[3.25rem] px-1.5 font-mono tabular-nums"
          >
            {fontScale.sizePx}px
          </ViewerToolbarButton>
          <ViewerToolbarButton
            onClick={fontScale.onIncrease}
            disabled={fontScale.sizePx >= fontScale.maxPx}
            aria-label="Increase font size"
            title="Increase font size"
            className="font-semibold"
          >
            A+
          </ViewerToolbarButton>
        </div>
      ) : null}

      {!zoom && rotateButton ? (
        <div className="flex shrink-0 items-center">{rotateButton}</div>
      ) : null}

      {hasSecondary ? (
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          {search ? (
            <ViewerSearchBar
              open={search.open}
              onOpenChange={search.onOpenChange}
              query={search.query}
              onQueryChange={search.onQueryChange}
              matchCount={search.matchCount}
              activeMatchIndex={search.activeMatchIndex}
              onStepMatch={search.onStepMatch}
              placeholder={search.placeholder}
              ariaLabel={search.ariaLabel}
              buttonLabel={search.buttonLabel}
              buttonAriaLabel={search.buttonAriaLabel}
              countLabel={search.countLabel}
              hideStepControls={search.hideStepControls}
              countTestId={search.countTestId}
              registerEscapeHandler={search.registerEscapeHandler}
            />
          ) : null}

          {secondaryPaneToggles?.map((toggle) => (
            <PaneToggleControl key={toggle.label} toggle={toggle} />
          ))}

          {wrap ? (
            <ViewerToolbarButton
              active={wrap.active}
              aria-pressed={wrap.active}
              aria-label="Wrap"
              title="Toggle word wrap"
              onClick={wrap.onToggle}
              className="px-1.5 sm:px-2"
            >
              <WrapText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Wrap</span>
            </ViewerToolbarButton>
          ) : null}

          {copy ? (
            <ViewerToolbarButton
              onClick={copy.onCopy}
              aria-label={copy.copied ? copiedLabel : copyLabel}
              title={copy.copied ? copiedLabel : copyLabel}
              className="px-1.5 sm:px-2"
            >
              {copy.copied ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline" role="status" aria-live="polite">
                {copy.copied ? copiedLabel : copyLabel}
              </span>
            </ViewerToolbarButton>
          ) : null}

          {tint ? <ReadingTintToggle tint={tint.value} onChange={tint.onChange} /> : null}

          {fullscreen ? (
            <ViewerToolbarButton
              iconOnly
              active={fullscreen.active}
              aria-pressed={fullscreen.active}
              aria-label={
                fullscreen.ariaLabel ??
                (fullscreen.active ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)')
              }
              title={
                fullscreen.title ??
                (fullscreen.active ? 'Exit fullscreen (F)' : 'Fullscreen (F)')
              }
              onClick={fullscreen.onToggle}
              className="w-6 sm:w-7"
            >
              {fullscreen.active ? (
                <Minimize className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </ViewerToolbarButton>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
