# Design System & UI Rules

Central design principles, visual scales, and reusable component blueprints. For the complete inventory of shared components, hooks, and utilities, see [`COMPONENTS.md`](./COMPONENTS.md). For schema invariants and persistence keys, see [`DATA_MODEL.md`](./DATA_MODEL.md).

---

## 1. Palette, Surfaces & Theme Sources

- **Token-first rule:** Build with the **99** semantic CSS variable pairs in `src/index.css` and the palettes in `src/lib/theme.ts` (`ROADMAP_COLORS`, `DARK_ROADMAP_SVG_COLORS`, `RESOURCE_BADGE_STYLES`). Never hardcode `slate-*`, `dark:bg-[#...]`, or one-off hex colors. Restrict inline `style={{}}` strictly to dynamic runtime geometry or CSS variables (pan/zoom transforms, filter opacity, progress widths, popover clamping, image zoom widths, and measured sticky offsets).
- **Sources of truth (inspect code; do not duplicate literals in docs):**
  - Semantic CSS variables (`--accent-purple-border`, `--viewer-cream-*`, `--viewer-checker-*`, `--viewer-sheet-*`), `.dark` overrides, `.dashed-box`, `.recommended-group-box`, `.link-dotted`, `.editor-entry-*`, `.roadmap-svg`, `.font-roadmap`, `.viewer-dotted-canvas`, `.viewer-tint-cream`, `.viewer-tint-dark`, `.viewer-range-slider`, `prefers-reduced-motion`, and global `--scrollbar-*` rules: `src/index.css`
  - Pre-paint `.dark` FOUC guard and `<body>` base classes: `index.html`
  - Theme mode store (`'light' | 'dark' | 'system'`): `src/store/useThemeStore.ts` & `src/store/ThemeProvider.tsx`
  - SVG palette & resource badge styles: `src/lib/theme.ts`
  - SVG tree geometry & label wrapping: `src/lib/layoutTree.ts`

### 4-Tier Neutral Surface Hierarchy (Light & Dark)
| Tier | Token(s) | Used For |
|---|---|---|
| **Canvas** | `--surface-canvas` | Page background (`<body>` and `<main>`). Keep `index.html` `<body>` pre-CSS classes synced with `--surface-canvas` and `--text-primary` in both modes. |
| **Surface-1** | `--surface-1` | Primary cards, `CourseHeader`, `ProgressStrip`, `EditorStickyBar`, modals (`ModalShell`), drawers (`DrawerShell`), and `.roadmap-canvas-frame`. |
| **Surface-2 / Elevated Headers** | `--surface-2`, `--surface-chapter-header`, `--surface-editor-header` | Checklist spine headers (`--surface-chapter-header`), editor card headers (`--surface-editor-header`), nested toolbars (`MediaControlBar`), close buttons, and secondary chips. |
| **Inset Controls** | `--surface-inset` | Form inputs (`fieldInputClass`), filter pill trays, upload dropzones, and `CodeBlock` / syntax-highlighted previews (`--syntax-*`), paired with `--border-strong` or `--border-subtle`. |

- **Global chrome exceptions & scrollbars:**
  - `Navbar` (`src/components/Navbar.tsx`) stays sticky (`sticky top-0 z-40`) and dark (`bg-slate-900 text-white`) in **both** Light and Dark modes, rendering the inline light SVG logo (`TrillisLogo` from `assets/Trillis-White-Tile-ondark.svg`) alongside `BRAND.shortName`, a Violet-Purple (`from-violet-600 to-purple-600`) `+ New Course` CTA, and `text-violet-400` `Bookmark` icon. All other surfaces support both themes.
  - Global custom scrollbars (`--scrollbar-*` + `color-scheme: light` / `dark` in `src/index.css`) keep scrollable containers cohesive across Chromium/WebKit and Firefox.

### Semantic Accents
- **Violet-Purple (`--cta-bg`, `--accent-purple`, `--accent-purple-soft-bg`, `--recommended-*`):** Primary CTAs, bookmarks, `CourseCard` active progress bars (`1%–99%`), utility dialog icon badges, and Recommended containers.
- **Amber (`--tag-amber-*`, `--accent-amber`, `.editor-entry-amber`):** Chapters (tags, drawers, `<100%` progress, editor focus).
- **Burnt Peach (`--tag-peach-*`, `--accent-peach`, `.editor-entry-peach`):** Sub-lessons (tags, drawers, editor focus).
- **Teal (`--tag-teal-*`, `--accent-teal`, `.editor-entry-teal`):** Supplements (tags, drawers, editor focus).
- **Status Tokens:** Green `Done` / `Passed` / `100%` (`--status-done-*`, `--accent-done`), Purple `Learning` (`--status-learning-*`), Slate `Skipped` (`--status-skipped-*`), Orange `Warning` / `Flag` / `1%–99%` `ProgressStrip` badge (`--status-warning-*`), Blue `Info` (`--status-info-*`), and Red `Danger` / `Not Passed` (`--status-danger-*`, `--danger-solid-*`).

---

## 2. Visual Scales & Interaction States

### Typography & Math
- **Font families:** System sans-serif body stack (`src/index.css`); `.font-roadmap` (`Balsamiq Sans` bundled via `@fontsource/balsamiq-sans`, no external Google Fonts) for SVG tree labels and checklist/drawer roadmap titles; `font-mono` for course codes, slugs, IDs, position tags, percentages, file sizes, `<kbd>` keycaps, and code/JSON blocks.
- **Type scale:**
  - `text-[11px]`: Uppercase `tracking-wider` micro-labels, `<kbd>` keycaps, position/status tags, form hints, and inline `role="alert"` errors (keep `>= 11px`; reserve `text-[10px]` only for tight option/prerequisite keycaps).
  - `text-xs` (`12px`): Form labels, compact inputs (`xs`), secondary metadata, dense toolbar actions.
  - `text-sm` (`14px`): Standard body copy, standard inputs (`sm`), tabs, drawer/checklist rows.
  - `text-base` (`16px`) / `text-lg` (`18px`): Dialog titles (`DialogHeader`), card/drawer section headings.
  - `text-xl`–`text-3xl`: Page titles (`text-3xl sm:text-5xl` for `CatalogPage` hero `h1`).
- **Math rendering:** Render inline (`$...$`, `\(...\)`) and display (`$$...$$`, `\[...\]`) LaTeX everywhere assessment prompts, choices, hints, explanations, previews, and drawer study notes (`DrawerNotesCard`) appear using `RichMathText` (`trust: false`, lazy-loaded KaTeX CSS).

### Spacing, Radii, Shadows & Z-Index
- **Spacing:** Standard Tailwind 4px grid (`gap-1.5`/`2`/`3`/`4`, `px-3`/`4`/`6`, `py-1.5`/`2`/`3`, section stacks `space-y-5`/`6`/`8`). Where `TOUCH_TARGET_44_CLASS` expands `< sm` hit boxes, widen adjacent toolbar gaps (`max-sm:gap-4`); for dense reorder/header rows, use `TOUCH_TARGET_COMPACT_CLASS` with `max-sm:gap-1.5`.
- **Border Radii:**
  - `rounded-sm`: `ResourceBadge`, `ResourceKindSelect`.
  - `rounded` (`4px`): Position/status tags, inline badges, `<kbd>`, `DangerButton`, `xs` inputs, filter pills.
  - `rounded-md` (`6px`): `Button`, `sm` inputs, segmented controls, active TOC indicators.
  - `rounded-lg` (`8px`): Surface cards, compact `ModalShell` dialogs, `EmptyState`, collapsible sections, `MediaControlBar`.
  - `rounded-xl` (`12px`): `.roadmap-canvas-frame`, full-height workspace modals, documentation sections.
  - `rounded-full`: Circular `DialogHeader` icon badges, pill CTAs, score badges, status circles.
- **Shadows:** `shadow-xs` (surface cards & checklist containers), `shadow-lg` (floating menus/popovers, `QuickStatusPill`, `ErrorBoundary`, `ModalLoadingFallback`), `shadow-2xl` (`ModalShell` and `DrawerShell`).
- **Z-Index Layers:**
  - `z-[5]`: Lesson-nested `SupplementEditorCard` sticky header.
  - `z-10`: `LessonEditorCard` & chapter-nested `SupplementEditorCard` sticky headers; `CourseCard` top action row.
  - `z-20`: `ChapterEditorCard` & spine `SupplementEditorCard` sticky headers.
  - `z-30`: Page-level sticky bars (`EditorStickyBar`, mobile `DataFormatsPage` section bar).
  - `z-40`: Global sticky `Navbar`, `EditorStickyBar` `+ Add` dropdown, and `DrawerShell` backdrop.
  - `z-[45]`: `DrawerShell` slide-over panel (above `Navbar`, below modals).
  - `z-50`: `ModalShell` / `ModalLoadingFallback`, `QuickStatusPill`, and `Skip to main content` link.

### Interactive State Matrix
| State | Required Treatment |
|---|---|
| **Default** | Semantic `--surface-*` / `--text-*` / `--border-*` meeting WCAG 2.1 AA contrast (`>= 4.5:1` text, `>= 3:1` UI) in Light and Dark modes. |
| **Hover** | Neutral controls use `--surface-hover`; primary/solid/danger actions use `--cta-bg-hover` / `--solid-bg-hover` / `--danger-solid-bg` + `--danger-solid-text`; icon-only card actions (`ghostIconButtonClass`) shift icon color without hover backgrounds; links use `.link-dotted` dotted underlines (`a.link-dotted` gets `cursor: pointer`, while `<button>` triggers that open modals keep default cursor); SVG nodes use `--svg-*-hover`. |
| **Focus-visible** | `focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]` (or scoped `--accent-amber`/`peach`/`teal` inside `.editor-entry-*`). `.link-dotted` reveals its dotted underline on `:focus-visible`. `ModalShell` and `DrawerShell` focus the dialog container via `initialFocusRef` so close buttons do not flash a focus ring on mouse open. |
| **Disabled** | `disabled:cursor-not-allowed` with `disabled:opacity-50` (`Button`, inputs) or `disabled:opacity-35` (`DangerButton`). |
| **Active / Selected** | Bottom underline (`border-[var(--accent-purple)]`) for page tabs; `--solid-bg` + `--solid-text` for multi-option segmented/filter trays (`SegmentedFilterTray`, `PreviewSourceTabs`, `ReadingTintToggle`); `--accent-purple-soft-bg` + `--accent-purple-border` + `--accent-purple-text` for standalone binary toggles (`ViewerToolbarButton`, `ZoomControls`, `AssessmentPreviewPane` `"Show Answer Key"`); `.node-highlighted` (`--svg-edge-color`) on SVG nodes. |
| **Touch targets (`< sm`)** | Maintain `>= 44px` vertical hit height without bloating desktop density: `TOUCH_TARGET_44_CLASS` (`44×44px` `::after`) for standalone icon/compact controls; `TOUCH_TARGET_COMPACT_CLASS` (`-inset-x-0.5 × 44px`) for tightly spaced action/reorder rows. |

---

## 3. Component & Layout Blueprints

### 3.1 Pages & Containers
- **App shell (`src/App.tsx`):** Persistent sticky `Navbar` (`h-16`) above `<main className="min-h-[calc(100vh-64px)] bg-[var(--surface-canvas)] text-[var(--text-primary)]">`. Unmatched routes (`*`) render `NotFoundPage` (`CourseNotFoundView`).
- **Container widths:**
  - `mx-auto max-w-5xl px-4 sm:px-6`: Standard application pages (`Navbar`, `CatalogPage`, `CourseHeader`, `CoursePage`, `CourseEditorPage`, `EditorStickyBar`).
  - `mx-auto max-w-6xl px-4 sm:px-6` (with TOC) / `max-w-4xl` (without TOC): Content-only documentation and guide pages (`ContentPageLayout` — used by `DataFormatsPage`, `QuickStartPage`, and future content-only pages like `About Us`, `Changelog`, and `FAQ`).
- **Content-page convention (`ContentPageLayout`, `ContentSection`, `ThemedScreenshot`, `useScrollSpy`):**
  - Wrap content-only pages in `ContentPageLayout` (back link `"All Courses"`, eyebrow pill, `h1` + lead description, optional `tocItems` + `shortTitle`).
  - Render every section inside `ContentSection` (`surface-1` card with `border-subtle` across **all** viewports—desktop, tablet, and mobile—and `scroll-mt-32 lg:scroll-mt-24` clearance) to prevent layout/surface drift on `< lg`.
  - On `lg:+`, render a sticky `top-20` left TOC sidebar with an accent-colored (`--accent-purple-soft-bg` / `--accent-purple-text`) sliding indicator. On `< lg`, render an inline `"On this page"` TOC card in the intro and reveal the `fixed top-16 z-30` collapsible breadcrumb jumper only after scrolling past the inline TOC (so two TOCs never appear on screen simultaneously).
  - Use `ThemedScreenshot` for theme-aware Light/Dark screenshot pairs (`dark:hidden` / `hidden dark:block` resolved against `import.meta.env.BASE_URL`).
- **Page anatomy:**
  - **Back navigation:** `.link-dotted` `<Link>` with `ArrowLeft` (`h-4 w-4 shrink-0`) above the page title.
  - **Vertical rhythm:** `py-6` or `py-8` outer padding; `space-y-5` / `space-y-6` / `space-y-8` between sections.
  - **Sticky sidebars / TOCs:** Clear the `h-16` `Navbar` with `sticky top-20` on desktop (`lg:+`), reveal the `fixed top-16 z-30 lg:hidden` collapsible jumper on scroll when an inline TOC is present, and apply `scroll-mt-32 lg:scroll-mt-24` to anchor targets.
  - **Not-found / error states:** Reuse `CourseNotFoundView` for missing courses or 404 routes.
  - **Container title placement:** Place headings **inside** self-contained widget/panel cards whose border defines the module (`Table of Contents`, `Recommended Prerequisites`, `ProgressSummaryCard`, Notes card, `Course Metadata`) and header-band cards (`RecommendedGroupBox`, `ChecklistSpineCard`, `EditorCardHeader`). Place headings **outside** above collection/list shells (`DrawerChildList`, `MaterialList` / `EmptyState`) where the inner box holds only row items or a dashed empty state.

### 3.2 Buttons & Action Controls
Use shared primitives from `src/components/ui/buttonStyles.ts`, `Button.tsx`, `DangerButton.tsx`, and `FilePickerButton.tsx` instead of ad-hoc `<button>` styling:

| Primitive / Variant | When to Use | Key Styling |
|---|---|---|
| `Button` `variant="primary"` | Main Violet-Purple CTA (Save, Create, Submit, Confirm external link). | `--cta-bg`, `--cta-border`, `--cta-text`. |
| `Button` `variant="solid"` | High-contrast neutral primary action or selected toggle state. | `--solid-bg`, `--solid-text`. |
| `Button` `variant="secondary"` | Default cancel, secondary toolbar, or utility button. | `--surface-1`, `--border-strong`, `--text-secondary`. |
| `Button` `variant="danger-solid"` | Final destructive confirmation inside `ConfirmDialog` or primary delete CTA. | `--danger-solid-bg`, `--danger-solid-text`. |
| `Button` `variant="dashed"` | Inline child-item creation (`tone="neutral" \| "amber" \| "peach" \| "teal"`). | `.dashed-box bg-[var(--surface-2)]` + target tag accent. |
| `DangerButton` | Secondary/inline delete or remove action (cards, editor rows, remove file). | `rounded`, `--status-danger-border`/`text` on `--surface-1`, fills solid danger on hover/focus. |
| `ghostIconButtonClass` | Compact icon-only card/panel actions (`neutral` / `danger` / `purple` / `done` + `active`). | `h-7 w-7`, `TOUCH_TARGET_44_CLASS`, color shift only (no hover background). |
| `FilePickerButton` | Any file upload trigger (`sr-only` `<input type="file">`, resets `value` after pick). | Standard `buttonClass` + accessible label. |
| `ReorderButtons` | Up/Down ordering controls in lists and editor cards. | Square icon pair with `TOUCH_TARGET_COMPACT_CLASS` and `max-sm:gap-1.5`. |

- **Sizes:** `xs` (`px-2 py-1 text-xs`) for dense rows/toolbars; `sm` (`px-3 py-1.5 text-xs`) for secondary panels/cards; `md` (`px-3.5 py-1.5 text-sm`) for modal footers and primary actions.

### 3.3 Icons, Badges, Tags & Pills

#### Icons
- **Library:** Use `lucide-react` exclusively.
- **Size scale:** `h-3 w-3` (inside compact status badges), `h-3.5 w-3.5` (dense strips & `xs`/`sm` buttons), `h-4 w-4` (default for buttons, `X` close controls, `ItemStatusIcon` `size="sm"`), `h-5 w-5` (`ItemStatusIcon` `size="md"`, `DialogHeader` icons, section headings).
- **Canonical semantic mapping:**
  - Status (`ItemStatusIcon`): `CheckCircle2` (done), `BookOpen` (learning), `Ban` (skipped), `Circle` (todo).
  - Domain: `Bookmark` (bookmarks), `Info` / `Layers` (supplements — never `Sparkles`), `Star` (recommended), `X` (close).
- **Layout & a11y:** Always include `shrink-0` in flex rows. Add `aria-hidden="true"` on decorative icons inside labeled elements, and `aria-label` on icon-only buttons.

#### Badges, Tags & Pills (5 Canonical Families)
| Family | Component / Source | Shape & Tokens |
|---|---|---|
| **Resource kind badge** | `ResourceBadge` (`RESOURCE_BADGE_STYLES` in `src/lib/theme.ts`) | `rounded-sm px-1.5 py-0.5 text-xs font-medium dark:ring-1 dark:ring-inset dark:ring-white/15`. |
| **Status badge** | `ItemStatusBadge` (`src/components/ItemStatusBadge.tsx`) | `rounded border px-1.5 py-0.5`, `--status-learning-*` / `--status-skipped-*`, leading `h-3 w-3` icon. |
| **Position / entity tag** | Inline `<span>` (`Ch1`, `S1`, etc.) | `rounded font-mono text-[11px]`, `--tag-amber-*` / `--tag-peach-*` / `--tag-teal-*`. |
| **Neutral metadata / filter pill** | Inline `<span>` / `<button>` (course code, term, scores, filters) | `rounded` or `rounded-full`, `--surface-2` + `--border-subtle` (or `--solid-bg` when active). |
| **Circular dialog icon badge** | `DialogHeader` (`src/components/ui/DialogHeader.tsx`) | `h-9 w-9 rounded-full` with `accent` (`--accent-purple-soft-bg`), `warning` (`--status-warning-*`), or `danger` (`--status-danger-*`). |

### 3.4 Modals (`ModalShell`)
All modal dialogs wrap `ModalShell` (`z-50`, `--backdrop-modal`, `bg-[var(--surface-1)]`, `shadow-2xl`, `useDialogFocus` for `Tab` trap, focus restore, and topmost `Escape` via `dialogStack`). `ModalShell` maintains a reference-counted `document.body` / `document.documentElement` scroll lock (`overflow: hidden` and `overscroll-behavior: none`) alongside `overscroll-none touch-none` on backdrops and `overscroll-none` on panels/viewports (`touch-pan-x touch-pan-y` / `touch-pan-y` on scrollable stages, `useTouchPinchZoom` on zoomable scrollable viewers + Fit-mode slide swipe) so touch drags and 2-finger pinches inside modals never scroll or zoom the background page. Lazy-loaded modals use `ModalLoadingFallback` as their `<Suspense>` fallback.

- **Archetype A — Compact Utility & Confirmation Dialogs** (`CompactDialog`: `ConfirmDialog`, `ExportCourseDialog`, `ImportCourseDialog`, `ProgressBackupDialog`, `UnsavedChangesDialog`):
  - Wrap `CompactDialog` (`ModalShell` + `DialogHeader` + borderless `PinnedPanelLayout`): `maxWidthClass="max-w-md"` (or `max-w-lg` for multi-field import), `rounded-lg`, capped at `max-h-[90dvh]` with `flex flex-col overflow-hidden` so only the body scrolls on constrained viewports while header and footer remain pinned without internal divider rules.
  - Top (pinned `shrink-0`, borderless): `DialogHeader` with circular `h-9 w-9 rounded-full` icon badge (`tone="accent"` for utility dialogs, `tone="warning"` for unsaved changes / external links, `tone="danger"` for destructive confirmations) and optional `X` close button, compacting vertical padding (`pt-3 pb-1.5`) on short viewports (`max-height: 540px`).
  - Body (isolated scroll `min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y`): Concise copy (`text-sm text-[var(--text-secondary)]`) and inset details (`--surface-inset`) when previewing URLs or files.
  - Footer (optional pinned `shrink-0`, borderless): Right-aligned `flex items-center justify-end gap-2` (`secondary` cancel on left, `primary` or `danger-solid` confirm on right). Keep mobile footer actions on one line without overflow at `375px`.
- **Archetype B — Full-Height Workspace Modals** (`AssessmentRunnerModal`, `AssessmentBuilderModal`, `MaterialViewerModal`):
  - `rounded-xl`, fixed viewport height (`h-[92dvh] sm:h-[min(92dvh,820px)]`, `h-auto max-h-[85dvh]` when `ViewerShell` `compact` is enabled for Graceful Fallback, or `h-dvh w-screen` in viewer expand/fullscreen) with `flex flex-col` layout, internal `overscroll-contain` scrollable body, and pinned header/footer so height never jumps between states.
  - Custom `onEscape` handles LIFO layering: active popovers/search/mobile drawers → true 4-corner stage fullscreen → restore expanded modal → close modal.
- **Native File Viewer Modal Convention (`ViewerShell`, `viewerRegistry`, `src/components/viewer/shared/`):**
  - **Header Chrome:** Single-row `ViewerShell` header (`ResourceBadge`, title, filename/size/category metadata, **Download** only for stored files—never raw `blob:` `"Open in new tab"`—direct **Open in new tab** for external URLs, 2-corner **Expand** toggle `Maximize2`/`Minimize2`, and `X` close).
  - **1 Shared Control Kit (`src/components/viewer/shared/` + `src/components/ui/ZoomControls.tsx`):** `ViewerToolbarButton` (uniform `h-7` height, `h-3.5` icons, always uses `--accent-purple-border` / `--accent-purple-soft-bg` / `--accent-purple-text` for active states—never `--status-info-*`), `ViewerPageNav` (`< 1 / N >` compact click-to-edit readout across PDF, DOCX, PPTX docked + fullscreen pill, and EPUB—tapping/clicking reveals an auto-focused numeric `<input>` to jump via `Enter`/blur or cancel with `Escape`—plus explicit `editable={false}` read-only mode), `ZoomControls` / `ViewerZoomControls` (shared across `CourseTreeCanvas` `variant="canvas"`—preserving its roomy `w-7` buttons, `gap-1 max-sm:gap-2`, `TOUCH_TARGET_44_CLASS`, and `--border-strong`—and all zoomable viewers `variant="toolbar" | "pill"`; icon-backed `Fit` button—using a single cycling `"Fit"` toggle starting on `Fit Page` `Maximize2` and toggling to `Fit Width` `MoveHorizontal` in `two-row` mode—followed by `[ZoomOut]` + clickable `font-mono tabular-nums` `%` reset + `[ZoomIn]` with purple active states), `ViewerSearchBar` (toolbar toggle button with optional `alwaysShowButtonLabel` opening a compact right-aligned floating top-edge `role="search"` pill above the content container with `TOUCH_TARGET_COMPACT_CLASS` + focus rings on Prev/Next/Close, optional live-filter `hideStepControls` mode, and `pt-14 scroll-pt-14` + `block: 'center'` match clearance so navigated matches never hide beneath the pill), `ViewerSidePane` (thin overlay wrapper delegating to `ModalSideDrawer` across all viewports—desktop, tablet, and mobile—with dimming scrim, `preventScroll: true` focus, 200ms slide transitions, Escape & backdrop dismissal, auto-close on navigation item click, and `prefers-reduced-motion` support), `ReadingTintToggle` (`Original | Cream | Dark`, with `alwaysShowLabels` in two-row mode), and `PreviewSourceTabs` (`Preview | Source`).
  - **3 Purpose-Built Bar Shells:**
    1. **Docked `ViewerToolbar`:** Capability-driven adaptive toolbar (`viewerToolbarTypes.ts`). Standard viewers stay single-row on phones whenever controls fit (including PPTX at `375px`) and wrap cleanly only when needed in natural DOM `Tab` order (zero `overflow-x-auto` and zero CSS `order-*`). **PDF** and **DOCX** use `layout="two-row"`: a spaced top row (`[Outline, ViewerPageNav]` on the left, `[single cycling Fit toggle (Fit Page ↔ Fit Width), ZoomControls, Rotate]` on the right) and a spaced bottom row (`ReadingTintToggle` with full `Original | Cream | Dark` labels on the left, full-label `Search` button on the right).
    2. **Floating `ViewerFloatingPill`:** Image Viewer (using clickable `%` reset instead of a standalone `100%` pill) and PPTX when in true 4-corner stage fullscreen (anchored cleanly over the stage without scrolling alongside the slide viewport, pairing `ViewerPageNav`, `ViewerZoomControls`, Notes, Thumbnails, and Exit Fullscreen).
    3. **`MediaControlBar`:** Video (auto-hiding bottom scrim overlay) and Audio (docked flush at bottom of cardless studio deck).
  - **Viewer Surface Conventions:** `.viewer-dotted-canvas` for the pannable Image stage; cardless full-bleed `--surface-1` with ambient `--accent-purple-soft-bg` radial glow (no standalone `Music` badge) for Audio Studio Deck and Graceful Fallback; warm blue-light `.viewer-tint-cream` / `--viewer-cream-*` for PDF and DOCX; faithful light-paper `--viewer-sheet-{bg,ink,header-bg,header-ink,grid}` spreadsheet canvas in both Light and Dark modes (with `ViewerToolbar`, `50%–200%` zoom + clickable `%` reset, 4-way arrow-key cell navigation + `Escape` clear, and `Sheets` tabs styled with Trillis Light/Dark tokens).
- **Command Palette (`SearchModal`):** Uses `ModalShell` with `align="top"` (`pt-20`) and `initialFocusRef` pointing to the search input.

### 3.5 Drawers (`DrawerShell`)
- **Reusable shell (`src/components/DrawerShell.tsx`):** Right slide-over (`fixed top-0 right-0 z-[45] h-dvh w-full sm:max-w-[600px]`, `z-40` `--backdrop-drawer` `touch-none overscroll-none` overlay, `border-l border-[var(--border-subtle)] bg-[var(--surface-1)] overflow-hidden overscroll-none shadow-2xl`) structured with `PinnedPanelLayout`:
  - **Header slot (pinned `shrink-0 border-b border-[var(--border-subtle)]`):** Single-line (`flex-nowrap`) `headerLeft` (`Materials`/`Notes` tabs scale smoothly from `text-xs px-2` below `410px` to `text-sm px-2.5` at `410px+` with `TOUCH_TARGET_COMPACT_CLASS`) + `headerRight` (`StatusSegmentedControl` `compactMobile` steps cleanly from icon-only `< 370px` to compacted labels `370px–449px` (`px-1.5 text-[11px]`) and `text-xs px-2`/`px-2.5` at `450px+`) + `h-8 w-8 rounded-lg bg-[var(--surface-2)]` `X` close button (`TOUCH_TARGET_44_CLASS`), compacting padding on `< sm` and short heights (`max-height: 540px`).
  - **Body (isolated scroll `min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y`):** `px-4 py-4 sm:px-6 sm:py-5` scrollable content so header/footer chrome stay fixed.
  - **Footer slot (optional pinned `shrink-0 border-t border-[var(--border-subtle)]`):** `px-4 py-3 sm:px-6 sm:py-4` (`DrawerNavFooter` with Prev/Next + `hidden md:block [@media(max-height:540px)]:hidden` shortcut legend).
  - **Focus:** `useDialogFocus` wired to `drawerRef` with topmost `Escape`.
- **Course Item Drawer (`CourseItemDrawer`, `DrawerNotesCard`):**
  - Tabs: `Materials` (or `Overview` when a multi-lesson chapter or spine parent supplement has zero `resources`) and `Notes`; when an item has no notes, show a dashed `Add Notes` tab button (`+ Add Notes` on `>= 450px`, compact `+ Notes` on `< 450px`) that opens `Notes` directly in edit mode and focuses the textarea.
  - Inline study notes: Headings read `Chapter Notes`, `Lesson Notes`, and `Supplement Notes` (uppercase); notes render LaTeX via `RichMathText` without a separate preview box. The notes card is wrapped in the item's `.editor-entry-amber|peach|teal` scope so the textarea focus ring matches the chapter/lesson/supplement accent, exactly like Course Editor fields. A top-right `ghostIconButtonClass` `Pencil` button toggles inline editing with `Undo2` (revert, prompting the shared `UnsavedChangesDialog` (`Keep Editing` / `Discard Edits` / `Save & Leave`) on unsaved edits across Revert, Close, `Escape`, tab switch, and item navigation) and `Check` (save, validating LaTeX via `validateMathText` with red `role="alert"` subtext below the card when invalid) and persisting directly to `CourseProvider`.
  - Allow inline `done` checkmark toggles in `DrawerChildList` without navigating; display `weekRange` when present; render `customFields` borderlessly below summary (`cursor-pointer` + URL-only dotted hover underline, guarded by `ConfirmDialog` `variant="external"`).
  - Style `RecommendedPrerequisites` chips with subtle target-kind accent tints (`--tag-*-bg/45` + `--tag-*-border`), canonical slash position tags (`ChX` / `ChX / LY`), and status icon.

### 3.6 Strips, Bars & Sticky Stacks
- **Global `Navbar`:** `sticky top-0 z-40 h-16`, always dark; hides `"Bookmarked"` label below `sm:` (keeping icon + count) and compacts gaps to prevent `375px` collisions.
- **Primary page bars (`Surface-1`):**
  - `CourseHeader`: Keeps `Bookmark` separate and the top row `flex-nowrap`. On `sm:+`, action buttons expand labels on hover/focus (`duration-300 ease-out`); on `< sm`, extra actions collapse behind `ChevronLeft` in a single-line tray at uniform `32px` widths (`touchTargetCompact`).
  - `ProgressStrip`: Neutral `Surface-1` bar combining `% Done` badge (`0%` neutral, `1%–99%` warning orange, `100%` done green), `ItemStatusBadge` counts, and shared `SegmentedFilterTray` (`--surface-inset` + `--solid-bg` active pill, matching `AssessmentResultsPhase`; `ResizeObserver` compacts text before wrapping).
  - **Sticky editor stack:** `EditorStickyBar` (`sticky top-16 z-30`, breadcrumbs, `+ Add` menu, `Collapse all`, `Save`, validation alert) → `ChapterEditorCard` / spine `SupplementEditorCard` (`--editor-chapter-sticky-top`, `z-20`) → `LessonEditorCard` / chapter supplement (`--editor-lesson-sticky-top`, `z-10`) → lesson supplement (`--editor-lesson-supplement-sticky-top`, `z-[5]`), measured dynamically via `useMeasuredHeight` and matched with `scroll-mt-*` offsets.
- **Nested / contextual bars (`Surface-2`):**
  - `MediaControlBar`: Video uses a bottom scrim overlay (`bg-gradient-to-t from-black/90`) with auto-hide on desktop and tap-to-toggle on touch; Audio docks flush (`bg-[var(--surface-2)] border-t border-[var(--border-subtle)]`) inside the cardless studio deck. Both share `ViewerRangeSlider` (1:1 matching seek & volume thumbs), clickable Elapsed / `-Remaining` readout toggle, `PlaybackSpeedMenu` (`0.5x–2x`), 4-corner stage fullscreen (`Maximize`/`Minimize` on Video), and shortcuts popover.

### 3.7 Forms, Dashed Containers & Accent Boxes
- **Form fields:** Wrap labeled controls in `FormField` (`text-xs font-medium text-[var(--text-secondary)]` label, optional `headerRight`, `text-[11px]` muted hint, `role="alert"` danger error) and style inputs/selects/textareas with `fieldInputClass` (`--surface-inset`, `--border-strong`, `hasError` danger border/ring).
- **Dashed containers (`.dashed-box`: `1.5px dashed var(--border-strong)`):** Standardize on three canonical types:
  1. **Empty-state:** `EmptyState` (`.dashed-box rounded-lg p-4 text-sm text-[var(--text-muted)]`) for empty material/filter lists and `.dashed-box` muted inline notes.
  2. **Dropzone / staged-file bar:** `.dashed-box rounded-md bg-[var(--surface-inset)]` for upload dropzones (`MaterialUploadDropzone`, adding `--border-focus` + `--surface-hover` on drag), loaded file bars (`ImportCourseDialog`, `ProgressBackupDialog`), and unconfigured interactive material prompts (`MaterialInteractivePanel`).
  3. **Dashed action button:** `Button` `variant="dashed"` with `tone="amber" | "peach" | "teal"` for inline child-item creation in editor cards.
- **Purple accent container:** `RecommendedGroupBox` (`.recommended-group-box`: `1.5px dashed var(--recommended-border)` + `--recommended-bg` + purple star header) is reserved exclusively for pinned recommended materials.
- **Informational notes:** Passive explanatory or mode-guidance notes (e.g., `AssessmentOverviewPhase` exam/assignment rules) render borderlessly as inline secondary text (`text-xs text-[var(--text-secondary)]`) paired with a leading `<Info />` icon (`--status-info-text`), rather than wrapping prose inside bordered or `--surface-inset` boxes.

### 3.8 Study Views (Tree Canvas & Checklist)
- **`CourseTreeCanvas`:** Defaults to `100%` zoom centered on the central chapter spine (`spineCenterX`) across desktop, tablet, and mobile—even for unbalanced trees—using the shared `ZoomControls` (`variant="canvas"`, preserving roomy `w-7` buttons, `gap-1 max-sm:gap-2`, `TOUCH_TARGET_44_CLASS`, and `--border-strong` on `--surface-canvas`) with icon-backed active-highlighted `Fit` (full-tree fit) and clickable `100%` (spine-centered reset) controls, smooth zoom (`50%–250%`), pinch-to-zoom, and clamped 2D panning. Both `CoursePage` and `EditorPreviewPanel` place the hint/zoom toolbar outside above `.roadmap-canvas-frame`, which renders a static subtle `24px` dot-grid background (`--canvas-grid-dot`). Dim (`opacity: 0.3`) non-matching nodes under active filters, hide `'todo'` corner badges on leaves, and render all-skipped `0/0` parent pills with `statusSkippedFill`.
- **`ChecklistView` + `ChecklistSpineCard`:** Collapsible spine cards (`--surface-chapter-header`) with inline status toggles on leaf headers, strikethrough on parent titles when all required children are done, and dimming for non-matching items under filters.

---

## 4. Copy Tone, Accessibility & Keyboard Shortcuts

- **Tone of voice:** Concise, student-focused, action-first labels (`"All Courses"`, `"Course Tree"`, `"Syllabus Checklist"`, `"Edit Course"`, `"Export Course"`, `"Backup Progress"`, `"Download SVG"`, `"Delete Course"`, `"Data formats"`). Validation errors must name the exact chapter, lesson, supplement, or material and explain how to fix it.
- **Semantics & motion:** Use `<header>`, `<nav>`, `<main>`, `<footer>` (never nest `<header>` inside `<main>`), `role="tablist"` / `role="tab"` / `aria-selected`, `role="dialog" aria-modal="true"` with `aria-label` or `aria-labelledby`, `role="alert"` for errors, and `aria-label` on all icon-only buttons. Respect `prefers-reduced-motion` (global CSS guard + JS checks for smooth scrolling/animations).
- **Keyboard shortcuts:**
  - **Global (`src/App.tsx`):** `Ctrl/Cmd+K` toggles `SearchModal`; `/` opens `SearchModal` when focus is outside editable controls (`isTypingTarget`).
  - **Modals & drawers:** `Escape` closes only the topmost layer (`dialogStack`), or exits fullscreen first in `MaterialViewerModal`.
  - **`CourseItemDrawer` (`useDrawerNavigation.ts`):** `L` (Learning), `D` (Done), `S` (Skip) on trackable items; `ArrowLeft` / `ArrowRight` (prev/next spine item) when not typing.
  - **`CourseTreeCanvas`:** `<g role="button" tabIndex={0}>` (`Enter` / `Space` to open, `Shift+Enter` / `Shift+Space` to toggle `done`, `M` / `Shift+F10` for `QuickStatusPill`), plus `Shift+Click` and right-click.
  - **`MaterialViewerModal` video player:** `Space` play/pause, `ArrowLeft` / `ArrowRight` seek 5s, `F` fullscreen, `Escape` exit fullscreen/close.
  - **`MaterialViewerModal` viewers (`useViewerKeyboardScroll.ts`):** When not typing or holding modifiers, `ArrowUp` / `ArrowDown` smoothly scroll document/code/markdown/slide viewports (or pan vertically on zoomed images), `ArrowLeft` / `ArrowRight` step PDF/DOCX pages, EPUB chapters, or PPTX slides (or pan horizontally on zoomed images via `panBy` / scroll wide containers), and `PageUp` / `PageDown` navigate pages/chapters/slides where supported.

---

## 5. Authoring Outline & Pre-Merge Checklist

### Starting a New Page, Component, or Feature
1. **Run the Reuse-First Gate:** Check [`COMPONENTS.md`](./COMPONENTS.md) and [`CHANGE_PROTOCOL.md`](./CHANGE_PROTOCOL.md) §0 before writing new primitives, hooks, or helpers.
2. **Pick the structural shell first:**
   - **New Page:** Wrap in `<main>` (`--surface-canvas`), choose `max-w-5xl` (app) or `max-w-6xl` (wide docs), add `.link-dotted` back link if nested, clear `h-16` `Navbar` on any sticky elements (`top-16` / `top-20`), and register the route in `src/App.tsx`.
   - **New Modal:** Wrap `ModalShell`, pick Archetype A (`max-w-md` + `DialogHeader`) or Archetype B (`rounded-xl` + fixed `dvh` height + `ModalLoadingFallback` if lazy), and wire `initialFocusRef`.
   - **New Drawer:** Wrap `DrawerShell` (`headerLeft`, `headerRight`, `footer`) rather than building a custom slide-over.
   - **New Bar / Strip / Form / Card:** Pick the right surface tier (`Surface-1` primary, `Surface-2` nested, `Inset` inputs), use `Button` / `DangerButton` / `FormField` / `EmptyState`, and follow the icon & badge taxonomies in §3.3.
3. **Wire domain & safety hooks:** Use `BRAND` (`src/config/brand.ts`) for UI copy (never storage/export keys), `RichMathText` for math-capable text, `ConfirmDialog` (`variant="external"`) for user-supplied external links, and respect unsaved editor GC rules.

### Pre-Merge Verification Checklist
- [ ] **Tokens & contrast:** Zero hardcoded `slate-*` or raw hex surfaces; Light + Dark contrast passes WCAG 2.1 AA (`>= 4.5:1` text, `>= 3:1` UI).
- [ ] **Responsive & zoom:** `0` horizontal overflow at `375px` (mobile), `768px` (tablet), `1280px` / `1920px` (desktop), and `200%` zoom; mobile icon controls meet `44px` touch target height.
- [ ] **Keyboard & a11y:** Logical `Tab` order, visible focus rings, `Escape` layering via `useDialogFocus`, semantic landmarks, `aria-label` on icon-only buttons, and `prefers-reduced-motion` safety.
- [ ] **Tests & docs:** Add Vitest + Testing Library tests under `__tests__/`, and update [`COMPONENTS.md`](./COMPONENTS.md), [`DESIGN.md`](./DESIGN.md) (if introducing a new pattern), and [`CHANGELOG.md`](./CHANGELOG.md).
