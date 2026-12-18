# Track T6 Audit Report — Code Hygiene, Reuse-First, Docs Drift & Test Forensics

> **Track:** T6 (`@t6-hygiene`) — Phase 1B-2  
> **Branch / Baseline:** `audit-hardening` (`0cee11b`, `v2.12.0.a`)  
> **Scope:** `src/components/ui/*`, `src/config/*`, `src/index.css`, `src/vite-env.d.ts`, `src/test/*`, `public/favicon.svg`, `public/screenshots/*`, `assets/*`, `docs/*.md`, `package.json`, `eslint.config.js`, `tsconfig.json`, `docs/audit/phase1/00-baseline-metrics.md`, and targeted test forensics (`tests/e2e/*` + failing/high-risk unit tests).

---

## Executive Summary

- **Total Findings:** **14** (`S0: 0`, `S1: 2`, `S2: 8`, `S3: 4`)
- **Baseline Test Suite Health:**
  - **Unit Suite (`npm run test`):** `7 failed / 564 passed` across `81` files (`00-baseline-metrics.md:L24`). In isolated re-runs (`vitest run` on the 3 failing files), **`MaterialViewerModal.test.tsx` passes** (16/16), confirming its failure in full-suite runs is parallel CPU contention on `React.lazy` `PdfViewerView` chunk loading against `findByTestId`'s 1000ms default timeout (`T6-03`). **`viewerFixtures.integration.test.ts`** fails 5/16 tests and violates `docs/CODE_QUALITY.md` §7 (`T6-02`). **`validateCourse.test.ts:L67`** fails `expected 3585 to be 3611` on CS101's bundled `.md` fixture (owned/root-caused in `T1-03`).
  - **E2E Suite (`npx vitest run --config tests/e2e/vitest.config.ts`):** **ALL 7 files fail (`26 failed / 41 passed` across `67` tests)** due to un-updated `Courser -> Trillis` rebrand assertions, the 3rd bundled course (`CS101`), v2.7–v2.12 viewer/drawer/upload behavior updates, and missing `package.json` / CI / `tsconfig.json` wiring (`T6-01`, `T6-04`).
- **45 Baseline Potentially Unused Exports + 2 CSS Variables (`00-baseline-metrics.md:L103,L143-L160`):**
  - **5 true dead runtime functions** (`self: 1`, 0 callers anywhere) + **2 dead CSS variables** (`--viewer-cream-bg`, `--viewer-cream-ink`) + **1 dead `BRAND.mark` property** + **1 orphaned SVG asset** (`assets/Trillis-Dark-Tile-onlight.svg`) (`T6-11`).
  - **40 over-exported internal symbols** (used inside their defining module only; 25 internal helper/constant exports safe to un-export, 15 `src/types/course.ts` sub-schemas best kept exported per `T1-18`) (`T6-12`).

---

## Findings

### [T6-01] All 7 E2E test files fail (26/67 tests) and are disconnected from `package.json`, `AGENTS.md`, and CI
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `package.json:L6-L14`, `tests/e2e/vitest.config.ts:L1-L13`, `tests/e2e/helpers/appHarness.ts:L406-L412`, `tests/e2e/assessmentsAndBackup.e2e.tsx:L138,L325,L1029`, `tests/e2e/catalogNavigation.e2e.tsx:L52,L181,L309,L412`, `tests/e2e/courseEditor.e2e.tsx:L536,L711,L900`, `tests/e2e/courseTreeProgress.e2e.tsx:L258,L898`, `tests/e2e/crossFeatureCombinations.e2e.tsx:L421,L792`, `tests/e2e/materialsAndSecurity.e2e.tsx:L118,L300,L420,L550,L620,L693,L724,L826`, `tests/e2e/realWorldWorkflows.e2e.tsx:L312,L610,L712,L879`
- **Category:** Testing
- **Evidence & Failure Mode:** `package.json:L6-L14` defines `"test": "vitest run"` (which includes only `src/**/*.test.{ts,tsx}` per `vite.config.ts:L33`) and omits any `"test:e2e"` script. Because neither developers nor `.github/workflows/deploy.yml` run `tests/e2e/`, all 7 E2E suites drifted out of sync across v2.7–v2.12 (`26 failed / 41 passed` when executed with `tests/e2e/vitest.config.ts`):
  1. **Stale `"Courser"` rebrand assertions (10 failures):** `catalogNavigation.e2e.tsx:L52,L309,L412`, `courseEditor.e2e.tsx:L536,L711,L900`, `realWorldWorkflows.e2e.tsx:L879` query heading `"Courser"` or text `"Courser"`; `crossFeatureCombinations.e2e.tsx:L792` & `materialsAndSecurity.e2e.tsx:L420` assert `courser.app`; `appHarness.ts:L409` still emits `"Courser text viewer sample content"`.
  2. **Stale 2-course catalog count (2 failures):** `catalogNavigation.e2e.tsx:L181` asserts `"2 results available."` in `SearchModal`, and `realWorldWorkflows.e2e.tsx:L610` deletes 2 courses and expects `"Your course catalog is empty."`, missing the 3rd bundled course (`CS101`, added in v2.9.0).
  3. **v2.7–v2.12 viewer/upload/drawer/canvas behavior drift (14 failures):** `courseTreeProgress.e2e.tsx:L898` and `realWorldWorkflows.e2e.tsx:L712` assert mobile `CourseTreeCanvas` zoom `< 100%` (v2.9/v2.12 intentionally center at `100%`); `courseTreeProgress.e2e.tsx:L258` asserts removed `/About 1\. Foundations/` drawer copy; `assessmentsAndBackup.e2e.tsx:L138,L325,L1029` and `realWorldWorkflows.e2e.tsx:L312` assert old labels (`"Question 4 of 4"`, `"Build / Edit"`, `"Import JSON"`); `materialsAndSecurity.e2e.tsx:L118,L300,L550,L620,L693,L724,L826` and `crossFeatureCombinations.e2e.tsx:L421` fail on v2.11–v2.12 changes (`strict-origin-when-cross-origin` on YouTube, `Wrap` default `false`, Drive/OneDrive links routing to `ConfirmDialog`, direct PDF using `PdfViewerView`, `.html`/`.svg`/`.xml` allowed uploads, `2 MB` text cap).
- **Why Worth Fixing (or Leaving Alone):** A permanently broken 26-failure E2E suite provides zero regression signal during Phase 3 hardening and `ui-rebuild`. Wiring `"test:e2e"` into `package.json`, `AGENTS.md`, and CI while reconciling stale assertions restores full-app integration coverage.
- **Cross-Track Pings:** `@t3a-security` (CI gate alignment with `T3A-10`), `@t4a-study` / `@t4b-authoring` (confirm updated UI labels/flows).

---

### [T6-02] `viewerFixtures.integration.test.ts` violates `CODE_QUALITY.md` §7 and fails 5/16 tests due to broken paths and corrupted MIME string
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/viewer/__tests__/viewerFixtures.integration.test.ts:L32,L130,L151,L254,L257,L267,L435,L489,L713,L723,L769`, `docs/CODE_QUALITY.md:L62`
- **Category:** Testing
- **Evidence & Failure Mode:** `docs/CODE_QUALITY.md:L62` explicitly prohibits making Vitest suites depend on binary fixtures outside `src/`/`public/` (`test-fixtures/`). However, `src/components/viewer/__tests__/viewerFixtures.integration.test.ts` lives inside `src/` (so `npm run test` runs it unconditionally) and reads `test-fixtures/` directly, failing 5 tests right on `main`:
  1. **Stale pre-reorganization subfolder names (`ENOENT`):** `L130` (`video/${fileName}` vs `01-video/`), `L151` (`audio/${fileName}` vs `02-audio/`), `L723` (`code-text/${fileName}` vs `10-code-plain-text/`), and `L769` (`fallback-samples/${fileName}` vs `11-graceful-fallback/`).
  2. **Corrupted MIME string from find-and-replace:** `L254`, `L257`, `L267` pass `'03-image/svg+xml'` instead of `'image/svg+xml'`.
  3. **Missing fixture file:** `L713` asserts `actualFiles.length === 20` in `10-code-plain-text/`, where `autograder-run.log` is missing (actual count is `19`; see also `T1-03` for the `validateCourse.test.ts:L67` `3585 !== 3611` baseline failure).
  4. **Stale `ViewerPageNav` DOM assertions:** `L435` expects `'Chapter 1 of 4'` and `L489` calls `getByText('1 / 5')`, whereas v2.12 `ViewerPageNav` splits `1`, `/`, and `4`/`5` across nested `<span>` nodes.
- **Why Worth Fixing (or Leaving Alone):** Directly breaks `npm run test` on `main` and violates the repository's fixture-isolation guardrail. Moving fixture integration checks behind an explicit opt-in script (outside `src/` or gated by `RUN_FIXTURE_TESTS=1`) and fixing the stale paths/MIME/assertions restores a green `npm run test`.
- **Cross-Track Pings:** `@t1-domain` (`T1-03` owns `autograder-run.log` and `cs101-study-guide.md` byte mismatch in `validateCourse.test.ts:L67`), `@t3b-viewers` (viewer `ViewerPageNav` assertions).

---

### [T6-03] `MaterialViewerModal.test.tsx` PDF lazy-load test flakes on 1000ms `findByTestId` timeout under parallel Vitest contention
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/__tests__/MaterialViewerModal.test.tsx:L221,L232`
- **Category:** Testing
- **Evidence & Failure Mode:** In `00-baseline-metrics.md:L32-L33`, `MaterialViewerModal.test.tsx` fails in full-suite `npm run test` (`117.96s` across 81 files) with `Unable to find an element by: [data-testid="pdf-page-1"]`. When executed in a 3-file run (`npx vitest run ...`), all 16 tests pass in `7.88s` (with the PDF test taking `607ms`). Because `viewerRegistry.ts:L31-L35` loads `PdfViewerView` via `React.lazy`, parallel worker transform/import contention during full-suite runs pushes initial chunk resolution past `@testing-library/react`'s default `1000ms` `findByTestId` timeout.
- **Why Worth Fixing (or Leaving Alone):** Flaky CI/local baseline tests erode trust in `npm run test`. Adding `{ timeout: 5000 }` (or pre-warming/increasing `waitFor` timeout on lazy-viewer mounts) eliminates the race cleanly with zero runtime change.
- **Cross-Track Pings:** `@t3b-viewers` (noted in `T3B-12` alongside `PdfViewerView` chunk size).

---

### [T6-04] `tsconfig.json` excludes `tests/e2e/`, hiding active `TS2322` type error in `appHarness.ts`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `tsconfig.json:L23`, `tests/e2e/helpers/appHarness.ts:L43,L191,L283`
- **Category:** Testing
- **Evidence & Failure Mode:** `tsconfig.json:L23` sets `"include": ["src", "vite.config.ts"]`, completely omitting `tests/`. Running `tsc --noEmit` with `tests/**/*` included fails immediately at `tests/e2e/helpers/appHarness.ts:L283` (`error TS2322`): `vi.spyOn(window, 'open')` (`L191`) is typed against `window.open`'s signature and is not assignable to `openSpy: ReturnType<typeof vi.spyOn>` (`L43`) under `vitest@3.1.4`.
- **Why Worth Fixing (or Leaving Alone):** Type drift in E2E helpers breaks tests silently at runtime or hides invalid fixture shapes after schema updates (especially during the clean-break v3 schema migration). Including `tests` in `tsconfig.json` (or a dedicated `tsconfig.e2e.json` checked by `npm run typecheck`) catches E2E breakage at compile time.
- **Cross-Track Pings:** None.

---

### [T6-05] Critical hooks (`useCourseEditorDraft`, `useEditorNavigationGuards`, `useMaterialsEditorState`, `useCanvasViewport`), `ErrorBoundary`, `scrollLock`, `dialogStack`, and UI primitives lack direct unit tests
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/hooks/useCourseEditorDraft.ts:L1-L674`, `src/hooks/useEditorNavigationGuards.ts:L1-L243`, `src/hooks/useMaterialsEditorState.ts:L1-L455`, `src/hooks/useCanvasViewport.ts:L1-L907`, `src/components/ErrorBoundary.tsx:L1-L67`, `src/lib/scrollLock.ts:L1-L36`, `src/lib/dialogStack.ts:L1-L21`, `src/components/ui/AlertBanner.tsx:L1-L71`, `src/components/ui/DisclosureButton.tsx:L1-L42`, `src/components/ui/SegmentedFilterTray.tsx:L1-L62`, `src/components/ui/__tests__/Primitives.test.tsx:L1-L267`
- **Category:** Testing
- **Evidence & Failure Mode:** Searching all nested `src/**/__tests__/` files reveals **0** direct unit tests for:
  - 4 high-risk hooks totaling `2,279` LOC (`useCourseEditorDraft`, `useEditorNavigationGuards`, `useMaterialsEditorState`, `useCanvasViewport`); only indirect coverage exists through heavy component/E2E renders.
  - `src/components/ErrorBoundary.tsx` (root crash boundary), `src/lib/scrollLock.ts` (including exported `getActiveBodyScrollLockCount` at `L33-L35`, which has 0 callers), and `src/lib/dialogStack.ts` (LIFO `Escape` ordering).
  - `src/components/ui/{AlertBanner,DisclosureButton,SegmentedFilterTray}.tsx` (omitted from `src/components/ui/__tests__/Primitives.test.tsx`).
- **Why Worth Fixing (or Leaving Alone):** Unit-testing pure state/gesture/stack contracts (`scrollLock` ref-counting, `dialogStack` LIFO order, `ErrorBoundary` fallback rendering, `useCanvasViewport` clamping/pinch math, `useEditorNavigationGuards` dirty-state transitions) prevents regressions during Phase 3 refactoring and `ui-rebuild` at far lower cost than full-app DOM tests.
- **Cross-Track Pings:** `@t4a-study` (`useCanvasViewport`, `ErrorBoundary`), `@t4b-authoring` (editor hooks).

---

### [T6-06] Missing failure-scenario tests in storage/fetch repositories (`loadCatalog`, `fetchBundledSampleFile`) and brittle `React.memo` mock in `CoursePage.test.tsx`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/lib/__tests__/localRepositories.test.ts:L27-L180`, `src/store/__tests__/useCourseStore.test.tsx:L183-L195`, `src/lib/__tests__/fileStore.test.ts:L826-L845`, `src/pages/__tests__/CoursePage.test.tsx:L21-L51`, `src/lib/storage/localRepositories.ts:L65-L120`
- **Category:** Testing
- **Evidence & Failure Mode:**
  1. `localRepositories.test.ts` exhaustively tests `loadProgressDetailed` (`missing`, `ok`, `corrupt`, prototype-key poisoning, and `QuotaExceededError` on backup), whereas `loadCatalog()` (`localRepositories.ts:L65-L120`) has **no tests** in `localRepositories.test.ts` or `useCourseStore.test.tsx` exercising `'recovered'` (partial course drop + backup) or `QuotaExceededError` during catalog backup.
  2. `fileStore.test.ts:L826-L845` tests `fetchBundledSampleFile` only with `{ ok: true, blob: ... }`, never testing non-OK HTTP responses (`404`/`500`), network rejections, or SPA `index.html` `200 OK` fallback responses (flagged in `T2-15`).
  3. `CoursePage.test.tsx:L21-L51` wraps `vi.mock('react', ...)` to intercept `React.memo`, coupling test execution to React's internal `memo` wrapper signature and `.displayName` stripping.
- **Why Worth Fixing (or Leaving Alone):** Storage recovery and network fallback bugs cause silent data loss or hung viewers in production. Adding focused failure-mode tests closes verified blind spots.
- **Cross-Track Pings:** `@t2-persistence` (align with `T2-14` / `T2-15`), `@t4a-study` (`CoursePage.test.tsx`).

---

### [T6-07] `src/test/setup.ts` omits `window.scrollTo` and canvas `getContext` stubs, causing noisy test logs and 22-file mock duplication
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/test/setup.ts:L1-L156`, `tests/e2e/helpers/appHarness.ts:L141-L290`
- **Category:** Testing
- **Evidence & Failure Mode:** `src/test/setup.ts` (shared by both unit tests and `tests/e2e/vitest.config.ts:L9`) does not stub `window.scrollTo` or `HTMLCanvasElement.prototype.getContext`. As noted in `00-baseline-metrics.md:L50` and observed in our E2E log (`task-132.log`), test runs emit repeated `Error: Not implemented: window.scrollTo` and `HTMLCanvasElement.prototype.getContext` stderr noise. Meanwhile, `22` test files across `src/` and `tests/e2e/` independently redefine `ResizeObserver`, `IntersectionObserver`, `matchMedia`, or `URL.createObjectURL` mocks.
- **Why Worth Fixing (or Leaving Alone):** Centralizing safe default `scrollTo`, `getContext`, and `ResizeObserver`/`matchMedia` defaults in `src/test/setup.ts` (configurable/spyable per test) eliminates stderr noise and reduces boilerplate across test files.
- **Cross-Track Pings:** None.

---

### [T6-08] `ModalSideDrawer` hardcodes physical `left-0`/`right-0` and `translate-x-full` transforms, blocking Arabic/RTL layouts
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/components/ui/ModalSideDrawer.tsx:L6-L19,L102-L135,L141-L173`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:** `ModalSideDrawer` accepts a physical `side: 'left' | 'right'` prop (`L8`) and hardcodes physical positions (`left-0 border-r` / `right-0 border-l` at `L133-L134`), physical slide transforms (`-translate-x-full` / `translate-x-full` at `L106,L109`), physical text alignment (`text-left` / `text-right` at `L141`), and physical chevrons (`ChevronLeft` / `ChevronRight` at `L164-L166`). In an RTL (`dir="rtl"`) Arabic UI (Goal 11), a `"start"` or `"end"` drawer cannot flip sides or slide directions automatically.
- **Why Worth Fixing (or Leaving Alone):** Directly impacts Goal 11 Arabic/RTL readiness across `AssessmentBuilderModal`, `AssessmentActivePhase`, and all `ViewerSidePane` overlays (`PDF`, `DOCX`, `EPUB`, `PPTX`). Should be updated to logical `start` / `end` semantics (`start-0` / `end-0`, `rtl:`-aware transforms and chevrons) in `ui-rebuild`.
- **Cross-Track Pings:** `@t5-ux` (include in `UI_REBUILD_FEEDBACK.md` RTL checklist alongside `DrawerShell` / §2.4 motion).

---

### [T6-09] Reuse-First violations and token-first drift in `ErrorBoundary`, `QuickStartPage`, `MaterialList`, and `MaterialUploadPanel`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/components/ErrorBoundary.tsx:L43-L57`, `src/pages/QuickStartPage.tsx:L94-L108`, `src/components/MaterialList.tsx:L310-L318`, `src/components/editor/MaterialUploadPanel.tsx:L2,L128-L139,L150,L156-L169`, `src/components/DrawerShell.tsx:L63-L70`
- **Category:** Consistency
- **Evidence & Failure Mode:** Multiple components bypass shared `src/components/ui/` primitives (`CHANGE_PROTOCOL.md` §0) and `DESIGN.md` token rules:
  1. `QuickStartPage.tsx:L101-L107` renders a primary `"Create Course"` `<Link>` using hardcoded Tailwind classes `bg-gradient-to-r from-violet-600 to-purple-600 ... text-white` instead of `buttonClass({ variant: 'primary', size: 'sm' })` (violating `DESIGN.md:L9` token-first rule), and `L94-L100` hand-rolls a secondary `<Link>` instead of `buttonClass({ variant: 'secondary', size: 'sm' })`.
  2. `ErrorBoundary.tsx:L43-L57` hand-rolls raw `<button>` and `<a>` styles without `buttonClass` (`variant="primary"` / `variant="secondary"`) and omits `focus-visible:ring-2` focus indicators.
  3. `MaterialList.tsx:L310-L318` and `MaterialUploadPanel.tsx:L156-L169` hand-roll `role="alert"` danger/warning boxes instead of reusing `AlertBanner` (`src/components/ui/AlertBanner.tsx`). Additionally, `MaterialUploadPanel.tsx:L130` declares an unused `expectedHint?: string` prop on `MaterialUploadPanelProps`, and `L2,L150` imports/renders `<Sparkles>` despite `DESIGN.md:L124` reserving icons cleanly.
  4. `DrawerShell.tsx:L63-L70` (`rounded-lg ... text-[var(--text-primary)]`) vs `DialogHeader.tsx:L56-L63` (`rounded-md ... text-[var(--text-muted)]`) duplicate close `X` button markup with slight visual drift.
- **Why Worth Fixing (or Leaving Alone):** Consolidating `ErrorBoundary`, `QuickStartPage`, and alert boxes onto `buttonClass` and `AlertBanner` fixes missing focus rings, removes hardcoded Tailwind palette leaks, and establishes clean primitive boundaries ahead of `ui-rebuild`.
- **Cross-Track Pings:** `@t4a-study` (`ErrorBoundary`, `QuickStartPage`, `MaterialList`), `@t4b-authoring` (`MaterialUploadPanel`).

---

### [T6-10] `eslint.config.js` globally disables `react-hooks/set-state-in-effect` and 4 `jsx-a11y` rules across the entire codebase
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `eslint.config.js:L17-L23`
- **Category:** Consistency
- **Evidence & Failure Mode:** `eslint.config.js:L18-L23` turns off `'react-hooks/set-state-in-effect'`, `'jsx-a11y/click-events-have-key-events'`, `'jsx-a11y/no-static-element-interactions'`, `'jsx-a11y/no-noninteractive-element-interactions'`, and `'jsx-a11y/media-has-caption'` globally for all `**/*.{ts,tsx}`. While intended for modal backdrops (`ModalShell`, `DrawerShell`) and local media, blanket disabling hides genuine keyboard-inaccessible clickable `<div>`/`<span>` controls and synchronous `setState`-in-`useEffect` cascades in arbitrary components and pages.
- **Why Worth Fixing (or Leaving Alone):** Keeping `eslint` rules active by default and scoping exceptions only to explicit modal/backdrop/media files (or replacing backdrop `<div>`s cleanly) prevents new accessibility regressions in Phase 3 and `ui-rebuild`.
- **Cross-Track Pings:** `@t5-ux` (accessibility gate enforcement).

---

### [T6-11] Dead runtime exports, unused CSS variables (`--viewer-cream-*`), dead `BRAND.mark`, orphaned SVG asset, and constant `flushViewport` flag
- **Severity:** S3
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/index.css:L47-L48,L165-L166`, `src/config/brand.ts:L4`, `assets/Trillis-Dark-Tile-onlight.svg`, `src/components/viewer/image/imageTransform.ts:L49-L53,L68-L89`, `src/components/viewer/markdown/notebookTypes.ts:L185-L193`, `src/data/validateCourse.ts:L31-L33`, `src/components/viewer/viewerRegistry.ts:L9,L91-L171`, `src/components/viewer/MaterialViewerModal.tsx:L108`, `src/components/viewer/shared/ViewerShell.tsx:L18,L34`
- **Category:** Dead-Code
- **Evidence & Failure Mode:** Verified by repository-wide `rg` and AST/usage checks:
  1. **2 unused CSS variables (`src/index.css:L47-L48, L165-L166`):** `--viewer-cream-bg` and `--viewer-cream-ink` have `0` references anywhere in `src/` or `tests/` (`.viewer-tint-cream` at `src/index.css:L430-L432` uses CSS `filter: sepia(...)` instead).
  2. **Dead `BRAND.mark` (`src/config/brand.ts:L4`):** `mark: 'T'` has `0` references anywhere in `src/` or `tests/` (violating `CODE_QUALITY.md:L38`).
  3. **Orphaned asset (`assets/Trillis-Dark-Tile-onlight.svg`):** `0` references in `src/`, `index.html`, `README.md`, or active docs (`CHANGELOG.md` only).
  4. **5 truly uncalled exported functions (`self: 1`, `0` runtime or test callers):** `nextBackdrop`, `clampPan`, and `buildImageTransform` in `imageTransform.ts:L49-L53,L68-L89` (superseded by `canvasViewport.ts`); `getNotebookKernelLabel` in `notebookTypes.ts:L185-L193`; and `getAllLessonIds` in `validateCourse.ts:L31-L33`.
  5. **Dead boolean config (`viewerRegistry.ts:L9,L96-L168`):** `flushViewport: true` is set on all 13 entries in `VIEWER_REGISTRY` and is never `false` for any viewer (`ViewerShell` keeps `flushViewport = false` default only as dead fallback).
- **Why Worth Fixing (or Leaving Alone):** Removing dead variables, properties, and functions satisfies `docs/CODE_QUALITY.md:L38` with negligible regression risk (`0` callers). *(Note: `assets/Trillis-Dark-Tile-onlight.svg` can be deleted or explicitly documented if reserved for external README/press use; `src/components/viewer/code/xmlFormat.ts` is separately flagged in `T3A-16`.)*
- **Cross-Track Pings:** `@t3b-viewers` (noted `imageTransform.ts` dead exports in `T3B-18`).

---

### [T6-12] Classification of 40 over-exported internal symbols and `TrillisLogo` static light-tile colors (`LEAVE-ALONE` boundary)
- **Severity:** S3
- **Disposition:** LEAVE-ALONE
- **Effort / Radius:** XS — Isolated
- **Location:** `src/types/course.ts:L1-L459`, `src/components/ui/TrillisLogo.tsx:L8-L97`, `src/components/viewer/viewerRegistry.ts:L91`, `src/components/viewer/image/imageTransform.ts:L15-L16`, `src/components/viewer/markdown/notebookTypes.ts:L29,L60`, `src/components/viewer/pdf/usePdfDocument.ts`, `src/components/viewer/spreadsheet/xlsxNumberFormat.ts`, `src/components/viewer/spreadsheet/xlsxTheme.ts`, `src/lib/assessmentBuilderUtils.ts`, `src/lib/assessmentExchange.ts`, `src/lib/courseExchange.ts`, `src/lib/courseZip.ts`, `src/lib/fileStore.ts`, `src/lib/materialValidation.ts`, `src/lib/storage/localRepositories.ts:L31`, `src/lib/storage/types.ts`
- **Category:** Dead-Code
- **Evidence & Failure Mode:** Of the 45 baseline symbols flagged in `00-baseline-metrics.md:L143-L160`, **40 are NOT dead code**—they are actively used inside their own defining module (`self >= 2`) and merely carry an unnecessary `export` keyword:
  - **15 symbols in `src/types/course.ts`** (`RESERVED_PROTOTYPE_KEYS`, `CourseYearSchema`, `CourseSemesterSchema`, `StoredFileRefSchema`, `AssessmentQuestionHeaderSchema`, `AssessmentQuestionTypeSchema`, `AssessmentQuestionSchema`, `LessonResourceSchema`, `CustomFieldTypeSchema`, `CustomFieldSchema`, `SupplementSideSchema`, `SupplementSchema`, `SpineSupplementSchema`, `SubLessonSchema`, `ChapterSchema`): composable building-block schemas used to construct `CourseTreeSchema` / `AssessmentSchema` (and useful for clean-break v3 sync/overlay schema composition).
  - **25 internal constants/helpers** across `viewerRegistry.ts` (`VIEWER_REGISTRY`), `imageTransform.ts` (`IMAGE_ZOOM_STEP`, `IMAGE_FIT_PADDING`), `notebookTypes.ts` (`NotebookOutputSchema`, `NotebookCellSchema`), `usePdfDocument.ts` (`MAX_RENDERED_PDF_CANVASES`), `xlsxNumberFormat.ts` (`formatExcelSerialDate`), `xlsxTheme.ts` (`SAFE_HEX6_RE`, `OOXML_INDEXED_COLORS`, `applyOoxmlTint`), `assessmentBuilderUtils.ts` (`generateQuestionId`, `cloneAssessmentQuestion`, `createDefaultQuestion`), `assessmentExchange.ts` (`base64ToUint8Array`), `courseExchange.ts` (`COURSE_EXPORT_FORMAT`, `COURSE_EXPORT_VERSION`, `buildCourseJsonExport`), `courseZip.ts` (`ZIP_COURSE_ENTRY_PATH`, `ZIP_FILES_DIR`), `fileStore.ts` (`FILE_DB_VERSION`, `FILE_STORE_NAME`), `materialValidation.ts` (`RASTER_IMAGE_EXTENSIONS`), `localRepositories.ts` (`isQuotaExceededError`), and `storage/types.ts` (`AssessmentScoreRecordSchema`).
  - Separately, `TrillisLogo.tsx:L29-L51` hardcodes light-tile `#ffffff` / `#1e293b` stops instead of `--logo-*` CSS variables, which is intentional while `Navbar` stays always-dark.
- **Why Worth Fixing (or Leaving Alone):** **Leave `src/types/course.ts` sub-schemas exported** (aligning with `T1-18` so v3 overlay/sync modules can compose them directly) and **leave `TrillisLogo` static light-tile colors alone** while `Navbar` is always-dark (note `ui-rebuild` switches `Navbar` to `--paper`, at which point `TrillisLogo` will swap to theme-aware tokens). Only the internal-only constants (`SAFE_HEX6_RE`, `OOXML_INDEXED_COLORS`, `IMAGE_ZOOM_STEP`, `IMAGE_FIT_PADDING`, `MAX_RENDERED_PDF_CANVASES`, `base64ToUint8Array`, etc.) are worth de-exporting opportunistically if those files are touched.
- **Cross-Track Pings:** `@t1-domain` (aligns with `T1-18`).

---

### [T6-13] CSS token count drift across 4 docs (`88` vs `99` vs `114`) and `00-baseline-metrics.md` table count mismatch (`29` vs `34`)
- **Severity:** S3
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Cross-Cutting
- **Location:** `src/index.css:L6-L240`, `docs/SPEC.md:L9`, `docs/CODE_QUALITY.md:L38`, `docs/DESIGN.md:L9`, `docs/COMPONENTS.md:L182,L205`, `docs/audit/phase1/00-baseline-metrics.md:L101-L105,L108-L141`
- **Category:** Consistency
- **Evidence & Failure Mode:** `src/index.css` defines **114** `:root` custom properties (`L7-L121`) and **114** `.dark` custom properties (`L125-L239`): `15` `--logo-*` variables + `99` semantic UI/viewer variables (`2` of which are unused). Authoritative docs disagree on the count:
  - `docs/SPEC.md:L9` and `docs/CODE_QUALITY.md:L38` still claim **`88`** pairs.
  - `docs/DESIGN.md:L9` and `docs/COMPONENTS.md:L182,L205` claim **`99`** pairs (counting only non-`--logo-*` vars, while `COMPONENTS.md:L193` counts 13 viewer/scrollbar vars inside that 99).
  - Additionally, `docs/audit/phase1/00-baseline-metrics.md:L105` states `(>450 lines, 29 runtime files)`, while its own table (`L108-L141`) lists **34** files.
- **Why Worth Fixing (or Leaving Alone):** Contradictory token counts confuse contributors and automated checks during `ui-rebuild` (which replaces the legacy palette). Updating all doc references once `--viewer-cream-*` is removed establishes a single verified count (`112` total / `97` semantic + `15` `--logo-*`).
- **Cross-Track Pings:** None.

---

### [T6-14] Stale behavioral claims in `docs/COMPONENTS.md`, `docs/DATA_MODEL.md`, and `docs/CONTRIBUTING_COURSES.md`, plus `TrillisLogo` `useId()` colon inconsistency
- **Severity:** S3
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Cross-Cutting
- **Location:** `docs/COMPONENTS.md:L50,L87`, `docs/DATA_MODEL.md:L49`, `docs/CONTRIBUTING_COURSES.md:L6,L43,L99`, `src/components/viewer/ViewerEmbedContent.tsx:L14`, `src/components/ui/TrillisLogo.tsx:L12`, `src/components/ui/TrillisWordmark.tsx:L12`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  1. `docs/COMPONENTS.md:L50` describes `CourseTreeCanvas` as `< sm fit-to-width`, directly contradicting `docs/COMPONENTS.md:L188` and `docs/DESIGN.md:L188` (`Defaults to 100% zoom centered on the central chapter spine ... across desktop, tablet, and mobile`).
  2. `docs/COMPONENTS.md:L87` and `docs/DATA_MODEL.md:L49` document a `5s` embed timeout, whereas `ViewerEmbedContent.tsx:L14` sets `DEFAULT_EMBED_LOAD_TIMEOUT_MS = 10000` (`10s`; see also `T3A-13`).
  3. `docs/CONTRIBUTING_COURSES.md:L43` lists only 11 resource kinds (omitting `'image'`), and `L6,L99` omit `.course.zip` export/import support; `docs/COMPONENTS.md` also omits `src/config/brand.ts` (`BRAND`), `viewerTypes.ts`, `pdfWorkerSetup.ts`, `exampleCourseExport.ts`, and `exampleProgressBackup.ts`.
  4. `TrillisLogo.tsx:L12` uses `useId()` directly without `.replace(/:/g, '')` (unlike `TrillisWordmark.tsx:L12`), leaving SVG `url(#...)` references vulnerable to colon-escaping quirks if ever run under React 18-style `:r*:` IDs.
- **Why Worth Fixing (or Leaving Alone):** Keeping `COMPONENTS.md`, `DATA_MODEL.md`, and `CONTRIBUTING_COURSES.md` aligned with shipped v2.9–v2.12 behavior prevents contributors and Phase 3 implementers from building against outdated assumptions.
- **Cross-Track Pings:** `@t3a-security` (`T3A-13` flags the `10s` vs `5s` timeout).

---

## Appendix — Classification of All 45 Baseline Potentially Unused Exports (`00-baseline-metrics.md:L143-L160`)

| File | Symbol(s) | Classification | Action |
|---|---|---|---|
| `src/components/viewer/image/imageTransform.ts` | `nextBackdrop`, `clampPan`, `buildImageTransform` | **True Dead Code** (`self: 1`, 0 callers) | Delete (`T6-11`) |
| `src/components/viewer/markdown/notebookTypes.ts` | `getNotebookKernelLabel` | **True Dead Code** (`self: 1`, 0 callers) | Delete (`T6-11`) |
| `src/data/validateCourse.ts` | `getAllLessonIds` | **True Dead Code** (`self: 1`, 0 callers) | Delete (`T6-11`) |
| `src/lib/scrollLock.ts` | `getActiveBodyScrollLockCount` | **Untested Test Helper** (`self: 1`, 0 callers) | Keep & add unit test (`T6-05`) |
| `src/types/course.ts` | 15 sub-schemas/constants (`RESERVED_PROTOTYPE_KEYS`, `CourseYearSchema`, `CourseSemesterSchema`, `StoredFileRefSchema`, `AssessmentQuestionHeaderSchema`, `AssessmentQuestionTypeSchema`, `AssessmentQuestionSchema`, `LessonResourceSchema`, `CustomFieldTypeSchema`, `CustomFieldSchema`, `SupplementSideSchema`, `SupplementSchema`, `SpineSupplementSchema`, `SubLessonSchema`, `ChapterSchema`) | **Over-Exported Composable Primitives** (`self >= 2`) | **Keep exported** for v3 schema composition (`T6-12` / `T1-18`) |
| `src/components/viewer/viewerRegistry.ts`, `imageTransform.ts`, `notebookTypes.ts`, `usePdfDocument.ts`, `xlsxNumberFormat.ts`, `xlsxTheme.ts`, `assessmentBuilderUtils.ts`, `assessmentExchange.ts`, `courseExchange.ts`, `courseZip.ts`, `fileStore.ts`, `materialValidation.ts`, `localRepositories.ts`, `storage/types.ts` | Remaining **24** internal constants/helpers/schemas (`VIEWER_REGISTRY`, `IMAGE_ZOOM_STEP`, `IMAGE_FIT_PADDING`, `NotebookOutputSchema`, `NotebookCellSchema`, `MAX_RENDERED_PDF_CANVASES`, `formatExcelSerialDate`, `SAFE_HEX6_RE`, `OOXML_INDEXED_COLORS`, `applyOoxmlTint`, `generateQuestionId`, `cloneAssessmentQuestion`, `createDefaultQuestion`, `base64ToUint8Array`, `COURSE_EXPORT_FORMAT`, `COURSE_EXPORT_VERSION`, `buildCourseJsonExport`, `ZIP_COURSE_ENTRY_PATH`, `ZIP_FILES_DIR`, `FILE_DB_VERSION`, `FILE_STORE_NAME`, `RASTER_IMAGE_EXTENSIONS`, `isQuotaExceededError`, `AssessmentScoreRecordSchema`) | **Over-Exported Internals** (`self >= 2`, 0 external callers) | Opportunistically un-export when files are edited (`T6-12`) |
