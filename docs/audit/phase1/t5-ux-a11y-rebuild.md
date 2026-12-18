# Phase 1B — Track T5: UX, Accessibility, RTL & `ui-rebuild` Checklist Audit

> **Auditor:** Track T5 (`@t5-ux`)  
> **Branch / Baseline:** `audit-hardening` (from `main` @ `0cee11b`, `v2.12.0.a`) + `origin/ui-rebuild` (`0a2a11d`, `docs/UI-UX rebuild/UI-Component-Checklist.md`)  
> **Scope:** End-user journeys across all screens (Catalog, Course Study Canvas & Drawer, Native Viewers, Course Editor, Assessments, Data Formats, Quick Start, NotFound, Error Boundary), `docs/DESIGN.md`, and `UI-Component-Checklist.md`.  
> **Strict Exclusion:** Zero cosmetic CSS/visual polish nits on legacy UI components that `ui-rebuild` is replacing. All findings focus on structural UX, interaction traps, accessibility contracts, Arabic/RTL readiness (Goal 11), cold-start onboarding/About/FAQ (Goal 12), and `ui-rebuild` checklist gaps (Goal 5 / Goal 11 / Goal 12 / schema mismatches).

---

## Executive Summary

- **Total Findings:** **19** (Hard cap: 25)
  - **S0 Critical:** 0
  - **S1 High:** 8 (`T5-01`, `T5-02`, `T5-03`, `T5-09`, `T5-13`, `T5-14`, `T5-15`, `T5-17`)
  - **S2 Medium:** 10 (`T5-04`, `T5-05`, `T5-06`, `T5-07`, `T5-08`, `T5-10`, `T5-11`, `T5-12`, `T5-16`, `T5-18`)
  - **S3 Low:** 1 (`T5-19`)
- **Disposition Mix:**
  - `FIX-NOW`: 6 (`T5-01`, `T5-02`, `T5-06`, `T5-09`, `T5-10`, `T5-14`)
  - `RFC-SYNC`: 2 (`T5-15`, `T5-18`)
  - `ROUTE-UI-REBUILD`: 11 (`T5-03`, `T5-04`, `T5-05`, `T5-07`, `T5-08`, `T5-11`, `T5-12`, `T5-13`, `T5-16`, `T5-17`, `T5-19`)

---

## Findings

### 1. Keyboard Navigation, Focus Trapping & ARIA Contracts

### [T5-01] `useDialogFocus` drops focus on SVG nodes, leaks `Shift+Tab` backwards, and includes `inert`/`hidden` descendants
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/hooks/useDialogFocus.ts:L13-L20, L46-L47, L89-L97`; `src/components/CourseTreeCanvas.tsx:L268-L281`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. **SVG focus-restoration loss (`L46-L47`):** `previousFocusRef.current` checks `document.activeElement instanceof HTMLElement`. Interactive nodes in `CourseTreeCanvas.tsx:L268-L281` are `<g role="button" tabIndex={0}>` (`SVGGElement`, which inherits from `SVGElement`, not `HTMLElement`). Opening `CourseItemDrawer` from any SVG node via `Enter`/`Space` and pressing `Escape` leaves `previousFocusRef.current === null`, dropping keyboard focus to `document.body`.
  2. **Backwards focus-trap escape (`L89-L97`):** `ModalShell` (`src/components/ModalShell.tsx:L40`) and `DrawerShell` (`src/components/DrawerShell.tsx:L32`) pass `initialFocusRef = containerRef`. When `document.activeElement === containerRef.current`, pressing `Shift+Tab` evaluates `active === first` (`false`) and `!containerRef.current.contains(active)` (`false`, since `el.contains(el)` is always `true`), allowing focus to escape backwards behind the modal/drawer.
  3. **Hidden/inert focusables (`L13-L20`):** `getFocusableElements` only filters `el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true'` on the element itself, ignoring `el.closest('[inert], [aria-hidden="true"], [hidden]')` and `display: none` / `visibility: hidden` ancestors (e.g., closed `ModalSideDrawer` or responsive `hidden` buttons), which causes `Tab`/`Shift+Tab` wrapping to target unfocusable elements.
- **Why Worth Fixing (or Leaving Alone):** `useDialogFocus` is the shared focus-management primitive for every modal and drawer across Trillis; fixing it once resolves keyboard trap and focus-restoration failures app-wide before `ui-rebuild` builds on top of it.
- **Cross-Track Pings:** `@t4a-study` (`useDialogFocus.ts` is in T4A's file-ownership slice)

### [T5-02] `QuickStatusPill` is unreachable by keyboard (`M`/`Shift+F10`), lacks menu keyboard nav, and clips off-screen at viewport edges
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/QuickStatusPill.tsx:L59-L115`; `src/components/StatusSegmentedControl.tsx:L40-L102`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. **Keyboard trap-out (`QuickStatusPill.tsx:L65-L69`):** `CourseTreeCanvas` opens `QuickStatusPill` on `M` or `Shift+F10` while focus remains on the `<g>` SVG node. `QuickStatusPill` never moves focus into `pillRef`, and `handleFocusIn` closes the pill whenever focus enters any element outside `pillRef`. Pressing `Tab` from the SVG node moves focus to the next SVG node (outside `pillRef`), immediately closing the pill before a keyboard user can ever activate a status button.
  2. **Incomplete WAI-ARIA Menu semantics (`StatusSegmentedControl.tsx:L40-L102`):** When `itemRole="menuitem"`, the container uses `role="menu"` and children use `role="menuitem"`, but there is no `ArrowLeft`/`ArrowRight`/`Home`/`End` menu navigation, no roving `tabIndex`, and no `menuitemradio`/`aria-checked` state to announce the currently active status.
  3. **Horizontal viewport clipping (`QuickStatusPill.tsx:L85-L88, L94-L98`):** `clampedCenterX` clamps the pill's *center* to `[12, window.innerWidth - 12]` while applying `transform: translateX(-50%)`. For nodes near the left or right viewport edge (common on mobile or zoomed canvases), ~100px+ of the pill overflows off-screen.
- **Why Worth Fixing (or Leaving Alone):** `docs/DESIGN.md:L201` explicitly advertises `M` / `Shift+F10` for `QuickStatusPill` as a core keyboard workflow, yet it is completely unusable via keyboard today.
- **Cross-Track Pings:** `@t4a-study` (`QuickStatusPill.tsx` and `StatusSegmentedControl.tsx` are in T4A's slice)

### [T5-03] `ModalSideDrawer` renders a scrim-backed modal overlay without `role="dialog"`, focus trapping, or `dialogStack` registration
- **Severity:** S1
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/components/ui/ModalSideDrawer.tsx:L37, L112-L181`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** `ModalSideDrawer` is used as a dimming-scrim overlay across all viewports for `ViewerSidePane` (PDF outline, DOCX outline, EPUB TOC, PPTX speaker notes) and mobile Assessment Question Navigator. However, the sliding `<aside>` (`L125-L136`) uses `role="region"` instead of `role="dialog" aria-modal="true"`, implements no focus trap (pressing `Tab` moves focus straight behind the scrim into the underlying viewer/assessment), and does not register with `dialogStack` (relying on every parent modal to manually wire `Escape`). Additionally, `L37` defaults `closeLabel` to `'Close questions drawer'` even when reused by non-assessment callers.
- **Why Worth Fixing (or Leaving Alone):** Screen-reader and keyboard users opening an outline/TOC/notes overlay expect modal focus containment and LIFO `Escape` behavior; routing this contract into `ui-rebuild` Surface #15 (`UI-Component-Checklist.md:L616-L622`) ensures all 6 in-modal navigation surfaces share a compliant dialog trap.
- **Cross-Track Pings:** `@t6-hygiene` (`src/components/ui/ModalSideDrawer.tsx` is in T6's slice)

### [T5-04] `SearchModal` lacks ARIA Combobox/Listbox semantics, silently truncates at 18 results, and omits material search
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/SearchModal.tsx:L178, L226-L300`; `UI-Component-Checklist.md:L635`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. `SearchModal.tsx:L226-L234` renders `<input type="text">` without `role="combobox"`, `aria-expanded`, `aria-controls`, or `aria-activedescendant`, and `L256-L299` renders a plain `<ul>`/`<button>` list without `role="listbox"` / `role="option"` / `aria-selected`. When users navigate with `ArrowUp`/`ArrowDown`, `activeIndex` updates visually (`data-active="true"`), but screen readers receive zero announcement of the highlighted result.
  2. `L178` hard-slices `[...courseHits, ...chapterHits, ...lessonHits, ...supplementHits].slice(0, 18)` with no UI notice that additional matches were hidden, and never indexes `resources` (materials), whereas `UI-Component-Checklist.md:L635` specifies grouped results including `materials`.
- **Why Worth Fixing (or Leaving Alone):** Global Search (`Cmd/Ctrl+K`) is a primary navigation surface; adding proper combobox/listbox ARIA, result-group headers, truncation hint, and material indexing during `ui-rebuild` Surface #22 makes keyboard/SR navigation reliable.
- **Cross-Track Pings:** `@t4a-study`

### [T5-05] All 8 `role="tablist"` controls lack `role="tabpanel"`, `aria-controls`, and roving arrow-key navigation
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/pages/CatalogPage.tsx:L65-L91`; `src/components/CourseHeader.tsx:L222-L250`; `src/pages/CourseEditorPage.tsx:L170-L199`; `src/components/CourseItemDrawer.tsx:L613-L648`; `src/components/assessment/AssessmentBuilderModal.tsx:L528-L588` (plus `ProgressBackupDialog.tsx:L127`, `PreviewSourceTabs.tsx:L26`, `SpreadsheetViewerView.tsx:L685`)
- **Category:** UX-A11y
- **Evidence & Failure Mode:** Every tab bar in the app sets `role="tablist"` and `role="tab"` + `aria-selected`, yet a repo-wide search confirms **zero** `role="tabpanel"` elements and **zero** `aria-controls` links on any tablist. None implement WAI-ARIA Tabs roving `tabIndex` or `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard switching (nor RTL-aware arrow direction).
- **Why Worth Fixing (or Leaving Alone):** `ui-rebuild` introduces shared `Underline Tab Bar` and `Contained Tab Strip` molecules (`UI-Component-Checklist.md:L545-L548`). Building a single accessible `Tabs` primitive in `ui-rebuild` fixes all 8 tablists cleanly without churn in legacy components.
- **Cross-Track Pings:** None

### [T5-06] `ViewerPageNav` `Escape` handler is preempted by capture-phase `useDialogFocus`, closing the viewer instead of cancelling page edit
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/viewer/shared/ViewerPageNav.tsx:L89-L96`; `src/hooks/useDialogFocus.ts:L71-L76, L101`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** `useDialogFocus.ts:L101` attaches its `keydown` listener on `window` in the **capture** phase (`true`). `ViewerPageNav.tsx:L89-L96` attempts to cancel inline page-number editing on `Escape` via React's bubble-phase `onKeyDown` (`e.stopPropagation()`). Because capture fires before bubble, pressing `Escape` while typing a page number in PDF, DOCX, PPTX, or EPUB triggers `ViewerShell`'s `onEscape` first—exiting fullscreen or closing the entire `MaterialViewerModal` instead of cancelling the page-jump input. (Compare `ViewerSearchBar.tsx:L46-L52`, which properly uses `registerEscapeHandler`.)
- **Why Worth Fixing (or Leaving Alone):** Violates `docs/DESIGN.md:L149` (*"cancel with `Escape`"*); wiring optional `registerEscapeHandler` into `ViewerPageNav` is a tiny, isolated fix with zero regression risk.
- **Cross-Track Pings:** `@t3a-security` (`ViewerPageNav.tsx` is under `src/components/viewer/shared/` in T3A's slice)

---

### 2. Student & Author Structural UX Flows

### [T5-07] Timed `AssessmentRunnerModal` countdown has no `role="timer"` or milestone screen-reader announcements before auto-submit
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L130-L139, L217-L229`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** When `secondsLeft === 0`, `AssessmentRunnerModal.tsx:L130-L139` immediately auto-submits the assessment. However, the countdown pill (`L217-L229`) is a plain `<div aria-label="Time remaining">` with no `role="timer"` and no `aria-live="assertive"` milestone announcements (e.g., at 5 minutes, 1 minute, and 10 seconds remaining). A screen-reader student taking a timed exam gets zero warning before their exam is abruptly submitted and graded.
- **Why Worth Fixing (or Leaving Alone):** Prevents silent data/attempt loss for assistive-technology users taking timed exams, with trivial complexity (a dedicated `sr-only` polite/assertive milestone announcer so it does not spam every second).
- **Cross-Track Pings:** `@t4b-authoring`

### [T5-08] `Import Course` is buried inside `/editor/new` with zero entry point on `CatalogPage`
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** S — Isolated
- **Location:** `src/pages/CourseEditorPage.tsx:L134-L139`; `src/pages/CatalogPage.tsx:L97-L195`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** A student receiving a `.course.zip` or `.course.json` syllabus from a professor or classmate lands on `CatalogPage` (`/`) and sees no `Import Course` trigger anywhere—only `+ New Course` in `Navbar` and `Backup & Restore Progress` in the footer (`CatalogPage.tsx:L169-L176`). `Import Course` only appears after navigating into `/editor/new` (`CourseEditorPage.tsx:L134-L139`). Even the empty-catalog state (`CatalogPage.tsx:L114-L132`) offers `Create First Course` and `Restore Sample Courses` but omits `Import Course`.
- **Why Worth Fixing (or Leaving Alone):** Directly validates and reinforces `UI-Component-Checklist.md:L596` (Catalog bottom dashed backup/import/create dropzone) and ensures `Import Course` is also surfaced in empty-catalog and top-level catalog flows.
- **Cross-Track Pings:** None

### [T5-09] `ErrorBoundary` crash screen offers only Reload / Return to Catalog (infinite crash loop on corrupt local state) with zero export or safe-mode recovery
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/ErrorBoundary.tsx:L31-L61`; `UI-Component-Checklist.md:L604`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** If a corrupt `localStorage` entry or malformed course triggers a render crash on `/`, `ErrorBoundary.tsx:L42-L58` offers only `Reload App` (`window.location.reload()`) and `Return to Catalog` (`href={BASE_URL}`). Both actions immediately re-trigger the exact same crash, trapping the student with no way to export their local progress/courses JSON or clear corrupt storage. `UI-Component-Checklist.md:L604` explicitly expects *"safe recovery actions, and reload/export guidance"*.
- **Why Worth Fixing (or Leaving Alone):** Local-first apps must never trap user study data behind an unrecoverable crash loop. Adding a dependency-free raw-JSON emergency export button (reading `localStorage` keys safely) and a guarded "Reset local data" recovery option protects student data today and establishes the contract for `ui-rebuild` Surface #9.
- **Cross-Track Pings:** `@t2-persistence` (storage keys & corrupt-state recovery), `@t4a-study` (`ErrorBoundary.tsx` owner)

### [T5-10] `useDrawerNavigation` intercepts modifier+Arrow browser navigation shortcuts (`Alt+Left`/`Cmd+Left`) and hardcodes LTR prev/next arrow direction
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/hooks/useDrawerNavigation.ts:L43-L69`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** `handleKeyDown` (`L43-L69`) checks `isTypingTarget(e.target)` and dialog count, but does **not** check `e.metaKey || e.ctrlKey || e.altKey`. Pressing `Alt+Left`/`Alt+Right` (Windows/Linux browser Back/Forward), `Cmd+Left`/`Cmd+Right` (macOS), or `Ctrl+D`/`Ctrl+S`/`Ctrl+L` (browser bookmark/save/address bar) while `CourseItemDrawer` is open also silently mutates item status (`L`/`D`/`S`) or switches drawer items (`ArrowLeft`/`ArrowRight`). Additionally, `ArrowLeft` is hardcoded to `prevItem` and `ArrowRight` to `nextItem` without respecting `document.documentElement.dir === 'rtl'`.
- **Why Worth Fixing (or Leaving Alone):** Prevents unintended status mutations when users invoke standard browser shortcuts (`Ctrl+D`, `Ctrl+S`, `Alt+Left`) and prepares drawer navigation for RTL.
- **Cross-Track Pings:** `@t4a-study`

### [T5-11] `CourseCard` bookmark button lacks `aria-pressed` and exposes direct Edit/Delete on premade courses without Overlay-vs-Fork separation
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/components/CourseCard.tsx:L43-L70`; `src/pages/CoursePage.tsx:L318-L321`
- **Category:** Sync-Drive
- **Evidence & Failure Mode:**
  1. **Missing toggle semantics (`CourseCard.tsx:L61-L69`):** The Bookmark button sets `aria-label` but omits `aria-pressed={bookmarked}` (contrast with `ViewerToolbarButton` and `StatusSegmentedControl`), depriving screen readers of explicit toggle state.
  2. **Premade vs. User-Course UX conflation (`CourseCard.tsx:L44-L60`, `CoursePage.tsx:L318-L321`):** Every card exposes direct `Edit` and `Delete` actions identically for bundled/premade courses and user-created courses, and saving study notes in `CoursePage.tsx:L318-L321` mutates the course definition via `updateCourse(course.slug, updated)`. Under `CHARTER.md` §1.7 (Goal 5), premade courses must default to a **Personal Overlay** (personal notes, personal Drive/local materials, custom links) so upstream syllabus updates apply cleanly, while offering an explicit **"Fork a Copy"** action when the student wants to edit the syllabus structure itself.
- **Why Worth Fixing (or Leaving Alone):** Directly bridges the v3 Overlay/Fork data model (`RFC-SYNC`) into the `ui-rebuild` Catalog, Course Header, and Drawer surfaces so students never lose upstream syllabus updates just for taking personal notes.
- **Cross-Track Pings:** `@t1-domain` (v3 premade/overlay/fork schema)

---

### 3. Cold-Start Onboarding, About Us & FAQ (Goal 12)

### [T5-12] Cold-start onboarding ("New to Trillis?") is absent from `CatalogPage` hero, `Quick Start` is buried in the footer, and no `About Us` or `FAQ` pages exist
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/pages/CatalogPage.tsx:L52-L62, L163-L195`; `src/App.tsx:L164-L172`; `UI-Component-Checklist.md:L594-L605`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** First-time students landing on `/` (`CatalogPage.tsx:L52-L62`) see the `Trillis` wordmark, a one-sentence description, and immediately a catalog grid—with **no non-forcing "New to Trillis?" entry point** in the hero. The `Quick Start` guide (`src/pages/QuickStartPage.tsx:L83-L109`, which already has a helpful *"New here? Jump straight in"* banner pointing to `GUIDE101`) is only linked at the very bottom of the `<footer>` (`CatalogPage.tsx:L185-L191`). Neither `src/App.tsx:L164-L172` nor `UI-Component-Checklist.md:L594-L605` includes routes or surfaces for **About Us** or **FAQ** (Goal 12).
- **Why Worth Fixing (or Leaving Alone):** Eliminates cold-start confusion without resorting to annoying forced tutorial pop-up modals (respecting Goal 12's non-forcing principle). See the **Goal 12 IA & Content Outline** in Appendix A below for direct handoff to `UI_REBUILD_FEEDBACK.md`.
- **Cross-Track Pings:** None

---

### 4. Arabic & RTL Readiness (Goal 11)

### [T5-13] Zero RTL/logical CSS readiness across app shell, drawers, and `ui-rebuild` motion specs
- **Severity:** S1
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `index.html:L2, L25-L39`; `src/components/DrawerShell.tsx:L51`; `src/components/ui/ModalSideDrawer.tsx:L102-L109, L132-L135, L141-L143, L163-L167`; `src/components/content/ContentPageLayout.tsx:L141-L144`; `UI-Component-Checklist.md:L410`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. `index.html:L2` hardcodes `<html lang="en">` with no `dir` attribute and no pre-paint locale/`dir` sync script alongside the theme script (`L25-L39`).
  2. A repo-wide scan finds **116 occurrences** of physical directional Tailwind classes (`border-l`, `border-r`, `pl-`, `pr-`, `ml-`, `mr-`, `left-0`, `right-0`, `text-left`, `text-right`, `translate-x-`) in `src/components/` and `src/pages/`, and **0 occurrences** of `rtl:` utilities.
  3. `DrawerShell.tsx:L51` hardcodes `right-0 border-l`; `ModalSideDrawer.tsx:L102-L109, L132-L135, L163-L167` hardcodes `left-0`/`right-0`, `-translate-x-full`/`translate-x-full`, and unflipped `ChevronLeft`/`ChevronRight`; `ContentPageLayout.tsx:L141-L144` renders unflipped `ChevronRight` breadcrumbs (and `ArrowLeft` back links across pages lack `rtl:rotate-180`).
  4. `UI-Component-Checklist.md:L410` hardcodes LTR slide-over drawer motion (`translateX(100%) ↔ 0`) instead of logical inline-end positioning (`inset-inline-end: 0`) + RTL-aware `-100%` transform.
- **Why Worth Fixing (or Leaving Alone):** Enforcing logical CSS properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s`, `border-e`, `text-start`, `text-end`), `rtl:rotate-180` on directional icons (`ArrowLeft`, `ArrowRight`, `ChevronLeft`, `ChevronRight`), and RTL drawer transforms *during* `ui-rebuild` avoids a costly second UI rewrite for Goal 11.
- **Cross-Track Pings:** None

### [T5-14] `RichMathText` and `DateFieldInput` lack `dir="ltr"` / bidi isolation, breaking KaTeX formulas and `DD/MM/YYYY` inputs under RTL
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/RichMathText.tsx:L22-L38`; `src/components/editor/DateFieldInput.tsx:L45-L55`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. `RichMathText.tsx:L22-L38` renders `.math-display` and `.math-inline` `<span>` wrappers without `dir="ltr"` (or `unicode-bidi: isolate`). When rendered inside an Arabic RTL document or Arabic study note, KaTeX formulas inherit `dir="rtl"` and reverse/corrupt equation layout, fractions, and trailing punctuation.
  2. `DateFieldInput.tsx:L45-L55` lays out `DD` / `MM` / `YYYY` inside a flex container without `dir="ltr"`, causing RTL flex ordering to visually invert the inputs into `YYYY / MM / DD` while auto-focus still advances `dayRef -> monthRef -> yearRef` right-to-left unexpectedly. (Same `dir="ltr"` isolation is also needed for URL inputs, course codes, and `<pre><code>` blocks in `ui-rebuild`.)
- **Why Worth Fixing (or Leaving Alone):** Adding `dir="ltr"` (and `unicode-bidi: isolate` on inline math) is a two-line, zero-risk fix that guarantees math and date inputs never break under RTL.
- **Cross-Track Pings:** `@t3a-security` (`RichMathText.tsx`), `@t4b-authoring` (`DateFieldInput.tsx`)

### [T5-15] `layoutCourseTree` already supports `{ rtl: true }` but is never wired in `CoursePage`/`useCourseEditorDraft`, and `CourseMetadataSection` forces ASCII-only slugs
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/pages/CoursePage.tsx:L115`; `src/hooks/useCourseEditorDraft.ts:L175`; `src/components/editor/CourseMetadataSection.tsx:L181-L207`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. `src/lib/layoutTree.ts:L251` already implements `layoutCourseTree(course, { rtl: true })` (verified by `src/lib/__tests__/layoutTree.test.ts:L385`), yet both runtime callers (`CoursePage.tsx:L115` and `useCourseEditorDraft.ts:L175`) call `layoutCourseTree(course)` with no `rtl` option—neither from UI direction nor from a per-course content `dir`/`locale` field (Goal 11 requires per-course content direction independent of UI language, e.g., an English CS course studied in an Arabic UI, or an Arabic course studied in an English UI).
  2. `CourseMetadataSection.tsx:L181-L207` exposes a required ASCII-only URL slug (`e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')`) auto-derived from course code + title. Authoring an Arabic course title/code produces an empty/hyphen-only slug and forces non-English authors to manually invent Latin slugs.
- **Why Worth Fixing (or Leaving Alone):** Directly reinforces the v3 schema requirement in `CHARTER.md` §2 (Goal 11): opaque stable course/item IDs (eliminating ASCII slug dependency) + explicit per-course `dir: 'ltr' | 'rtl' | 'auto'` / `locale` metadata wired into `layoutCourseTree` and course study surfaces.
- **Cross-Track Pings:** `@t1-domain` (v3 opaque IDs + per-course `dir`/`locale`), `@t4a-study`

### [T5-16] `UI-Component-Checklist.md` lacks Arabic font pairing and a Language Switcher (`EN`/`AR`) surface
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `UI-Component-Checklist.md:L359-L374, L608`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. `UI-Component-Checklist.md:L359-L374` locks typography to `DM Sans` (UI/body), `Fredoka` (display/roadmap), and `JetBrains Mono` (monospace). None of these font families contain Arabic glyphs; when Arabic UI or Arabic course content renders, the browser falls back to mismatched system fonts with inconsistent line-height, weight ladder, and optical sizing.
  2. `UI-Component-Checklist.md:L608` (Surface #10: Top Navigation Bar) lists `Courses`, `Bookmarked`, `Search anything…`, Theme toggle, and `+ New Course`, with **no Language Switcher (`EN`/`AR`)** control anywhere in the 56 surfaces.
- **Why Worth Fixing (or Leaving Alone):** Selecting and bundling a harmonized Arabic font pair upfront (e.g., `IBM Plex Sans Arabic` or `Cairo` / `Rubik` paired with `DM Sans` / `Fredoka`, with explicit Arabic line-height tokens) and placing a compact Language Switcher in Surface #10 (or footer/utility menu) prevents jarring typography regressions in Goal 11.
- **Cross-Track Pings:** None

---

### 5. `ui-rebuild` Checklist Gaps & Spec Reconciliation

### [T5-17] `UI-Component-Checklist.md` has zero surfaces for Goal 5 Google Sync, Drive Quota, Conflict Resolution, or Premade Overlay-vs-Fork controls
- **Severity:** S1
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `UI-Component-Checklist.md:L590-L682`
- **Category:** Sync-Drive
- **Evidence & Failure Mode:** Across all 56 cataloged surfaces in `UI-Component-Checklist.md:L590-L682`, there is **zero** surface specification for Goal 5's optional Google Sync & User Drive workflows (`CHARTER.md` §1.6–1.7, §2):
  - **Sign-in & Account Control** (Navbar / Settings: "Sign in with Google", signed-in avatar/email, Sign out, local-only reassurance copy)
  - **Sync Status Indicator & Drawer/Popover** (`Local only` · `Syncing…` · `Synced` · `Offline / Queued` · `Sync Error / Reconnect`, manual "Sync now")
  - **Conflict Resolution Dialog** (when two devices edit the same course/note offline: side-by-side summary + Keep Mine / Keep Cloud / Keep Both Fork)
  - **Drive Storage Quota & Personal Files Indicator** (used/available space, Drive Picker / personal file attachment badge distinguishing local IndexedDB vs. Google Drive `drive.file` refs)
  - **Premade Course Overlay vs. Fork Controls** (badge distinguishing `Premade` vs. `Custom` vs. `Forked` courses; "Add Personal Note / Material" overlay affordance; explicit "Fork a Copy to Edit Syllabus" confirmation; "Upstream Update Available" non-destructive banner)
- **Why Worth Fixing (or Leaving Alone):** Designing these surfaces in `UI-Component-Checklist.md` alongside the other 56 surfaces ensures Goal 5 UI fits the squircle/token design system cleanly instead of being bolted on later.
- **Cross-Track Pings:** `@t1-domain`, `@t2-persistence`

### [T5-18] Semester selector schema mismatch between `UI-Component-Checklist.md` and `CourseMetadataSection`
- **Severity:** S2
- **Disposition:** RFC-SYNC
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `UI-Component-Checklist.md:L509`; `src/components/editor/CourseMetadataSection.tsx:L118-L161`
- **Category:** Schema
- **Evidence & Failure Mode:** `UI-Component-Checklist.md:L509` designs the Single-Choice Selector around `Semester: Fall / Spring / Summer / Winter` (optional/clearable without a clearable-radio workaround), whereas `CourseMetadataSection.tsx:L118-L161` and `CourseTreeSchema` enforce numeric `semester: 1 | 2` (`1st` / `2nd`) with a manual `Clear` button workaround. If left unresolved, `ui-rebuild` will either break schema validation or be forced to drop Summer/Winter terms.
- **Why Worth Fixing (or Leaving Alone):** Resolving `semester` in the clean-break v3 schema (e.g., canonical enum `'fall' | 'spring' | 'summer' | 'winter' | 'term-1' | 'term-2'` or localized term enum with optional `undefined`) aligns both international/Arab universities (`1st`/`2nd`/`Summer`) and North American terms (`Fall`/`Spring`/`Summer`/`Winter`) cleanly.
- **Cross-Track Pings:** `@t1-domain`

### [T5-19] Design-contract conflicts between legacy `AGENTS.md`/`docs/DESIGN.md` and `origin/ui-rebuild` (`Navbar` theme & Supplement icon)
- **Severity:** S3
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** XS — Isolated
- **Location:** `docs/DESIGN.md:L26, L124`; `UI-Component-Checklist.md:L283, L322, L608`
- **Category:** Consistency
- **Evidence & Failure Mode:** Two explicit rules in legacy `AGENTS.md` / `docs/DESIGN.md` directly contradict `origin/ui-rebuild`'s locked visual identity choices:
  1. **Navbar theme:** `docs/DESIGN.md:L26` (and `AGENTS.md` §2) mandate an **always-dark** `Navbar` (`bg-slate-900 text-white`), whereas `UI-Component-Checklist.md:L283, L608` explicitly replaces it with a **theme-adaptive sticky Top Navigation Bar on `--paper`**.
  2. **Supplement icon:** `docs/DESIGN.md:L124` mandates *"supplements — never `Sparkles`"* (using `Info` / `Layers`), whereas `UI-Component-Checklist.md:L322` assigns `Sparkles` to Supplements (and `Layers` to Chapters).
- **Why Worth Fixing (or Leaving Alone):** Reconciling these two rules explicitly when `ui-rebuild` merges prevents future agents from oscillating between conflicting instructions in `AGENTS.md`/`DESIGN.md` vs. `UI-Component-Checklist.md`.
- **Cross-Track Pings:** `@t6-hygiene`

---

## Appendix A: Goal 12 — Non-Forcing Onboarding ("New to Trillis?"), About Us & FAQ IA Outline

*(Ready for inclusion in `UI_REBUILD_FEEDBACK.md` per `CHARTER.md` §2 Goal 12. Strict principle: **zero forced tutorial pop-up modals**; eliminate friction in the product itself and provide calm, opt-in discovery.)*

### 1. Catalog Hero Entry Point ("New to Trillis?")
- **Placement:** Inline secondary action/link inside the `CatalogPage` hero banner beside the tagline (never a blocking modal or dismissible nag banner).
- **Copy:** `"New to Trillis?"` with a subtle `Compass` / `ArrowRight` affordance linking directly to `/docs/quick-start` (plus a secondary `"Try GUIDE101"` shortcut when the sample walkthrough course is present).
- **Root-Cause Friction Eliminated in UI:**
  - Surface `Import Course` directly on `CatalogPage` (per `T5-08` & Checklist #1 dropzone).
  - Show a one-line, non-intrusive status hint in the Course Tree canvas toolbar (`Click to open · Shift+Click to mark done · Right-click or M for status`), keeping onboarding contextual rather than modal.

### 2. Unified Content Pages (Reusing `ContentPageLayout` + `ContentSection` — Surface #56)
All 4 documentation/info pages share the same `ContentPageLayout` shell (back link `"All Courses"`, eyebrow pill, desktop sticky TOC rail, mobile scroll-revealed section jumper) and are linked cleanly from the Catalog footer (`Quick Start` · `Data Formats` · `About Us` · `FAQ`):

1. **Quick Start (`/docs/quick-start`)** — Existing walkthrough upgraded for `ui-rebuild` + Goal 5/11:
   - Hero jump-in card (`Try GUIDE101` · `Import a Course` · `Create Course`)
   - 7 concise visual sections: Browsing & Filtering, Tree vs. Checklist, Progress & Study Notes, Built-in File Viewers, Interactive Assessments, Authoring & AI-Assisted JSON, Optional Google Sync & Backup, Keyboard Shortcuts.
2. **About Us (`/about`)** — *New surface to add to `UI-Component-Checklist.md` Group 1:*
   - **Why Trillis Exists:** Visual prerequisite roadmaps for real college syllabi—structured like roadmap.sh, built for students and instructors.
   - **Core Principles:** Local-first privacy (works offline with zero account required), zero-cost open architecture (optional sync to *your own* Google Drive—Trillis never hosts or sells your files), bilingual & accessible by design (English + Arabic/RTL, keyboard-first).
   - **Open Source & Contributing:** How to contribute premade university courses (`docs/CONTRIBUTING_COURSES.md`), report issues, or self-host.
3. **FAQ (`/faq`)** — *New surface to add to `UI-Component-Checklist.md` Group 1 (accessible accordion or TOC-linked `ContentSection` Q&A):*
   - *Where is my data stored? Do I need an account?* (Browser `localStorage` + IndexedDB by default; optional Google Drive sync into your own Drive.)
   - *What happens if I clear browser data or switch devices?* (Manual JSON/ZIP backup & restore anytime, or enable Google Sync.)
   - *How do Premade Courses work when I add my own notes or files?* (Personal Overlay keeps your notes/materials separate so syllabus updates apply cleanly; Fork a Copy when you want to edit chapters/lessons.)
   - *What file formats can I open inside Trillis?* (14 native viewer stages: PDF, DOCX, PPTX, EPUB, XLSX/ODS/CSV, Video, Audio, Images, Markdown, Jupyter Notebooks, Code, Sandboxed HTML, External Embeds.)
   - *How do I share a course with classmates or generate one with AI?* (Export `.course.zip` / `.course.json`, or use the copyable LLM prompt templates in `/docs/data-formats`.)
   - *Does Trillis support Arabic and Right-to-Left (RTL) courses?* (Yes—UI language and per-course reading direction are independent.)
