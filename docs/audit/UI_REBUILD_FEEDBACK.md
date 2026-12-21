# `ui-rebuild` Integration Guide, `shadcn/ui` Edge-Case Contracts & Checklist Patch Spec

> **Phase:** 2B Master Consolidation Deliverable (Routed to `origin/ui-rebuild`)
> **Target Document on `ui-rebuild`:** `docs/UI-UX rebuild/UI-Component-Checklist.md` (currently 56 surfaces @ `0a2a11d`)
> **Routed Audit Findings (`21` Cards):** `T4A-01`, `T4A-11`, `T4A-13`, `T4A-14`, `T4B-16`, `SEAM-D2`, `T5-01`, `T5-02`, `T5-03`, `T5-04`, `T5-05`, `T5-07`, `T5-08`, `T5-11`, `T5-12`, `T5-13` (absorbs `T6-08`), `T5-16`, `T5-17`, `T5-18`, `T5-19`, `T6-09` *(plus UI counterparts to Phase 3 engines: `SEAM-C1`, `T1-05`, `T1-06`, `T1-11`, `T2-09`, `T2-11`, `T2-12`, `T5-06`, `T5-09`, `T6-01`)*

---

## 1. `shadcn/ui` Adoption Map & Trillis-Specific Edge-Case Contracts

Because `ui-rebuild` adopts **`shadcn/ui`** (Radix UI / `cmdk` primitives styled via Tailwind CSS v4 and `ui-rebuild`'s concentric squircle token tiers `--canvas`, `--paper`, `--tray`, `--elevated`, `--hero`, `--stage`, `--scrim`), legacy hand-rolled overlay/focus/menu primitives (`useDialogFocus.ts`, `ModalShell.tsx`, `DrawerShell.tsx`, `ModalSideDrawer.tsx`, `QuickStatusPill.tsx`, `SearchModal.tsx`, `FormField.tsx`, and 8 custom `role="tablist"` bars) are **retired in `ui-rebuild`** rather than patched in Phase 3.

### 1.1 Legacy Primitive → `shadcn/ui` Replacement Matrix

| Legacy Trillis Primitive | `shadcn/ui` Replacement | Findings Resolved by Migration | Required Token / Styling Adaptation |
|---|---|---|---|
| `ModalShell` + `CompactDialog` + `useDialogFocus` | `Dialog` (`DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`) & `AlertDialog` (for `ConfirmDialog` / `UnsavedChangesDialog`) | `T4A-01`, `T5-01` | `xl: 18px` radius on workspace modals, `lg: 14px` on compact dialogs, `--elevated` surface, `--scrim` backdrop, pinned header/footer with `min-h-0 flex-1 overflow-y-auto overscroll-contain` body. |
| `DrawerShell` (`CourseItemDrawer`) & `ModalSideDrawer` (`ViewerSidePane`, mobile question lists `15a–15f`) | `Sheet` (`SheetContent` with logical `side="inline-end"` / `side="inline-start"`) | `T4A-01`, `T5-01`, `T5-03`, `T5-13` (`T6-08`) | Replaces `<aside role="region">` in `ModalSideDrawer` with true `role="dialog" aria-modal="true"` focus trapping, LIFO Escape dismissal, neutral `'Close panel'` `sr-only` close label, and RTL-aware slide direction. |
| `QuickStatusPill` + `StatusSegmentedControl` (`role="menu"`) | `DropdownMenu` (`DropdownMenuRadioGroup` + `DropdownMenuRadioItem`) or `Popover` with roving radio group | `T4A-11`, `T5-02` | Floating UI virtual anchor over `<g>` SVG nodes with `collisionPadding={12}` (`375px`-safe), `menuitemradio` + `aria-checked`, auto-focus on keyboard `M` / `Shift+F10`, and close on canvas pan/zoom. |
| `SearchModal` | `CommandDialog` + `Command` (`cmdk`) | `T4A-13`, `T5-04` | Full WAI-ARIA `combobox` + `listbox` + `aria-activedescendant`, grouped results **including `Materials`**, custom ranking, and truncation footer. |
| 8 custom `role="tablist"` strips (`CatalogPage`, `CourseHeader`, `CourseEditorPage`, `CourseItemDrawer`, `AssessmentBuilderModal`, `ProgressBackupDialog`, `PreviewSourceTabs`, `SpreadsheetViewerView`) | `Tabs` (`TabsList`, `TabsTrigger`, `TabsContent`) in two visual variants (`Underline Tab Bar` & `Contained Tab Strip`) | `T5-05` | Automatic `role="tabpanel"`, `aria-controls`, `aria-labelledby`, roving `tabIndex`, and RTL-aware `ArrowLeft`/`ArrowRight`/`Home`/`End` via `<DirectionProvider>`. |
| `FormField` (`src/components/ui/FormField.tsx`) | `Field` / `FormItem` + `FormLabel` + `FormControl` + `FormDescription` + `FormMessage` | `SEAM-D2` | Automatic `useId()` generation wiring `aria-describedby={`${descriptionId} ${messageId}`}` and `aria-invalid={!!error}` onto every child `<input>`, `<select>`, `<textarea>`, and custom control. |
| Custom `+ Add` (`EditorStickyBar`), `PlaybackSpeedMenu`, Mobile TOC & Account/Sync menus | `DropdownMenu` / `Popover` | `T4B-14`, `T5-17` | Eliminates `mousedown` vs. `pointerdown` outside-click bugs, missing `ArrowUp`/`ArrowDown` navigation, and dropped `Escape` trigger focus restoration. |

### 1.2 Mandatory Trillis-Specific `shadcn/ui` Edge-Case Contracts

Standard `shadcn/ui` defaults break several non-standard Trillis surfaces (SVG `<g>` triggers, multi-touch pinch-zoom viewers inside modals, multi-layer viewer Escape peeling, timed exams, and dual UI/Course RTL). **Every `ui-rebuild` implementer MUST wire these 7 contracts:**

1. **Restoring Keyboard Focus to `<svg>` Roadmap Nodes (`T4A-01`, `T5-01`, `T5-02`):**
   - `<g role="button" tabIndex={0}>` nodes inside `CourseTreeCanvas` are `SVGGElement` instances (`instanceof SVGElement`, **not** `HTMLElement`). When opening `CourseItemDrawer` (`Sheet`) or `QuickStatusPopover` (`DropdownMenu` / `Popover`) programmatically from a node click, `Enter`/`Space`, `M`, or `Shift+F10`, store the active node in `lastFocusedNodeRef = useRef<HTMLElement | SVGElement | null>(null)` before opening, and wire `onCloseAutoFocus`:
     ```tsx
     onCloseAutoFocus={(event) => {
       if (lastFocusedNodeRef.current && lastFocusedNodeRef.current.isConnected) {
         event.preventDefault();
         lastFocusedNodeRef.current.focus({ preventScroll: true });
       }
     }}
     ```
2. **SVG Quick Status Popover Positioning, Keyboard Entry & Pan Dismissal (`T4A-11`, `T5-02`):**
   - Anchor `DropdownMenuContent` / `PopoverContent` to a virtual measurable ref (`{ getBoundingClientRect: () => activeSvgNodeEl.getBoundingClientRect() }`) with `side="top"`, `align="center"`, `sideOffset={8}`, `avoidCollisions={true}`, and **`collisionPadding={12}`** so edge nodes on `375px` mobile viewports never clip horizontally and top-edge nodes flip cleanly to `side="bottom"`.
   - Subscribe to `CourseTreeCanvas`'s `onUserInteract` (wheel, drag-pan, pinch-zoom) to close the popover immediately so it never floats detached mid-air.
   - When triggered via keyboard (`M` or `Shift+F10`), focus the currently active `DropdownMenuRadioItem` (`Todo` / `Learning` / `Done` / `Skipped`); on selection or `Escape`, return focus to the `<g>` node via Rule #1.
3. **Preserving 2-Finger Pinch-Zoom Inside Viewer & Preview Modals (`allowPinchZoom`):**
   - Radix `Dialog` uses `react-remove-scroll` to lock background scrolling, which blocks multi-touch `touchmove` events unless **`allowPinchZoom={true}`** (or container `RemoveScroll` shard inclusion) is enabled. Without this, `useTouchPinchZoom` (PDF, DOCX, Slides, Spreadsheet) and `useCanvasViewport` (`ImageViewerView`, `ImageLightboxModal`) will freeze 2-finger pinch gestures on iOS/Android. Always pass `allowPinchZoom` on `MaterialViewerModal` and `ImageLightboxModal` roots while keeping `touch-none overscroll-none` on the backdrop scrim.
4. **LIFO `Escape` Peeling Inside Full-Height Workspaces (`T5-06`, Surface #26 `ViewerShell`):**
   - Inside `MaterialViewerModal` (`DialogContent`), intercept `onEscapeKeyDown` to peel transient inner layers in strict LIFO order before closing the modal:
     1. Active inline `ViewerPageNav` numeric input (`isEditing === true` → revert draft, exit edit mode, focus readout button, `event.preventDefault()`).
     2. Open `ViewerSearchBar` floating pill → close search pill, `event.preventDefault()`.
     3. Child `Sheet` (`15c–15f` Outline / TOC / Speaker Notes) → Radix nested `Dialog` handles automatically when mounted as a child `Sheet`.
     4. Active 4-corner stage fullscreen (`document.fullscreenElement`) → `document.exitFullscreen()`, `event.preventDefault()`.
     5. Expanded full-viewport shell (`isExpanded === true`) → restore standard modal frame, `event.preventDefault()`.
     6. Close `MaterialViewerModal`.
5. **Blocking Global `Cmd/Ctrl+K` & `/` Over Active Exams & Blocking Workspaces (`SEAM-C1`):**
   - Keep Phase 3's blocking-modal check when wiring `CommandDialog`: suppress global `Cmd/Ctrl+K` and `/` shortcuts whenever `AssessmentRunnerModal` (`active` or `review` phase), `AssessmentBuilderModal`, `MaterialViewerModal` (where `Cmd/Ctrl+F` or toolbar Search owns find), or any `AlertDialog` confirmation is open.
6. **Command Palette (`CommandDialog`) Lazy Indexing, Direct-Match Ranking & Truncation Notice (`T4A-13`, `T5-04`):**
   - Do **not** build or filter the search corpus while `open === false` (`if (!open) return null;` wrapper before computing index items).
   - Index all **5 entity tiers**: `Courses`, `Chapters`, `Lessons`, `Supplements`, and **`Materials` (`LessonResource` across base syllabus + `UserCourseOverlay`)**.
   - Use custom scoring (`shouldFilter={false}` on `Command` with deterministic Trillis ranker) so direct `title` and `code` prefix/substring hits always outrank inherited `course.department` matches (preventing a search for `"Computer Science"` from filling all 18 slots with every child node of one course).
   - When total matches `N > 18`, render a subtle sticky footer inside `CommandList`: `"Showing top 18 of {N} matches — keep typing to narrow"`.
7. **Dual-Scope RTL `<DirectionProvider>` Separation (`T5-13`, `T1-06`, `T5-15`):**
   - Wrap the application root in Radix `<DirectionProvider dir={uiDir}>` driven by the UI chrome locale (`en` → `'ltr'`, `ar` → `'rtl'`).
   - Inside `CoursePage` and `CourseEditorPage` preview/syllabus content areas, resolve **course content direction** independently via `resolveCourseContentDir(course)` (`course.dir` / `course.locale` / title BiDi heuristic) so an Arabic-UI student studying an English course still gets an LTR `CourseTreeCanvas` (`layoutCourseTree(course, { rtl: false })`) and LTR syllabus prose while global navigation, sheets, and dialogs remain RTL (and vice versa).

---

## 2. Structural UX Fixes, Bad UX to Retire & Accessibility Contracts

### 2.1 Bad UX Patterns to Remove or Replace in `ui-rebuild`

1. **Retire Buried `Import Course` Flow (`T5-08`):** Today, a student holding a classmate's `.course.zip` must click `+ New Course` (`/editor/new`) just to find `Import Course`. In `ui-rebuild`:
   - Expose **`Import Course`** directly on `CatalogPage` (Surface #1: inside the bottom dashed Create/Import/Backup dropzone, inside a split/dropdown option or secondary CTA beside `+ New Course`, and prominently inside the Empty Catalog state).
2. **Retire Premade vs. Custom Course Conflation (`T5-11`, `T1-05`):** Today, `CourseCard` shows identical `Edit` and `Delete` trash icons on bundled premade courses and user courses, and saving notes mutates a hidden full copy of the premade course. In `ui-rebuild`:
   - **Premade Courses (`origin.kind === 'premade'`):** Show a subtle `Premade` pill. Study notes and `"Add Personal Material"` save seamlessly into the user's **Personal Overlay**. Replace direct structural `Edit` with **`Fork a Copy`** (explaining *"Create your own editable copy of this syllabus"*), and replace destructive `Delete` with **`Hide from Catalog`** (restorable anytime from the Catalog filter/footer).
   - **User & Forked Courses (`origin.kind === 'user' | 'forked'`):** Show direct **`Edit Course`** and **`Delete Course`** actions (plus a subtle `"Forked from {sourceTitle}"` provenance subtitle when `origin.kind === 'forked'`).
3. **Retire JS `ResizeObserver` Two-Pass Label Flicker in `ProgressStrip` (`T4A-14`):**
   - Replace `ProgressStrip.tsx`'s `ResizeObserver` + `scrollWidth > clientWidth` compact-level state machine with pure CSS container queries (`@container` on the strip wrapper hiding verbose labels below `@[520px]`/`@[380px]`) so toggling a lesson status never causes a 2-render label flash.
4. **Retire Separate `"Clear"` Button Workaround on Optional Term Selection (`T5-18`):**
   - Use a clearable single-choice segmented/chip control (`Term 1` · `Term 2` · `Term 3` · `Term 4` where clicking the active chip deselects back to `Unspecified`, or includes an inline `None` segment) instead of radio inputs + a detached `"Clear"` link.

### 2.2 Mandatory Screen-Reader & Keyboard Contracts Across Rebuilt Surfaces

- **Bookmark Toggle (`T5-11`, Surfaces #48 & #49):** Always render `<button type="button" aria-pressed={isBookmarked} aria-label={t('course.bookmarkToggle', { title: course.title })}>`.
- **Timed Exam Countdown Milestone Announcements (`T5-07`, Surface #25 `AssessmentRunnerModal`):**
  - Render the visible timer pill with `role="timer"` and `aria-atomic="off"` (never `aria-live` on the per-second visible counter).
  - Mount a separate sibling `<span className="sr-only" aria-live={urgent ? 'assertive' : 'polite'}>` that announces **only discrete milestones**: `5 minutes remaining`, `1 minute remaining`, and `10 seconds remaining — exam will auto-submit`.
- **Error Boundary Recovery Surface (`T5-09`, Surface #9):**
  - Wire Surface #9 to Phase 3's dependency-free recovery actions: (1) **`Export Emergency Backup (.json)`** (dumps raw `trillis_v3` IndexedDB metadata/JSON + `localStorage` keys), (2) **`Reload App`**, (3) **`Return to Catalog`**, and (4) two-step **`Reset Local Data (Safe Mode)`** behind explicit confirmation.
- **Strict Token & Focus-Ring Discipline (`T6-09`):**
  - Zero ad-hoc Tailwind palette utilities (`from-violet-600`, `slate-*`, raw hex) outside token definitions; every interactive element (`<button>`, `<a>`, `<g role="button">`, summary/disclosure, card link) must inherit the `2.5px` `--focus-{default,chapter,lesson,supplement}` focus ring (`UI-Component-Checklist.md` §2.4).
- **Real-Browser Playwright + `@axe-core/playwright` Suite (`T6-01` Post-Phase 3 Target):**
  - As `ui-rebuild` completes each surface group, build the real-browser Playwright suite (`tests/playwright/`) covering Light + Dark themes, `375px` / `768px` / `1280px` viewports, LTR (`en`) + RTL (`ar`) layouts, SVG keyboard focus restoration, pinch-zoom regressions, and automated zero-violation `AxeBuilder` WCAG 2.1 AA checks on every primary route and modal.

---

## 3. Patch-Ready Additions & Updates for `UI-Component-Checklist.md`

Apply the following **4 patch blocks** directly to `docs/UI-UX rebuild/UI-Component-Checklist.md` on `ui-rebuild` during the Final Closeout Wave:

### Patch A — Goal 5 Surfaces: Google Sync, Drive Storage, Conflicts & Premade Overlay vs. Fork (`T5-17`, `T5-11`)

Add **5 new surfaces** (`#57`–`#61`, expanding the checklist from 56 to 63 surfaces alongside Goal 12's `#62`–`#63`) and extend Surface `#10` (`Top Navigation Bar`), Surface `#14` (`Course Item Detail Surface`), Surface `#19` (`Export Course Dialog`), Surface `#48` (`Catalog Grid / Course Card`), and Surface `#53` (`Materials List`):

- **Extend Surface #10 (`Top Navigation Bar`):** Add compact **Sync & Account Trigger** pill beside Theme/Language utilities showing live state icon (`CloudOff` Local-only · spinning `RefreshCw` Syncing · `CloudCheck` Synced · `CloudAlert` Offline queued / Auth expired / Conflict).
- **New Surface #57 (Group 7 — Floating Popovers): `Account, Sync Status & Storage Health Popover`** — Anchored to the Top-Nav Sync Trigger on `--elevated`:
  - Signed-out state: calm local-first reassurance (*"Saved in this browser"*, IndexedDB `Persisted` / `Eviction-risk` badge from `getStorageHealth()` + `"Enable Persistent Storage"` button if unpersisted) and **`Sign in with Google to Sync`** CTA.
  - Signed-in state: Google avatar/email, last synced relative timestamp + **`Sync Now`** action, toggle for **`Back up uploaded files to Google Drive` (`drive.file`)**, local cache + Google Drive storage usage bar (`RemoteFileQuota`), and **`Disconnect Google Sync`** (preserving local data).
- **New Surface #58 (Group 4 — Compact Utility Dialogs): `Google Drive Sync Setup & Privacy Dialog`** — Transparent first-time opt-in modal explaining the two zero-cost scopes in plain student language (`drive.appdata` private progress/notes JSON + `"Trillis Study Files"` folder via `drive.file`—Trillis cannot see any other Drive files), standalone-PWA redirect notice, and `Connect Google Drive` CTA.
- **New Surface #59 (Group 4 — Compact Utility Dialogs): `Course Sync Conflict Resolution Dialog`** — Triggered only when two devices make concurrent incompatible structural edits to the *same* user/forked `CourseDefinition`: shows side-by-side `"This Device"` vs. `"Google Drive"` last-modified timestamps and chapter/item counts with 3 clear choices: **`Keep This Device`**, **`Keep Google Drive`**, or **`Keep Both (Save Mine as Fork)`** (recommended safe default).
- **New Surface #60 (Group 8 — In-Page Containers / Badges): `Premade Overlay Banner, Personal Material Row & Fork Action Strip`** —
  - Inside `Course Header (#49)` and `Course Item Detail Surface (#14)` on premade courses: subtle `"Premade Syllabus"` badge; separate read-only `"Syllabus Notes"` (when authored by course creator) from editable `"My Study Notes"` (`UserCourseOverlay`); allow **`+ Add My Material / Note`** directly inside the detail drawer without leaving study mode; show a non-intrusive `"Syllabus updated to v{N}"` info pill when upstream updates arrive (plus collapsible `"Unlinked Notes"` drawer recovery if an upstream update removed an annotated lesson); and provide an explicit **`Fork a Copy`** button whenever the student wants to edit chapters or lessons in `CourseEditorPage`.
- **New Surface #61 (Group 3/8 — Material Row & Export Extensions): `File Storage Source & Offline Cache Indicators`** —
  - On `Material Row (#3.2 / #53)` and `File Dropzone (#4.3)`: micro-indicator distinguishing `Local` (browser only), `Drive` (backed up in `"Trillis Study Files"`, cached locally), and `Drive (Cloud — tap to download)` with determinate download progress and optional `"Available offline"` pin.
  - On `Export Course Dialog (#19)`: explicit pre-export warning callout when any referenced `local` file is missing/evicted or any `remote` Drive file is offline/uncached (`T1-02`), plus an opt-in checkbox `"Include my personal overlay notes & materials"`.

### Patch B — Goal 11 Updates: Arabic Typography, Logical CSS/RTL Rules, Drawer Slide Fix & Language Switcher (`T5-13`, `T4B-16`, `T5-16`)

1. **Update §2.3 Typography (`UI-Component-Checklist.md:L359-L389`) — Harmonized Arabic Font Pairing:**
   - **Arabic Primary UI & Reading Font (paired with `DM Sans`):** **`IBM Plex Sans Arabic`** (`400` / `500` / `600` / `700`) — modern Loop-less/Naskh-balanced technical clarity, crisp small-size hinting at `12–14px`, and natural harmony alongside KaTeX math and `JetBrains Mono`.
   - **Arabic Roadmap & Display Font (paired with `Fredoka`):** **`Readex Pro`** (`500` / `600` / `700`; fallback `Cairo`) — friendly geometric terminals matching `Fredoka`'s approachable rounded silhouette inside SVG roadmap nodes and page headers.
   - **Arabic Type Scale Rules (`:lang(ar)` / `[dir="rtl"]`):**
     - Force **`letter-spacing: 0`** across all headings, micro-labels, and uppercase tokens (never apply negative tracking `-0.25px` or positive `tracking-wider` to cursive Arabic ligatures).
     - Increase line-height by `+2px` on `body-md` (`14px / 23px`), `body-sm` (`13px / 21px`), and `label-sm` (`12px / 18px`) so Arabic vocalization marks (tashkeel) and tall ascenders/descenders never clip.
     - Support standard Western Arabic numerals (`0–9`) by default in technical/math contexts (`tabular-nums`) while normalizing Eastern Arabic digit keyboard input (`٠–٩` → `0–9`) in numeric/date/slug fields.
2. **Update §2.4 Motion (`UI-Component-Checklist.md:L410`) — Fix Hardcoded LTR Drawer Transform:**
   - *Replace:* ``- `drawer` (`260ms`): slide-over drawers (`translateX(100%) ↔ 0`) paired with a synchronized `220ms` scrim fade.``
   - *With:* ``- `drawer` (`260ms`): direction-aware logical slide-over drawers (`inline-end` panel: `translateX(100%) ↔ 0` in LTR, `translateX(-100%) ↔ 0` in RTL; `inline-start` side pane: `translateX(-100%) ↔ 0` in LTR, `translateX(100%) ↔ 0` in RTL) anchored via `inset-inline-end-0` / `inset-inline-start-0`, paired with a synchronized `220ms` scrim fade.``
3. **Add §2.5 Logical CSS & BiDi Isolation Rules (Mandatory Across All 63 Surfaces):**
   - **Zero physical horizontal utilities in layout/chrome:** Use Tailwind v4 logical classes exclusively: `ms-*`/`me-*` (not `ml-*`/`mr-*`), `ps-*`/`pe-*` (not `pl-*`/`pr-*`), `start-*`/`end-*` (not `left-*`/`right-*`), `border-s`/`border-e` (not `border-l`/`border-r`), `rounded-s-*`/`rounded-e-*`, and `text-start`/`text-end`.
   - **Directional Icon Mirroring:** Apply `rtl: -scale-x-100` (or `rtl:rotate-180` for pure horizontal arrows) strictly to directional navigation/flow icons (`ArrowLeft`, `ArrowRight`, `ChevronLeft`, `ChevronRight`, `PanelLeft`, `Undo2`, `ExternalLink`), **never** to checkmarks (`SquareCheck`), clocks, media transport icons (keep media timelines LTR or mirror consistently per platform convention), or symmetrical badges.
   - **Mandatory `dir="ltr"` BiDi Isolation:** Always set `dir="ltr"` (and `unicode-bidi: isolate` on inline spans) on:
     - All KaTeX math wrappers (`.math-inline`, `.math-display`, `.katex` — `T3A-14`, `T5-14`)
     - Code blocks, syntax-highlighted viewers, JSON source tabs, and `<kbd>` shortcuts (`SEAM-D3`)
     - Segmented date inputs (`DD / MM / YYYY` — `T5-14`), URL inputs, course slugs, course codes (`CS 204`), and file paths/extensions (`T4B-16`)
4. **Add UI Language Switcher & Per-Course Content Direction Controls:**
   - **Top Navigation Bar (Surface #10) / Utility Menu:** Add compact **`EN` / `ع`** Language Switcher toggling app UI chrome (`<html lang="en|ar" dir="ltr|rtl">`) immediately without reload.
   - **Course Metadata Card (Surface #52):** Add **`Course Language / Reading Direction`** selector (`Auto-detect` · `Left-to-Right (LTR)` · `Right-to-Left (RTL)`), decoupled from UI chrome language, plus full Unicode/Arabic slug preview (`T1-06`, `T5-15`).

### Patch C — Goal 12 Additions: Non-Forcing Onboarding ("New to Trillis?"), About Us & FAQ (`T5-12`, `T5-08`)

> **Core Onboarding Rule (LOCKED):** **Zero forced tutorial pop-up modals, zero coachmark dark-scrim tours, and zero nag banners.** Eliminate cold-start friction directly in the UI and offer calm, opt-in entry points.

1. **Cold-Start Entry Points (Surfaces #1, #48, #50):**
   - **Catalog Hero (`Surface #48`):** Place a calm inline secondary link/chip beside the hero subtitle: **`New to Trillis? Quick Start →`** (linking to `/docs/quick-start`, accompanied by **`Import Course`** in the action bar/dropzone).
   - **Course Tree Toolbar (`Surface #50`):** Retain a crisp, single-line contextual interaction legend (`Click to inspect · Shift+Click to mark done · Right-click or M for status`) so tree gestures are self-discoverable without tutorials.
   - **Actionable Empty States (`#4.3 Empty State Block`):** Empty Catalog offers 3 side-by-side actions (`+ Create Course`, `Import .course.zip / .json`, `Restore Sample Courses`); Empty Bookmarks explains how to bookmark from any Course Card; Empty Filter matches offer a 1-click `Reset Filter` trigger.
2. **Add Two New Content Pages to Group 1 (`#62 About Us Page` & `#63 FAQ Page`), Sharing `ContentPageLayout` + `ContentSection` (`Surface #56`) and Linked in Catalog Footer (`Quick Start` · `Data Formats` · `About Us` · `FAQ`):**
   - **Updated Surface #6 — `Quick Start Guide Page` (`/docs/quick-start`) IA Outline:**
     - *Hero Jump-In Card:* `Open GUIDE101 Walkthrough` · `Import a Course` · `Create New Course`.
     - *Sections (Sticky TOC):* (1) Browsing & Filtering Courses, (2) Visual Roadmap Tree vs. Syllabus Checklist, (3) Tracking Progress & Inline LaTeX Study Notes, (4) Opening Files in the 14 Native Viewers, (5) Taking & Building Interactive Assessments, (6) Premade Personal Overlays vs. Forking & AI Course Generation, (7) Optional Google Drive Sync & Portable ZIP Backups, (8) Keyboard Shortcuts Cheat Sheet.
   - **New Surface #62 — `About Us Page` (`/about`) IA & Content Outline:**
     - *Eyebrow & Lead:* `"About Trillis — Built for deep, structured university study."`
     - *Section 1 — Inspiration & Purpose:* Inspired by `roadmap.sh`'s visual prerequisite clarity, purpose-built as a personal course workspace combining prerequisite trees, checklists, offline native viewers, and KaTeX assessments.
     - *Section 2 — Local-First & Zero-Lock-In Privacy:* Works 100% offline in your browser with zero mandatory sign-up, zero telemetry, and open `.course.zip` / `.json` formats.
     - *Section 3 — Bring-Your-Own-Cloud (\$0 Architecture):* Optional Google Sync stores data directly in *your own* Google Drive (`drive.appdata` & `"Trillis Study Files"`), never on proprietary servers.
     - *Section 4 — Bilingual, Accessible & Open Source:* First-class English + Arabic/RTL support, keyboard-first navigation, and community premade course contributions (`CONTRIBUTING_COURSES.md` + GitHub link).
   - **New Surface #63 — `FAQ Page` (`/faq`) IA & Content Outline (TOC-grouped `ContentSection` cards with `shadcn/ui` `Accordion` Q&A items):**
     - *Category 1 — Privacy, Storage & Google Sync:*
       - *Do I need an account to use Trillis?* (No—100% functional locally out of the box.)
       - *Where are my courses, progress, and uploaded files stored?* (Browser IndexedDB by default; optionally synced to your personal Google Drive.)
       - *Can Trillis read my other Google Drive files?* (No—`drive.appdata` is an isolated app container and `drive.file` accesses *only* files uploaded or picked through Trillis.)
       - *What happens if I clear my browser cache or use Safari?* (Enable Persistent Storage or Google Drive Sync, or export `.course.zip` / progress `.json` backups.)
     - *Category 2 — Studying, Premade Courses & Viewers:*
       - *What happens when I add notes or personal files to a Premade Course?* (Saved in your Personal Overlay so you never lose your notes when the premade syllabus updates; click `Fork a Copy` if you want to edit chapters/lessons.)
       - *Which file types open natively inside Trillis?* (All 14 stages: PDF, DOCX, PPTX, EPUB, XLSX/ODS/CSV/TSV, Video, Audio, Images/SVG, Markdown, Jupyter `.ipynb`, Code/Text, Sandboxed HTML, YouTube/Vimeo/Drive/OneDrive embeds.)
     - *Category 3 — Authoring, Sharing & Languages:*
       - *How do I share a course (including uploaded PDFs/slides) with classmates?* (Use `Export Course (.course.zip)`—even Drive-backed files pack into a standalone offline archive.)
       - *Can I generate a course or practice exam using ChatGPT / Gemini / Claude?* (Yes—copy the ready-made v3 schema prompts from `/docs/data-formats`.)
       - *Can I use Trillis in Arabic while studying an English course (or vice versa)?* (Yes—app UI language and per-course reading direction are completely independent.)

### Patch D — Locked `"Term"` Nomenclature (§3.3 / §3.4) & `AGENTS.md` / `DESIGN.md` Contract Reconciliation (`T5-18`, `T5-19`)

1. **Update `UI-Component-Checklist.md:L509` (§3.3 Single-Choice Selector) to Locked `"Term"` Nomenclature:**
   - *Replace:* ``- [x] **Single-Choice Selector (Required & Optional)** — Single-choice selection control supporting both mandatory choices and optional/clearable choices (e.g., Semester: Fall / Spring / Summer / Winter, where "unspecified" is valid without forcing a clearable-radio workaround).``
   - *With:* ``- [x] **Single-Choice Selector (Required & Optional)** — Single-choice selection control supporting both mandatory choices and optional/clearable choices (e.g., **Term**: `Term 1` / `Term 2` / `Term 3` / `Term 4`, where clicking the active choice or selecting `"Unspecified"` clears the value cleanly without a separate `"Clear"` button workaround; `"Term"` nomenclature is canonical across all UI and v3 schemas, never `"Semester"` or seasonal `"Fall / Spring / Summer / Winter"` labels).``
2. **Update `UI-Component-Checklist.md:L524` (§3.4 Metadata Badges & Pills):**
   - Replace `"Term/Semester"` with **`"Academic Year & Term (e.g., Year 2 · Term 1)"`**.
3. **Atomic Doc Reconciliation When `ui-rebuild` Rebases & Merges (`T5-19`):**
   - When `ui-rebuild` merges its new App Shell onto `main`, update **both** `AGENTS.md` §2 and `docs/DESIGN.md` §1/§3.3 in the same commit to prevent future AI agent oscillation:
     - **Navbar Rule (`AGENTS.md` §2 & `DESIGN.md:L26`):** Replace *"Keep `src/components/Navbar.tsx` sticky and dark in both Light and Dark modes"* with *"Keep the sticky Top Navigation Bar (`Navbar.tsx`) theme-adaptive on `--paper` with `1px solid --line` bottom border, pairing `Trillis-Dark-Tile-onlight.svg` in Light mode and `Trillis-White-Tile-ondark.svg` in Dark mode."* (Note: Phase 3 Wave 7 `T6-11` explicitly preserves `assets/Trillis-Dark-Tile-onlight.svg` for this exact component.)
     - **Supplement Tier Icon (`DESIGN.md:L124`):** Replace *"supplements — never `Sparkles`"* with `ui-rebuild`'s canonical 3-tier syllabus icon mapping: **`Layers` (Chapter · Amber)**, **`GitBranch` (Lesson · Burnt Peach)**, and **`Sparkles` (Supplement · Teal)**.
