# Phase 2A — Cluster D Adversarial Verification: UX, A11y, Rebuild & Code Hygiene (T5 + T6)

> **Verifier:** `@verify-cluster-d` (Independent Adversarial Verifier) · **Phase:** 2A-2  
> **Branch:** `audit-hardening` (`main` @ `0cee11b`, `v2.12.0.a`) + `origin/ui-rebuild` (`0a2a11d`, `docs/UI-UX rebuild/UI-Component-Checklist.md`)  
> **Source Reports Verified:** `docs/audit/phase1/t5-ux-a11y-rebuild.md` (`19` raw) · `docs/audit/phase1/t6-hygiene-tests.md` (`14` raw)  
> **Locked Owner Decision Applied:** `"Term"` nomenclature wins over both seasonal (`Fall / Spring / Summer / Winter`) and `"Semester"` naming across the v3 schema (`SYNC_DRIVE_ARCHITECTURE_RFC.md`, `T1-11`) and `ui-rebuild` Checklist §3.3 (`UI_REBUILD_FEEDBACK.md`, `T5-18`).

---

## 1. Executive Summary

Every cited `file:line` across all **33** raw findings in Tracks T5 (`19`) and T6 (`14`) was independently opened and verified against runtime source, tests, `index.html`, `package.json`, `tsconfig.json`, `eslint.config.js`, authoritative docs (`docs/*.md`), and `origin/ui-rebuild`'s `UI-Component-Checklist.md`. Adversarial verification confirmed zero fabricated citations, recalibrated **3** findings (`T5-18` `RFC-SYNC` → `ROUTE-UI-REBUILD` under the locked `"Term"` decision; `T6-07` `S2` → `S3` to prevent 23-file test-mock churn; `T6-09` `S2 FIX-NOW` → `S3 ROUTE-UI-REBUILD` per Charter Rule 5 *No Legacy UI Polish*), merged **1** cross-track duplicate (`T6-08` → `T5-13` for `ModalSideDrawer` physical RTL positioning/transforms), corrected **4** factual/preservation nuances inside confirmed cards (`T6-02` `.csv`/`.tsv` vs `.md` attribution; `T6-11` preserving `assets/Trillis-Dark-Tile-onlight.svg` for `ui-rebuild`'s Light-mode `--paper` Navbar and noting `ViewerShell`'s `flushViewport = false` branch is live for external embeds/loading/error; `T6-12` exact `39 + 1 + 5 = 45` export count; `T6-10` scoping `react-hooks/set-state-in-effect` out to avoid legacy hook churn), and uncovered **3 new cross-track / sanity-sweep seam bugs (`SEAM-D1`..`SEAM-D3`)**.

- **Kept Cards Total: 35** (`32` verified T5+T6 + `3` new `SEAM-D*`)
- **Severity Breakdown:** **0 `S0 Critical`** · **10 `S1 High`** (`T5-01`, `T5-02`, `T5-03`, `T5-09`, `T5-13`, `T5-14`, `T5-15`, `T5-17`, `T6-01`, `T6-02`) · **18 `S2 Medium`** · **7 `S3 Low`**
- **Disposition Breakdown:** **19 `FIX-NOW`** · **1 `RFC-SYNC`** (`T5-15`) · **14 `ROUTE-UI-REBUILD`** · **1 `LEAVE-ALONE`** (`T6-12`)
- **Required Sanity-Sweep Verdict (`src/components/ui/*` [18/18 files] & `src/hooks/*` [13/13 files]):** **PASS WITH 3 HIGH-ROI CATCHES (`SEAM-D1`..`SEAM-D3`).** All 31 files maintain strict TypeScript hygiene (`0` `any`, `0` `!.`, `0` `eslint-disable`), clean ref/timer/observer cleanup (`useBodyScrollLock`, `useCopyToClipboard`, `useMeasuredHeight`, `useTouchPinchZoom`), and clean UI primitive modularity (`Button`, `buttonStyles`, `CompactDialog`, `DangerButton`, `DialogHeader`, `EmptyState`, `FilePickerButton`, `formFieldStyles`, `PinnedPanelLayout`, `SegmentedFilterTray`, `ZoomControls`). However, `T6` (`Hydrogen High`) missed three genuine cross-app seams sitting directly in `ui/*` and `hooks/*`: (1) 5 duplicated `prefersReducedMotion()` checks across `ModalSideDrawer`, `useScrollSpy`, `useCourseEditorDraft`, `useViewerKeyboardScroll`, and `AudioVisualizer` alongside 11 unguarded `behavior: 'smooth'` scroll calls (`SEAM-D1`), (2) `FormField` omitting `id`/`aria-describedby` linkage for all form validation errors across the Course Editor and Assessment Builder (`SEAM-D2`), and (3) Goal 11 Arabic/RTL traps in `CodeBlock` (missing `dir="ltr"`) and `useEditorScrollJump` (hardcoded English `aria-label` selectors) (`SEAM-D3`).

---

## 2. Track Reconciliation Table

| Track | Raw | Confirmed | Downgraded (Kept) | Merged | Rejected | Verified Total (Conf. + Down.) | Rejected/Merged Total (Merg. + Rej.) | New Seam Bugs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **T5** (`t5-ux-a11y-rebuild.md`) | 19 | 18 | 1 | 0 | 0 | **19** | **0** | — |
| **T6** (`t6-hygiene-tests.md`) | 14 | 11 | 2 | 1 | 0 | **13** | **1** | — |
| **Cross-Track & Sweep Seams (`T5 <-> T6`)** | — | — | — | — | — | — | — | **3** (`SEAM-D1`..`SEAM-D3`) |
| **Cluster D Total** | **33** | **29** | **3** | **1** | **0** | **32** | **1** | **3** (**35** kept cards) |

*(Invariant check: T5 `19 + 0 = 19`; T6 `13 + 1 = 14`; Combined `32 + 1 = 33`; Kept cards `32 + 3 = 35`.)*

---

## 3. Verified & Seam Findings (Compressed Cards)

### New Cross-Track & Sanity-Sweep Seam Bugs (`T5 <-> T6`)

### [SEAM-D1] 5 Duplicated `prefersReducedMotion()` Helpers & 11 Unguarded `behavior: 'smooth'` Calls Across Hooks and Viewers
- **Status:** `NEW SEAM` *(sanity sweep of `src/components/ui/*` + `src/hooks/*`)*
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/components/ui/ModalSideDrawer.tsx:L23-L29`, `src/hooks/useScrollSpy.ts:L8-L14`, `src/hooks/useCourseEditorDraft.ts:L36-L40`, `src/components/viewer/shared/useViewerKeyboardScroll.ts:L16-L21`, `src/components/viewer/player/AudioVisualizer.tsx:L75-L78`, `src/hooks/useEditorScrollJump.ts:L53`, `src/components/viewer/document/EpubViewerView.tsx:L174,L263`, `src/components/viewer/document/DocxViewerView.tsx:L322,L344,L455`, `src/components/viewer/markdown/MarkdownViewerView.tsx:L195,L202,L279`, `src/components/viewer/markdown/NotebookViewerView.tsx:L405,L410,L501`
- **Root Cause:** Five modules independently re-implement `window.matchMedia('(prefers-reduced-motion: reduce)').matches` (exceeding `docs/CODE_QUALITY.md:L37`'s >=2–3 extraction threshold), while 11 `scrollIntoView`/`scrollTo` calls in `useEditorScrollJump` and 4 native viewers hardcode `behavior: 'smooth'` without checking reduced-motion preferences. This directly violates `docs/DESIGN.md:L196` for vestibular-sensitive users navigating editor cards, outlines, or document search hits.
- **Recommended Direction:** Extract a single `prefersReducedMotion(): boolean` and `getScrollBehavior(): ScrollBehavior` utility in `src/lib/domEvents.ts`, replace all 5 inline copies, and wire `behavior: getScrollBehavior()` into `useEditorScrollJump` (aligning with `T4B-14`) and all 10 viewer smooth-scroll calls.

### [SEAM-D2] `FormField` Emits `role="alert"` Errors & Hints Without `id` / `aria-describedby` Association Across All Forms
- **Status:** `NEW SEAM` *(sanity sweep of `src/components/ui/*`)*
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/components/ui/FormField.tsx:L41-L48`, `src/components/editor/CourseMetadataSection.tsx:L181-L207`, `src/components/DrawerNotesCard.tsx:L108`
- **Root Cause:** Repo-wide inspection shows only one `aria-describedby` attribute in the entire codebase (`DrawerNotesCard.tsx:L108`), while `FormField.tsx:L41-L48` renders hint and `role="alert"` error `<p>` elements with no generated `id` and no association mechanism for child inputs. When keyboard or screen-reader users tab to or error-jump onto an `aria-invalid="true"` control in the Course Editor or Assessment Builder, assistive technology announces an invalid field without reading the error message or fix hint.
- **Recommended Direction:** Route a `useId()`-backed `FormField` contract into `UI_REBUILD_FEEDBACK.md` so every rebuilt form field generates stable `hintId`/`errorId` values and wires `aria-describedby` (via render prop, context, or cloned input props) alongside `aria-invalid`.

### [SEAM-D3] `CodeBlock` Lacks `dir="ltr"` Isolation & `useEditorScrollJump` Queries Inputs by Hardcoded English `aria-label`
- **Status:** `NEW SEAM` *(sanity sweep of `src/components/ui/*` + `src/hooks/*`)*
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/ui/CodeBlock.tsx:L29-L31`, `src/hooks/useEditorScrollJump.ts:L10-L26`
- **Root Cause:** `CodeBlock.tsx:L29-L31` renders `<pre><code>` without `dir="ltr"`, causing JSON schemas, code snippets, and LLM prompts on `DataFormatsPage`/`QuickStartPage` to invert punctuation and bracket alignment under Arabic RTL (`dir="rtl"`). Separately, `useEditorScrollJump.ts:L16,L20,L24` locates newly added/jumped chapter, lesson, and supplement title inputs via hardcoded English `aria-label` CSS selectors (`input[aria-label="Sub-Lesson Title"]`, etc.), which break as soon as labels are localized into Arabic via `src/i18n/` and fall back to focusing unrelated first inputs.
- **Recommended Direction:** Add `dir="ltr"` to `CodeBlock`'s `<pre>` (pairing with `T5-14`), and tag chapter/lesson/supplement title inputs with a locale-invariant `data-editor-title-input` attribute queried by `useEditorScrollJump` before falling back to `input, textarea`.

---

### Track T5 Findings (End-User UX, IA, A11y, RTL, Onboarding & `ui-rebuild`)

### [T5-01] `useDialogFocus` Drops Focus on SVG Nodes, Leaks `Shift+Tab` Backwards, and Traps on `inert`/`hidden` Descendants
- **Status:** `CONFIRMED` *(cross-references `T4A-01`; adds backwards `Shift+Tab` container escape)*
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/hooks/useDialogFocus.ts:L13-L20, L36, L46-L47, L89-L97`, `src/components/CourseTreeCanvas.tsx:L268-L281`, `src/components/ModalShell.tsx:L40`, `src/components/DrawerShell.tsx:L32`
- **Root Cause:** `useDialogFocus.ts:L46-L47` saves `previousFocusRef` only when `document.activeElement instanceof HTMLElement`, silently discarding `<g role="button" tabIndex={0}>` (`SVGGElement`) tree nodes so closing `CourseItemDrawer` drops focus to `document.body`. Meanwhile, `ModalShell`/`DrawerShell` focus `containerRef` initially, where `Shift+Tab` (`L89-L93`) sees `active === first` (`false`) and `!container.contains(active)` (`false`) and escapes backwards behind the dialog, while `getFocusableElements` (`L13-L20`) fails to filter `[inert]`, `[hidden]`, or `[aria-hidden="true"]` ancestors and CSS-hidden elements.
- **Recommended Direction:** Store `Element` (accepting both `HTMLElement` and focusable `SVGElement`), wrap backwards when `active === containerRef.current || active === first`, and exclude descendants matching `el.closest('[inert], [hidden], [aria-hidden="true"]')` or `getComputedStyle` hidden visibility.

### [T5-02] `QuickStatusPill` Is Unreachable by Keyboard (`M`/`Shift+F10`), Lacks Menu Arrow Nav, and Clips Horizontally
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/QuickStatusPill.tsx:L59-L115`, `src/components/StatusSegmentedControl.tsx:L40-L102`, `docs/DESIGN.md:L201`
- **Root Cause:** `QuickStatusPill` never moves focus into `pillRef` on open while `handleFocusIn` (`L65-L69`) closes the pill whenever focus lands outside `pillRef`, so pressing `Tab` from the `<g>` SVG node immediately dismisses the menu before a keyboard user can reach any option. Furthermore, `StatusSegmentedControl` renders `role="menu"`/`role="menuitem"` without arrow-key/Home/End roving focus or `menuitemradio`/`aria-checked`, and `clampedCenterX` (`L85-L98`) clamps the pill's center to `[12, innerWidth - 12]` with `translateX(-50%)`, clipping ~100px+ off-screen near viewport edges.
- **Recommended Direction:** Focus the active/first menu item on keyboard open and restore focus to the triggering SVG node on close, implement WAI-ARIA `menuitemradio` + `aria-checked` + RTL-aware `ArrowLeft`/`ArrowRight`/`Home`/`End` navigation, and clamp the pill using its measured `pillRef` half-width (e.g., `halfWidth + 12`).

### [T5-03] `ModalSideDrawer` Lacks `role="dialog"`, Focus Trapping, `dialogStack` Registration, and Generic `closeLabel`
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/components/ui/ModalSideDrawer.tsx:L37, L54-L55, L112-L181`, `UI-Component-Checklist.md:L616-L622`
- **Root Cause:** `ModalSideDrawer` powers dimming-scrim overlays across `ViewerSidePane` (PDF/DOCX outlines, EPUB TOC, PPTX notes) and mobile assessment navigators, yet renders `<aside role="region">` (`L129`) with no focus trap, no `dialogStack` LIFO registration (forcing parents to wire `Escape` manually), an `instanceof HTMLElement`-only focus restore (`L54-L55`), and a hardcoded `'Close questions drawer'` default `closeLabel` (`L37`). Pressing `Tab` moves focus directly behind the scrim into underlying modal controls.
- **Recommended Direction:** Specify `role="dialog" aria-modal="true"`, shared `useDialogFocus`/`dialogStack` integration, and a neutral `'Close panel'` default `closeLabel` in `UI_REBUILD_FEEDBACK.md` for `UI-Component-Checklist.md` Surface #15 (15a–15f).

### [T5-04] `SearchModal` Lacks ARIA Combobox/Listbox Semantics, Silently Truncates at 18 Results, and Omits Materials
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/SearchModal.tsx:L178, L226-L300`, `UI-Component-Checklist.md:L635`
- **Root Cause:** `SearchModal.tsx:L226-L234` renders a plain `<input type="text">` without `role="combobox"`, `aria-expanded`, `aria-controls`, or `aria-activedescendant`, and `L256-L299` renders `<ul>`/`<button>` items without `role="listbox"`/`role="option"`/`aria-selected`, giving screen readers zero feedback during `ArrowUp`/`ArrowDown` navigation. Additionally, `L178` hard-slices results at `.slice(0, 18)` with no truncation indicator and never indexes `resources` (materials), diverging from `UI-Component-Checklist.md:L635`.
- **Recommended Direction:** Route full WAI-ARIA Combobox/Listbox markup (`aria-activedescendant`, `role="listbox"`/`role="option"`), grouped result headers including `materials`, and a `"Showing 18 of N"` truncation notice into `UI_REBUILD_FEEDBACK.md` for Surface #22.

### [T5-05] All 8 `role="tablist"` Controls Omit `role="tabpanel"`, `aria-controls`, and Roving Arrow-Key Navigation
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/pages/CatalogPage.tsx:L67`, `src/components/CourseHeader.tsx:L222`, `src/pages/CourseEditorPage.tsx:L170`, `src/components/CourseItemDrawer.tsx:L613`, `src/components/assessment/AssessmentBuilderModal.tsx:L530`, `src/components/ProgressBackupDialog.tsx:L127`, `src/components/viewer/shared/PreviewSourceTabs.tsx:L26`, `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L685`, `UI-Component-Checklist.md:L545-L548`
- **Root Cause:** Repo-wide verification confirms all 8 tab bars apply `role="tablist"` and `role="tab"`/`aria-selected`, yet there are **0** `role="tabpanel"` containers and **0** tab-level `aria-controls` associations across `src/`. None implement WAI-ARIA roving `tabIndex` or RTL-aware `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard switching.
- **Recommended Direction:** Specify a single accessible `Tabs` primitive (with `aria-controls`, `role="tabpanel"`, `aria-labelledby`, roving `tabIndex`, and RTL-aware arrow keys) backing `ui-rebuild`'s `Underline Tab Bar` and `Contained Tab Strip` (`UI-Component-Checklist.md:L545-L548`).

### [T5-06] `ViewerPageNav` `Escape` Handler Is Preempted by Capture-Phase `useDialogFocus`, Closing the Viewer
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/viewer/shared/ViewerPageNav.tsx:L89-L96`, `src/hooks/useDialogFocus.ts:L71-L76, L101`, `src/components/viewer/shared/ViewerSearchBar.tsx:L46-L52`, `docs/DESIGN.md:L149`
- **Root Cause:** `useDialogFocus.ts:L101` binds its `keydown` listener on `window` in the **capture** phase (`true`), whereas `ViewerPageNav.tsx:L89-L96` handles `Escape` inside React's bubble-phase `onKeyDown` with `e.stopPropagation()`. Pressing `Escape` while editing a page/slide/chapter number triggers `ViewerShell`'s `onEscape` first—exiting fullscreen or closing `MaterialViewerModal` instead of cancelling the inline page input (violating `docs/DESIGN.md:L149`).
- **Recommended Direction:** Pass optional `registerEscapeHandler` into `ViewerPageNav` (matching `ViewerSearchBar.tsx:L46-L52`) so an active page-edit session consumes `Escape`, reverts `draft`, exits edit mode, and restores focus to `triggerRef`.

### [T5-07] Timed `AssessmentRunnerModal` Countdown Lacks `role="timer"` and Milestone Screen-Reader Warnings Before Auto-Submit
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L130-L139, L217-L229`
- **Root Cause:** `AssessmentRunnerModal.tsx:L130-L139` auto-submits and grades the assessment as soon as `secondsLeft === 0`, while the countdown badge (`L217-L229`) is a plain `<div aria-label="Time remaining">` lacking `role="timer"` and any `aria-live` milestone announcements. Screen-reader students taking timed exams receive zero audible warning before abrupt submission.
- **Recommended Direction:** Route `role="timer"` plus a dedicated `sr-only` milestone announcer (`aria-live="polite"` at 5 min, `aria-live="assertive"` at 1 min and 10 s, without per-second spam) into `UI_REBUILD_FEEDBACK.md` for Surface #25 (`Assessment Runner Modal`).

### [T5-08] `Import Course` Is Buried Inside `/editor/new` With Zero Entry Point on `CatalogPage`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/pages/CourseEditorPage.tsx:L134-L139`, `src/pages/CatalogPage.tsx:L97-L195`, `UI-Component-Checklist.md:L596`
- **Root Cause:** Students arriving on `CatalogPage` (`/`) with a shared `.course.zip` or `.course.json` see no `Import Course` control in the hero, course grid, footer, or empty-catalog state (`CatalogPage.tsx:L114-L132`, which shows only `Create First Course` and `Restore Sample Courses`). `Import Course` only appears after clicking `+ New Course` into `/editor/new` (`CourseEditorPage.tsx:L134-L139`).
- **Recommended Direction:** Reinforce `UI-Component-Checklist.md:L596` (Catalog bottom dashed backup/import/create dropzone) in `UI_REBUILD_FEEDBACK.md` and require an explicit `Import Course` CTA in both the populated and empty-catalog states.

### [T5-09] `ErrorBoundary` Crash Screen Traps Users in a Corrupt-State Crash Loop Without Emergency Export or Safe Reset
- **Status:** `CONFIRMED` *(absorbs missing `focus-visible:ring-2` on `ErrorBoundary.tsx:L43-L57` from `T6-09`)*
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/ErrorBoundary.tsx:L31-L61`, `UI-Component-Checklist.md:L604`
- **Root Cause:** When corrupt `localStorage` data or a malformed course triggers an unhandled render error on `/`, `ErrorBoundary.tsx:L42-L58` provides only `Reload App` and `Return to Catalog` (both lacking `focus-visible:ring-2` indicators), each immediately re-triggering the same crash loop. Students have no way to rescue local progress/courses JSON or clear corrupt storage, violating `UI-Component-Checklist.md:L604`.
- **Recommended Direction:** Add a dependency-free `"Export Raw Backup (JSON)"` action (safely reading Trillis `localStorage` keys into a downloadable JSON snapshot) and a two-step `"Reset Local Storage"` safe-mode recovery control styled via `buttonClass` with visible focus rings, establishing the contract for `ui-rebuild` Surface #9.

### [T5-10] `useDrawerNavigation` Intercepts Modifier+Key Browser Shortcuts (`Ctrl/Cmd+S/D/L`, `Alt+Arrows`) and Hardcodes LTR Arrows
- **Status:** `CONFIRMED` *(cross-references `T4A-08`; adds RTL arrow-reversal contract)*
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/hooks/useDrawerNavigation.ts:L43-L69`
- **Root Cause:** `useDrawerNavigation.ts:L43-L69` checks `isTypingTarget` and dialog count but never guards `e.metaKey || e.ctrlKey || e.altKey`, so standard browser shortcuts (`Ctrl/Cmd+D`, `Ctrl/Cmd+S`, `Ctrl/Cmd+L`, `Alt+ArrowLeft/Right`, `Cmd+ArrowLeft/Right`) silently mutate lesson status or switch drawer items. Additionally, `ArrowLeft` is hardcoded to `prevItem` and `ArrowRight` to `nextItem` regardless of `document.documentElement.dir === 'rtl'`.
- **Recommended Direction:** Bail immediately on `if (e.metaKey || e.ctrlKey || e.altKey) return;` and map `ArrowLeft`/`ArrowRight` against `document.documentElement.dir === 'rtl'` so prev/next matches visual flow in both LTR and Arabic RTL.

### [T5-11] `CourseCard` Bookmark Toggle Lacks `aria-pressed` and Conflates Premade vs. User Course Edit/Delete Controls
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/components/CourseCard.tsx:L43-L70`, `src/pages/CoursePage.tsx:L318-L321`
- **Root Cause:** `CourseCard.tsx:L61-L69` renders the Bookmark button without `aria-pressed={bookmarked}`, hiding toggle state from screen readers. Simultaneously, `CourseCard.tsx:L44-L60` exposes identical direct `Edit` and `Delete` controls on bundled premade courses and user courses while `CoursePage.tsx:L318-L321` writes study notes directly onto the monolithic course object, conflicting with `CHARTER.md` §1.7's Personal Overlay + explicit Fork-a-Copy model (`T1-05`).
- **Recommended Direction:** Route `aria-pressed={bookmarked}` on the Bookmark button and distinct Premade (`Overlay Notes/Materials` + explicit `Fork a Copy` + `Hide`) vs. Custom/Forked (`Edit` / `Delete`) card/header affordances into `UI_REBUILD_FEEDBACK.md` aligned with v3 `T1-05`.

### [T5-12] Cold-Start Onboarding ("New to Trillis?") Absent From `CatalogPage` Hero, `Quick Start` Buried, and No `About Us` / `FAQ`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/pages/CatalogPage.tsx:L52-L62, L163-L195`, `src/pages/QuickStartPage.tsx:L83-L109`, `src/App.tsx:L164-L172`, `UI-Component-Checklist.md:L594-L605`
- **Root Cause:** First-time visitors landing on `CatalogPage.tsx:L52-L62` see no calm, non-forcing `"New to Trillis?"` entry point in the hero—`Quick Start` (`QuickStartPage.tsx:L83-L109`) is only linked at the bottom of the footer (`CatalogPage.tsx:L185-L191`). Neither `src/App.tsx:L164-L172` nor `UI-Component-Checklist.md:L594-L605` defines routes or surfaces for **About Us** (`/about`) or **FAQ** (`/faq`) required by Goal 12.
- **Recommended Direction:** Fold `t5-ux-a11y-rebuild.md` Appendix A (Goal 12 IA & content outline: non-forcing hero `"New to Trillis?"` link, contextual canvas toolbar hint, and `ContentPageLayout`-based `Quick Start`, `About Us`, and `FAQ` pages with zero forced tutorial modals) directly into `UI_REBUILD_FEEDBACK.md`.

### [T5-13] Zero RTL / Logical CSS Readiness Across App Shell, Drawers (`DrawerShell`, `ModalSideDrawer`), Icons & `ui-rebuild` Motion
- **Status:** `CONFIRMED` *(absorbs `T6-08` `ModalSideDrawer` physical `side`/transform/header findings)*
- **Severity:** `S1`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `L — Cross-Cutting`
- **Verified Location:** `index.html:L2, L25-L39`, `src/components/DrawerShell.tsx:L51`, `src/components/ui/ModalSideDrawer.tsx:L6-L19, L102-L109, L132-L135, L141-L143, L163-L173`, `src/components/ui/DisclosureButton.tsx:L19-L22`, `src/components/content/ContentPageLayout.tsx:L141-L144`, `UI-Component-Checklist.md:L410`
- **Root Cause:** `index.html:L2` hardcodes `<html lang="en">` with no `dir` or pre-paint locale sync script; `src/components/` and `src/pages/` contain **139** physical directional Tailwind class occurrences (`border-l/r`, `pl/pr`, `ml/mr`, `left-0/right-0`, `text-left/right`, `translate-x-*`) and **0** `rtl:` utilities. `DrawerShell.tsx:L51` hardcodes `right-0 border-l`, `ModalSideDrawer.tsx` hardcodes physical `side: 'left' | 'right'`, `left-0`/`right-0`, `(-)translate-x-full`, `flex-row`/`flex-row-reverse`, and unflipped chevrons, `ContentPageLayout.tsx:L141-L144` / `DisclosureButton.tsx:L19-L22` lack `rtl:rotate-180`, and `UI-Component-Checklist.md:L410` hardcodes LTR `translateX(100%)` drawer motion.
- **Recommended Direction:** Ship the lightweight `src/i18n/` scaffold + `index.html` pre-paint `dir`/`lang` sync in Phase 3 (`CHARTER.md` §2 Goal 11), and enforce logical Tailwind properties (`ms-*`/`me-*`/`ps-*`/`pe-*`/`start-*`/`end-*`/`border-s`/`text-start`), logical `start`/`end` `ModalSideDrawer` props, `rtl:rotate-180` directional icons, and RTL-aware drawer transforms across all 56 `ui-rebuild` surfaces via `UI_REBUILD_FEEDBACK.md`.

### [T5-14] `RichMathText` and `DateFieldInput` Lack `dir="ltr"` / Bidi Isolation, Breaking KaTeX and `DD/MM/YYYY` Under RTL
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/RichMathText.tsx:L22-L38`, `src/components/editor/DateFieldInput.tsx:L45-L55`
- **Root Cause:** `RichMathText.tsx:L22-L38` renders `.math-display` and `.math-inline` `<span>` wrappers without `dir="ltr"` or `unicode-bidi: isolate`, so KaTeX equations inside Arabic RTL study notes or UI inherit `dir="rtl"` and corrupt layout/punctuation. Simultaneously, `DateFieldInput.tsx:L45-L55` arranges `DD / MM / YYYY` inside a flex container without `dir="ltr"`, visually reversing the fields into `YYYY / MM / DD` under RTL while auto-advance still steps `day -> month -> year`.
- **Recommended Direction:** Add `dir="ltr"` (plus `[unicode-bidi:isolate]` on inline math) to `RichMathText`'s math wrappers and `dir="ltr"` to `DateFieldInput`'s flex wrapper, and pair with `SEAM-D3` (`CodeBlock`) plus `dir="ltr"` URL/code rules in `UI_REBUILD_FEEDBACK.md`.

### [T5-15] `layoutCourseTree` Supports `{ rtl: true }` But Runtime Callers Never Wire It, and `CourseMetadataSection` Locks ASCII Slugs
- **Status:** `CONFIRMED` *(pairs with `T1-06` for v3 opaque IDs + per-course `dir`/`locale`)*
- **Severity:** `S1`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/lib/layoutTree.ts:L251`, `src/lib/__tests__/layoutTree.test.ts:L385`, `src/pages/CoursePage.tsx:L115`, `src/hooks/useCourseEditorDraft.ts:L175`, `src/components/editor/CourseMetadataSection.tsx:L181-L207`
- **Root Cause:** `layoutCourseTree(course, { rtl: true })` is already implemented and tested (`layoutTree.ts:L251`, `layoutTree.test.ts:L385`), yet both runtime callers (`CoursePage.tsx:L115` and `useCourseEditorDraft.ts:L175`) invoke `layoutCourseTree(course)` without passing `rtl` from per-course content direction or UI locale. Meanwhile, `CourseMetadataSection.tsx:L194` strips all non-ASCII characters via `.replace(/[^a-z0-9-]/g, '-')`, blocking Arabic course authors from generating valid course URLs without inventing Latin slugs.
- **Recommended Direction:** Add optional per-course `dir: 'ltr' | 'rtl' | 'auto'` and `locale` fields alongside opaque v3 `courseId` keys (`T1-06`), wire resolved course direction into `layoutCourseTree(course, { rtl })` independently of UI language, and remove the ASCII-only slug filter in `CourseMetadataSection` / `ui-rebuild` metadata forms.

### [T5-16] `UI-Component-Checklist.md` Lacks Arabic Font Pairing and a Language Switcher (`EN`/`AR`) Control
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `UI-Component-Checklist.md:L359-L374, L608`
- **Root Cause:** `UI-Component-Checklist.md:L359-L374` specifies `DM Sans`, `Fredoka`, `JetBrains Mono`, and `KaTeX`, none of which contain Arabic glyphs—leaving Arabic UI and course content to fall back to unharmonized system fonts with mismatched line heights. Furthermore, Surface #10 (`Top Navigation Bar`, `L608`) and all remaining 55 surfaces omit a Language Switcher (`EN`/`AR`).
- **Recommended Direction:** Add a paired Arabic typeface (e.g., `IBM Plex Sans Arabic` / `Cairo` with tuned Arabic line-height tokens) and a compact `EN`/`AR` Language Switcher in Surface #10 (or utility menu/footer) to `UI_REBUILD_FEEDBACK.md`.

### [T5-17] `UI-Component-Checklist.md` Omits All Goal 5 Google Sync, Drive Quota, Conflict Resolution & Premade Overlay/Fork Surfaces
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `L — Cross-Cutting`
- **Verified Location:** `UI-Component-Checklist.md:L590-L682`
- **Root Cause:** None of the 56 surfaces in `UI-Component-Checklist.md:L590-L682` cover Goal 5 (`CHARTER.md` §1.6–1.7, §2): Google Sign-in/Account control, Sync Status indicator/popover (`Local only` / `Syncing` / `Synced` / `Offline` / `Error`), Conflict Resolution dialog (`Keep Mine` / `Keep Cloud` / `Keep Both Fork`), Google Drive quota & `drive.file` personal-file badges, or Premade Course `Overlay` vs. explicit `Fork a Copy` + upstream-update notices.
- **Recommended Direction:** Append a dedicated Goal 5 surface specification group to `UI_REBUILD_FEEDBACK.md` aligned with `SYNC_DRIVE_ARCHITECTURE_RFC.md` (`T1-05`, `T1-09`, `T2-11`) so sync and overlay controls adopt the concentric squircle token system natively.

### [T5-18] Term Selector Nomenclature & Optional-Clear UX Mismatch Between `UI-Component-Checklist.md` §3.3 and `CourseMetadataSection`
- **Status:** `DOWNGRADED` (`S2 RFC-SYNC -> S2 ROUTE-UI-REBUILD`: locked Owner Decision selects `"Term"` over both seasonal `Fall/Spring/Summer/Winter` and `"Semester"`, overriding T5's seasonal-enum proposal; v3 schema enum is owned by `T1-11`)
- **Severity:** `S2`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `UI-Component-Checklist.md:L509`, `src/components/editor/CourseMetadataSection.tsx:L118-L161`
- **Root Cause:** `UI-Component-Checklist.md:L509` still frames the Single-Choice Selector around seasonal `"Semester: Fall / Spring / Summer / Winter"`, whereas `CourseMetadataSection.tsx:L118-L161` renders `"Semester"` (`1st` / `2nd`) radios with a separate `"Clear"` button workaround. Per the locked post-1B-2 Owner Decision (`DASHBOARD.md`), `"Term"` nomenclature wins over both seasonal names and `"Semester"`.
- **Recommended Direction:** Route to `UI_REBUILD_FEEDBACK.md`: update `UI-Component-Checklist.md` §3.3 (`L509`) from `"Semester: Fall / Spring / Summer / Winter"` to a clearable `"Term"` selector (`Term 1` / `Term 2` / optional clear without a separate Clear-radio button) matching the v3 `term` schema owned by `T1-11`.

### [T5-19] Design-Contract Conflicts Between Legacy `AGENTS.md`/`docs/DESIGN.md` and `origin/ui-rebuild` (`Navbar` Theme & Supplement Icon)
- **Status:** `CONFIRMED`
- **Severity:** `S3`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `docs/DESIGN.md:L26, L124`, `AGENTS.md` §2, `UI-Component-Checklist.md:L283, L322, L608`
- **Root Cause:** Legacy `AGENTS.md` §2 and `docs/DESIGN.md:L26` mandate an always-dark `Navbar` (`bg-slate-900 text-white`), directly contradicting `UI-Component-Checklist.md:L283,L608`'s theme-adaptive `--paper` Top Navigation Bar. Similarly, `docs/DESIGN.md:L124` bans `Sparkles` for Supplements (`Info` / `Layers` only), whereas `UI-Component-Checklist.md:L322` assigns `Sparkles` to Supplements and `Layers` to Chapters.
- **Recommended Direction:** Record both intentional `ui-rebuild` contract changes in `UI_REBUILD_FEEDBACK.md` so `AGENTS.md` and `docs/DESIGN.md` are updated atomically when `ui-rebuild` lands, preventing agent oscillation.

---

### Track T6 Findings (Code Hygiene, Docs Drift & Targeted Test Forensics)

### [T6-01] All 7 E2E Test Files Fail (26/67 Tests) and Are Disconnected From `package.json`, `AGENTS.md`, and CI
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `package.json:L6-L14`, `tests/e2e/vitest.config.ts:L1-L13`, `tests/e2e/helpers/appHarness.ts:L406-L412`, `docs/audit/phase1/00-baseline-metrics.md:L25,L42-L49`, `tests/e2e/*.e2e.tsx`
- **Root Cause:** `package.json:L6-L14` has no `"test:e2e"` script and `.github/workflows/deploy.yml` runs zero tests, allowing all 7 E2E suites (`26 failed / 41 passed` across `67` tests) to drift across the `Courser -> Trillis` rebrand (verified stale `"Courser"` / `courser.app` assertions in 5 E2E files + `appHarness.ts:L409`), the 3rd bundled course (`CS101`), and v2.7–v2.12 viewer/drawer/canvas behavior updates.
- **Recommended Direction:** Add `"test:e2e": "vitest run --config tests/e2e/vitest.config.ts"` to `package.json`, wire it into `AGENTS.md` and the Phase 3 CI workflow (`T3A-10`), and reconcile all 26 stale E2E assertions against shipped v2.12 behavior (and v3 schema changes).

### [T6-02] `viewerFixtures.integration.test.ts` Violates `CODE_QUALITY.md` §7 and Fails 5/16 Tests on Stale Paths & Corrupted MIME
- **Status:** `CONFIRMED` *(corrected cross-ref: `validateCourse.test.ts:L67` `3585 !== 3611` is `.csv`/`.tsv` per `T1-03`, not `.md`)*
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/components/viewer/__tests__/viewerFixtures.integration.test.ts:L32,L130,L151,L254,L257,L267,L435,L489,L713,L723,L769`, `docs/CODE_QUALITY.md:L62`
- **Root Cause:** Living inside `src/` violates `docs/CODE_QUALITY.md:L62` (*"Never make Vitest suites depend on binary fixtures outside `src/`/`public/`"*), and the file currently breaks `npm run test` on `main` via stale subfolder paths (`video/`, `audio/`, `code-text/`, `fallback-samples/`), corrupted `'03-image/svg+xml'` MIME strings (`L254,L257,L267`), missing `autograder-run.log` (`19` vs `20` at `L713`, owned by `T1-03`), and pre-`ViewerPageNav` text assertions (`L435,L489`).
- **Recommended Direction:** Move or gate `viewerFixtures.integration.test.ts` behind an explicit opt-in fixture script (`RUN_FIXTURE_TESTS=1` or `tests/fixtures/`) outside default `npm run test`, and fix its 4 stale subfolder paths, `'image/svg+xml'` MIME strings, and `ViewerPageNav` assertions.

### [T6-03] `MaterialViewerModal.test.tsx` PDF Lazy-Load Test Flakes on Default 1000ms `findByTestId` Timeout Under Full-Suite Load
- **Status:** `CONFIRMED` *(cross-references `T3B-12`)*
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/components/__tests__/MaterialViewerModal.test.tsx:L221,L232`, `docs/audit/phase1/00-baseline-metrics.md:L32-L33`
- **Root Cause:** `MaterialViewerModal.test.tsx:L221,L232` calls `await screen.findByTestId('pdf-page-1')` with Testing Library's default `1000ms` timeout while `viewerRegistry.ts` loads `PdfViewerView` via `React.lazy`. Under 81-file parallel Vitest CPU contention, initial chunk transformation exceeds 1000ms and causes deterministic full-suite failures even though isolated runs pass.
- **Recommended Direction:** Raise the `findByTestId('pdf-page-1', {}, { timeout: 5000 })` timeout on lazy-viewer mounts (and align with `T3B-12` dynamic `pdfjs-dist` chunking) to eliminate full-suite flakiness.

### [T6-04] `tsconfig.json` Excludes `tests/e2e/`, Hiding an Active `TS2322` Type Error in `appHarness.ts`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `tsconfig.json:L23`, `tests/e2e/helpers/appHarness.ts:L43,L191,L283`
- **Root Cause:** `tsconfig.json:L23` sets `"include": ["src", "vite.config.ts"]`, leaving `tests/` completely unchecked by `npm run typecheck`. Consequently, `tests/e2e/helpers/appHarness.ts:L43` (`openSpy: ReturnType<typeof vi.spyOn>`) vs. `L191` (`vi.spyOn(window, 'open')`) harbors an active `TS2322` contravariance error under `strict: true` and `vitest@3.1.4`, and future v3 schema changes can silently break E2E fixtures without compiler feedback.
- **Recommended Direction:** Include `tests` in `tsconfig.json` (or add a `tsconfig.e2e.json` invoked by `npm run typecheck`) and type `openSpy` accurately as `MockInstance<typeof window.open>` in `appHarness.ts:L43`.

### [T6-05] Core Hooks (`useCourseEditorDraft`, `useEditorNavigationGuards`, `useMaterialsEditorState`, `useCanvasViewport`), `ErrorBoundary`, `scrollLock`, `dialogStack` & 3 UI Primitives Lack Direct Unit Tests
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/hooks/useCourseEditorDraft.ts`, `src/hooks/useEditorNavigationGuards.ts`, `src/hooks/useMaterialsEditorState.ts`, `src/hooks/useCanvasViewport.ts`, `src/components/ErrorBoundary.tsx`, `src/lib/scrollLock.ts`, `src/lib/dialogStack.ts`, `src/components/ui/{AlertBanner,DisclosureButton,SegmentedFilterTray}.tsx`
- **Root Cause:** Direct test-directory inspection confirms zero unit test files for 4 high-risk hooks (`2,279` LOC combined), `ErrorBoundary.tsx`, `scrollLock.ts` (leaving `getActiveBodyScrollLockCount` uncalled anywhere), `dialogStack.ts`, and 3 `src/components/ui/` primitives omitted from `Primitives.test.tsx`. Regression detection currently relies on heavy component renders or broken E2E suites.
- **Recommended Direction:** Add focused unit tests for the durable behavioral/state contracts (`ErrorBoundary` + safe-mode export from `T5-09`, `scrollLock` ref-counting, `dialogStack` LIFO order, `useEditorNavigationGuards`, `useCanvasViewport` clamping/pinch math, and `useCourseEditorDraft`/`useMaterialsEditorState` key transitions); keep legacy UI primitive tests light since `ui-rebuild` replaces those surfaces.

### [T6-06] Missing Failure-Mode Tests for `loadCatalog` & `fetchBundledSampleFile` + Brittle `React.memo` Mock in `CoursePage.test.tsx`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/lib/__tests__/localRepositories.test.ts:L27-L180`, `src/store/__tests__/useCourseStore.test.tsx:L183-L195`, `src/lib/__tests__/fileStore.test.ts:L826-L845`, `src/pages/__tests__/CoursePage.test.tsx:L21-L51`, `src/lib/storage/localRepositories.ts:L65-L120`
- **Root Cause:** Zero tests in `src/` call `loadCatalog()` directly to verify `'recovered'` partial-drop backup or `QuotaExceededError` handling, and `fileStore.test.ts:L826-L845` tests `fetchBundledSampleFile` only on `{ ok: true }` (missing `404`/`500`, network rejection, and SPA `text/html` fallback per `T2-15`). Meanwhile, `CoursePage.test.tsx:L21-L51` mocks the entire `'react'` module to monkey-patch `React.memo`, coupling tests tightly to React internals.
- **Recommended Direction:** Add unit tests covering `loadCatalog` recovery/quota-exceeded paths and `fetchBundledSampleFile` error/HTML-fallback paths (`T2-14`/`T2-15`), and replace `CoursePage.test.tsx`'s `vi.mock('react')` interception with `React.Profiler` or render-prop assertions.

### [T6-07] `src/test/setup.ts` Omits `window.scrollTo` and Canvas `getContext` Stubs Causing Repeated jsdom Stderr Noise
- **Status:** `DOWNGRADED` (`S2 [S Cross-Cutting] -> S3 [XS Isolated]`: stderr noise is test hygiene, `URL.createObjectURL`/`revokeObjectURL` are already stubbed at `L142-L155`, and refactoring 23 passing test files for local mock dedup violates Charter Rule 3 *Stability Over Churn*)
- **Severity:** `S3`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/test/setup.ts:L1-L156`, `docs/audit/phase1/00-baseline-metrics.md:L50`
- **Root Cause:** `src/test/setup.ts` (shared by unit and E2E suites) already polyfills `URL.createObjectURL`/`revokeObjectURL` (`L142-L155`) but omits safe defaults for `window.scrollTo` and `HTMLCanvasElement.prototype.getContext`, flooding unit and E2E logs with jsdom `Not implemented` stderr errors. While 23 test files define local `ResizeObserver`/`matchMedia` mocks, bulk-rewriting working tests carries unnecessary churn risk.
- **Recommended Direction:** Add spyable no-op defaults for `window.scrollTo` and `HTMLCanvasElement.prototype.getContext` (returning `null`) in `src/test/setup.ts` to silence stderr noise cleanly, and leave the 23 passing test files' local mocks untouched unless already being edited.

### [T6-09] Legacy Reuse-First / Token Drift & Unused `expectedHint` Prop (`QuickStartPage`, `MaterialList`, `MaterialUploadPanel`, `DrawerShell`)
- **Status:** `DOWNGRADED` (`S2 FIX-NOW -> S3 ROUTE-UI-REBUILD`: legacy visual/token polish violates Charter Rule 5 *No Legacy UI Polish*; `AlertBanner` is a `border-b` page banner not an inline card; `Sparkles` in `MaterialUploadPanel:L150` is for auto-suggest, not a Supplement; `ErrorBoundary` focus rings are handled in `T5-09`)
- **Severity:** `S3`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/pages/QuickStartPage.tsx:L94-L108`, `src/components/MaterialList.tsx:L310-L318`, `src/components/editor/MaterialUploadPanel.tsx:L130,L135-L139,L156-L169`, `src/components/editor/MaterialRow.tsx:L192`, `src/components/DrawerShell.tsx:L63-L70`, `src/components/ui/DialogHeader.tsx:L56-L63`
- **Root Cause:** `QuickStartPage.tsx:L94-L108` hand-rolls raw `<Link>` styles (`from-violet-600 to-purple-600`, missing `focus-visible:ring-2`), `DrawerShell` vs `DialogHeader` have slight close-button rounding/color drift, and `MaterialList`/`MaterialUploadPanel` render inline alert boxes rather than a shared inline-alert primitive—all on legacy UI surfaces slated for replacement in `ui-rebuild`. Separately, `MaterialUploadPanelProps.expectedHint` (`L130`, passed by `MaterialRow.tsx:L192`) is genuinely unused dead prop wiring.
- **Recommended Direction:** Leave legacy visual styling in `QuickStartPage`, `MaterialList`, `MaterialUploadPanel`, and `DrawerShell` untouched pre-`ui-rebuild` (Charter Rule 5), enforce strict primitive/focus-ring reuse in `UI_REBUILD_FEEDBACK.md`, and remove the dead `expectedHint` prop opportunistically alongside `T6-11`.

### [T6-10] `eslint.config.js` Globally Disables 4 `jsx-a11y` Rules (and `react-hooks/set-state-in-effect`) Repo-Wide
- **Status:** `CONFIRMED` *(adversarial scope note: re-enable the 3 interactive `jsx-a11y` rules with file-scoped backdrop overrides; keep `set-state-in-effect` off pre-`ui-rebuild` per Charter Rule 3)*
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `eslint.config.js:L17-L23`
- **Root Cause:** `eslint.config.js:L20-L23` globally disables `jsx-a11y/click-events-have-key-events`, `jsx-a11y/no-static-element-interactions`, `jsx-a11y/no-noninteractive-element-interactions`, and `jsx-a11y/media-has-caption` across every `.ts`/`.tsx` file to accommodate modal backdrops and local user media, hiding genuine keyboard-inaccessible clickable `<div>`/`<span>` elements anywhere in Phase 3 or `ui-rebuild`. Meanwhile, `L18` disables `react-hooks/set-state-in-effect` globally because the app does not use React Compiler and several legacy hooks rely on classic effect resets.
- **Recommended Direction:** Re-enable the 3 interactive `jsx-a11y` rules globally and scope narrow file-level ESLint overrides solely to modal/drawer backdrop shells and local media viewers (`media-has-caption`), while leaving `react-hooks/set-state-in-effect` off (or warn-only on new files) to avoid risky legacy hook churn before `ui-rebuild`.

### [T6-11] Dead Runtime Functions, Unused `--viewer-cream-*` Vars, Dead `BRAND.mark`, Unused `expectedHint` Prop & Redundant `flushViewport` Registry Entries
- **Status:** `CONFIRMED` *(2 critical corrections: KEEP `assets/Trillis-Dark-Tile-onlight.svg` for `ui-rebuild` Light Navbar; `ViewerShell`'s `flushViewport = false` branch IS live for external embeds/loading/error)*
- **Severity:** `S3`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/index.css:L47-L48,L165-L166`, `src/config/brand.ts:L4`, `src/components/viewer/image/imageTransform.ts:L49-L53,L68-L89`, `src/components/viewer/markdown/notebookTypes.ts:L185-L193`, `src/data/validateCourse.ts:L31-L33`, `src/components/viewer/viewerRegistry.ts:L9,L96-L168`, `src/components/viewer/MaterialViewerModal.tsx:L108`, `src/components/editor/MaterialUploadPanel.tsx:L130`
- **Root Cause:** Verified zero-caller dead code includes `--viewer-cream-bg`/`--viewer-cream-ink` (`src/index.css:L47-L48,L165-L166`), `BRAND.mark` (`brand.ts:L4`), 5 uncalled exported functions (`nextBackdrop`, `clampPan`, `buildImageTransform`, `getNotebookKernelLabel`, `getAllLessonIds`), and `MaterialUploadPanel`'s unused `expectedHint` prop (`L130`). In `viewerRegistry.ts:L96-L168`, all 13 entries set `flushViewport: true` identically (redundant boilerplate, though `ViewerShell`'s `flushViewport = false` branch IS live when `descriptor` is `null` for external embeds/loading/error); conversely, `assets/Trillis-Dark-Tile-onlight.svg` is required by `ui-rebuild` Surface #10 (`UI-Component-Checklist.md:L608`) and must NOT be deleted.
- **Recommended Direction:** Delete the 2 unused CSS vars, `BRAND.mark`, the 5 uncalled functions, the dead `expectedHint` prop, and redundant per-entry `flushViewport: true` flags (`flushViewport={Boolean(descriptor)}` in `MaterialViewerModal.tsx:L108`), while explicitly preserving `assets/Trillis-Dark-Tile-onlight.svg` and `ViewerShell`'s `flushViewport` prop.

### [T6-12] Classification of 39 Over-Exported Internal Symbols & `TrillisLogo` Static Light-Tile Colors (`LEAVE-ALONE` Boundary)
- **Status:** `CONFIRMED` *(corrected arithmetic: `45` baseline symbols = `5` true dead [`T6-11`] + `1` untested helper `getActiveBodyScrollLockCount` [`T6-05`] + `15` composable `course.ts` sub-schemas + `24` internal constants/helpers)*
- **Severity:** `S3`
- **Disposition:** `LEAVE-ALONE`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/types/course.ts:L1-L459`, `src/components/ui/TrillisLogo.tsx:L29-L51`, `docs/audit/phase1/00-baseline-metrics.md:L143-L160`
- **Root Cause:** Of the 45 symbols flagged in `00-baseline-metrics.md:L143-L160`, 39 are actively used inside their defining module (`self >= 2`) rather than dead code: 15 composable Zod sub-schemas/constants in `src/types/course.ts` (needed for v3 overlay/sync schema composition per `T1-18`) and 24 internal constants/helpers across viewer/lib modules. Separately, `TrillisLogo.tsx:L29-L51` hardcodes light-tile stops intentionally while the legacy `Navbar` remains always-dark.
- **Recommended Direction:** Leave `src/types/course.ts` sub-schema exports and `TrillisLogo` light-tile stops untouched in Phase 3 (`CHARTER.md` §1.3 & §1.5), and de-export the 24 internal-only constants/helpers only opportunistically when their modules are already modified.

### [T6-13] CSS Token Count Drift Across Authoritative Docs (`88` vs `99` vs `114`)
- **Status:** `CONFIRMED` *(omits temporary `00-baseline-metrics.md` `29` vs `34` count since `docs/audit/` is deleted in Closeout Wave)*
- **Severity:** `S3`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Cross-Cutting`
- **Verified Location:** `src/index.css:L6-L240`, `docs/SPEC.md:L9`, `docs/CODE_QUALITY.md:L38`, `docs/DESIGN.md:L9`, `docs/COMPONENTS.md:L182,L205`
- **Root Cause:** `src/index.css` defines exactly **114** `:root` and **114** `.dark` CSS custom properties (`15` `--logo-*` + `99` semantic UI/viewer pairs, `2` unused), whereas `docs/SPEC.md:L9` and `docs/CODE_QUALITY.md:L38` still claim `88` pairs and `docs/DESIGN.md:L9` / `docs/COMPONENTS.md:L182,L205` claim `99` pairs without clarifying `--logo-*`.
- **Recommended Direction:** After removing the 2 unused `--viewer-cream-*` variables in `T6-11`, update `docs/SPEC.md`, `docs/CODE_QUALITY.md`, `docs/DESIGN.md`, and `docs/COMPONENTS.md` to state the single verified count (`97` semantic + `15` `--logo-*` = `112` pairs).

### [T6-14] Stale Behavioral Claims in `COMPONENTS.md`, `DATA_MODEL.md` & `CONTRIBUTING_COURSES.md`, Plus `TrillisLogo` `useId()` Colons
- **Status:** `CONFIRMED`
- **Severity:** `S3`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Cross-Cutting`
- **Verified Location:** `docs/COMPONENTS.md:L50,L87`, `docs/DATA_MODEL.md:L49`, `docs/CONTRIBUTING_COURSES.md:L6,L43,L99`, `src/components/viewer/ViewerEmbedContent.tsx:L14`, `src/components/ui/TrillisLogo.tsx:L12`, `src/components/ui/TrillisWordmark.tsx:L12`
- **Root Cause:** `docs/COMPONENTS.md:L50` still describes `CourseTreeCanvas` as `< sm fit-to-width` (contradicting `DESIGN.md:L188`'s `100%` centered default), `COMPONENTS.md:L87` and `DATA_MODEL.md:L49` claim a `5s` embed timeout vs. `ViewerEmbedContent.tsx:L14`'s `10000` ms (`10s`, see `T3A-13`), and `CONTRIBUTING_COURSES.md:L6,L43,L99` omits `'image'` and `.course.zip`. Separately, `TrillisLogo.tsx:L12` uses raw `useId()` without `.replace(/:/g, '')` (unlike `TrillisWordmark.tsx:L12`), risking CSS/SVG `url(#...)` colon quirks.
- **Recommended Direction:** Reconcile `COMPONENTS.md`, `DATA_MODEL.md`, and `CONTRIBUTING_COURSES.md` with shipped behavior (and final `T3A-13` embed timeout), and strip colons via `useId().replace(/:/g, '')` in `TrillisLogo.tsx:L12`.

---

## 4. Rejected / Merged Log

| Original ID | Disposition | Cited Location | 1-Sentence Evidence-Backed Reason |
|---|---|---|---|
| `T6-08` | `MERGED-INTO-T5-13` | `src/components/ui/ModalSideDrawer.tsx:L6-L19, L102-L135, L141-L173` | Exact cross-track duplicate of `T5-13`'s `S1 ROUTE-UI-REBUILD` `i18n-RTL` finding (which already cites `ModalSideDrawer.tsx:L102-L109, L132-L135, L141-L143, L163-L167`); `L6-L19` (`side: 'left' | 'right'`) and `L171-L173` (`flex-row`/`flex-row-reverse`) were absorbed directly into `T5-13`. |
