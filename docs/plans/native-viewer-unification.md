# Native File Viewer Unification & Spreadsheet Fidelity Plan

> **How to execute in a fresh session / Antigravity web session:**
> 1. **Phase 1:** Ask the agent to *"Execute Phase 1 of `docs/plans/native-viewer-unification.md` following `docs/AGENTS.md` and `docs/CHANGE_PROTOCOL.md`, then stop for verification."*
> 2. **Phase 2 (in a fresh context window after Phase 1 is verified):** Ask the agent to *"Execute Phase 2 of `docs/plans/native-viewer-unification.md` following `docs/AGENTS.md` and `docs/CHANGE_PROTOCOL.md`."*

## Goal Description

Resolve visual, interaction, and architectural inconsistencies across Trillis's 13 native file viewers (`src/components/viewer/`), eliminate recurring per-viewer toolbar drift, fix pane animation and Fit-recalculation bugs, add conventional keyboard arrow scrolling/navigation, and overhaul spreadsheet rendering so `.xlsx`, `.ods`, `.csv`, and `.tsv` files render faithfully without forced dark/light color quirks.

This plan is organized into **two gated execution phases**:
- **Phase 1 (Track 1 — Unified Viewer Chrome, Panes & Polish):** Capability-driven `ViewerToolbar`, balanced 2-row mobile layout with natural `Tab` order, clickable `%` zoom reset, smooth `ViewerSidePane` animations + Fit preservation, PPTX notes flicker fix & presentation pill consistency, PDF/DOCX toolbar parity, arrow-key scrolling/navigation across documents & images, and targeted viewer cleanups.
- **Phase 2 (Track 2 — Spreadsheet Fidelity Overhaul & Cell Navigation):** Executed after Phase 1 sign-off. Decomposes and upgrades `workbookParser.ts` (OOXML themes/tints/indexed colors, borders, alignment, column widths, row heights, number formats, ODS `styles.xml`), renders worksheets on a faithful white sheet canvas (no CSS tint filter hacks), adds sheet zoom, and implements 4-way arrow-key cell navigation.

---

## Toolbar Architecture Assessment & Native Viewer Control Matrix

### Why the Current Approach Reproduces Inconsistencies
Today, `ViewerToolbar` (`src/components/viewer/shared/ViewerToolbar.tsx`) is a thin 3-slot `<div>` (`left`, `center`, `right`). Because it imposes no control contract, every viewer manually writes its own toolbar JSX, leading to:
- **Mixed button primitives:** `Copy` buttons use `Button` (`touchTarget44`), `Wrap` uses `ViewerToolbarButton` (`TOUCH_TARGET_COMPACT_CLASS`), and PDF/EPUB use raw ad-hoc `<button>` elements for `Prev/Next` and `A-/A+`.
- **Inconsistent label breakpoints & icons:** `Outline` hides its label at `< lg` in PDF, `< sm` in DOCX, and uses `List` + `"Contents"` in EPUB. PPTX mixes `h-4` and `h-3.5` icons in its fullscreen pill.
- **Broken mobile layout:** `< lg` uses `max-lg:overflow-x-auto`, hiding controls off-screen instead of wrapping cleanly.
- **Drifting feature parity:** PDF and DOCX evolved independently (DOCX lacks Page Nav and Fit Page, and uses a `0.15` zoom step / `2.0x` max vs PDF's `0.25` / `3.0x`).

### Fundamentally Better Architecture: Capability-Driven Unified Toolbar
Keeping the **3 shell archetypes**—Docked `ViewerToolbar`, Floating `ViewerFloatingPill`, and `MediaControlBar`—is still right because their interaction models differ. What changes is **how controls are declared and laid out**:

```mermaid
flowchart TD
  Specs["Viewer Capability Config (Typed Props)"] --> ToolbarEngine["Capability-Driven ViewerToolbar (Docked)"]
  Specs --> PillEngine["ViewerFloatingPill (Image + PPTX Fullscreen)"]
  subgraph SharedPrimitives["Shared Atomic Primitives (h-7, h-3.5 icons, purple active)"]
    PaneToggle["ViewerPaneToggle"]
    PageNav["ViewerPageNav"]
    ZoomCtrl["ViewerZoomControls (clickable % reset)"]
    SearchCtrl["ViewerSearchBar"]
    TintCtrl["ReadingTintToggle"]
    TabsCtrl["PreviewSourceTabs"]
    Actions["Wrap / Copy / Rotate / Fullscreen"]
  end
  ToolbarEngine --> SharedPrimitives
  PillEngine --> SharedPrimitives
  MediaViewers["Video & Audio Viewers"] --> MediaBar["MediaControlBar (Dedicated Media Shell)"]
```

- **One place for styling & mobile wrapping:** Every button shares `ViewerToolbarButton` (`h-7`, `h-3.5` icons, `--accent-purple-*` active tokens, uniform compact touch targets).
- **Balanced 2-row mobile layout without broken `Tab` order:** `ViewerToolbar` renders two semantic flow containers in natural DOM order (`primary` row: navigation/mode/zoom; `secondary` row: search/toggles/actions). On desktop (`md:` / `lg:`), both flow horizontally in one balanced bar (`justify-between`); on mobile (`< md`), they stack cleanly into **two centered/balanced rows** (`flex-wrap` with zero CSS `order-*` reordering across rows), while compacting verbose labels (`Outline`, `Notes`, `Thumbnails`, `Search`, `Copy`, `Wrap`, `Fit Width` → icon-only or compact `Fit W` / `Fit P` on `< sm`).
- **Same primitives in `'toolbar'` and `'pill'` variants:** PPTX docked mode and PPTX presentation fullscreen render the exact same `ViewerPageNav`, `ViewerZoomControls`, `ViewerPaneToggle`, and fullscreen toggle—differing only in `variant="toolbar"` vs `variant="pill"`.

### Complete Native Viewer Control Matrix (All 13 Categories)

| Viewer | Shell | Primary Group (Row 1 Mobile / Left-Center Desktop) | Secondary Group (Row 2 Mobile / Right Desktop) | Arrow Keys |
|---|---|---|---|---|
| **PDF** | Docked `ViewerToolbar` | `Outline` toggle, `PageNav` (`< [1] / N >`), `Zoom` (`Fit Width`, `Fit Page`, `-`, clickable `%`, `+`), `Rotate 90°` | `Search`, `ReadingTint` (`Original \| Cream \| Dark`) | `↑/↓` scroll (~64px), `←/→` prev/next page |
| **DOCX** | Docked `ViewerToolbar` | `Outline` toggle, `PageNav` (`< [1] / N >`), `Zoom` (`Fit Width`, `Fit Page`, `-`, clickable `%`, `+`) *(matches PDF layout; Rotate stays PDF-only)* | `Search`, `ReadingTint` (`Original \| Cream \| Dark`) | `↑/↓` scroll (~64px), `←/→` prev/next page |
| **EPUB** | Docked `ViewerToolbar` | `Contents` toggle (`PanelLeft`), `PageNav` (`< 1 / N >` chapter stepper), Font scale (`A-`, clickable `16px` reset, `A+`) | `Search`, `ReadingTint` (`Original \| Cream \| Dark`) | `↑/↓` scroll (~64px), `←/→` prev/next chapter |
| **PPTX** | Docked `ViewerToolbar` + Fullscreen `ViewerFloatingPill` | `PageNav` (`< 1 / N >`), `Zoom` (`Fit`, `-`, clickable `%`, `+`) | `Notes` toggle, `Thumbnails` toggle, `Fullscreen` *(same controls in fullscreen `pill`)* | `↑/↓` scroll when zoomed, `←/→` prev/next slide |
| **Image (+SVG)** | `ViewerFloatingPill` (+ Docked `ViewerToolbar` for SVG tabs) | Stage pill: `Zoom` (`Fit`, `-`, clickable `%`, `+`) \| `Rotate 90°`, `Fullscreen` *(no separate `100%` button)* | SVG bar: `Preview \| Source` tabs; in Source mode: `Wrap`, `Copy` | `↑/↓/←/→` pan zoomed image (~64px, clamped) |
| **Spreadsheet** | Docked `ViewerToolbar` + Bottom Sheet Tabs | Filter input (`Filter rows...`), dimensions badge (`R × C`), `Zoom` (`-`, clickable `%`, `+`) *(Phase 2)* | `Wrap`, `Copy CSV` *(no Reading Tint; sheet tabs use purple highlight without bottom border bar)* | `↑/↓/←/→` cell focus navigation *(Phase 2)* |
| **Markdown** | Docked `ViewerToolbar` | `Preview \| Source` tabs | `Search`, `Wrap` (Source only), `Copy` | `↑/↓` scroll, `←/→` horiz scroll (Source) |
| **Jupyter Notebook** | Docked `ViewerToolbar` | `N cells` meta badge | `Search` *(Wrap button removed)* | `↑/↓` scroll |
| **Code / Text** | Docked `ViewerToolbar` | Extension icon + badge, `N lines` meta | `Search`, `Wrap`, `Copy` | `↑/↓` scroll, `←/→` horiz scroll |
| **Web Markup** | Docked `ViewerToolbar` | `Preview \| Source` tabs, `Sandboxed` badge | `Wrap` (Source only), `Copy` | `↑/↓` scroll, `←/→` horiz scroll (Source) |
| **Video** | `MediaControlBar` (`overlay`) | Seek bar, Play, Elapsed/Remaining time | Mute, Volume, Speed, Fullscreen, Shortcuts (`lg+`) | Existing media shortcuts (`←/→` seek 5s) |
| **Audio** | `MediaControlBar` (`docked`) | Play, `-10s`, `+10s`, Elapsed/Remaining time, Seek bar | Mute, Volume, Speed, Shortcuts (`lg+`) *(Music icon badge removed from stage)* | Existing media shortcuts (`←/→` seek 5s) |
| **Unsupported** | None (cardless fallback) | — | — | — |

---

## User Review Required

> [!IMPORTANT]
> **Two-Phase Execution Gate:** Execute **Phase 1 (Track 1)** first, run full verification (`typecheck`, `lint`, `test`, `build`), and verify before starting **Phase 2 (Track 2 — Spreadsheet Fidelity Overhaul & Cell Navigation)**.

> [!NOTE]
> **Spreadsheet Reading Tint Decision:** Spreadsheets will **not** include the `[Original | Cream | Dark]` Reading Tint toggle. Applying CSS `filter` to wide/tall `<table>` elements risks GPU max-texture blanking and sticky-header glitches, and remapping colors in JS would re-introduce the palette forcing we are eliminating.

---

## Proposed Changes — Phase 1 (Track 1): Unified Viewer Chrome, Panes & Polish

### 1. Shared Viewer Toolbar Engine & Atomic Primitives

#### [NEW] `src/components/viewer/shared/viewerToolbarTypes.ts`
Pure `.ts` module (keeps `.tsx` files `react-refresh` clean per `docs/CODE_QUALITY.md`) defining the typed capability schema for `ViewerToolbar`:
- `PaneToggleCapability`: `{ active, onToggle, label, compactLabel?, ariaLabel, icon: 'outline' | 'notes' | 'thumbnails', testId? }`
- `PageNavCapability`: `{ current, total, onChange, editable?: boolean, ariaLabelPrefix: 'Page' | 'Slide' | 'Chapter', counterTestId? }`
- `ZoomCapability`: `{ label, onZoomOut, onZoomIn, onResetZoom?, canZoomOut, canZoomIn, onFitWidth?, isFitWidth?, fitWidthLabel?, fitWidthCompactLabel?, onFitPage?, isFitPage?, fitPageLabel?, fitPageCompactLabel?, readoutTestId? }`
- `FontScaleCapability` (for EPUB): `{ sizePx, minPx, maxPx, defaultPx, onDecrease, onIncrease, onReset }`
- `SearchCapability`: `{ open, onOpenChange, query, onQueryChange, matchCount, activeMatchIndex, onStepMatch, placeholder, ariaLabel, countTestId?, registerEscapeHandler? }`
- `CopyCapability`: `{ copied, onCopy, label?: string, copiedLabel?: string }`
- `WrapCapability`: `{ active, onToggle }`
- `RotateCapability`: `{ onRotate, title? }`
- `FullscreenCapability`: `{ active, onToggle }`
- `TintCapability`: `{ value: ReadingTint; onChange: (tint: ReadingTint) => void }`
- `ViewModeCapability`: `{ mode: PreviewSourceMode; onChange: (mode: PreviewSourceMode) => void }`
- `MetaCapability`: `{ key: string; content: ReactNode }` (strictly for read-only metadata pills/counters like `N cells`, `.py · 240 lines`, `Sandboxed`, or Spreadsheet filter/dimensions)

#### [NEW] `src/components/viewer/shared/ViewerPageNav.tsx`
Reusable `< [1] / N >` and `< 1 / N >` stepper built exclusively on `ViewerToolbarButton` (`h-7`, `h-3.5` icons) supporting both `'toolbar'` and `'pill'` variants. Replaces ad-hoc `<button>` controls in `PdfViewerView`, adds page stepping to `DocxViewerView`, replaces inline slide steppers in `SlideDeckViewerView` (both docked & fullscreen pill), and unifies EPUB's chapter indicator/stepper.

#### [MODIFY] `src/components/viewer/shared/ViewerZoomControls.tsx`
- Convert the percentage `<span>` readout into a clickable `ViewerToolbarButton` (when `onResetZoom` is provided) with `aria-label="Reset zoom to 100%"`, `title="Reset to 100%"`, tabular monospace text, and subtle hover/focus styling—matching `CourseTreeCanvas`'s click-percentage-to-reset UX.
- Support compact mobile labels (`Fit W` / `Fit P` on `< sm` when `fitWidthCompactLabel` / `fitPageCompactLabel` are supplied, keeping `Fit Page` visible on mobile rather than `hidden sm:inline-flex` so PDF/DOCX stay usable on phones).
- Keep uniform `h-7` height and `h-3.5` `ZoomOut`/`ZoomIn` icons in both `'toolbar'` and `'pill'` variants.

#### [MODIFY] `src/components/viewer/shared/ViewerToolbarButton.tsx`
- Guarantee uniform `h-7` height across both `iconOnly` and labeled buttons (`h-7 px-2` instead of `py-1` variance) so every button in a toolbar row aligns to the exact pixel.

#### [MODIFY] `src/components/viewer/shared/ViewerToolbar.tsx`
- Replace the raw `left`/`center`/`right` horizontal-scrolling bar (`max-lg:flex-nowrap max-lg:overflow-x-auto`) with the capability-driven renderer accepting `ViewerToolbarCapabilities`:
  - **Desktop (`md:+`):** Single balanced row (`flex items-center justify-between gap-2 px-3 py-1.5`) with Primary controls on the left/center and Secondary controls on the right.
  - **Mobile (`< md`):** Wraps cleanly into **2 visually balanced rows** (`flex flex-col gap-1.5 px-2.5 py-1.5 md:flex-row md:items-center md:justify-between`) where Row 1 holds primary navigation/zoom/mode controls (centered/space-between) and Row 2 holds search/toggles/actions (centered/space-between).
  - **Natural DOM Tab order:** Zero `order-*` CSS rules across rows—visual top-left to bottom-right order matches DOM order 1:1 on both mobile and desktop.
  - **Compacted labels on mobile:** Automatically hides redundant button text on `< sm` (showing crisp `h-3.5` icons + `aria-label`/`title`) for `Outline`, `Notes`, `Thumbnails`, `Search`, `Wrap`, `Copy`, while keeping concise labels (`Fit`, `Fit W`, `Fit P`, `Preview`, `Source`) legible.
  - **Standardized `Copy` button:** Renders via `ViewerToolbarButton` (not `Button`) so height, borders, and spacing match adjacent toolbar buttons.
  - Also export a companion `ViewerToolbarDivider` helper (or internal separator) so `ViewerFloatingPill` shares the exact same `h-4 w-px bg-[var(--border-subtle)]` divider.

---

### 2. Smooth Animated Side Panes & Fit Preservation

#### [MODIFY] `src/components/viewer/shared/ViewerSidePane.tsx`
Fix the root cause of instant open/close snapping and random animation failures:
- **Remove the early `if (!open) return null;` guard** that was unmounting `<ModalSideDrawer>` before its 200ms slide-out animation could run.
- **Mobile (`< md`):** Always render `<ModalSideDrawer open={open} ...>` so its built-in 200ms `translate-x` + backdrop fade animation works smoothly on every open **and** close (respecting `prefers-reduced-motion`).
- **Desktop (`md:+`):** Render a smooth animated container using CSS width + transform/opacity transitions (`transition-[width,opacity] duration-200 ease-out overflow-hidden`) with an inner fixed-width (`w-64` or `w-72`) panel that slides cleanly via `translate-x-0` / `-translate-x-4` (left) or `translate-x-4` (right):
  - When `open === false`, transition width to `w-0`, opacity to `opacity-0`, border to `border-0`, and apply `inert` / `aria-hidden="true"`.
  - Deduplicate `Escape` handling: remove duplicate `registerEscapeHandler` effects in `SlideDeckViewerView` and `EpubViewerView` and handle `Escape` cleanly in `ViewerSidePane`.
  - Wrap `onClose` in a ref inside `ViewerSidePane` so unstable inline `() => setOpen(false)` callbacks never churn `useEffect` registrations.

#### [MODIFY] `src/components/ui/ModalSideDrawer.tsx`
- Fix the open-frame glitch when `open` transitions from `false → true` while already mounted (ensuring `mounted` becomes `true` first, then `visible` transitions on the next animation frame cleanly without flickering), and confirm `prefers-reduced-motion` bypasses timers cleanly.

---

### 3. Shared Keyboard Scroll & Navigation Hook

#### [NEW] `src/components/viewer/shared/useViewerKeyboardScroll.ts`
Shared hook so keyboard arrows work immediately on modal open without requiring an inner click first:
- Listens on `window` `keydown` while `enabled` is true; ignores events when `isTypingTarget(e.target)` or when `ctrlKey` / `metaKey` / `altKey` is pressed, or when a nested dialog/popover is open.
- **Vertical scroll (`ArrowUp` / `ArrowDown`):** Calls `scrollEl.scrollBy({ top: ±64, behavior: prefersReducedMotion ? 'auto' : 'smooth' })` when `scrollEl` is vertically scrollable (`scrollHeight > clientHeight`), preventing default browser jump.
- **Horizontal scroll (`ArrowLeft` / `ArrowRight`):** Either invokes optional `onPrevPage` / `onNextPage` (for paged viewers: PDF, DOCX, EPUB, PPTX) OR scrolls horizontally by `±64px` (for continuous viewers like Code/Markdown Source/Web Source when `scrollWidth > clientWidth`).
- **Canvas pan callback mode (for `ImageViewerView`):** Accepts optional `onPanStep(dx, dy)` callback so all 4 arrows pan zoomed images smoothly by `±64px`.

---

### 4. Per-Viewer Migrations, Parity & Bug Fixes (Phase 1)

#### [MODIFY] `src/components/viewer/pdf/PdfViewerView.tsx`
- Migrate toolbar to capability-driven `ViewerToolbar`: `paneToggle` (`Outline`), `pageNav` (`< [page] / N >`), `zoom` (`Fit Width`, `Fit Page`, `-`, clickable `%` → `100%`, `+`), `rotate`, `search`, `tint`.
- Wire `useViewerKeyboardScroll` (`ArrowUp`/`ArrowDown` scroll `scrollContainerEl` by `64px`; `ArrowLeft`/`ArrowRight` + `PageUp`/`PageDown` step pages).
- **Smooth Fit-on-pane-open without canvas thrash:** When `scrollContainerEl` resizes smoothly during the 200ms desktop `ViewerSidePane` slide animation, debounce `viewportBox` commits (~120ms trailing debounce) so `PdfPageCanvas` doesn't cancel/re-render canvases repeatedly mid-slide, while snapping accurately to Fit Width / Fit Page once settled.
- Replace local duplicate `isTypingTarget` helper with shared `@/lib/domEvents` `isTypingTarget`.

#### [MODIFY] `src/components/viewer/document/DocxViewerView.tsx`
- **Toolbar parity with PDF:** Migrate to the exact same `ViewerToolbar` capability set (minus `rotate`):
  - `paneToggle` (`Outline`)
  - **NEW `pageNav` (`< [page] / N >`):** Query rendered `section.docx` page elements from `renderedEl`, track `currentPage` on scroll (matching PDF's 25%-viewport-offset logic), and implement `scrollToPage(n)` via `scrollIntoView({ block: 'start' })` + editable page input.
  - **NEW `Fit Page` + matching zoom constants:** Align `MIN_ZOOM = 0.25`, `MAX_ZOOM = 3`, `ZOOM_STEP = 0.25` with PDF; add `fit-width` / `fit-page` / `custom` modes (measuring first `section.docx` width & height for `Fit Page`) and clickable `%` reset to `100%`.
  - **Fix Fit-on-pane-open padding math:** Measure `viewportEl.clientWidth` minus actual horizontal padding (`40px` on `sm:+`, `24px` on `< sm`) so Fit Width never produces a horizontal scrollbar when the Outline pane opens or closes.
- Wire `useViewerKeyboardScroll` (`ArrowUp`/`ArrowDown` scroll `viewportEl` by `64px`; `ArrowLeft`/`ArrowRight` + `PageUp`/`PageDown` step DOCX pages).

#### [MODIFY] `src/components/viewer/slides/SlideDeckViewerView.tsx`
- **Fix Speaker Notes flicker & Fit-on-pane-open:**
  - Separate `fullscreenRootRef` (outer `pptx-stage` for Fullscreen API) from `slideViewportRef` (the inner flex-1 slide canvas wrapper next to `ViewerSidePane` and above Thumbnails).
  - Attach `ResizeObserver` to `slideViewportRef` instead of outer `pptx-stage` so opening Speaker Notes (right) or Thumbnails (bottom) smoothly recalculates `fitWidthPx`—eliminating horizontal overflow/scrollbar flicker and guaranteeing Fit stays fitted.
  - Remove duplicate `notesOpen` `registerEscapeHandler` effect (handled cleanly by `ViewerSidePane`) and memoize `handleCloseNotes`.
- **Smooth Thumbnails pane animation:** Animate the bottom Thumbnails strip height/opacity (`transition-[max-height,opacity] duration-200 ease-out`) with `inert` when closed so all panes in PPTX slide smoothly.
- **Unify docked toolbar & fullscreen `ViewerFloatingPill`:**
  - Migrate docked toolbar to capability-driven `ViewerToolbar`: `pageNav` (`< 1 / N >`), `zoom` (`Fit`, `-`, clickable actual `%` instead of `"Fit"`, `+`), `paneToggle` (`Notes`), `paneToggle` (`Thumbnails`), `fullscreen`.
  - Anchor the fullscreen `ViewerFloatingPill` to the fixed outer stage (outside the `overflow-auto` slide container) so it never scrolls with a zoomed slide.
  - Render the slide deck's controls inside `ViewerFloatingPill` using the exact same shared atomic primitives in `variant="pill"` mode (`ViewerPageNav`, `ViewerZoomControls`, `ViewerToolbarButton` for Notes, Thumbnails, Exit Fullscreen) with uniform `h-3.5` icons and `h-4 w-px` dividers.
- Wire `useViewerKeyboardScroll` (`ArrowUp`/`ArrowDown` scroll slide viewport when zoomed past Fit; `ArrowLeft`/`ArrowRight` step slides).

#### [MODIFY] `src/hooks/useCanvasViewport.ts` & `src/components/viewer/image/ImageViewerView.tsx`
- Add `panBy(dx: number, dy: number)` to `useCanvasViewport` (clamped to current pan bounds via `clampPanFor`, updating `liveRef` and `pan` state so `transition-transform duration-150` smoothly animates arrow steps).
- In `ImageViewerView`:
  - **Remove the standalone `100%` button** and pass `onResetZoom={handleZoom100}` to `ViewerZoomControls` so clicking the percentage readout itself resets to `100%` (and highlights purple when at `100%` in manual scale mode).
  - Bind `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` via `useViewerKeyboardScroll` (`onPanStep`) so pressing arrows pans a zoomed image (`±64px`).
  - Migrate the SVG top bar (`Preview | Source`, `Wrap`, `Copy`) to capability-driven `ViewerToolbar`.

#### [MODIFY] `src/components/viewer/document/EpubViewerView.tsx`
- Migrate toolbar to capability-driven `ViewerToolbar`: `paneToggle` (`Contents`, using `PanelLeft` for icon consistency with PDF/DOCX), `pageNav` (`< 1 / N >` chapter stepper), `fontScale` (`A-`, clickable `16px` reset button, `A+`), `search`, `tint`.
- Remove duplicate `tocOpen` escape registration (delegated to `ViewerSidePane`).
- Wire `useViewerKeyboardScroll` (`ArrowUp`/`ArrowDown` scroll chapter by `64px`; `ArrowLeft`/`ArrowRight` step chapters).

#### [MODIFY] `src/components/viewer/markdown/NotebookViewerView.tsx`
- **Remove the unnecessary `Wrap` button** and `wordWrap` state/prop drilling completely.
- Migrate toolbar to capability-driven `ViewerToolbar` (`meta`: `N cells`, `search`).
- Wire `useViewerKeyboardScroll` (`ArrowUp`/`ArrowDown` scroll notebook).

#### [MODIFY] `MarkdownViewerView.tsx`, `CodeTextViewerView.tsx`, `WebMarkupViewerView.tsx`
- Migrate all three (`src/components/viewer/markdown/MarkdownViewerView.tsx`, `src/components/viewer/code/CodeTextViewerView.tsx`, `src/components/viewer/web/WebMarkupViewerView.tsx`) to capability-driven `ViewerToolbar` (unifying `Copy` via `ViewerToolbarButton`, balanced 2-row mobile wrapping).
- Wire `useViewerKeyboardScroll` (`ArrowUp`/`ArrowDown` + `ArrowLeft`/`ArrowRight` horizontal scroll in source/code views).

#### [MODIFY] `src/components/viewer/player/AudioPlayerView.tsx`
- **Remove the circular `Music` icon badge** and unused `Music` import, leaving the clean cardless studio deck (title, "Audio Material" subtitle, circular CTA Play/Pause button, `AudioVisualizer`, and docked `MediaControlBar`).

#### [MODIFY] `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx` *(Phase 1 portion)*
- Migrate toolbar to capability-driven `ViewerToolbar` (consistent `Copy CSV` button + 2-row mobile wrap).
- **Remove the violet bottom accent bar** (`border-b-2 border-[var(--accent-purple)]`) from the active sheet tab, keeping only the violet highlight (`bg-[var(--accent-purple-soft-bg)] text-[var(--accent-purple-text)] font-semibold`).

#### [MODIFY] Docs & Metadata *(Phase 1)*
- Update `docs/DESIGN.md` §3.4 (document capability-driven `ViewerToolbar`, balanced 2-row mobile wrap, clickable `%` reset, animated `ViewerSidePane`, updated Audio deck without icon badge, keyboard arrow conventions).
- Update `docs/COMPONENTS.md` (register `ViewerPageNav`, `viewerToolbarTypes`, `useViewerKeyboardScroll`, `panBy` on `useCanvasViewport`).
- Update `docs/CHANGELOG.md` under `## [2.9.0]` and sync `package.json` / `package-lock.json` to `"2.9.0"`.

---

## Proposed Changes — Phase 2 (Track 2): Spreadsheet Fidelity Overhaul, Zoom & Cell Navigation

*(Executed in a clean context window after Phase 1 is verified and signed off.)*

### 1. Zero-Dependency OOXML & ODS Parser Decomposition & Fidelity Upgrade

`workbookParser.ts` is currently 1,041 lines (exceeding the ~300–450 line soft limit in `docs/CODE_QUALITY.md`). Decompose it into focused, well-tested modules under `src/components/viewer/spreadsheet/`:

#### [MODIFY] `src/components/viewer/spreadsheet/csvParser.ts`
Extend `SpreadsheetCellStyle` and `ParsedSheet` with safe, validated style & geometry metadata:
- `SpreadsheetCellStyle`: `bgColor?`, `textColor?`, `bold?`, `italic?`, `underline?`, `strike?`, `fontSizePt?`, `hAlign?: 'left' | 'center' | 'right'`, `vAlign?: 'top' | 'middle' | 'bottom'`, `wrapText?: boolean`, `borders?: { top?, right?, bottom?, left? }` (validated style + safe hex color).
- `ParsedSheet`: optional `colWidthsPx?: number[]`, `rowHeightsPx?: Record<number, number>`, `hasAuthorStyles?: boolean`.

#### [NEW] `src/components/viewer/spreadsheet/xlsxTheme.ts`
- Parse `xl/theme/theme1.xml` (`<a:clrScheme>`: `lt1`, `dk1`, `lt2`, `dk2`, `accent1`–`accent6`, `hlink`, `folHlink`, handling both `<a:srgbClr>` and `<a:sysClr lastClr="...">`).
- Implement OOXML HSL `tint` application (`applyOoxmlTint(hex, tint)`) so light-tinted Excel headers, banded table rows, and pastel fills match Excel faithfully instead of rendering saturated primary colors.
- Support Excel's standard 64-entry `indexed` color table (`indexed="0"`–`63`) and `auto` color handling.
- Strict `/^#[0-9a-f]{6}$/i` validation on every output color (per `docs/CODE_QUALITY.md` §6).

#### [NEW] `src/components/viewer/spreadsheet/xlsxNumberFormat.ts`
- Expand built-in + custom OOXML `numFmt` formatting beyond `general`/`date`/`percentage`:
  - Thousands separators (`#,##0`, `#,##0.00`), fixed decimals (`0.00`), currency symbols (`$`, `€`, `£`, `¥`, `[$...]`), accounting/negative parentheses `(1,234.56)`, scientific (`0.00E+00`), and date/time patterns (`yyyy-mm-dd`, `mm/dd/yyyy`, `dd/mm/yyyy`, `hh:mm`).

#### [NEW] `src/components/viewer/spreadsheet/xlsxStyles.ts`
- Parse `xl/styles.xml` with `themeColors` from `xlsxTheme.ts`:
  - `fonts` (color + tint, bold, italic, underline, strike, font size `sz`)
  - `fills` (solid `fgColor` + tint; ignore `none` / `gray125` boilerplate)
  - `borders` (`thin`, `medium`, `thick`, `dashed`, `dotted`, `double` + border color)
  - `cellStyleXfs` inheritance + `cellXfs` (`alignment`: `horizontal`, `vertical`, `wrapText`; `applyFill`/`applyFont`/`applyBorder`/`applyAlignment`)

#### [NEW] `src/components/viewer/spreadsheet/odsParser.ts`
- Extract ODS parsing from `workbookParser.ts` and additionally parse `styles.xml` (not just `content.xml`) so named styles, `parent-style-name` inheritance, borders, text alignment, `wrap-option="wrap"`, column widths, and row heights render faithfully.

#### [MODIFY] `src/components/viewer/spreadsheet/workbookParser.ts`
- Slim coordinator (<350 lines): zip-bomb caps (`25 MB` compressed / `100 MB` uncompressed / `2,000` entries), `Reader.close()`, XLSX `<cols><col width="...">` and `<row ht="...">` extraction, `<sheetData>` + `<mergeCells>` parsing delegating styles/themes/number-formats/ODS to the dedicated modules.

---

### 2. Faithful White Sheet Canvas, Zoom & 4-Way Arrow Cell Navigation

#### [MODIFY] `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx`
- **Faithful white spreadsheet surface (Light & Dark independent):**
  - Keep `ViewerToolbar` and the bottom Sheet Tabs bar styled with Trillis semantic tokens (Light & Dark), while rendering the worksheet viewport itself as a faithful spreadsheet canvas using dedicated semantic CSS variables (`--viewer-sheet-bg`, `--viewer-sheet-ink`, `--viewer-sheet-header-bg`, `--viewer-sheet-header-ink`, `--viewer-sheet-grid`) so we maintain zero hardcoded hex colors in TSX and exact `:root`/`.dark` token parity per `docs/DESIGN.md`.
  - Remove forced `isHeaderRow` (`Row 0`) background/bold styling on `.xlsx`/`.ods` sheets and remove the JS luminance color-overwriting hack—render authored cell `bgColor`, `textColor`, `borders`, `hAlign`, `vAlign`, `fontSizePt`, `bold`, `italic`, `underline`, `strike`, `wrapText`, `colWidthsPx`, and `rowHeightsPx` faithfully.
  - Respect authored cell `wrapText` automatically; keep the toolbar `Wrap` toggle as an override for unstyled CSV/TSV or long cells.
- **Zoom (`50%–200%`, 10% or 25% steps, clickable `%` reset to `100%`):**
  - Plug `zoom` capability directly into the Phase 1 `ViewerToolbar`.
  - Scale `fontSize`, `colWidthsPx`, `ESTIMATED_ROW_HEIGHT_PX`, and cell padding proportionally so `position: sticky` headers and virtualized row windowing stay rock-solid across browsers.
- **4-Way Arrow-Key Cell Focus & Navigation:**
  - Track `focusedCell: { rowIdx: number; colIdx: number } | null` (in display row order). Clicking any cell focuses it with a crisp purple cell outline (`ring-2 ring-inset ring-[var(--accent-purple)]`); pressing any arrow key when no cell is focused starts at `(0, 0)` (cell `A1`).
  - `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` move cell focus, skipping covered cells inside merged ranges properly and scrolling the focused cell smoothly into view (accounting for virtualized row windowing + sticky header offsets).
  - `Home` / `End` jump to start/end of row; `Escape` clears cell focus (registered cleanly via `registerEscapeHandler`).

#### [MODIFY] `src/index.css` & Docs *(Phase 2)*
- Add semantic `--viewer-sheet-{bg,ink,header-bg,header-ink,grid}` token pairs in `:root` and `.dark` (kept light-paper faithful in both modes, preserving exact 1:1 `:root`/`.dark` parity per `docs/CODE_QUALITY.md` §4).
- Update `docs/COMPONENTS.md`, `docs/DESIGN.md`, `docs/CHANGELOG.md` (`## [2.10.0]`), and sync `package.json` / `package-lock.json`.

---

## Verification Plan

### Automated Tests
Run after **Phase 1** and again after **Phase 2**:
```powershell
npm run typecheck
npm run lint
npm run test
npm run build
```

**Targeted unit & integration test updates/additions:**
- **Phase 1:**
  - `src/components/viewer/shared/__tests__/ViewerSharedPrimitives.test.tsx`: capability-driven `ViewerToolbar` rendering & DOM Tab order, clickable `%` zoom reset, `ViewerPageNav`, `ViewerSidePane` animated mount/unmount & `inert` state, `useViewerKeyboardScroll`.
  - `src/components/viewer/pdf/__tests__/PdfViewerView.test.tsx` & `src/components/viewer/document/__tests__/DocxViewerView.test.tsx`: identical toolbar controls (minus Rotate on DOCX), DOCX Page Nav + Fit Page, arrow-key vertical scroll & left/right page nav, Fit recalculation when Outline opens.
  - `src/components/viewer/slides/__tests__/SlideDeckViewerView.test.tsx`: inner-viewport Fit recalculation when Notes/Thumbnails open, no duplicate Escape handler churn, fullscreen `ViewerFloatingPill` controls & stage anchoring.
  - `src/components/viewer/image/__tests__/ImageViewerView.test.tsx` & `src/components/__tests__/MaterialViewerModal.test.tsx`: removal of standalone `100%` button, clicking `%` resets to `100%`, 4-way arrow-key panning.
  - `src/components/viewer/markdown/__tests__/NotebookViewerView.test.tsx`: verify `Wrap` button is removed.
  - `EpubViewerView.test.tsx`, `MarkdownViewerView.test.tsx`, `CodeTextViewerView.test.tsx`, `WebMarkupViewerView.test.tsx`: updated toolbar assertions & arrow-key scroll.
  - Audio player test check: confirm `Music` icon badge is removed without breaking play/visualizer/controls.
- **Phase 2:**
  - `src/components/viewer/spreadsheet/__tests__/workbookParser.test.ts`: tests for `theme1.xml` resolution, HSL `tint`, `indexed` colors, borders, alignment, `wrapText`, column widths, row heights, currency/decimal/thousands number formats, ODS `styles.xml` inheritance, and safe hex validation.
  - `src/components/viewer/spreadsheet/__tests__/SpreadsheetViewerView.test.tsx`: faithful white sheet canvas rendering, zoom controls (`50%–200%` + clickable `%` reset), 4-way arrow-key cell navigation (including merged cells & Escape clear), and active sheet tab without bottom accent border.

### Manual Verification (Mobile `375px`, Tablet `768px`, Desktop `1280px` — Light & Dark Modes)
- **Phase 1 Gate:**
  - Verify all docked viewer toolbars wrap into 2 balanced rows on `375px` with zero horizontal scroll and natural left-to-right, top-to-bottom `Tab` order.
  - Verify PDF and DOCX toolbars look and behave identically (with Rotate on PDF only).
  - Verify opening/closing Outline (PDF/DOCX), Contents (EPUB), and Speaker Notes / Thumbnails (PPTX) slides smoothly on both desktop and mobile without flicker, and keeps content fitted when `Fit` / `Fit Width` / `Fit Page` is active.
  - Verify PPTX presentation fullscreen floating pill matches Image viewer's pill styling, never scrolls with zoomed slides, and provides Slide Nav, Fit/Zoom, Notes, Thumbnails, and Exit Fullscreen.
  - Verify clicking the zoom `%` resets to `100%` everywhere (and Image viewer has no extra `100%` button).
  - Verify `ArrowUp`/`ArrowDown` scroll all documents & pan zoomed images immediately on open, and `ArrowLeft`/`ArrowRight` step pages/chapters/slides on PDF/DOCX/EPUB/PPTX.
  - Verify Jupyter Notebook has no Wrap button, Audio viewer has no top Music icon badge, and Spreadsheet sheet tabs show only the violet highlight without a bottom accent bar.
- **Phase 2 Gate:**
  - Open real `.xlsx`, `.ods`, `.csv`, and `.tsv` files in both Light and Dark modes and verify colors, tints, borders, alignment, column widths, merged cells, and currency/percent/date formats stay faithful to the source.
  - Test zooming spreadsheets in/out and clicking `%` to reset to `100%` with sticky headers intact.
  - Test clicking cells and navigating with all 4 arrow keys across regular cells, merged cells, and large scrollable sheets.
