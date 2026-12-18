# Phase 1B Audit Report — Track T4A: Study Views, Canvas, Drawers, Search & Bundle Performance

> **Track:** `T4A` (`@t4a-study`)
> **Branch:** `audit-hardening`
> **Scope:** Study pages (`CatalogPage`, `CoursePage`, `DataFormatsPage`, `QuickStartPage`, `NotFoundPage`), top-level `src/components/*.tsx` (excluding `RichMathText.tsx`), `src/components/{content,formats}/*`, canvas/drawer/dialog/scroll/clipboard hooks, and `src/lib/{layoutTree,canvasViewport,dialogStack,domEvents,scrollLock}.ts`.
> **Findings:** 18 total (`S0: 0`, `S1: 8`, `S2: 8`, `S3: 2`) — within hard cap of 25.

---

## Executive Summary

1. **Keyboard & Focus Accessibility Traps (`T4A-01`, `T4A-07`, `T4A-08`):** `useDialogFocus` fails to restore focus to SVG tree nodes (`SVGGElement` is not `instanceof HTMLElement`) and includes hidden/`inert` elements in its Tab trap; `CourseTreeCanvas` clips keyboard-focused nodes offscreen without auto-panning; `useDrawerNavigation` hijacks browser modifier shortcuts (`Ctrl/Cmd+S`, `Ctrl/Cmd+D`, `Ctrl/Cmd+L`, `Alt+ArrowLeft/Right`).
2. **Canvas & Editor Scroll Performance (`T4A-02`, `T4A-09`, `T4A-12`):** `useCanvasViewport` triggers synchronous `getComputedStyle`/`getBoundingClientRect` layout thrashing and React re-renders on every wheel/pinch frame and can leak pointers into a stuck pinch state; `CourseTreeCanvas` invalidates `React.memo` on all chapter nodes on every status toggle; `useStickyHeader` attaches O(N) synchronous scroll listeners across expanded editor cards.
3. **Bundle Size & Slow-Network Resilience (`T4A-03`, `T4A-05`, `T4A-10`):** Main entry `index.js` (373.70 kB) eagerly bundles ~89 kB of raw premade course/sample-file data plus `SearchModal` and `ProgressBackupDialog`, while `CoursePage` eagerly pulls in `vendor-katex.js` (261.86 kB) via `CourseItemDrawer` -> `DrawerNotesCard` -> `RichMathText`. Lazy modals/routes lack a chunk-error boundary, and `ExportCourseDialog` sequentially downloads all bundled sample files over HTTP just to display byte counts.
4. **Data-Loss & Broken-Action Bugs (`T4A-04`, `T4A-06`, `T4A-11`, `T4A-15`):** `CoursePage` silently discards `updateCourse` errors on note saves; `CourseItemDrawer` loses dirty notes on `popstate`/`SearchModal`/`Navbar` navigation; `CourseHeader` "Download SVG" silently no-ops on the Checklist tab and leaves the desktop Bookmark button `inert` after a mobile-expanded resize; `QuickStatusPill` clips half the menu offscreen on narrow viewports.
5. **Stability-Over-Churn ROI (`T4A-18`):** Several large files (`layoutTree.ts`, `CourseTreeCanvas.tsx`, `useCanvasViewport.ts`, `CourseItemDrawer.tsx`) exceed the 450-line soft limit, but wholesale rewrites or SVG virtualization are explicitly marked `LEAVE-ALONE` in favor of targeted fixes.

---

## Findings

### [T4A-01] `useDialogFocus` fails to restore focus to SVG tree nodes and traps focus on hidden/`inert` descendants
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/hooks/useDialogFocus.ts:L13-L20`, `src/hooks/useDialogFocus.ts:L46-L47`, `src/hooks/useDialogFocus.ts:L105-L109`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. On dialog/drawer open (`L46-L47`), `useDialogFocus` records `previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null`. Every interactive node in `CourseTreeCanvas` is an SVG `<g role="button" tabIndex={0}>` (`SVGGElement`, which inherits from `SVGElement`, **not** `HTMLElement`). When a keyboard user presses `Enter`/`Space` on a tree node to open `CourseItemDrawer` and then presses `Escape` to close it, `previousFocusRef.current` is `null` and focus drops to `document.body`, forcing the user to tab from the top of the page again.
  2. `getFocusableElements` (`L13-L20`) only filters `el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true'`. It does not exclude elements inside `inert` or `aria-hidden="true"` ancestors (e.g. closed `ModalSideDrawer`), nor elements hidden via CSS (`display: none` / `hidden` / `sm:hidden`). If the first or last focusable node in DOM order is hidden/inert, `Tab`/`Shift+Tab` wraps focus to an unfocusable element and breaks the modal focus trap.
- **Why Worth Fixing (or Leaving Alone):** Directly breaks WCAG 2.1 AA keyboard navigation for the core Course Tree -> Drawer study loop and affects every `ModalShell` and `DrawerShell` across both current UI and `ui-rebuild`. Checking `instanceof HTMLElement || active instanceof SVGElement` (or `typeof active.focus === 'function'`) and filtering `closest('[inert], [aria-hidden="true"]')` + visibility (`offsetParent === null && getComputedStyle(el).position !== 'fixed'`) is a small, low-risk fix.
- **Cross-Track Pings:** `@t5-ux` (keyboard focus-restoration and focus-trap contract for `ui-rebuild`).

---

### [T4A-02] `useCanvasViewport` thrashes layout on every pointermove/wheel frame, re-renders during gestures, and leaks pointers into stuck pinch mode
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/hooks/useCanvasViewport.ts:L359-L404`, `src/hooks/useCanvasViewport.ts:L421-L520`, `src/hooks/useCanvasViewport.ts:L630-L714`
- **Category:** Performance
- **Evidence & Failure Mode:**
  1. **Per-frame layout thrashing:** Although `viewportSizeRef.current` is already maintained by a `ResizeObserver` (`L177-L194`), `movePointer` (`L427`, `L489`) and `handleWheel` (`L639`, `L680`) call `measureViewport()` (`clientWidth` + `window.getComputedStyle`) and `getClientToViewportPoint()` (`getBoundingClientRect` + `window.getComputedStyle`) on **every** 60–120 Hz `pointermove` and `wheel` event, immediately interleaved with `writeDomTransform` (`el.style.transform = ...`), causing forced synchronous reflows on every frame.
  2. **Per-frame React re-renders during gestures:** During pinch (`L456-L457`), `setZoomState(nextZoom)` is called on every move **without** `setPanState`, forcing a React re-render with mismatched `{ zoom: new, pan: old }`, followed by a `useLayoutEffect` (`L247-L251`) that immediately overwrites `el.style.transform` back to `liveRef.current`. During wheel pan/zoom (`L660-L663`, `L703-L705`), `setPanState`/`setZoomState` fire on every wheel tick instead of committing on wheel idle, defeating direct DOM transform writes.
  3. **Stuck pinch state from leaked pointers:** `setPointerCapture` is only called after exceeding `DRAG_THRESHOLD_PX` (`L470-L478`). If a pointer is pressed and then leaves the window, triggers a browser context menu, or the tab loses focus before `pointerup` fires on the container, its ID stays in `pointersRef.current` (`L359`) forever. The next single-pointer click sees `pointersRef.current.size >= 2` (`L379`) and permanently enters pinch mode.
- **Why Worth Fixing (or Leaving Alone):** Directly causes jank on large course trees and zoomed images and can wedge pointer interaction until reload. Caching viewport rect/padding in `ResizeObserver`, committing React state on gesture end / rAF-throttled zoom display, and clearing `pointersRef` on `window` `blur` / `lostpointercapture` is localized to one hook with clear unit-test coverage.
- **Cross-Track Pings:** `@t3b-viewers` (`ImageViewerView` consumes `useCanvasViewport`).

---

### [T4A-03] No chunk-load `ErrorBoundary` around lazy modals/routes and no safe-mode recovery in root `ErrorBoundary`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/pages/CoursePage.tsx:L327-L348`, `src/components/MaterialList.tsx:L365-L373`, `src/components/ErrorBoundary.tsx:L30-L62` (context: `src/App.tsx:L157-L173`)
- **Category:** Persistence
- **Evidence & Failure Mode:**
  1. Lazy-loaded modals (`MaterialViewerModal`, `AssessmentRunnerModal` in `CoursePage.tsx:L327-L348` and `MaterialList.tsx:L365-L373`) and lazy routes (`App.tsx:L157-L173`) are wrapped in `<Suspense>` with **no** local `ErrorBoundary`. On a flaky/offline network or after a static deploy invalidates old hashed chunk URLs, a rejected `import()` bubbles all the way to the root `ErrorBoundary` in `src/main.tsx`, crashing the entire application instead of showing a retryable modal/route fallback.
  2. When the root `ErrorBoundary` (`src/components/ErrorBoundary.tsx:L30-L62`) catches an error (e.g., render crash from corrupted state), it displays only raw `this.state.message`, `Reload App`, and `Return to Catalog`—offering **no** way to export raw `localStorage` progress/courses or recover from a crash loop (Charter §3 explicitly calls for safe recovery + reload/export guidance in `Error Boundary View`).
- **Why Worth Fixing (or Leaving Alone):** Under static hosting (Cloudflare Pages / GitHub Pages), stale-chunk 404s after deploys and transient offline failures are guaranteed in production. A small reusable `ChunkErrorBoundary` around `<Suspense>` plus a safe-mode JSON export button in `ErrorBoundary` prevents full-app crashes and protects local-first user data.
- **Cross-Track Pings:** `@t2-persistence` (raw `localStorage` backup export helper), `@t5-ux` (`ui-rebuild` Error Boundary surface).

---

### [T4A-04] `CoursePage` ignores `updateCourse` failure on note saves, and `CourseItemDrawer` loses dirty notes on external navigation
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/pages/CoursePage.tsx:L318-L321`, `src/components/CourseItemDrawer.tsx:L492-L498`, `src/components/CourseItemDrawer.tsx:L563-L590`
- **Category:** Persistence
- **Evidence & Failure Mode:**
  1. `CourseProvider.updateCourse` returns `CourseUpdateResult` (`{ ok: false, error: string } | { ok: true, ... }`), but `CoursePage.tsx:L318-L321` discards the return value (`updateCourse(course.slug, updated)`). `CourseItemDrawer.handleSaveNotes` (`L563-L576`) and `handleSaveAndLeave` (`L578-L590`) unconditionally exit edit mode and clear the draft. If `updateCourse` rejects the write (e.g., validation failure or concurrent edit), the user's edited notes are **silently lost** with no error shown.
  2. `CourseItemDrawer` guards `revert`, `close`, `tab`, and `select-item` when `isNotesDirty` is true (`L531-L537`), but does **not** register with `useNavigationGuard` or `beforeunload`. Pressing Browser Back/Forward (which changes `?lesson=` -> `item.id`), jumping via `SearchModal` (`Ctrl+K`), or clicking a `Navbar` link immediately triggers `useEffect([item.id])` (`L492-L498`) or unmounts the drawer, wiping unsaved study notes without warning.
  3. **Goal 5 / Premade Overlay seam:** Saving notes in `CoursePage.tsx:L319-L320` directly mutates the `CourseTree` definition via `updateCourse`. Under the Charter §1.7 premade course model, personal study notes must write to a separate User Overlay rather than mutating premade syllabus definitions.
- **Why Worth Fixing (or Leaving Alone):** Silent data loss on user-authored notes is an S1 correctness bug, and wiring `onSaveNotes` to return `{ ok: boolean; error?: string }` + registering a `useNavigationGuard` when `isNotesDirty` is clean and self-contained.
- **Cross-Track Pings:** `@t1-domain` & `@t2-persistence` (Goal 5: decouple drawer personal notes from `CourseTree` into User Overlay in v3 schema).

---

### [T4A-05] Bundle bloat: `index.js` (373.70 kB) eagerly loads ~89 kB of bundled course/sample metadata + modals, and `CoursePage` eagerly loads `vendor-katex.js` (261.86 kB)
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/pages/CatalogPage.tsx:L12`, `src/pages/CoursePage.tsx:L19`, `src/components/CourseItemDrawer.tsx:L21`, `src/components/CourseItemDrawer.tsx:L38`, `src/components/DrawerNotesCard.tsx:L3` (context: `src/App.tsx:L11-L18`, `src/data/courses/index.ts:L7-L11`, `vite.config.ts:L20-L25`)
- **Category:** Performance
- **Evidence & Failure Mode:**
  Static import-graph tracing from `src/main.tsx` (55 eager `src/` files totaling 318.9 kB raw source) plus `00-baseline-metrics.md` §5 explains the 373.70 kB `index.js` entry and heavy `CoursePage` load:
  1. **Eager bundled course & sample-file data (~89.3 kB raw TS in `index.js`):** `src/data/courses/index.ts:L7-L11` eagerly imports all 3 bundled courses (`cs101-native-viewer-showcase.ts` 29.6 kB, `demo201-feature-showcase.ts` 21.8 kB, `guide101-quick-start.ts` 19.1 kB) and synchronously runs `.map(parseCourseTree)` Zod validation at module load. Meanwhile, `src/App.tsx:L11-L15` imports GC helpers from `@/lib/fileStore`, which statically imports `src/data/courses/bundledSampleFiles.ts` (18.8 kB, 645 lines) into `index.js` even though sample-file metadata is only needed when opening a bundled file.
  2. **Eager non-critical modals in `index.js`:** `src/App.tsx:L18` eagerly imports `SearchModal` (11.8 kB) and `src/pages/CatalogPage.tsx:L12` eagerly imports `ProgressBackupDialog` (11.1 kB), both invisible until user interaction.
  3. **Eager `vendor-katex.js` (261.86 kB) on every `/course/:slug` load:** `CoursePage.tsx:L19` statically imports `CourseItemDrawer`, which statically imports `validateMathText` (`CourseItemDrawer.tsx:L21`) and `DrawerNotesCard` (`L38` -> `RichMathText` -> `mathRender.ts` -> `import katex from 'katex'`). Opening any course page downloads 261.86 kB of KaTeX JS + `katex.min.css` even if the user never opens a drawer or the course has zero math.
  4. **Suspected `manualChunks` spill (verify in T3A):** `vendor-react.js` is only 51.75 kB while `index.js` is 373.70 kB, indicating `react-dom/client`, `react/jsx-runtime`, or `react-router` sub-entries may not be captured by the string-array `manualChunks` in `vite.config.ts:L20-L25`.
- **Why Worth Fixing (or Leaving Alone):** Directly improves cold-start TTI on slow/mobile networks (especially as more premade courses are added). Lazy-loading `SearchModal`, `ProgressBackupDialog`, `ExportCourseDialog`, and `CourseItemDrawer`/`DrawerNotesCard` (or dynamic-importing `katex` only when `hasMathDelimiters` is true) and splitting `bundledSampleFiles` out of GC helpers yields a major bundle reduction with minimal behavioral risk.
- **Cross-Track Pings:** `@t1-domain` (lazy/static-JSON premade courses & `bundledSampleFiles` split), `@t3a-security` (`vite.config.ts` `manualChunks` function syntax).

---

### [T4A-06] `CourseHeader` "Download SVG" silently no-ops on Checklist tab, and mobile-expanded `inert` disables desktop Bookmark on resize
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/pages/CoursePage.tsx:L170-L172`, `src/components/CourseHeader.tsx:L117-L128`, `src/components/CourseHeader.tsx:L163-L171`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. `CourseHeader.tsx:L117-L128` renders the primary `"Download SVG"` button unconditionally on both `Course Tree` and `Syllabus Checklist` tabs. When `activeTab === 'checklist'`, `<CourseTreeCanvas />` is unmounted (`CoursePage.tsx:L233-L273`), so `svgRef.current` is `null`. Clicking `"Download SVG"` hits `if (!svgEl) return;` (`CoursePage.tsx:L172`) and silently does nothing—no download, no disabled state, no explanation.
  2. `CourseHeader.tsx:L163-L171` wraps the Bookmark button in `<div inert={actionsExpanded || undefined} aria-hidden={actionsExpanded || undefined} className="... sm:pointer-events-auto sm:visible ...">`. If a user expands the mobile action tray (`actionsExpanded = true`) and rotates/resizes the viewport to `>= 640px` (`sm:`), CSS makes the Bookmark button visible, but the HTML `inert` and `aria-hidden` attributes remain active because `actionsExpanded` is never reset—rendering the visible desktop Bookmark button completely unclickable and unreachable by keyboard/screen readers.
- **Why Worth Fixing (or Leaving Alone):** Both are clear, user-visible broken interactions with trivial 5-line fixes (disable/hide or generate SVG cleanly on Checklist tab; reset or media-query-gate `inert`/`aria-hidden` when `>= sm`).
- **Cross-Track Pings:** `@t5-ux`.

---

### [T4A-07] `CourseTreeCanvas` clips keyboard-focused nodes offscreen without auto-panning on large courses
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/CourseTreeCanvas.tsx:L268-L316`, `src/components/CourseTreeCanvas.tsx:L403-L451`, `src/components/CourseTreeCanvas.tsx:L540-L597`, `src/components/CourseTreeCanvas.tsx:L1133-L1153`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  `CourseTreeCanvas` renders inside an `overflow-hidden` viewport (`L1140`) clamped to `height: clamp(420px, 72dvh, ${frameMaxHeightPx}px)` (`L1138`) and pans via CSS `transform: translate3d(...)` (`L1151`) rather than native scrolling. Because browsers only auto-scroll native scroll containers on `focus`, tabbing through `<g role="button" tabIndex={0}>` nodes on any course taller than `72dvh` or wider than the container moves focus onto nodes that are completely clipped offscreen. There is no `onFocus` handler calling `setViewportTransform` / `panBy` to bring the focused node into view, nor arrow-key panning on the canvas.
- **Why Worth Fixing (or Leaving Alone):** Makes keyboard-only navigation unusable on medium/large courses and violates WCAG 2.4.11 (Focus Not Obscured). Adding an `onFocus` handler on the SVG nodes that pans the node's `(x, y, width, height)` into the visible viewport rect via `useCanvasViewport` is clean and self-contained.
- **Cross-Track Pings:** `@t5-ux` (keyboard canvas navigation contract for `ui-rebuild`).

---

### [T4A-08] `useDrawerNavigation` hijacks browser/OS modifier shortcuts (`Ctrl/Cmd+S/D/L`, `Alt+Arrows`) and fires behind `ModalLoadingFallback`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/hooks/useDrawerNavigation.ts:L43-L69`, `src/components/ModalLoadingFallback.tsx:L1-L14`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. `useDrawerNavigation`'s `handleKeyDown` (`L43-L69`) never checks `if (e.ctrlKey || e.metaKey || e.altKey) return;`. While `CourseItemDrawer` is open and focus is not in an input, pressing `Ctrl/Cmd+L` (browser address bar), `Ctrl/Cmd+D` (browser bookmark), `Ctrl/Cmd+S` (save page), or `Alt+ArrowLeft/Right` (browser history navigation) inadvertently mutates the item's `learning`/`done`/`skipped` status or steps to another item.
  2. `L44` checks `if (document.querySelectorAll('[role="dialog"]').length > 1) return;` instead of using `dialogStack`. While a lazy modal (`MaterialViewerModal` / `AssessmentRunnerModal`) is loading, `ModalLoadingFallback` (`src/components/ModalLoadingFallback.tsx:L1-L14`) renders without `role="dialog"` and without pushing onto `dialogStack`, so `L`/`D`/`S`/`ArrowLeft`/`ArrowRight` still fire behind the loading backdrop.
- **Why Worth Fixing (or Leaving Alone):** Accidental status mutations from standard OS/browser shortcuts are a jarring UX bug with a 2-line modifier guard fix; switching the layering check to `dialogStack` / `aria-busy` eliminates the brittle DOM query.
- **Cross-Track Pings:** `@t5-ux`.

---

### [T4A-09] `CourseTreeCanvas` defeats `React.memo` on all chapter/spine nodes on every status change and mirrors `viewportSize.width` in `useEffect`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/CourseTreeCanvas.tsx:L876-L896`, `src/components/CourseTreeCanvas.tsx:L1021-L1025`, `src/components/CourseTreeCanvas.tsx:L729-L768`
- **Category:** Performance
- **Evidence & Failure Mode:**
  1. `chapterStatsMap` (`L876-L882`) and `spineStatsMap` (`L884-L896`) allocate a brand-new `ProgressStats` object for **every** chapter and spine parent supplement whenever `statuses` changes. Because `ChapterNode` (`L246`) and `SupplementNode` (`L513`) receive `stats` / `spineStats` as an object prop, `React.memo`'s shallow comparison sees a new object reference for all 50 chapters even when only 1 lesson changed, forcing every chapter node to re-render. Passing primitive props (`done`, `required`, `skipped`, `total`) or memoizing unchanged stats preserves `React.memo`.
  2. `CourseTreeCanvas.tsx:L982` + `L1021-L1025` mirrors `viewportSize.width` into a separate `measuredWidth` `useState` via `useEffect`, violating `docs/CODE_QUALITY.md` §2 (*"never mirror props or derived values into `useState` + `useEffect`"*) and causing an extra render pass on mount and every resize.
  3. Also minor inconsistency: `ChapterNode` (`L300-L301`) omits `onHoverLesson`/`onLeaveLesson` for leaf chapters even though `LessonNode` and `SupplementNode` show `QuickStatusPill` on hover and leaf chapters already support right-click/`M`/`Shift+Click`.
- **Why Worth Fixing (or Leaving Alone):** Improves large-course responsiveness on status toggles and removes a redundant render cycle with low refactoring risk.
- **Cross-Track Pings:** None.

---

### [T4A-10] `ExportCourseDialog` sequentially downloads all bundled sample files over HTTP just to count bytes, with no loading state or close guard
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/ExportCourseDialog.tsx:L23-L79`, `src/components/ExportCourseDialog.tsx:L114-L141`
- **Category:** Performance
- **Evidence & Failure Mode:**
  1. When `ExportCourseDialog` opens on a course with bundled sample files (e.g., CS101 Showcase with 20+ files), `L41-L47` loops `for (const id of referencedIds) { const record = await getFile(id); ... }` **sequentially**. Because `getFile(id)` fetches missing bundled files over HTTP from `public/sample-courses/` and reads the full binary `Blob`, merely opening the export dialog downloads megabytes of media sequentially before displaying the file count.
  2. While `fileSummary` is `null` during that fetch, there is **no loading indicator**, the `"Include uploaded files"` checkbox (`L114`) is hidden, and `willExportZip` (`L63`) evaluates to `false`—misleadingly displaying `<slug>.course.json will be exported` (`L137-L140`) until the loop finishes and flips to `.course.zip`.
  3. `handleExport` (`L66-L79`) does not track cancellation/mount state; clicking `Cancel` (`L93`) while `buildCoursePackageExport` is zipping still triggers `downloadBlob` and calls `onClose()` later if the dialog was reopened.
- **Why Worth Fixing (or Leaving Alone):** On slow networks, opening Export on CS101 stalls and displays the wrong export format. Using metadata-only lookup (or `Promise.all` + `BUNDLED_SAMPLE_FILES` declared `sizeBytes` without fetching binaries) and showing a `"Calculating file sizes…"` state fixes both bandwidth waste and UI flicker.
- **Cross-Track Pings:** `@t2-persistence` (`fileStore.ts` metadata-only file summary helper).

---

### [T4A-11] `QuickStatusPill` clips half the menu offscreen on narrow viewports/edge nodes, drifts on canvas pan/zoom, and bypasses `dialogStack`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/QuickStatusPill.tsx:L32-L89`, `src/components/QuickStatusPill.tsx:L94-L98`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. `QuickStatusPill` positions itself with `left: ${clampedCenterX}px; transform: translateX(-50%)` (`L94-L98`), yet clamps `clampedCenterX` only to `[12, window.innerWidth - 12]` (`L86-L87`) instead of accounting for half the pill's width (`~130px`). When triggered on a node near the left or right edge (or on 375px mobile), half of the status buttons render offscreen and are unreachable.
  2. `syncAnchor` (`L35-L56`) listens only to `scroll` and `resize`, but `CourseTreeCanvas` pans and zooms via CSS `transform` without firing `scroll` events—so wheel-panning or pinching while a context-menu pill is open leaves the pill frozen in mid-air detached from its node.
  3. `QuickStatusPill` binds its own `window` `Escape` listener (`L70-L77`) outside `dialogStack`, so pressing `Escape` when `SearchModal` is opened on top of it dismisses both layers simultaneously.
- **Why Worth Fixing (or Leaving Alone):** Directly breaks status-pill usability on edge nodes and narrow screens; measuring `pillRef.current.offsetWidth` for clamping and closing on canvas interaction is a small, safe fix.
- **Cross-Track Pings:** `@t5-ux`.

---

### [T4A-12] `useStickyHeader` attaches O(N) synchronous scroll listeners across expanded editor cards, causing layout thrashing
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/hooks/useStickyHeader.ts:L13-L29`
- **Category:** Performance
- **Evidence & Failure Mode:**
  Every expanded `ChapterEditorCard`, `LessonEditorCard`, and `SupplementEditorCard` mounts `useStickyHeader`. On a large course with 15 chapters and 60 lessons expanded, this registers 75 independent `window.addEventListener('scroll', updateStuck)` listeners. On **every** scroll event, all 75 callbacks synchronously run `window.getComputedStyle(el).top` and `el.getBoundingClientRect()` (`L16-L18`)—forcing 75 style/layout evaluations per scroll frame on the main thread.
- **Why Worth Fixing (or Leaving Alone):** Causes noticeable scroll jank in `CourseEditorPage` on real college courses. Replacing per-card `scroll` polling with a 1px `IntersectionObserver` sentinel (or a single rAF-batched shared observer) eliminates main-thread scroll thrashing cleanly.
- **Cross-Track Pings:** `@t4b-authoring` (`EditorCardHeader` consumes `useStickyHeader`).

---

### [T4A-13] `SearchModal` recomputes while closed, floods the silent 18-result cap on department matches, and lacks `combobox` semantics
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/SearchModal.tsx:L37-L179`, `src/components/SearchModal.tsx:L226-L234`
- **Category:** Performance
- **Evidence & Failure Mode:**
  1. `<SearchModal open={searchOpen} ... />` is mounted persistently in `AppShell` (`App.tsx:L174`), and `results = useMemo(...)` (`L37-L179`) has no `if (!open) return [];` guard—running on initial page load and on every course edit even while closed.
  2. Every chapter (`L74`), lesson (`L92`), and supplement (`L110`, `L129`, `L147`, `L163`) checks `course.department.toLowerCase().includes(q)` alongside title/summary. Searching a department name (e.g., `"Computer"`) matches **every single node** in every course in that department, filling the hard `slice(0, 18)` cap (`L178`) with chapters and hiding actual title matches—with **zero** UI indication that results were truncated.
  3. The search `<input>` (`L226-L234`) lacks `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, and an accessible `aria-label`, so screen readers cannot announce the keyboard-highlighted option when pressing `ArrowDown`/`ArrowUp`.
- **Why Worth Fixing (or Leaving Alone):** Fixes both search relevance (rank direct title hits above inherited department hits + show truncation count) and keyboard/SR usability for `Cmd+K` before `ui-rebuild`.
- **Cross-Track Pings:** `@t5-ux` (`ui-rebuild` Command Palette contract).

---

### [T4A-14] `ProgressStrip` calls `setCompactLevel` inside `setContainerWidth`'s state updater and flickers on every status toggle
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/ProgressStrip.tsx:L89-L113`
- **Category:** Technique-ROI
- **Evidence & Failure Mode:**
  1. Inside the `ResizeObserver` callback (`L91-L97`), `setCompactLevel(0)` is called **inside** `setContainerWidth((prev) => ...)`'s functional updater—violating React updater purity (can fire twice in `StrictMode` and trigger React warnings).
  2. `useEffect` (`L103-L105`) resets `compactLevel` to `0` on every `stats.done`/`required`/`learning`/`skipped` change, causing a two-frame flicker (`"X of Y Required Items Done"` -> overflow -> `"X/Y Done"`) via `useLayoutEffect` (`L107-L113`) every time the user checks off a lesson at narrow desktop widths.
- **Why Worth Fixing (or Leaving Alone):** `ProgressStrip` is being rebuilt in `ui-rebuild`, so replacing this fragile `ResizeObserver` + `scrollWidth` two-pass state machine with CSS container queries (`@container`) in `ui-rebuild` is higher ROI than patching the legacy component now.
- **Cross-Track Pings:** `@t5-ux` (use CSS `@container` queries instead of JS `ResizeObserver` flicker in `ui-rebuild`).

---

### [T4A-15] `ProgressBackupDialog` prompts destructive overwrite confirmation before validating JSON and leaks `confirmRestoreOpen` on external close
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/ProgressBackupDialog.tsx:L44-L53`, `src/components/ProgressBackupDialog.tsx:L84-L109`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. `handleImportSubmit` (`L84-L87`) immediately opens the destructive `ConfirmDialog` ("This will overwrite your current saved progress...") without first checking whether `importText` is valid JSON / schema-valid. Users who paste malformed JSON or upload the wrong file must confirm a scary overwrite dialog before seeing the parse error in `handleConfirmRestore` (`L89-L109`).
  2. The open-transition reset effect (`L44-L53`) resets `scope`, `importNotice`, `loadedFile`, and `importText`, but forgets `setConfirmRestoreOpen(false)`. If the parent closes `ProgressBackupDialog` while `confirmRestoreOpen` is true (e.g., route change), reopening it immediately pops the nested confirmation modal.
- **Why Worth Fixing (or Leaving Alone):** Small, isolated UX and state-hygiene fix that eliminates a confusing flow when restoring backups.
- **Cross-Track Pings:** None.

---

### [T4A-16] `layoutTree.ts` uses Latin-only fixed width estimation and `CoursePage` never threads `rtl` into `layoutCourseTree`
- **Severity:** S2
- **Disposition:** RFC-SYNC
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/lib/layoutTree.ts:L93-L96`, `src/lib/layoutTree.ts:L251-L253`, `src/pages/CoursePage.tsx:L115`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. `estimateTextWidth` (`src/lib/layoutTree.ts:L93-L96`) computes `Math.ceil(text.length * fontSize * 0.6)` using UTF-16 `.length` and a fixed Latin Balsamiq Sans advance ratio (`0.6`). Arabic script (combining marks/harakat, variable cursive glyph widths), CJK wide characters, and surrogate-pair emoji (`.length === 2` per glyph) will either overflow node rectangles or wrap prematurely with wide empty padding.
  2. `layoutCourseTree(course, options)` already implements `options.rtl?: boolean` (`L72-L74`, `L253`) to mirror branch sides, yet `CoursePage.tsx:L115` calls `layoutCourseTree(course)` with no options, and exported SVGs (`CoursePage.tsx:L195`) hardcode `font-family: "Balsamiq Sans", ...` (which lacks Arabic glyphs).
- **Why Worth Fixing (or Leaving Alone):** Directly impacts Goal 11 (Arabic Translation & RTL Groundwork). Needs to align with the v3 schema's per-course `dir`/`locale` field so `CoursePage` and `EditorPreviewPanel` pass `rtl` based on course content direction (independent of UI language) and `estimateTextWidth` accounts for Arabic/CJK/combining characters (or uses canvas `measureText` with a deterministic fallback).
- **Cross-Track Pings:** `@t1-domain` (per-course `dir`/`locale` in v3 schema), `@t5-ux` (Goal 11 Arabic font pairing & RTL QA).

---

### [T4A-17] `DataFormatsSections` `OverviewSection` contradicts `CourseJsonSection` on `.course.zip` vs. base64 attachments
- **Severity:** S3
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/formats/DataFormatsSections.tsx:L59-L61`, `src/components/formats/DataFormatsSections.tsx:L105-L112`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  `OverviewSection` (`L59-L61`) tells users that `.course.json` packages *"optional base64-encoded uploaded files"*, directly contradicting `CourseJsonSection` (`L105-L112`) immediately below it, which accurately documents that uploaded files are exported as a `.course.zip` archive under `files/<fileId>-<filename>` (since v2.9).
- **Why Worth Fixing (or Leaving Alone):** Misleads course authors and LLM-prompt users reading the in-app Data Formats guide; 2-line copy fix.
- **Cross-Track Pings:** `@t6-hygiene` (doc-vs-code drift tracking).

---

### [T4A-18] Techniques & Approaches ROI: Large study/canvas modules exceed 450-line soft limit — keep core architectures `LEAVE-ALONE`
- **Severity:** S3
- **Disposition:** LEAVE-ALONE
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `src/components/CourseTreeCanvas.tsx:L1-L1178`, `src/hooks/useCanvasViewport.ts:L1-L907`, `src/lib/layoutTree.ts:L1-L885`, `src/components/CourseItemDrawer.tsx:L1-L802`
- **Category:** Technique-ROI
- **Evidence & Failure Mode:**
  Four T4A modules exceed the `docs/CODE_QUALITY.md` 450-line soft limit (`CourseTreeCanvas.tsx` 1,178 lines, `useCanvasViewport.ts` 907 lines, `layoutTree.ts` 885 lines, `CourseItemDrawer.tsx` 802 lines). In addition, `CourseTreeCanvas` renders all SVG nodes at once without viewport culling/virtualization.
- **Why Worth Fixing (or Leaving Alone):** **Explicitly `LEAVE-ALONE` for wholesale rewrites or SVG virtualization** per Charter §1.3 (*Stability Over Churn*):
  - **Deterministic SVG layout (`layoutTree.ts`):** Pure, well-tested, zero-DOM-measurement geometry for typical college courses (5–25 chapters, 20–200 nodes) runs in <5 ms and produces deterministic SVG exports (`handleDownloadSvg`). Replacing it with a graph library (Dagre/ELK/React Flow) or canvas virtualization would break SVG export, keyboard Tab order, and accessibility semantics for negligible real-world gain once `T4A-02` and `T4A-09` are fixed.
  - **Shared infrastructure (`dialogStack.ts`, `scrollLock.ts`, `canvasViewport.ts`, `useCopyToClipboard.ts`, `useScrollSpy.ts`, `ContentPageLayout.tsx`):** Clean, focused, well-tested utilities with low complexity—preserve as-is and reuse directly in `ui-rebuild`.
  - **Decomposition timing:** Splitting `CourseItemDrawer.tsx` or `CourseTreeCanvas.tsx` solely for line-count aesthetics right before `ui-rebuild` replaces the presentation layer creates churn with zero user value; apply only the surgical bug/perf fixes in `T4A-01`–`T4A-17`.
- **Cross-Track Pings:** None.

---

## Summary Table

| ID | Severity | Disposition | Effort / Radius | Category | Short Title |
|---|---|---|---|---|---|
| `T4A-01` | S1 | FIX-NOW | S — Cross-Cutting | UX-A11y | `useDialogFocus` drops focus on SVG nodes & traps on hidden/`inert` descendants |
| `T4A-02` | S1 | FIX-NOW | S — Isolated | Performance | `useCanvasViewport` per-frame layout thrashing, gesture re-renders & leaked pointers |
| `T4A-03` | S1 | FIX-NOW | M — Cross-Cutting | Persistence | Missing chunk-load `ErrorBoundary` & root `ErrorBoundary` safe-mode recovery |
| `T4A-04` | S1 | FIX-NOW | S — Isolated | Persistence | Silent note-save failure in `CoursePage` & dirty note loss on external navigation |
| `T4A-05` | S1 | FIX-NOW | M — Cross-Cutting | Performance | `index.js` (373 kB) eager data/modal bloat & `CoursePage` eager `vendor-katex.js` (262 kB) |
| `T4A-06` | S1 | FIX-NOW | XS — Isolated | UX-A11y | `CourseHeader` "Download SVG" no-ops on Checklist tab & `inert` locks Bookmark on resize |
| `T4A-07` | S1 | FIX-NOW | S — Isolated | UX-A11y | `CourseTreeCanvas` clips keyboard-focused nodes offscreen without auto-panning |
| `T4A-08` | S1 | FIX-NOW | XS — Isolated | UX-A11y | `useDrawerNavigation` hijacks `Ctrl/Cmd+S/D/L` & `Alt+Arrows`, fires behind loading overlay |
| `T4A-09` | S2 | FIX-NOW | S — Isolated | Performance | `CourseTreeCanvas` defeats `React.memo` on chapter nodes & mirrors width in `useEffect` |
| `T4A-10` | S2 | FIX-NOW | S — Isolated | Performance | `ExportCourseDialog` sequentially downloads sample files with no loading state or close guard |
| `T4A-11` | S2 | FIX-NOW | XS — Isolated | UX-A11y | `QuickStatusPill` clips offscreen on narrow screens, drifts on pan/zoom, bypasses `dialogStack` |
| `T4A-12` | S2 | FIX-NOW | S — Cross-Cutting | Performance | `useStickyHeader` attaches O(N) synchronous scroll listeners on expanded editor cards |
| `T4A-13` | S2 | FIX-NOW | S — Isolated | Performance | `SearchModal` recomputes while closed, floods 18-item cap on dept match, lacks `combobox` a11y |
| `T4A-14` | S2 | ROUTE-UI-REBUILD | XS — Isolated | Technique-ROI | `ProgressStrip` impure `setState` inside updater & layout flicker on status toggle |
| `T4A-15` | S2 | FIX-NOW | XS — Isolated | UX-A11y | `ProgressBackupDialog` prompts overwrite before JSON validation & leaks `confirmRestoreOpen` |
| `T4A-16` | S2 | RFC-SYNC | S — Cross-Cutting | i18n-RTL | `layoutTree.ts` Latin-only width math & `CoursePage` never passes `rtl` option |
| `T4A-17` | S3 | FIX-NOW | XS — Isolated | Consistency | `DataFormatsSections` contradicts itself on `.course.zip` vs. base64 uploaded files |
| `T4A-18` | S3 | LEAVE-ALONE | L — Cross-Cutting | Technique-ROI | Large study/canvas modules (>450 LOC) — keep core SVG/viewport/layout architectures `LEAVE-ALONE` |
