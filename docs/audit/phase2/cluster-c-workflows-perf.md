# Phase 2A — Cluster C Adversarial Verification: Workflows & Performance (T4A + T4B)

> **Verifier:** `@verify-cluster-c` (Independent Adversarial Verifier) · **Phase:** 2A-2  
> **Branch:** `audit-hardening` (`main` @ `0cee11b`, `v2.12.0.a`)  
> **Source Reports Verified:** `docs/audit/phase1/t4a-study-canvas.md` (`18` raw) · `docs/audit/phase1/t4b-editor-assessments.md` (`18` raw)

---

## 1. Executive Summary

Every cited `file:line` across all **36** raw findings in Tracks T4A (`18`) and T4B (`18`) was independently verified against runtime source, shared hooks, and cross-cluster findings (`T2-16`, `T3B-07`, `T3B-11`). Code verification confirmed **0 false positives**, calibrated **4** over-rated `S1` findings down to `S2` (`T4A-05`, `T4A-06`, `T4B-08`, `T4B-09`), corrected an inaccurate DOM-event detail on `T4A-11` (`useDialogFocus` capture-phase `stopPropagation()` prevents double-`Escape` under `SearchModal`), expanded `T4A-03` to include two unguarded T4B `<Suspense>` modals (`CourseEditorPage.tsx:L381-L390`, `MaterialsEditor.tsx:L164-L180`), and uncovered **1 new high-severity cross-track seam bug** (`SEAM-C1`, `S1 FIX-NOW`) spanning global `Ctrl+K`/`/` shortcuts, `AssessmentBuilderModal`, `Navbar` `<Link>` clicks, and `NavigationGuardProvider`'s single-slot clobbering.

- **Kept Cards Total: 37** (`36` verified T4A+T4B + `1` new `SEAM-C1`)
- **Severity Breakdown:** **3 `S0 Critical`** (`T4B-01`, `T4B-02`, `T4B-06`) · **10 `S1 High`** (`SEAM-C1`, `T4A-01`–`T4A-04`, `T4A-07`, `T4A-08`, `T4B-03`–`T4B-05`) · **21 `S2 Medium`** · **3 `S3 Low`** (`T4A-17`, `T4A-18`, `T4B-18`)
- **Disposition Breakdown:** **31 `FIX-NOW`** · **2 `RFC-SYNC`** (`T4A-16`, `T4B-17`) · **2 `ROUTE-UI-REBUILD`** (`T4A-14`, `T4B-16`) · **2 `LEAVE-ALONE`** (`T4A-18`, `T4B-18`)
- **Immediate S0 Priorities:** Fix React 18 batched-updater deletion of freshly uploaded assessment header images (`T4B-06`), gate destructive `ResourceKind` changes behind confirmation (`T4B-01`), and replace the broken `popstate` hack with React Router Data Router `useBlocker` (`T4B-02`, jointly resolving `SEAM-C1` and promoting `T2-16`'s LIFO guard stack into Phase 3).
- **Macro Technique ROI Verdicts (Mandatory Check — see §3):**
  - **`useTouchPinchZoom` (Spreadsheets & Viewers):** **`LEAVE-ALONE`** on macro architecture — keep separate from `useCanvasViewport`, keep `previewTarget` GPU scaling for PDF/DOCX/Slides and `liveZoom` for Spreadsheet sticky-ruler fidelity; land ONLY the surgical `T3B-07` (lazy CSV) and `T3B-11` (tracked/cancelled `rAF`) fixes.
  - **`useCourseEditorDraft` State Pattern:** **`LEAVE-ALONE`** on macro architecture — do NOT rewrite to Zustand/Immer/`react-hook-form` or a normalized Context store ahead of `ui-rebuild`; retain the single-`CourseTree` hook and apply ONLY the surgical `T4B-08`/`T4B-09`/`T4B-10` fixes.

---

## 2. Track Reconciliation Table

| Track | Raw | Confirmed | Downgraded (Kept) | Merged | Rejected | Verified Total (Conf. + Down.) | Rejected/Merged Total (Merg. + Rej.) | New Seam Bugs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **T4A** (`t4a-study-canvas.md`) | 18 | 16 | 2 | 0 | 0 | **18** | **0** | — |
| **T4B** (`t4b-editor-assessments.md`) | 18 | 16 | 2 | 0 | 0 | **18** | **0** | — |
| **Cross-Track Seams (`T4A <-> T4B`)** | — | — | — | — | — | — | — | **1** (`SEAM-C1`) |
| **Cluster C Total** | **36** | **32** | **4** | **0** | **0** | **36** | **0** | **1** (**37** kept cards) |

*(Invariant check: T4A `18 + 0 = 18`; T4B `18 + 0 = 18`; Combined `36 + 0 = 36`.)*

---

## 3. Macro Technique ROI Verdicts (Mandatory Extra Check)

### 3.1 `useTouchPinchZoom` (Spreadsheets & Document/Slide Viewers) — **`LEAVE-ALONE`**
- **Verified Locations:** `src/hooks/useTouchPinchZoom.ts:L1-L317`, `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L75-L88, L241-L242, L485-L679`, `src/components/viewer/pdf/PdfViewerView.tsx:L360-L373`, `src/components/viewer/document/DocxViewerView.tsx:L417-L430`, `src/components/viewer/slides/SlideDeckViewerView.tsx:L225-L248`
- **Assessment:** Keeping `useTouchPinchZoom` separate from `useCanvasViewport` is architecturally sound because document/spreadsheet viewers must preserve native 1-finger momentum scroll, scrollbars, and text selection (`touch-pan-x touch-pan-y`), whereas `useCanvasViewport` hijacks all touch pointers (`touch-none`). In PDF/DOCX/Slides, `previewTarget` applies GPU-composited `translate3d`/`scale` with frozen `transformOrigin` and commits zoom once on `touchend` (zero per-frame React re-renders). In `SpreadsheetViewerView`, `liveZoom: true` (`useTouchPinchZoom.ts:L168-L195`) was intentionally chosen because applying CSS `transform: scale()` on `<table>` detaches `position: sticky` column/row headers mid-pinch; switching to CSS `zoom` breaks Firefox/Safari geometry, and rewriting the grid to `<canvas>` is a massive a11y/selection regression risk. Once `T3B-07` removes eager per-frame `serializeRowsToCsv` (`SpreadsheetViewerView.tsx:L402`) and `T3B-11` tracks/cancels the nested post-commit `rAF` (`useTouchPinchZoom.ts:L179, L234`), `WINDOW_THRESHOLD = 200` bounds unwrapped table renders cleanly—so rewrite risk clearly exceeds practical benefit.

### 3.2 `useCourseEditorDraft` State Pattern — **`LEAVE-ALONE`**
- **Verified Locations:** `src/hooks/useCourseEditorDraft.ts:L1-L675`, `src/pages/CourseEditorPage.tsx:L285-L376`, `src/hooks/useEditorNavigationGuards.ts:L75-L94`, `src/components/editor/PrerequisitePicker.tsx:L45-L145`
- **Assessment:** Storing the draft as a single immutable `CourseTree` in `useState` alongside UI expansion/focus state keeps preview, Zod validation, import/export, and `MaterialsEditor` controlled-array props aligned with one canonical shape. Rewriting to Zustand/Immer/`react-hook-form` or a normalized entity store adds runtime dependencies or bidirectional normalization boilerplate and high regression risk across 20+ editor tests right before `ui-rebuild` redesigns the editor presentation layer; meanwhile, a plain `useReducer` + Context split still re-renders consumers on every keystroke without a custom selector store. Targeted surgical fixes (`T4B-08`: gate collapsed `PrerequisitePicker` option building behind `isOpen`, debounce live validation + dirty JSON checks, and stabilize `ChapterEditorCard`/`SupplementEditorCard` callbacks with `React.memo`; plus `T4B-09`/`T4B-10`) capture nearly all real-world responsiveness gains at a fraction of the blast radius.

---

## 4. Verified & Seam Findings (Compressed Cards)

### New Cross-Track Seam Bugs (`T4A <-> T4B`)

### [SEAM-C1] Global `Ctrl+K`/`/` Hijacks Active Exams & Unsaved Builder; Single-Slot `NavigationGuardProvider` Clobbers Nested Guards & Misses `<Link>` Clicks
- **Status:** `NEW SEAM` (`T4A` `App.tsx`/`SearchModal`/`Navbar`/`CourseItemDrawer` ↔ `T4B` `AssessmentBuilderModal`/`AssessmentRunnerModal`/`useEditorNavigationGuards` + `T2-16`)
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/App.tsx:L81-L94`, `src/lib/dialogStack.ts:L1-L21`, `src/components/Navbar.tsx:L28-L98`, `src/context/NavigationGuardProvider.tsx:L10-L31`, `src/components/SearchModal.tsx:L28, L192-L195`, `src/components/assessment/AssessmentBuilderModal.tsx:L118-L138, L219-L226`
- **Root Cause:** `App.tsx:L81-L94` fires global `Ctrl/Cmd+K` and `/` without checking `dialogStack`, opening `SearchModal` directly over active timed exams (`AssessmentRunnerModal`) and unsaved `AssessmentBuilderModal` sessions (which register neither `beforeunload` nor a navigation guard and omit `cleanupSessionFiles()` on unmount, silently losing drafts and leaking uploaded header images when the outer editor is clean). Furthermore, `NavigationGuardProvider` holds only a single `guardRef` slot (`L10-L20`) and ONLY intercepts `SearchModal.tsx:L194` (`navigateWithGuard`)—not `Navbar.tsx`/`CourseHeader.tsx` `<Link>` clicks or `popstate`—so adding guards to `CourseItemDrawer` (`T4A-04`), `AssessmentRunnerModal` (`T4B-15`), and `AssessmentBuilderModal` will both fail to block `<Link>` clicks and overwrite/disarm outer guards like `CourseEditorPage`.
- **Recommended Direction:** Expose `hasOpenDialogs()` from `dialogStack.ts` and suppress global `Ctrl+K`/`/` in `App.tsx` whenever a blocking modal (exam runner, assessment builder, confirm dialog) is open. Promote `T2-16`'s LIFO guard stack into Phase 3 alongside `T4B-02`'s Data Router `useBlocker` migration so every registered guard (`CourseEditorPage`, `AssessmentBuilderModal`, `AssessmentRunnerModal`, `CourseItemDrawer`) uniformly blocks `<Link>`, `SearchModal`, and Browser Back without clobbering parent guards, and add unmount `cleanupSessionFiles()` + `beforeunload` to `AssessmentBuilderModal`.

---

### Track T4A Findings (Study Views, Canvas, Drawers, Search & Bundle Performance)

### [T4A-01] `useDialogFocus` Fails to Restore Focus to SVG Tree Nodes and Traps Focus on Hidden/`inert` Descendants
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/hooks/useDialogFocus.ts:L13-L20, L46-L47, L105-L109`, `src/components/CourseTreeCanvas.tsx:L280-L281, L414-L415, L552-L553`
- **Root Cause:** `useDialogFocus.ts:L46-L47` saves `previousFocusRef.current` only when `document.activeElement instanceof HTMLElement`, excluding every SVG `<g role="button" tabIndex={0}>` node (`SVGGElement` inherits from `SVGElement`), so closing `CourseItemDrawer` drops keyboard focus to `document.body`. Separately, `getFocusableElements` (`L13-L20`) checks only direct `disabled` and `aria-hidden="true"`, allowing `Tab`/`Shift+Tab` wrapping to target descendants inside `inert`/`aria-hidden` ancestors (e.g., closing `ModalSideDrawer`) or CSS-hidden (`sm:hidden`/`md:hidden`) controls.
- **Recommended Direction:** Capture `document.activeElement instanceof HTMLElement || document.activeElement instanceof SVGElement` (or any `Element` with callable `focus`) on open and restore it on cleanup. Filter `getFocusableElements` with `!el.closest('[inert], [aria-hidden="true"]')` and visibility checks (`offsetParent !== null || getComputedStyle(el).position === 'fixed'`) so the focus trap holds across all `ModalShell` and `DrawerShell` surfaces.

### [T4A-02] `useCanvasViewport` Thrashes Layout on Every Gesture Frame, Re-Renders Mid-Gesture, and Leaks Pointers Into Stuck Pinch Mode
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/hooks/useCanvasViewport.ts:L171-L194, L246-L251, L359-L404, L421-L520, L630-L714`
- **Root Cause:** Despite maintaining `viewportSizeRef` via `ResizeObserver` (`L177-L194`), `movePointer` (`L427, L489`) and `handleWheel` (`L639, L680`) call `measureViewport()` (`clientWidth` + `getComputedStyle`) and `getClientToViewportPoint()` (`getBoundingClientRect` + `getComputedStyle`) interleaved with `writeDomTransform` on every pointer/wheel event, forcing synchronous reflows at 60–120 Hz. In addition, pinch calls `setZoomState` every frame (`L457`) without `setPanState` and wheel commits React state every tick (`L662-L663, L705`), while delayed `setPointerCapture` (`L470-L478`) plus missing `blur`/`lostpointercapture` cleanup lets a stray pointer stay in `pointersRef` forever and wedge future clicks into pinch mode (`L379`).
- **Recommended Direction:** Cache viewport rect and computed padding inside the `ResizeObserver`/gesture-start path instead of reading layout per frame, and commit React `zoom`/`pan` state on gesture end (or rAF-throttled zoom badge updates) rather than every wheel/pinch move. Clear `pointersRef` and reset active gestures on `window` `blur`, `visibilitychange`, and `lostpointercapture` to eliminate stuck pinch states across both `CourseTreeCanvas` and `ImageViewerView`.

### [T4A-03] Missing Chunk-Load `ErrorBoundary` Around Lazy Modals/Routes and Missing Safe-Mode Recovery in Root `ErrorBoundary`
- **Status:** `CONFIRMED` *(expanded with T4B lazy modal sites)*
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/pages/CoursePage.tsx:L327-L348`, `src/components/MaterialList.tsx:L365-L373`, `src/pages/CourseEditorPage.tsx:L381-L390`, `src/components/editor/MaterialsEditor.tsx:L164-L180`, `src/App.tsx:L157-L173`, `src/components/ErrorBoundary.tsx:L30-L62`
- **Root Cause:** Every lazy `<Suspense>` boundary in the application (`MaterialViewerModal`, `AssessmentRunnerModal`, `ImportCourseDialog`, `AssessmentBuilderModal`, and lazy page routes in `App.tsx`) lacks a local `ErrorBoundary`, so offline chunk errors or post-deploy stale-hash 404s bubble to root and crash the whole app. Meanwhile, root `ErrorBoundary` (`L30-L62`) offers only `Reload App` and `Return to Catalog` with no way to export raw `localStorage` data during a crash loop (Charter §3).
- **Recommended Direction:** Create a small reusable `ChunkErrorBoundary` wrapping all lazy route and modal `<Suspense>` sites with a retry/reload action so failed dynamic imports degrade gracefully inside their modal or route slot. Add a safe-mode raw `localStorage` JSON export button (coordinating with T2 persistence helpers) to root `ErrorBoundary` so students never lose local data on render crashes.

### [T4A-04] `CoursePage` Discards `updateCourse` Results on Note Saves, and `CourseItemDrawer` Loses Dirty Notes on External Navigation
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/pages/CoursePage.tsx:L318-L321`, `src/components/CourseItemDrawer.tsx:L492-L498, L531-L537, L563-L590`
- **Root Cause:** `CoursePage.tsx:L318-L321` ignores the `CourseUpdateResult` returned by `updateCourse(course.slug, updated)` (and never calls `remapCourseProgress` or updates `?lesson=` if non-canonical IDs rekey), while `CourseItemDrawer` (`L563-L590`) unconditionally exits edit mode and clears the draft—silently losing user notes whenever persistence or validation fails. Furthermore, `CourseItemDrawer` guards only internal tab/close/item clicks (`L531-L537`) and registers neither `beforeunload` nor a router blocker, so Browser Back, `SearchModal`, or `Navbar` `<Link>` clicks immediately trigger `useEffect([item.id])` (`L492-L498`) or unmount the drawer, wiping unsaved notes.
- **Recommended Direction:** Have `onSaveNotes` return `{ ok: boolean; error?: string }`, surface save errors inline in `DrawerNotesCard` without exiting edit mode on failure, and remap progress/query params if IDs change (until v3 `T1-05` moves personal notes into User Overlays). Register `CourseItemDrawer`'s `isNotesDirty` state with the unified `SEAM-C1`/`T4B-02` blocker and `beforeunload` listener so external navigation prompts before discarding notes.

### [T4A-05] Bundle Bloat: `index.js` (373.7 kB) Eagerly Loads Bundled Courses, Sample Metadata & Modals; `CoursePage` Eagerly Loads `vendor-katex.js` (261.9 kB)
- **Status:** `DOWNGRADED` (`S1 -> S2`: 112 kB gzip entry + 78 kB gzip KaTeX is a moderate cold-start perf issue, not a broken core feature or memory leak; remains `FIX-NOW`)
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/App.tsx:L11-L18`, `src/pages/CatalogPage.tsx:L12`, `src/pages/CoursePage.tsx:L19`, `src/components/CourseItemDrawer.tsx:L21, L38`, `src/components/DrawerNotesCard.tsx:L3`, `src/data/courses/index.ts:L7-L11`, `src/lib/fileStore.ts:L1`, `vite.config.ts:L20-L25`
- **Root Cause:** `App.tsx` pulls `fileStore.ts` (which statically imports `bundledSampleFiles.ts`) and `SearchModal` into `index.js`, `CatalogPage` eagerly imports `ProgressBackupDialog`, `courses/index.ts` eagerly imports and Zod-parses all 3 premade courses at startup, and object-form `manualChunks` (`vite.config.ts:L20-L25`) lets React/Router sub-entries spill out of `vendor-react.js` (`51.75 kB`) into `index.js` (`373.70 kB`). Separately, `CoursePage` statically imports `CourseItemDrawer` → `validateMathText` / `DrawerNotesCard` → `RichMathText` → `katex`, forcing every `/course/:slug` visit to download `261.86 kB` of KaTeX even when zero math is rendered.
- **Recommended Direction:** Dynamically import `BUNDLED_SAMPLE_FILES` inside `fetchBundledSampleFile` (matching `T2-15`), lazy-load `SearchModal`, `ProgressBackupDialog`, `ExportCourseDialog`, and `CourseItemDrawer` (or dynamically import `katex` only when `hasMathDelimiters` matches), and convert `vite.config.ts` `manualChunks` to a function matching `node_modules/(react|react-dom|react-router)` paths. Pair with `T1` lazy/JSON premade loading as the premade catalog grows.

### [T4A-06] `CourseHeader` "Download SVG" Silently No-Ops on Checklist Tab, and Mobile-Expanded `inert` Disables Desktop Bookmark on Resize
- **Status:** `DOWNGRADED` (`S1 -> S2`: secondary toolbar action failure on Checklist tab and mobile-to-desktop resize edge case; remains `FIX-NOW`)
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/pages/CoursePage.tsx:L170-L172, L233-L273`, `src/components/CourseHeader.tsx:L117-L128, L163-L171`
- **Root Cause:** `CourseHeader.tsx:L117-L128` renders `"Download SVG"` enabled on both tabs, yet switching to `Syllabus Checklist` unmounts `<CourseTreeCanvas />` (`CoursePage.tsx:L233-L273`) so `svgRef.current` is `null` and `handleDownloadSvg` (`L172`) silently returns without feedback. Meanwhile, expanding the mobile action tray sets `actionsExpanded = true` and applies `inert` + `aria-hidden` to the Bookmark wrapper (`L164-L165`); resizing or rotating to `>= sm:` makes the button visible via CSS while `inert` stays locked on forever.
- **Recommended Direction:** Hide or disable `"Download SVG"` with a tooltip when `activeTab !== 'tree'` (or render/serialize from `layout` directly). Reset `actionsExpanded` via a `matchMedia('(min-width: 640px)')` listener (or only apply `inert`/`aria-hidden` while below `sm`) so the desktop Bookmark button can never become unclickable.

### [T4A-07] `CourseTreeCanvas` Clips Keyboard-Focused Nodes Offscreen Without Auto-Panning on Large Courses
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/CourseTreeCanvas.tsx:L268-L316, L403-L451, L540-L597, L1133-L1153`
- **Root Cause:** `CourseTreeCanvas` clips its SVG inside an `overflow-hidden` container clamped to `clamp(420px, 72dvh, frameMaxHeightPx)` (`L1138-L1140`) and translates content via CSS `transform: translate3d(...)` (`L1151`) rather than native scrolling. Because browsers do not auto-scroll transformed non-scrollable containers on focus, keyboard users tabbing through `<g role="button" tabIndex={0}>` nodes on any course taller than `72dvh` move focus onto invisible offscreen nodes (WCAG 2.4.11 Focus Not Obscured).
- **Recommended Direction:** Add an `onFocus` callback to `ChapterNode`, `LessonNode`, and `SupplementNode` that checks the node's transformed bounds against `viewportSize` and pans the viewport smoothly via `setViewportTransform`/`panBy` whenever a focused node lies outside the visible frame. Keep the helper small and isolated inside `CourseTreeCanvas` so `ui-rebuild` can reuse the exact focus-centering behavior.

### [T4A-08] `useDrawerNavigation` Hijacks Browser/OS Modifier Shortcuts (`Ctrl/Cmd+S/D/L`, `Alt+Arrows`) and Fires Behind `ModalLoadingFallback`
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/hooks/useDrawerNavigation.ts:L43-L69`, `src/components/ModalLoadingFallback.tsx:L1-L14`
- **Root Cause:** `useDrawerNavigation.ts:L43-L69` never checks `e.ctrlKey || e.metaKey || e.altKey`, causing standard browser shortcuts (`Ctrl/Cmd+L` address bar, `Ctrl/Cmd+D` bookmark, `Ctrl/Cmd+S` save page, `Alt+ArrowLeft/Right` history) to mutate lesson status or switch items while `CourseItemDrawer` is open. Additionally, `L44` uses a brittle `document.querySelectorAll('[role="dialog"]').length > 1` check that misses `ModalLoadingFallback` (`L1-L14` has no `role="dialog"` or `dialogStack` entry), allowing drawer shortcuts to fire behind a loading modal backdrop.
- **Recommended Direction:** Add `if (e.ctrlKey || e.metaKey || e.altKey) return;` at the top of `handleKeyDown`, and replace the DOM `[role="dialog"]` count with `isTopmostDialog(drawerDialogId)` (registering `ModalLoadingFallback` on `dialogStack` or marking it `role="dialog"` / `aria-busy="true"`). This cleanly prevents modifier hijacking and modal-stack race conditions.

### [T4A-09] `CourseTreeCanvas` Defeats `React.memo` on All Chapter/Spine Nodes on Every Status Change and Mirrors `viewportSize.width` in `useEffect`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/CourseTreeCanvas.tsx:L246, L300-L301, L513, L876-L896, L982, L1021-L1025`
- **Root Cause:** `chapterStatsMap` (`L876-L882`) and `spineStatsMap` (`L884-L896`) allocate fresh `ProgressStats` objects for every chapter and spine parent whenever `statuses` changes, causing `React.memo` shallow checks on `ChapterNode` (`L246`) and `SupplementNode` (`L513`) to fail for all unaffected nodes on every toggle. Separately, `L982` + `L1021-L1025` mirrors `viewportSize.width` into a redundant `measuredWidth` state via `useEffect` (triggering an extra render on mount/resize), and `ChapterNode` (`L300-L301`) omits hover `QuickStatusPill` wiring for leaf chapters.
- **Recommended Direction:** Pass primitive stat values (`done`, `required`, `skipped`, `total`) to `ChapterNode` and `SupplementNode` (or preserve unchanged object references) so `React.memo` skips untouched nodes, and derive width directly from `viewportSize.width` without the `measuredWidth` `useEffect` mirror. Wire `onHoverLesson`/`onLeaveLesson` for leaf chapters so hover behavior matches lessons and trackable supplements.

### [T4A-10] `ExportCourseDialog` Sequentially Downloads All Bundled Sample Files Over HTTP Just to Count Bytes, With No Loading State or Close Guard
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/ExportCourseDialog.tsx:L23-L79, L114-L141`, `src/lib/fileStore.ts:L268-L335`
- **Root Cause:** On open, `ExportCourseDialog.tsx:L41-L47` sequentially awaits `getFile(id)` for every referenced file, which falls back to `fetchBundledSampleFile` (`fileStore.ts:L268-L299`) and downloads megabytes of sample binaries over HTTP just to sum `sizeBytes` (up to 63 sequential fetches on CS101). While loading, `fileSummary` stays `null` (or stale from a prior course) with no spinner, hiding the checkbox and showing `.course.json` (`L63, L137-L140`), and `handleExport` (`L66-L79`) lacks cancellation/mount guards so closing mid-zip still triggers `downloadBlob` and `onClose()`.
- **Recommended Direction:** Add a metadata-only file-summary helper in `fileStore.ts` (reading IndexedDB metadata or `BUNDLED_SAMPLE_FILES` declared `sizeBytes` without fetching binary blobs), reset `fileSummary` to `null` on open with a loading label, and guard `handleExport` against dialog close/unmount. Coordinate with `T1-02` to surface missing/evicted file counts directly in the same summary.

### [T4A-11] `QuickStatusPill` Clips Half the Menu Offscreen on Edge Nodes/Narrow Viewports, Drifts on Canvas Pan/Zoom, and Bypasses `dialogStack`
- **Status:** `CONFIRMED` *(corrected Phase 1B item #3: `useDialogFocus` capture-phase `stopPropagation()` blocks double-`Escape` under `SearchModal`, though bypassing `dialogStack` remains a layering defect)*
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/QuickStatusPill.tsx:L32-L89, L94-L98`, `src/hooks/useDialogFocus.ts:L71-L75, L101`
- **Root Cause:** `QuickStatusPill.tsx:L85-L88, L94-L98` centers itself with `transform: translateX(-50%)` yet clamps `clampedCenterX` only to `[12, window.innerWidth - 12]` without subtracting half the pill width (`~130px`), clipping status buttons offscreen on left/right edge nodes and 375px mobile viewports. In addition, `syncAnchor` (`L51-L52`) tracks only `scroll`/`resize` rather than CSS-transform canvas pan/zoom (leaving the pill floating detached mid-air), and `L70-L77` binds a standalone bubble-phase `Escape` listener outside `dialogStack`.
- **Recommended Direction:** Measure `pillRef.current.offsetWidth` in `useLayoutEffect` to clamp `[halfWidth + 12, innerWidth - halfWidth - 12]` (and flip below the node if `top < 12`), and close the pill whenever `CourseTreeCanvas` fires `onUserInteract` (pan/zoom). Register `QuickStatusPill` on `dialogStack` (or check `isTopmostDialog`) so `Escape` layering is deterministic across all stacked overlays.

### [T4A-12] `useStickyHeader` Attaches O(N) Synchronous Scroll Listeners Across Expanded Editor Cards, Causing Layout Thrashing
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/hooks/useStickyHeader.ts:L13-L29`, `src/components/editor/ChapterEditorCard.tsx:L110`
- **Root Cause:** Every expanded `ChapterEditorCard`, `LessonEditorCard`, and `SupplementEditorCard` mounts `useStickyHeader`, registering an independent `window.addEventListener('scroll', updateStuck)` listener (`L23`). On every scroll event, all N listeners synchronously read `window.getComputedStyle(el).top` and `el.getBoundingClientRect()` (`L16-L18`), causing O(N) forced style/layout evaluations per scroll frame on large courses.
- **Recommended Direction:** Replace per-card `scroll` listeners with a single shared `rAF`-throttled scroll coordinator (caching computed `top` on resize/CSS-var updates rather than per scroll tick) or lightweight 1px `IntersectionObserver` sentinels. This preserves `data-stuck` behavior in `EditorCardHeader` while eliminating scroll-frame thrashing.

### [T4A-13] `SearchModal` Recomputes While Closed, Floods the Silent 18-Result Cap on Department Matches, and Lacks `combobox` Semantics
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/SearchModal.tsx:L37-L179, L226-L234`, `src/App.tsx:L174`
- **Root Cause:** `<SearchModal open={searchOpen} ... />` remains persistently mounted (`App.tsx:L174`) and `useMemo` (`L37-L179`) has no `if (!open) return [];` early return, recomputing on startup and every course mutation while invisible. When searching a department name, every chapter (`L74`), lesson (`L92`), and supplement (`L110, L129, L147, L163`) matches `course.department`, flooding the silent `slice(0, 18)` cap (`L178`) and burying direct title hits; meanwhile, the search `<input>` (`L226-L234`) omits `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, and `aria-label`.
- **Recommended Direction:** Return `[]` immediately when `!open` (or lazy-mount `SearchModal` only when open, aiding `T4A-05`), rank direct title/code matches above inherited parent/department matches, and display `"Showing 18 of N results"` when truncated. Add standard ARIA `combobox` / `listbox` / `option` attributes with `aria-activedescendant` so screen readers announce active keyboard selections.

### [T4A-14] `ProgressStrip` Calls `setCompactLevel` Inside `setContainerWidth`'s State Updater and Flickers on Every Status Toggle
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/ProgressStrip.tsx:L89-L113`
- **Root Cause:** Inside the `ResizeObserver` callback (`L91-L97`), `ProgressStrip` calls `setCompactLevel(0)` inside `setContainerWidth((prev) => ...)`'s functional updater, violating React updater purity. In addition, `L103-L113` resets `compactLevel` to `0` on every status count change and then flips back to `1` after measuring `scrollWidth > clientWidth`, producing a visible two-pass text flicker on every toggle at narrow desktop widths.
- **Recommended Direction:** Route to `UI_REBUILD_FEEDBACK.md` per Charter §1.5: replace this JS `ResizeObserver` + `scrollWidth` state machine with pure CSS container queries (`@container`) in the rebuilt `ProgressStrip` so compact labels adapt with zero JS flicker or impure state updaters.

### [T4A-15] `ProgressBackupDialog` Prompts Destructive Overwrite Confirmation Before Validating JSON and Leaks `confirmRestoreOpen` on External Close
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/ProgressBackupDialog.tsx:L44-L53, L84-L109, L287-L302`
- **Root Cause:** `handleImportSubmit` (`L84-L87`) immediately opens the destructive overwrite `ConfirmDialog` without first checking whether `importText` parses and passes schema validation, forcing users to confirm overwriting all progress before seeing a syntax/schema error (`L89-L109`). Separately, the open-transition reset effect (`L44-L53`) omits `setConfirmRestoreOpen(false)`, so if the parent closes `ProgressBackupDialog` while confirmation is open, reopening it immediately pops the stale confirmation modal (`L288`).
- **Recommended Direction:** Pre-validate the backup JSON (using the same parser as `importProgressJson`/`importCourseProgressJson` without mutating state) in `handleImportSubmit` and show parse errors inline before ever opening `ConfirmDialog`. Add `setConfirmRestoreOpen(false)` inside the `open !== wasOpen` reset effect.

### [T4A-16] `layoutTree.ts` Uses Latin-Only Fixed Width Estimation and `CoursePage`/`useCourseEditorDraft` Never Thread `rtl` Into `layoutCourseTree`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/lib/layoutTree.ts:L72-L74, L93-L96, L251-L253`, `src/pages/CoursePage.tsx:L115, L195`, `src/hooks/useCourseEditorDraft.ts:L175`
- **Root Cause:** `estimateTextWidth` (`layoutTree.ts:L93-L96`) multiplies UTF-16 `.length` by `fontSize * 0.6` tuned for Latin Balsamiq Sans, which mismeasures Arabic combining marks/cursive widths, wide CJK glyphs, and surrogate-pair emoji—causing node text overflow or premature wrapping. Although `layoutCourseTree` already supports `options.rtl?: boolean` (`L72-L74, L253`), neither `CoursePage.tsx:L115` nor `useCourseEditorDraft.ts:L175` passes it, and SVG export (`CoursePage.tsx:L195`) hardcodes `"Balsamiq Sans"` without an Arabic-capable fallback font.
- **Recommended Direction:** Wire per-course v3 `dir`/`locale` (from `T1-06` in `SYNC_DRIVE_ARCHITECTURE_RFC.md`) into `layoutCourseTree(course, { rtl })` across both `CoursePage` and `useCourseEditorDraft`, independent of UI chrome language. Upgrade `estimateTextWidth` to strip zero-width combining marks and weight wide/Arabic/CJK code points (or use cached canvas `measureText` with deterministic script-aware fallback) and add Arabic font fallback in SVG export.

### [T4A-17] `DataFormatsSections` `OverviewSection` Contradicts `CourseJsonSection` on `.course.zip` vs. Base64 Attachments
- **Status:** `CONFIRMED`
- **Severity:** `S3`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/formats/DataFormatsSections.tsx:L59-L61, L105-L112`
- **Root Cause:** `OverviewSection` (`L59-L61`) describes `.course.json` as packaging *"optional base64-encoded uploaded files"*, directly contradicting `CourseJsonSection` (`L105-L112`) immediately below it, which accurately documents `.course.zip` binary archives under `files/<fileId>-<filename>`.
- **Recommended Direction:** Update the `OverviewSection` card title and copy (`L55-L62`) to describe `.course.zip` / `.course.json` accurately in sync with `CourseJsonSection` (and later align with v3 schema changes).

### [T4A-18] Techniques & Approaches ROI: Retain Core SVG Canvas, Layout, Drawer, and `useTouchPinchZoom` Architectures (`LEAVE-ALONE`)
- **Status:** `CONFIRMED` *(paired with §3.1 `useTouchPinchZoom` macro ROI verdict)*
- **Severity:** `S3`
- **Disposition:** `LEAVE-ALONE`
- **Effort / Radius:** `L — Cross-Cutting`
- **Verified Location:** `src/components/CourseTreeCanvas.tsx:L1-L1179`, `src/hooks/useCanvasViewport.ts:L1-L908`, `src/lib/layoutTree.ts:L1-L886`, `src/components/CourseItemDrawer.tsx:L1-L803`, `src/hooks/useTouchPinchZoom.ts:L1-L317`
- **Root Cause:** Four T4A modules exceed the 450-line soft limit and `CourseTreeCanvas` renders SVG nodes without virtualization, while `useTouchPinchZoom` operates separately from `useCanvasViewport`. However, `layoutTree.ts` computes deterministic <5 ms layouts for real college courses and clean SVG exports, SVG DOM preserves Tab order and ARIA semantics, and `useTouchPinchZoom` preserves native 1-finger momentum scroll across viewers (see §3.1).
- **Recommended Direction:** Explicitly `LEAVE-ALONE` per Charter §1.3 (*Stability Over Churn*): do not replace `layoutTree.ts` with a graph library, do not add SVG virtualization, do not merge `useTouchPinchZoom` into `useCanvasViewport`, and do not split legacy presentation files for line-count aesthetics right before `ui-rebuild`. Apply only the surgical fixes in `T4A-01`–`T4A-17`.

---

### Track T4B Findings (Course Editor, Materials & Interactive Assessments)

### [T4B-01] Changing `ResourceKind` in `useMaterialsEditorState` Silently Wipes Entire Interactive Assessments or Strips All Question Hints
- **Status:** `CONFIRMED`
- **Severity:** `S0`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/hooks/useMaterialsEditorState.ts:L168-L208` (compare `src/components/assessment/AssessmentBuilderModal.tsx:L715-L718`)
- **Root Cause:** While `handleSwitchMode` (`L168-L183`) opens `ConfirmDialog` (`pendingModeSwitch`) before discarding an interactive assessment or uploaded file, `handleKindChange` (`L185-L208`) bypasses confirmation completely: selecting any non-`exam`/`assignment` kind while in `'interactive'` mode immediately executes `assessment: undefined` (`L190-L192`), irreversibly wiping an entire authored exam on one accidental dropdown change. Furthermore, switching `Kind` from `'assignment'` to `'exam'` (`L195-L200`) immediately deletes `hint` from every question rather than preserving hints in draft until save as `AssessmentBuilderModal.tsx:L715-L718` does.
- **Recommended Direction:** Route destructive `handleKindChange` transitions (interactive with existing `assessment` → non-interactive kind) through the existing `pendingModeSwitch` `ConfirmDialog` carrying the target `nextKind`. When toggling `assignment` ↔ `exam` in `handleKindChange`, update `mode` without stripping `hint` in draft (letting `normalizeAssessmentDraft`/save-time validation handle exam-mode hint omission, or prompting if hints exist).

### [T4B-02] Browser Back (`popstate`) Guard in `useEditorNavigationGuards` Races React Router and Pushes the Destination URL Instead of Preserving the Editor
- **Status:** `CONFIRMED`
- **Severity:** `S0`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/hooks/useEditorNavigationGuards.ts:L125-L140, L222-L234`
- **Root Cause:** `BrowserRouter` registers its `window` `popstate` listener before `useEditorNavigationGuards` mounts, so pressing Browser Back with unsaved edits updates `window.location.href` to the destination URL and lets React Router unmount `CourseEditorPage` before the guard runs. Even when `handlePopState` (`L125-L137`) executes, `window.history.pushState(null, '', window.location.href)` (`L135`) pushes the already-changed destination URL instead of the editor URL, and `navigateAway('__BACK__')` (`L224-L228`) relies on a racy 150 ms `bypassPopStateRef` timer—directly causing the failing dirty-editor guard test in `tests/e2e/courseEditor.e2e.tsx`.
- **Recommended Direction:** Migrate `src/main.tsx`/`src/App.tsx` from `<BrowserRouter>` to React Router's Data Router (`createBrowserRouter` + `RouterProvider` with `basename`) and replace the manual `popstate`/capture-click hacks with React Router's native `useBlocker`. Pair this with `SEAM-C1` so `CourseEditorPage`, `AssessmentBuilderModal`, `AssessmentRunnerModal`, and `CourseItemDrawer` share one reliable, race-free navigation blocker.

### [T4B-03] IndexedDB File Leaks on Stale/Cancelled Assessment JSON Imports and Discarded Course-Editor Uploads
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/hooks/useMaterialsEditorState.ts:L253-L275, L299-L302, L344-L387`, `src/pages/CourseEditorPage.tsx:L432-L436`
- **Root Cause:** Both `processFileUpload` (`L265-L266`) and `handleImportFileChange` (`L371-L380`) await `parseAssessmentImport`, which persists extracted header images into IndexedDB before resolving; if `isRowOpStale(key, seq)` is true (row deleted, superseded, or unmounted), both return without deleting the newly written `imageFile.id` blobs (unlike `AssessmentBuilderModal.tsx:L421-L428` and regular upload cleanup at `L299-L302`). Separately, `CourseEditorPage` / `useMaterialsEditorState` never track session-staged upload IDs, so uploading large media and clicking `Discard Edits` (`CourseEditorPage.tsx:L432-L436`) orphans uncapped blobs in IndexedDB until a future startup GC runs.
- **Recommended Direction:** Delete any `imageFile.id`s created by `parseAssessmentImport` whenever `isRowOpStale` triggers in `processFileUpload` and `handleImportFileChange`. Track session-created file IDs in `useCourseEditorDraft` (mirroring `AssessmentBuilderModal`'s `sessionUploadedFileIdsRef`) and delete newly staged IDs not referenced in `baselineDraft` when discarding edits or unmounting without saving.

### [T4B-04] `AssessmentRunnerModal` Countdown Timer Uses Naive 1s `setInterval`, Drifting or Freezing in Background Tabs and Device Sleep
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L115-L139`
- **Root Cause:** `AssessmentRunnerModal.tsx:L122-L128` decrements `secondsLeft` by `1` inside `window.setInterval(..., 1000)` instead of computing remaining time against a wall-clock deadline. Because browsers throttle background-tab intervals (up to 60 s) and freeze timers during mobile/OS sleep, switching tabs or locking a phone pauses the exam countdown indefinitely and delays auto-submission (`L130-L139`) past the true deadline.
- **Recommended Direction:** Record `deadlineMs = Date.now() + timeLimitMinutes * 60_000` when transitioning from `'overview'` to `'active'`, compute `Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))` on a 500–1000 ms tick, and immediately recompute on `document` `visibilitychange` and `window` `focus` so overdue exams auto-submit promptly on resume.

### [T4B-05] `AssessmentRunnerModal` and `AssessmentBuilderModal` Silently Wipe In-Progress State Whenever Parent Passes a New Object Reference
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L84-L87`, `src/components/assessment/AssessmentBuilderModal.tsx:L149-L190`
- **Root Cause:** `AssessmentRunnerModal.tsx:L84-L87` calls `initAttempt()` inside `useLayoutEffect([isOpen, courseSlug, itemId, resource, assessment, initAttempt])`, so any cross-tab `storage` sync, future cloud sync, or parent re-render supplying a new `resource`/`assessment` object reference silently wipes all in-progress answers, flags, and timer state and jumps back to `'overview'`. Likewise, `AssessmentBuilderModal.tsx:L156-L190` compares `initialAssessment` by reference and resets the entire unsaved builder draft while clearing `sessionUploadedFileIdsRef` (`L173`) without cleaning up uploaded IndexedDB images.
- **Recommended Direction:** Gate initialization strictly on `isOpen` transitioning `false -> true` (and explicit identity-key changes such as `(courseSlug, itemId, resourceId)` for runner or modal session open for builder), ignoring referential prop refreshes while open. When resetting the builder on a genuinely new session, call `cleanupSessionFiles()` before clearing `sessionUploadedFileIdsRef`.

### [T4B-06] `AssessmentBuilderModal.handleUploadImage` Reads `attached` Mutated Inside React 18 Batched `setDraft`, Immediately Deleting Freshly Uploaded Header Images
- **Status:** `CONFIRMED`
- **Severity:** `S0`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/assessment/AssessmentBuilderModal.tsx:L300-L341`
- **Root Cause:** After `await storeAssessmentHeaderImage(file, courseCode)` (`L306`), `handleUploadImage` sets `let attached = false`, flips `attached = true` inside a `setDraft((prev) => ...)` functional updater (`L317-L335`), and immediately checks `if (attached) ... else void deleteFile(result.ref.id)` (`L336-L340`). Under React 18+ automatic batching (which applies to async handlers after `await`), functional updaters are queued for the next render rather than run synchronously—so `attached` is deterministically `false` at `L336`, immediately deleting every freshly uploaded question header image from IndexedDB while leaving a dangling `imageFile` ref in `draft`.
- **Recommended Direction:** Keep a `draftRef` synced via `useLayoutEffect` (or check `draftRef.current.questions.some((q) => q.id === targetQuestionId)` before `setDraft`, and add `result.ref.id` to `sessionUploadedFileIdsRef.current` unconditionally so `cleanupSessionFiles(keptIds)` on save/close/unmount prunes any unused blob cleanly). Add a regression test asserting the uploaded blob remains readable in IndexedDB after `handleUploadImage` resolves.

### [T4B-07] Inconsistent Prototype-Key (`Object.hasOwn`) Guards in `AssessmentReviewPhase`, `AssessmentRunnerModal`, and `AssessmentPreviewPane`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/assessment/AssessmentReviewPhase.tsx:L77`, `src/components/assessment/AssessmentRunnerModal.tsx:L164-L172, L269-L272`, `src/components/assessment/AssessmentPreviewPane.tsx:L171-L181, L245-L248`
- **Root Cause:** Although `AssessmentRunnerModal.tsx:L149` and `AssessmentPreviewPane.tsx:L153, L160` guard dictionary lookups with `hasOwnProperty`, sibling lookups at `AssessmentReviewPhase.tsx:L77` (`answers[q.id]`), `AssessmentRunnerModal.tsx:L166, L269` (`prev[questionId]`, `!prev[qId]`), and `AssessmentPreviewPane.tsx:L173, L247` (`prev[currentQuestion.id]`, `!prev[currentQuestion.id]`) perform raw property reads. An imported `.assessment.json` containing a reserved prototype key like `"toString"` or `"constructor"` resolves to `Object.prototype` methods instead of `undefined`.
- **Recommended Direction:** Use a shared `getOwn(record, key)` / `Object.hasOwn` helper (or `Object.create(null)` / `Map`) consistently across all assessment answer/hint/checked dictionary accesses, and pair with `T1` schema rejection of reserved prototype keys on `AssessmentQuestion.id`.

### [T4B-08] Full-Tree Keystroke Re-Renders, Unmemoized Collapsed `PrerequisitePicker` Sorting, and 300ms `JSON.stringify(draft)` Lag Large-Course Editing
- **Status:** `DOWNGRADED` (`S1 -> S2`: existing courses mount collapsed via `buildCollapsedChaptersMap`, making real-world lag moderate on typical courses and noticeable mainly when many cards are expanded or errors are active; remains `FIX-NOW`)
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Isolated`
- **Verified Location:** `src/pages/CourseEditorPage.tsx:L285-L376`, `src/hooks/useEditorNavigationGuards.ts:L75-L94`, `src/hooks/useCourseEditorDraft.ts:L144-L168`, `src/components/editor/PrerequisitePicker.tsx:L45-L145`
- **Root Cause:** Every keystroke in `CourseEditorPage` re-renders all unmemoized `ChapterEditorCard`/`LessonEditorCard`/`SupplementEditorCard` trees with fresh inline closures (`CourseEditorPage.tsx:L287-L373`), causes every mounted `PrerequisitePicker` (`L46-L145`) to sort `chapters` and rebuild all option groups even when collapsed (`isOpen === false`), runs `JSON.stringify(draft)` 300 ms after every edit (`useEditorNavigationGuards.ts:L86-L94`), and synchronously runs full `validateCourseDraft` (including KaTeX `validateMathText` on every note) on every keystroke while any validation error is displayed (`useCourseEditorDraft.ts:L144-L168`).
- **Recommended Direction:** Guard `PrerequisitePicker` option-group construction with `if (!isOpen)` + `useMemo`, debounce live validation (`150–250 ms`), defer `isStructurallyEqualToBaseline` `JSON.stringify` checks until navigation/beforeunload (or a longer idle window), and wrap `ChapterEditorCard`/`SupplementEditorCard` in `React.memo` with stable ID-keyed callbacks—without rewriting `useCourseEditorDraft`'s core state pattern (see §3.2).

### [T4B-09] Route Transition to `/editor/new` Leaves `activeTab` Stuck on `Live Tree Preview`, Collapses Chapter 1/Lesson 1, and `handleCourseImported` Leaks `expandedSupplements`
- **Status:** `DOWNGRADED` (`S1 -> S2`: jarring route/import UI state bleed, recoverable by clicking the Editor tab; remains `FIX-NOW`)
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/hooks/useCourseEditorDraft.ts:L87-L94, L116-L135, L545-L557`
- **Root Cause:** When transitioning from `/course/:slug/edit` (on the `Live Tree Preview` tab) to `/editor/new`, the `slug`-change effect (`L116-L135`) never resets `activeTab` to `'editor'` and sets `collapsedChapters = buildCollapsedChaptersMap(nextDraft)` + `expandedLessons = {}` (`L125-L126`), collapsing Chapter 1/Lesson 1 unlike direct `/editor/new` mount (`L87-L94`). Separately, `handleCourseImported` (`L545-L557`) clears `collapsedChapters` and `expandedLessons` (`L554-L555`) but omits `setExpandedSupplements({})`, leaking previously expanded supplement IDs.
- **Recommended Direction:** In the `slug`-change effect (`L116-L135`), call `setActiveTab('editor')` and branch on `Boolean(targetCourse)` to mirror initial-mount expand state (Chapter 1 and Lesson 1 expanded for new blank courses). Add `setExpandedSupplements({})` to `handleCourseImported`.

### [T4B-10] Stale-Closure ID Derivation in `useCourseEditorDraft` Add Handlers Can Emit Duplicate IDs on Rapid Consecutive Clicks
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/hooks/useCourseEditorDraft.ts:L248-L274, L314-L326, L345-L382, L403-L438`
- **Root Cause:** `addChapter`, `addLesson`, `addChapterSupplement`, `addLessonSupplement`, `addSpineSupplement`, and `addSpineChildSupplement` compute `nextOrder`/`nextNum` and `derive*Id(..., collectAllCourseItemIds(draft))` from the render-closure `draft` outside `updateDraft((prev) => ...)`, and `addSpineSupplement` (`L414`) also reads `draft.chapters.length` instead of `prev.chapters.length`. Two rapid clicks within one React batch emit identical IDs, producing duplicate React keys, broken expand toggles, and save-time validation failure.
- **Recommended Direction:** Maintain a synchronous `draftRef` (or compute IDs via a monotonic ref / inside the functional updater using `prev`) so back-to-back clicks always see prior pending additions, and read `prev.chapters.length` in `addSpineSupplement`. Once v3 opaque UUID/ULID IDs (`T1-04`/`T4B-17`) land, ID uniqueness becomes collision-free by construction.

### [T4B-11] `useMaterialsEditorState` Retains Stale Row-Key UI State on Equal-Length Resource Replacement and Desyncs `pendingModeSwitch`/`builderRowIndex` on Reorder/Delete
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/hooks/useMaterialsEditorState.ts:L57-L68, L87-L92, L115-L143, L409-L427`
- **Root Cause:** `resolvedRowKeys` (`L65-L68`) only reconciles when `rowKeys.length !== resources.length`; replacing `resources` with a new equal-length array (e.g., course import reusing a default chapter ID) retains stale `modes['row-init-0']`/`touchedKinds`/`feedbackByRow`, which can override an imported `'upload'` or `'interactive'` payload into `'link'` mode (`L88`). Separately, `handleRemoveMaterial` (`L118-L119`) adjusts `builderRowIndex` without clearing/adjusting `pendingModeSwitch`, and `handleSwapMaterials` (`L133-L143`) adjusts neither `builderRowIndex` nor `pendingModeSwitch`.
- **Recommended Direction:** Key `builderRowIndex` and `pendingModeSwitch` by stable row key (or clear/remap both on remove and swap), and let explicit payload presence (`res.assessment` / `res.file`) reconcile stale `modes[key]` entries (or key rows directly by v3 `LessonResource.id` once `T4B-17` lands).

### [T4B-12] Deleting Populated Supplements (Including Spine Supplements With Children, Materials & Exams) Has Zero Confirmation Dialog
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/pages/CourseEditorPage.tsx:L87-L103, L325, L328, L366, L370`, `src/components/editor/EditorCardHeader.tsx:L141-L162`
- **Root Cause:** Deleting a populated chapter (`L87-L96`) or sub-lesson (`L98-L103`) opens a `ConfirmDialog`, whereas deleting any spine, spine-child, chapter, or lesson supplement (`L325, L328, L366, L370`) executes immediately on one click with zero confirmation—even when the supplement holds child supplements, custom fields, notes, uploaded files, and interactive exams. On mobile, the delete icon sits directly beside reorder arrows (`EditorCardHeader.tsx:L141-L162`) with no editor undo.
- **Recommended Direction:** Add an `isSupplementPopulated` helper in `courseValidation.ts` (checking non-default title/summary, notes, resources, custom fields, prerequisites, and spine `children`) and route all four supplement delete actions in `CourseEditorPage` through the existing `ConfirmDialog` pattern.

### [T4B-13] Missing Title Input in `AssessmentSettingsBar` (`COMPONENTS.md` Drift) Plus Unvalidated Numeric Inputs in Builder & `CourseMetadataSection`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/assessment/AssessmentSettingsBar.tsx:L85-L147`, `src/components/assessment/QuestionEditorPane.tsx:L150-L169`, `src/components/assessment/AssessmentBuilderModal.tsx:L98, L381, L508-L514`, `src/components/assessment/AssessmentResultsPhase.tsx:L85`, `src/lib/assessmentBuilderUtils.ts:L81-L84`, `src/components/editor/CourseMetadataSection.tsx:L163-L179`, `docs/COMPONENTS.md:L92`
- **Root Cause:** `docs/COMPONENTS.md:L92` documents a Title input inside `AssessmentSettingsBar`, and `AssessmentBuilderModal` (`L98, L381`) maintains `draftTitle` and emits `suggestedTitle` on save, yet `AssessmentSettingsBar.tsx` renders no Title field. Meanwhile, `Time Limit`, `Passing Score`, and `Points` write raw `Number(raw)` without inline validation (`0.4` min rounds to `0` at `assessmentBuilderUtils.ts:L83` failing Zod only on Save; `0.1 + 0.2` points renders `0.30000000000000004 pts` at `AssessmentResultsPhase.tsx:L85`), and `CourseMetadataSection.tsx:L163-L179` (`Credits`) lacks upper-bound enforcement and `fieldErrors.credits` wiring.
- **Recommended Direction:** Wire a `Title` input in `AssessmentSettingsBar` (or remove dead `draftTitle` editing/update `COMPONENTS.md`), add inline validation + integer/precision normalization (e.g., `Math.round(pts * 100) / 100` for display) on Time Limit, Passing Score, and Points, and wire `fieldErrors.credits` with `1..12` bounds in `CourseMetadataSection` (and remove unused `expectedHint` prop on `MaterialUploadPanel.tsx:L130`).

### [T4B-14] Editor A11y & Scroll-Jump Defects: `useEditorScrollJump` Ignores Reduced Motion, `weekTo` Lacks `data-field-error`, `EditorStickyBar` Menu Lacks Keyboard Nav, `CustomFieldsEditor` Uses Index Keys
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/hooks/useEditorScrollJump.ts:L52-L54`, `src/components/editor/ChapterEditorCard.tsx:L287-L301`, `src/components/editor/EditorStickyBar.tsx:L63-L81, L146-L177`, `src/components/editor/CustomFieldsEditor.tsx:L85, L196-L204`
- **Root Cause:** `useEditorScrollJump.ts:L52-L54` forces `behavior: 'smooth'` without checking `prefers-reduced-motion: reduce`; `ChapterEditorCard.tsx:L287-L301` omits `data-field-error` and `data-error-key` on `weekTo` so `scrollFirstErrorIntoView()` cannot jump to invalid week ranges; `EditorStickyBar.tsx:L63-L81, L146-L177` uses `mousedown` instead of `pointerdown`, drops focus on `Escape`, and lacks `ArrowUp`/`ArrowDown` menu navigation; and `CustomFieldsEditor.tsx:L85, L196-L204` uses index keys `key={fIdx}` (breaking `DateFieldInput` focus on reorder) and omits `touchTargetCompact` on its delete button.
- **Recommended Direction:** Gate smooth scrolling on `!prefersReducedMotion`, add `data-field-error`/`data-error-key` to `weekTo`, upgrade `EditorStickyBar`'s `+ Add` menu to `pointerdown` + `ArrowUp`/`ArrowDown` + trigger focus restoration on `Escape`, and switch `CustomFieldsEditor` to stable row keys with `touchTargetCompact` on `DangerButton`.

### [T4B-15] `AssessmentRunnerModal` Lacks `beforeunload` / Router Guard Protection During Active Timed Exams
- **Status:** `CONFIRMED` *(coordinates with `SEAM-C1` & `T4B-02`)*
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Cross-Cutting`
- **Verified Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L89-L95, L193-L207`
- **Root Cause:** `AssessmentRunnerModal` prompts `confirmLeaveOpen` when closing via `X`, backdrop, or `Escape` during `phase === 'active' || phase === 'review'` (`L89-L95`), but registers neither a `window` `beforeunload` listener nor a router navigation blocker. Browser Back (mobile edge-swipe), page reload, `Navbar` links, or `Ctrl+K` `SearchModal` navigation immediately destroy an in-progress exam attempt without warning.
- **Recommended Direction:** Register `window` `beforeunload` and the unified `SEAM-C1`/`T4B-02` navigation blocker whenever `isOpen && (phase === 'active' || phase === 'review')`, routing blocked navigations through `confirmLeaveOpen` so students confirm before abandoning an active attempt.

### [T4B-16] Arabic/RTL Authoring & Assessment Gaps: ASCII-Only Slug Stripping, Missing `dir="ltr"` on Technical Inputs, and Physical Directional CSS
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/components/editor/CourseMetadataSection.tsx:L39-L52, L187-L206`, `src/components/editor/DateFieldInput.tsx:L46-L113`, `src/components/editor/MaterialRow.tsx:L125-L135, L153`, `src/components/editor/CustomFieldsEditor.tsx:L156, L188`, `src/components/assessment/QuestionEditorPane.tsx:L248`, `src/components/assessment/AssessmentActivePhase.tsx:L322, L346-L378`, `src/components/assessment/AssessmentPreviewPane.tsx:L523, L535`, `src/components/assessment/QuestionListSidebar.tsx:L148`, `src/components/editor/EditorCardHeader.tsx:L106`, `src/components/editor/ChapterEditorCard.tsx:L261`
- **Root Cause:** `CourseMetadataSection.tsx:L194` strips all non-ASCII characters (`replace(/[^a-z0-9-]/g, '-')`), breaking Arabic course slugs; technical LTR inputs (course code, slug, material URL, custom link value, `DD/MM/YYYY` `DateFieldInput`, question image URL) omit `dir="ltr"` isolation; and physical utility classes (`border-l-4`, `border-l`, `ml-auto`) plus unflipped `ArrowLeft`/`ArrowRight` icons break layout and reading direction under RTL.
- **Recommended Direction:** Route layout/CSS logical-property conversion (`border-s-4`, `ms-auto`, `rtl:rotate-180` on directional arrows, `dir="ltr"` on URL/code/slug/date inputs) to `UI_REBUILD_FEEDBACK.md` (Goal 11), and align `CourseMetadataSection`'s slug sanitizer with `T1-06`'s Unicode-safe v3 slug rules.

### [T4B-17] Editor & Assessment v3 Readiness: Mutable `resource.title` Score Keys, Premade Overlay/Fork Seam & Derived-ID UI Coupling
- **Status:** `CONFIRMED` *(authoring/runner consumer counterpart to Cluster A `T1-04`, `T1-05`, `T1-08`)*
- **Severity:** `S2`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `L — Cross-Cutting`
- **Verified Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L106-L112`, `src/components/MaterialList.tsx:L94`, `src/hooks/useCourseEditorDraft.ts:L480-L506`, `src/pages/CourseEditorPage.tsx:L158-L160`, `src/components/editor/EditorCardHeader.tsx:L130-L137`, `src/components/editor/EditorPreviewPanel.tsx:L42-L46`
- **Root Cause:** `AssessmentRunnerModal.tsx:L106-L112` and `MaterialList.tsx:L94` key assessment scores by mutable `resource.title`, silently orphaning student scores whenever an author renames an exam in `MaterialsEditor`. Meanwhile, `useCourseEditorDraft.ts:L480-L490` mutates premade courses directly via `updateCourse` (shadowing upstream updates instead of gating structural edits behind `"Fork a Copy"`), and editor headers/preview UI (`CourseEditorPage.tsx:L158-L160`, `EditorCardHeader.tsx:L130-L137`, `EditorPreviewPanel.tsx:L42-L46`) expose and depend on save-time rekeyed slug IDs.
- **Recommended Direction:** In `SYNC_DRIVE_ARCHITECTURE_RFC.md` (Goal 5), key assessment scores by `(courseId, itemId, resourceId)` using opaque v3 `res_*` IDs across `AssessmentRunnerModal` and `MaterialList`, gate structural premade editing in `CourseEditorPage` behind an explicit `"Fork a Copy"` flow, and decouple editor headers/preview jump mapping from rekeyed IDs.

### [T4B-18] Stability-Over-Churn: Retain Editor/Builder File Boundaries, `useCourseEditorDraft` Pattern, `QuestionHeaderImage` Blob Lifecycle & `DateFieldInput`
- **Status:** `CONFIRMED` *(paired with §3.2 `useCourseEditorDraft` macro ROI verdict; note Cluster B `SEAM-B2` separately covers safe image MIME re-wrapping in `QuestionHeaderImage`)*
- **Severity:** `S3`
- **Disposition:** `LEAVE-ALONE`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/assessment/AssessmentBuilderModal.tsx:L1-L836`, `src/components/assessment/QuestionHeaderImage.tsx:L32-L73`, `src/components/editor/DateFieldInput.tsx:L12-L116`, `src/components/editor/ChapterEditorCard.tsx:L1-L485`, `src/hooks/useCourseEditorDraft.ts:L1-L675`, `src/components/assessment/AssessmentRunnerModal.tsx:L59, L81, L98-L99`
- **Root Cause:** Although several T4B modules exceed 450 LOC (`AssessmentBuilderModal`, `useCourseEditorDraft`, `AssessmentPreviewPane`, `ChapterEditorCard`, `useMaterialsEditorState`, `SupplementEditorCard`), domain logic is cleanly extracted (`assessmentBuilderUtils.ts`, `assessmentGrading.ts`, `courseValidation.ts`, `dateValidation.ts`), `QuestionHeaderImage` properly revokes Blob URLs on unmount/change, `DateFieldInput` handles DMY auto-advance/Backspace cleanly, and `AssessmentRunnerModal` prevents duplicate submissions via `scoreRecordedRef`.
- **Recommended Direction:** Explicitly `LEAVE-ALONE` per Charter §1.3 (*Stability Over Churn*): do not split these modules solely for line-count aesthetics or rewrite `useCourseEditorDraft`'s state pattern (see §3.2) ahead of `ui-rebuild`. Land only the targeted bug/perf fixes in `T4B-01`–`T4B-15` and `SEAM-C1`.

---

## 5. Rejected / Merged Log

| Original ID | Disposition | Cited Location | 1-Sentence Evidence-Backed Reason |
|---|---|---|---|
| *(None — `0` rejected, `0` merged across T4A & T4B)* | — | — | All 36 raw findings across T4A (`18`) and T4B (`18`) were backed by verified live `file:line` evidence; `4` were downgraded from `S1` to `S2` (`T4A-05`, `T4A-06`, `T4B-08`, `T4B-09`), `1` factual nuance on `Escape` propagation was corrected (`T4A-11`), and `1` new cross-track seam bug (`SEAM-C1`) was added. |
