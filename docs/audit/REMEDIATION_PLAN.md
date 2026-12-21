# Trillis Phase 3 Remediation Plan & Wave Execution Blueprint

> **Phase:** 2B Master Remediation & Wave Architecture
> **Status:** PROPOSED (Awaiting Human Approval Gate — **zero runtime `src/` edits until `APPROVED`**)
> **Branch:** `audit-hardening` → merges to `main` in Final Closeout Wave → rebases `origin/ui-rebuild`
> **Companion Specs:** [`SYNC_DRIVE_ARCHITECTURE_RFC.md`](./SYNC_DRIVE_ARCHITECTURE_RFC.md) · [`UI_REBUILD_FEEDBACK.md`](./UI_REBUILD_FEEDBACK.md) · [`DASHBOARD.md`](./DASHBOARD.md)

---

## 1. Executive Summary & Audit Reconciliation

Across all 8 Phase 1B discovery tracks (`142` raw findings) and 4 independent Phase 2A adversarial verification clusters (`140` verified + `2` merged + `9` new cross-track seam bugs = **`149` canonical verified cards**: `9` `S0`, `58` `S1`, `66` `S2`, `16` `S3`), every finding has been consolidated into an ordered, zero-overlap plan governed by four locked boundaries:

1. **Goal 5 / 6 / 11 / 12 Phase Boundary (`CHARTER.md` §2):**
   - **Goal 5 (Google Sync & User Drive):** Clean-break v3 schema + async `trillis_v3` IndexedDB + transport-agnostic `SyncProvider` / `RemoteFileProvider` / `AuthTokenProvider` + Google Drive (`drive.appdata` & `drive.file`) + stateless Cloudflare Pages Function PKCE OAuth refresh land headless in **Waves 4–5**; visible account/sync/conflict/quota/overlay UI lands in `ui-rebuild`.
   - **Goal 6 (Cloudflare Pages Prod + GitHub Pages Dev):** `VITE_BASE_PATH` dual builds, `public/_headers` (strict PWA-compatible CSP), `public/_redirects`, base-path-aware `404.html`, and GitHub Actions PR/deploy gates land in **Wave 1** (with Pages Functions OAuth endpoints added in **Wave 5**).
   - **Goal 11 (Arabic & RTL Groundwork):** BiDi `dir="ltr"` isolation on math/code/dates lands in **Wave 3**; Unicode/Arabic-safe v3 schema, per-course `dir`/`locale`, `layoutCourseTree(course, { rtl })` wiring, and `src/i18n/` (`en` + `ar` scaffold + pre-paint `dir`/`lang` sync) land in **Wave 4**; logical CSS, Arabic font pairing, and `EN`/`ع` switcher UI land in `ui-rebuild`.
   - **Goal 12 ("New to Trillis?", About Us & FAQ):** Non-forcing cold-start UX rules and complete IA/content outlines are delivered in [`UI_REBUILD_FEEDBACK.md`](./UI_REBUILD_FEEDBACK.md) §3 Patch C for `ui-rebuild`.
2. **`shadcn/ui` Routing Rule (LOCKED):**
   - Five legacy custom-primitive `FIX-NOW` findings (`T4A-01`, `T5-01` on `useDialogFocus`; `T4A-11`, `T5-02` on `QuickStatusPill`; `T4A-13` on `SearchModal`) are re-routed to **`ROUTE-UI-REBUILD`** alongside `T5-03` (`ModalSideDrawer`), `T5-04` (`SearchModal`), `T5-05` (8 tablists), and `SEAM-D2` (`FormField`) so Phase 3 burns **zero** quota fixing UI primitives that `shadcn/ui` deletes.
   - Conversely, `T2-16` (`NavigationGuardProvider` LIFO guard stack) is **promoted** into **Wave 6** alongside `T4B-02` (React Router Data Router `useBlocker`) and `SEAM-C1` (blocking global `Ctrl+K`/`/` over active exams & modals), keeping all engine, security, viewer, canvas, router-blocker, and exam-shortcut fixes in Phase 3.
3. **Playwright + `axe-core` Timing Rule (LOCKED):**
   - Phase 3 does **not** spend waves rewriting 67 legacy `"Courser"`-era `jsdom` DOM-scraping tests in `tests/e2e/` that v3 async IndexedDB and `ui-rebuild` will supersede. Instead, **Wave 1 (`T6-01`)** replaces the broken 7-file `jsdom` DOM suite with a fast, deterministic **App Integration Smoke Suite** (`tests/e2e/appSmoke.e2e.tsx`) wired into `npm run test:e2e` and CI, while full real-browser E2E + automated WCAG sweeps are routed to **Playwright + `@axe-core/playwright`** alongside `ui-rebuild`.
4. **Disposition Summary (`149` Verified Cards):**
   - **Phase 3 Waves 1–7:** **`121` cards** (`109` `FIX-NOW` + `12` `RFC-SYNC` engine deliverables — `9` `S0`, `52` `S1`, `53` `S2`, `7` `S3`)
   - **Routed to `ui-rebuild` (`UI_REBUILD_FEEDBACK.md`):** **`21` cards** (`0` `S0`, `6` `S1`, `13` `S2`, `2` `S3`)
   - **Kept Intact (`LEAVE-ALONE`):** **`7` cards** (`0` `S0`, `0` `S1`, `0` `S2`, `7` `S3`: `T1-18`, `T2-19`, `T3A-17`, `T3B-19`, `T4A-18`, `T4B-18`, `T6-12`)

---

## 2. Macro Techniques & Approaches ROI Verdict

Every major cross-cluster architectural debate was evaluated against `CHARTER.md` §1.3 (*"Old Resolved Bugs > New Uncaught Ones"*):

| Architectural Area / Technique | Verdict | Risk-vs-Value Justification & Approved Action |
|---|---|---|
| **`useTouchPinchZoom` (Spreadsheets & Scrollable Document/Slide Viewers)** (`T4A-18`, `T3B-07`, `T3B-11`) | **`Keep (LEAVE-ALONE)`** *(with 2 surgical fixes)* | Keeping `useTouchPinchZoom` separate from `useCanvasViewport` preserves native 1-finger momentum scroll, text selection, and scrollbars (`touch-pan-x touch-pan-y` vs. `touch-none`). In PDF/DOCX/Slides, `previewTarget` uses GPU `translate3d`/`scale` with 0 mid-gesture React renders. In `SpreadsheetViewerView`, `liveZoom: true` is intentional because CSS `transform: scale()` breaks `position: sticky` column/row headers, CSS `zoom` breaks Firefox/Safari geometry, and a `<canvas>` grid rewrite destroys table accessibility. Removing per-frame `serializeRowsToCsv` (`T3B-07`) and cancelling post-commit `rAF` (`T3B-11`) in **Wave 3** fixes 100% of real pinch lag at near-zero risk. |
| **`useCourseEditorDraft` State Structure** (`T4B-18`, `T4B-08`, `T4B-09`, `T4B-10`) | **`Keep (LEAVE-ALONE)`** *(with surgical memo/debounce)* | Holding the draft as one immutable `CourseDefinition` in `useState` keeps live SVG preview, Zod validation, import/export, and `MaterialsEditor` aligned on one canonical shape. Rewriting to Zustand, Immer, `react-hook-form`, or a normalized entity store right before `ui-rebuild` redesigns the editor UI adds dependency/boilerplate churn and high regression risk across 20+ editor workflows. Gating collapsed `PrerequisitePicker` option building, debouncing live validation/dirty checks, and memoizing `ChapterEditorCard`/`SupplementEditorCard` (**Wave 7**, `T4B-08`) delivers the responsiveness gains safely. |
| **`CourseProvider` & `ProgressProvider` Context Re-render Scaling Under Live Google Sync** (`T2-11`, `T2-12`) | **`Keep React Context (No External Store Library); Split State/Actions/SyncStatus Contexts`** | Adopting Redux/Zustand/Jotai across the whole app is unnecessary churn for university catalogs (~3–60 courses). However, bundling raw `state`, actions, and sync ticks into a single `Context.Provider` value (`CourseProvider.tsx:L188-L215`, `ProgressProvider.tsx:L402-L451`) *would* cause live Google Sync pulls and `'syncing' -> 'synced'` spinner transitions to re-render active study canvases, exams, and editors. **Approved Wave 5 pattern:** (1) keep `SyncStatusContext` isolated from `CourseContext` and `ProgressContext`, (2) split stable mutation actions (`CourseActionsContext` / `ProgressActionsContext`) from data contexts, (3) short-circuit incoming HLC sync merges that produce zero structural state diff, and (4) expose memoized `computeCourseProgressSummary` selectors (`T2-12`). |
| **SVG `CourseTreeCanvas` + `layoutTree.ts` + `useCanvasViewport`** (`T4A-18`, `T4A-02`, `T4A-07`, `T4A-09`) | **`Keep (LEAVE-ALONE)`** *(with surgical gesture/focus fixes)* | `layoutTree.ts` computes deterministic `<5 ms` layouts for real syllabi and powers lossless SVG download without pulling in 150+ kB DAG/canvas libraries (`reactflow`, `dagre`), while real `<g role="button" tabIndex={0}>` DOM nodes preserve native screen-reader & Tab semantics that HTML5 `<canvas>` loses. Apply only cached gesture geometry (`T4A-02`), keyboard focus auto-pan (`T4A-07`), and primitive stat props (`T4A-09`) in **Wave 7**. |
| **Zero-Dependency OOXML/ODF/EPUB Parsers, `syntaxHighlight.ts`, `mathRender.ts` & Local Vite `?url` PDF Worker** (`T3A-17`, `T3B-19`) | **`Keep (LEAVE-ALONE)`** *(with streaming/XML bounds)* | `pptxParser.ts`, `workbookParser.ts`, `odsParser.ts`, `epubParser.ts`, `syntaxHighlight.ts` (linear `/y` sticky regexes, zero `innerHTML`), `mathRender.ts` (`trust: false`), and local `pdf.worker.min.mjs?url` enforce offline capability and strict CSP (`worker-src 'self'`). Replacing them with SheetJS `xlsx`, Prism/Shiki, or CDN workers bloats bundles by 100–400 kB and expands supply-chain CVE surface. Harden archive/XML/merge bounds in **Waves 2–3** without replacing engines. |
| **Manual `popstate` + Single-Slot `NavigationGuardProvider`** (`T4B-02`, `SEAM-C1`, `T2-16`) | **`Replace`** *(Wave 6)* | `BrowserRouter` processes `popstate` before `useEditorNavigationGuards` runs and `pushState(window.location.href)` pushes the already-changed URL (`S0` data-loss bug), while single-slot `guardRef` cannot guard concurrent Editor + Builder/Runner/Drawer surfaces or `<Link>` clicks. **Replace** with React Router v7 Data Router (`createBrowserRouter` / `createMemoryRouter`) + native `useBlocker` + LIFO guard stack (**Wave 6**; only 10 test files use `MemoryRouter`). |
| **Monolithic `localStorage` Persistence & Position/Title-Derived Rekeyed IDs** (`T1-04`, `T1-05`, `T2-11`) | **`Replace`** *(Waves 4–5 Clean-Break v3)* | Position-derived rekeyed IDs (`${prefix}-ch${order}-${slug}`) break multi-device sync merges, Arabic slugs, and shareable deep links, while copying premade courses into 5 MB `localStorage` blocks upstream updates and triggers `QuotaExceededError`. **Replace** cleanly with opaque stable IDs (`crs_*`/`ch_*`/`lsn_*`/`sup_*`/`res_*`/`q_*`), separated Premade / User / Personal Overlay records, and async `trillis_v3` IndexedDB (**Waves 4–5**). |
| **Legacy Custom Overlay, Focus, Popover, Command & Form Primitives** (`useDialogFocus`, `ModalSideDrawer`, `QuickStatusPill`, `SearchModal`, `FormField`) | **`Replace in ui-rebuild via shadcn/ui (ROUTE-UI-REBUILD)`** | `ui-rebuild` adopts `shadcn/ui` (`Dialog`, `AlertDialog`, `Sheet`, `DropdownMenu`, `Popover`, `CommandDialog`, `Tabs`, `Field`). Patching legacy primitives in Phase 3 is 100% throwaway work; instead, enforce Trillis-specific edge cases (`SVGGElement` `onCloseAutoFocus`, `allowPinchZoom`, LIFO `onEscapeKeyDown`, `<DirectionProvider>`) via [`UI_REBUILD_FEEDBACK.md`](./UI_REBUILD_FEEDBACK.md). |
| **Legacy 7-File `jsdom` `tests/e2e/` DOM-Scraping Suite** (`T6-01`) | **`Replace`** *(Lean Smoke in Wave 1 → Playwright + `axe-core` in `ui-rebuild`)* | Rewriting 26+ failing `"Courser"`-era `jsdom` UI assertions against legacy DOM and v3 async IndexedDB wastes quota on markup about to be deleted. **Wave 1** replaces them with a fast `appSmoke.e2e.tsx` integration smoke gate; full real-browser E2E + automated accessibility testing lands via Playwright + `@axe-core/playwright` with `ui-rebuild`. |

---

## 3. Ordered Phase 3 Fix Waves (Waves 1–7 + Final Closeout Wave)

### Dependency Order Overview

```
Wave 1 (Green Baseline, Supply-Chain CVEs, Static Hosting/CSP & CI — Goal 6)
  └──► Wave 2 (XSS, Sandbox/CSS Sanitizers, Upload Validation & Bounded Archive Streaming)
         └──► Wave 3 (Native Viewer Engines, Media Resilience, Reduced Motion & RTL BiDi Isolation)
                └──► Wave 4 (Clean-Break v3 Schema, Premade Overlay/Fork, Term & i18n/RTL Scaffold)
                       └──► Wave 5 (Async trillis_v3 IDB, GC/Web-Locks Safety & Headless Google Sync/Drive/OAuth)
                              └──► Wave 6 (Data-Router useBlocker, Editor/Assessment S0 Fixes & Crash Recovery)
                                     └──► Wave 7 (Canvas/Editor/Bundle Perf, Unit Tests, Dead Code & Doc Sync)
                                            └──► Final Closeout Wave (Audit Cleanup, Merge main, Rebase ui-rebuild)
```

> **Why this order eliminates double-work:**
> - **Wave 1** turns all test/typecheck/lint/audit/dual-build gates green *first* so Waves 2–7 never commit against broken CI.
> - **Waves 2–3** harden all viewer/sanitizer/archive modules (`Blob` / `ViewerSource` consumers) cleanly *before* domain store changes.
> - **Wave 4** lands the clean-break v3 schema once, so **Wave 5** builds async IndexedDB + Google Sync/Drive directly on v3 entities (zero v2 `localStorage` throwaway fixes), and **Waves 6–7** harden workflows, router blockers, performance, and unit tests directly against final v3 types.

---

### Wave 1 — Baseline Test Unblocking, Supply-Chain CVEs, Static Hosting / CSP & CI Gates (Goal 6)

- **Recommended Execution Mode (Pro Quota-Smart):** **`Orchestrator (Neon Medium + Hydrogen High)`** *(well-specified build, config, Zod v4 API migration across 4 files, hosting headers, and test-harness cleanup).*
- **Included Finding IDs (`13` cards — `0` S0, `9` S1, `3` S2, `1` S3):**
  - `T1-03`, `T1-12`, `T2-07`, `T3A-07`, `T3A-08`, `T3A-09`, `T3A-10`, `T6-01` *(scoped per Playwright rule)*, `T6-02`, `T6-03`, `T6-04`, `T6-07`, `T6-10`
- **Exact Files Touched:**
  - *Modified:* `.gitignore`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `vite.config.ts`, `index.html`, `public/404.html`, `.github/workflows/deploy.yml`, `src/data/courses/bundledSampleFiles.ts`, `src/data/courses/cs101-native-viewer-showcase.ts`, `src/types/course.ts`, `src/lib/storage/types.ts`, `src/lib/storage/localRepositories.ts`, `src/components/viewer/markdown/notebookTypes.ts`, `src/components/viewer/pdf/usePdfDocument.ts`, `src/store/ThemeProvider.tsx`, `src/store/useCourseStore.ts`, `src/store/CourseProvider.tsx`, `src/store/ProgressProvider.tsx`, `src/test/setup.ts`, `src/components/__tests__/MaterialViewerModal.test.tsx`, `tests/e2e/vitest.config.ts`, `tests/e2e/helpers/appHarness.ts`
  - *Added:* `.gitattributes`, `public/sample-courses/native-viewer-showcase/files/cs101-file-d88ed604-autograder-run.log` *(matching `test-fixtures/10-code-plain-text/` content without importing from `test-fixtures/`)*, `public/_headers`, `public/_redirects`, `.github/workflows/ci.yml`, `src/lib/storage/safeLocalStorage.ts`, `tests/fixtures/vitest.config.ts`, `tests/fixtures/viewerFixtures.integration.test.ts` *(moved out of `src/components/viewer/__tests__/`)*, `tests/e2e/appSmoke.e2e.tsx`
  - *Deleted:* `src/components/viewer/__tests__/viewerFixtures.integration.test.ts`, legacy stale `"Courser"`-era `tests/e2e/{catalogNavigation,courseEditor,courseTreeProgress,crossFeatureCombinations,materialsAndSecurity,realWorldWorkflows,assessmentsAndBackup}.e2e.tsx` *(superseded by `appSmoke.e2e.tsx` in Phase 3 and Playwright + `@axe-core/playwright` in `ui-rebuild`)*
- **Key Implementation Notes:**
  1. Upgrade `zod` to `^4.6.7` (`T1-12`, `T3A-07`) across all 4 import sites + add generous `.max()` bounds on arrays/strings/records (including `NotebookDocumentSchema` `cells`/`outputs`/`traceback`), and upgrade `vitest` / transitive dev packages so `npm audit --omit=dev --audit-level=high` reports `0` vulnerabilities.
  2. Author PWA-ready `public/_headers` (`worker-src 'self'`, `manifest-src 'self'`, SHA-256 hash on single pre-paint script, `Referrer-Policy: strict-origin-when-cross-origin`), `public/_redirects` (404 pass-through for `/api/*`, `/assets/*`, `/sample-courses/*`, `/screenshots/*`, `/sw.js`, `/manifest.webmanifest`), `<meta name="referrer">` in `index.html`, `isEvalSupported: false` in `usePdfDocument.ts`, and dynamic `VITE_BASE_PATH`-derived `keep` in `404.html` + multi-param query fix (`T3A-08`, `T3A-09`).
  3. Extract `getSafeLocalStorage()` (`T2-07`) so blocked storage never throws `SecurityError` on property access.
  4. Re-enable `jsx-a11y/click-events-have-key-events`, `no-static-element-interactions`, and `no-noninteractive-element-interactions` in `eslint.config.js` with file-scoped overrides only for modal/drawer backdrop shells and legacy surfaces slated for `shadcn/ui` deletion (`T6-10`).
- **Verification Commands:**
  ```bash
  npm audit --omit=dev --audit-level=high
  npm run typecheck
  npm run lint
  npm run test
  npm run test:e2e
  VITE_BASE_PATH=/ npm run build
  VITE_BASE_PATH=/Trillis/ npm run build
  ```
  *(Plus targeted `npm run test:fixtures` check scoped strictly to the 4 fixed path/assertion categories in `viewerFixtures.integration.test.ts` per `AGENTS.md`.)*
- **Done Criteria:** `0` failing unit tests, `0` failing E2E smoke tests, `tests/` included in `npm run typecheck` with `0` errors, `0` high/critical production `npm audit` advisories, `ci.yml` + `deploy.yml` enforcing full verification + dual `/` and `/Trillis/` builds, and `dist/404.html` verified for both `keep = 0` (`/`) and `keep = 1` (`/Trillis/`).

---

### Wave 2 — Security Boundaries, Active-Markup Sanitizers & Bounded Archive Streaming

- **Recommended Execution Mode (Pro Quota-Smart):** **`Orchestrator (Carbon High + Hydrogen High)`** *(highest-stakes security wave: `Carbon High` plans & audits DOMParser/DOMPurify/ShadowRoot/CSS/ZIP differentials while `Hydrogen High` executes edits and tests at ~24% lower quota cost).*
- **Included Finding IDs (`17` cards — `2` S0, `11` S1, `4` S2, `0` S3):**
  - `T3A-01`, `T3B-01`, `T1-01`, `T3B-13`, `T2-08`, `SEAM-B2`, `T3A-02`, `T3A-03`, `T3B-02`, `T3B-03`, `T3B-04`, `SEAM-B3`, `T3A-04`, `T3A-05`, `T3A-06`, `T1-13`, `T3A-15`
- **Exact Files Touched:**
  - *Added:* `src/lib/boundedZipReader.ts` *(shared streaming byte-capped `@zip.js/zip.js` reader + `AbortSignal` per-chunk abort + XML `<!ENTITY`/`<!DOCTYPE` pre-flight guard)*, `src/lib/cssSanitize.ts` *(comment/hex-escape-normalized inline & stylesheet CSS scrubber)*, `src/components/viewer/shared/viewerProseUtils.ts` *(shared external/`mailto:` `ConfirmDialog` link click handler & leaf-most DOM search match helper)*, plus co-located `__tests__/` files
  - *Modified:* `src/lib/htmlSanitize.ts`, `src/lib/materialValidation.ts`, `src/lib/viewerMagicBytes.ts`, `src/lib/openStoredFile.ts`, `src/lib/courseZip.ts`, `src/lib/courseExchange.ts`, `src/lib/assessmentExchange.ts`, `src/lib/assessmentBuilderUtils.ts`, `src/data/dataFormatsContent.ts`, `src/components/viewer/useStoredFileLoader.ts`, `src/components/viewer/MaterialViewerModal.tsx`, `src/components/viewer/ViewerEmbedContent.tsx`, `src/components/viewer/ImageLightboxModal.tsx`, `src/components/viewer/shared/ViewerErrorCard.tsx`, `src/components/viewer/image/ImageViewerView.tsx`, `src/components/viewer/web/WebMarkupViewerView.tsx`, `src/components/viewer/markdown/markdownRenderer.ts`, `src/components/viewer/markdown/MarkdownViewerView.tsx`, `src/components/viewer/markdown/NotebookViewerView.tsx`, `src/components/viewer/document/docxSanitize.ts`, `src/components/viewer/document/DocxViewerView.tsx`, `src/components/viewer/document/epubParser.ts`, `src/components/viewer/document/EpubViewerView.tsx`, `src/components/viewer/slides/pptxParser.ts`, `src/components/viewer/spreadsheet/workbookParser.ts`, `src/components/viewer/spreadsheet/xmlHelpers.ts`, `src/components/assessment/QuestionHeaderImage.tsx`, `docs/CODE_QUALITY.md`
- **Key Implementation Notes:**
  1. **Eliminate all same-origin `blob:` XSS vectors (`T3A-01`, `T2-08`, `T3A-05`, `SEAM-B2`):** Render `.svg` previews from `data:image/svg+xml;base64,...` (opaque origin on new-tab open), re-wrap object URLs strictly to validated MIME types (minted only for `video`/`audio`/raster `image`/`pdf`), remove `blob:` from global `SAFE_URI_REGEX` in `htmlSanitize.ts` (scoping `allowedBlobUrls` strictly to EPUB `<img src>`), enforce raster magic-byte + MIME re-wrapping in `QuestionHeaderImage` (`T1-13`), guard `ViewerErrorCard` with `normalizeSafeHttpUrl`, and harden `openStoredFile` against `record.blob.type` mismatches.
  2. **Eliminate archive zip-bombs, double-decompression & XML entity bombs (`T3B-01`, `T1-01`, `T3B-13`, `T3B-03`):** Route `.xlsx`/`.ods`, `.docx`, `.epub`, `.pptx`, and `.course.zip` through `boundedZipReader.ts` enforcing entry caps, per-XML-part 25 MB / archive 100 MB actual streamed byte caps, mid-chunk `AbortSignal` cancellation, and `<!ENTITY` rejection before `DOMParser`.
  3. **Harden HTML, Markdown, DOCX, EPUB & Embed isolation (`T3A-02`, `T3A-03`, `T3B-02`, `T3B-04`, `SEAM-B3`, `T3A-04`):** Parse HTML sandbox `srcDoc` via inert `DOMParser` + Standards Mode `<!DOCTYPE html>`, tokenize Markdown math pre-`DOMPurify` with `SANITIZE_NAMED_PROPS: true`, isolate `DocxViewerView` output inside an open `ShadowRoot` blocking external `http(s)://` image beacons across DOCX & EPUB, scrub `position:fixed`/`sticky`/`url()`/`image-set()` uniformly, and add `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"` to `ViewerEmbedContent`.
- **Verification Commands:**
  ```bash
  npm run typecheck && npm run lint && npm run test && npm run test:e2e && npm run build
  ```
  *(Plus scoped fixture tests strictly on affected viewer categories `03-image`, `05-word-epub`, `06-slide-deck`, `07-spreadsheet`, `08-markdown`, `09-jupyter-notebook`, `10-code-plain-text` — **do NOT touch `01-video`, `02-audio`, or `04-pdf`** in Wave 2 per `AGENTS.md`.)*
- **Done Criteria:** All benign XSS probes (SVG new-tab, `<html data-x="<head>">`, Markdown `$...$` inside attributes, DOCX/EPUB `\75 rl(...)` & `position:fixed`, spoofed-header `.xlsx`/`.course.zip` zip-bombs, XML `<!ENTITY` bombs, `malware.exe.`, `probe.svg` as `image/png`, `user@host` URLs) covered by unit tests and passing all gates.

---

### Wave 3 — Native Viewer Engines, Media Resilience, Reduced Motion & RTL BiDi Isolation

- **Recommended Execution Mode (Pro Quota-Smart):** **`Orchestrator (Neon Medium + Hydrogen High)`** *(isolated viewer/player/bidi modules with clear deterministic fixes).*
- **Included Finding IDs (`23` cards — `0` S0, `8` S1, `14` S2, `1` S3):**
  - `T3B-05`, `T3B-06`, `T3B-07`, `T3B-08`, `T3B-09`, `T3B-10`, `T3B-11`, `T3B-12`, `T3B-14`, `T3B-15`, `T3B-16`, `T3B-17`, `T3B-18`, `T3A-11`, `T3A-12`, `T3A-13`, `T3A-14`, `T3A-16`, `SEAM-B1`, `T5-06`, `T5-14`, `SEAM-D1`, `SEAM-D3`
- **Exact Files Touched:**
  - *Modified:* `src/lib/domEvents.ts`, `src/lib/embedResolver.ts`, `src/lib/viewerMagicBytes.ts`, `src/lib/materialValidation.ts`, `src/hooks/useTouchPinchZoom.ts`, `src/hooks/useScrollSpy.ts`, `src/hooks/useEditorScrollJump.ts`, `src/hooks/useCourseEditorDraft.ts`, `src/components/RichMathText.tsx`, `src/components/RichMathText.css`, `src/components/ui/CodeBlock.tsx`, `src/components/ui/ModalSideDrawer.tsx`, `src/components/editor/DateFieldInput.tsx`, `src/components/editor/{ChapterEditorCard,LessonEditorCard,SupplementEditorCard}.tsx`, `src/components/viewer/viewerRegistry.ts`, `src/components/viewer/useStoredFileLoader.ts`, `src/components/viewer/ViewerEmbedContent.tsx`, `src/components/viewer/shared/{ViewerPageNav,ViewerErrorCard,useViewerKeyboardScroll}.tsx`, `src/components/viewer/pdf/{pdfWorkerSetup.ts,usePdfDocument.ts,PdfViewerView.tsx,PdfPageCanvas.tsx}`, `src/components/viewer/slides/{pptxParser.ts,SlideCanvas.tsx,SlideDeckViewerView.tsx}`, `src/components/viewer/spreadsheet/{spreadsheetViewHelpers.ts,workbookParser.ts,odsParser.ts,SpreadsheetViewerView.tsx}`, `src/components/viewer/document/{epubParser.ts,EpubViewerView.tsx,DocxViewerView.tsx}`, `src/components/viewer/markdown/{markdownRenderer.ts,MarkdownViewerView.tsx,NotebookViewerView.tsx,notebookTypes.ts}`, `src/components/viewer/code/CodeTextViewerView.tsx`, `src/components/viewer/code/__tests__/CodeTextViewerView.test.tsx`, `src/components/viewer/player/{useAudioAnalyser.ts,AudioVisualizer.tsx,VideoPlayerView.tsx,MediaControlBar.tsx,PlaybackSpeedMenu.tsx,useMediaPlayback.ts}`, `src/components/viewer/image/{ImageViewerView.tsx,imageTransform.ts}`
  - *Deleted:* `src/components/viewer/code/xmlFormat.ts` (`T3A-16`)
- **Key Implementation Notes:**
  1. **PDF, PPTX & Spreadsheet perf/stability (`T3B-06`..`T3B-12`, `T3B-14`, `T3B-15`):** Split `pdfjs-dist` into a dynamic async chunk (`PdfViewerView.js` `<500 kB`, eliminating the Vite build warning!) and pass `url: source.blobUrl` to `getDocument`; remove `page.cleanup()` races, debounce PDF search, unify cross-span `<mark>` highlighting, store unrotated `scale: 1` page sizes, and use one shared `IntersectionObserver`; cap PPTX/TOC recursion (`MAX_TREE_DEPTH = 32`), lazy-mount slide thumbnails, fix manual-zoom Flexbox clipping, and share `decodeURIComponent` OPC `.rels` resolution; make Spreadsheet `Copy CSV` lazy, cap/deduplicate overlapping merges, project windowed `rowSpan` merges, and trim LibreOffice `.ods` blank styled filler rows/columns.
  2. **Audio/Video, Magic Hints & Inline Escape (`T3B-05`, `T3B-16`, `SEAM-B1`, `T5-06`):** Cache `AudioContext` per `HTMLMediaElement` in a `WeakMap` (closing on init throw), guard mobile video touch scrim & unsupported video-track fallback notice, scan 1024 bytes for `%PDF-` and pass `magicWarning` into `ViewerErrorCard` across all 5 binary viewers, and wire `registerEscapeHandler` into `ViewerPageNav`.
  3. **Reduced Motion & RTL BiDi Groundwork (`SEAM-D1`, `SEAM-D3`, `T3A-14`, `T5-14`, `T3B-17`):** Centralize `prefersReducedMotion()` / `getScrollBehavior()` in `src/lib/domEvents.ts`, enforce `dir="ltr"` + `unicode-bidi: isolate` on KaTeX math, `<pre><code>`, `CodeBlock`, code viewers, and `DateFieldInput`, tag editor title inputs with `data-editor-title-input`, and add paragraph-level `dir="auto"` on EPUB/DOCX prose.
- **Verification Commands:**
  ```bash
  npm run typecheck && npm run lint && npm run test && npm run test:e2e && npm run build
  ```
  *(Confirm Vite `>500 kB` chunk warning on `PdfViewerView.js` is gone; run scoped `test-fixtures/` checks on touched viewer categories.)*
- **Done Criteria:** `PdfViewerView.js` `<500 kB` with zero Vite chunk warnings, zero `AudioContext` leaks, 60 fps spreadsheet scroll/pinch without CSV serialization, accurate PDF/EPUB/DOCX/Notebook search & highlights, and intact RTL BiDi rendering on KaTeX, code, and `DD/MM/YYYY` inputs.

---

### Wave 4 — Clean-Break v3 Canonical Schema, Premade Overlay/Fork Model & i18n/RTL Groundwork (Goals 5 & 11)

- **Recommended Execution Mode (Pro Quota-Smart):** **`Orchestrator (Carbon High + Hydrogen High)`** *(core domain data-model clean break per [`SYNC_DRIVE_ARCHITECTURE_RFC.md`](./SYNC_DRIVE_ARCHITECTURE_RFC.md) §2 — `Carbon High` guarantees cross-repo schema/ID/overlay invariant coherence).*
- **Included Finding IDs (`17` cards — `0` S0, `7` S1, `9` S2, `1` S3):**
  - `T1-04`, `T1-05` *(absorbs `T2-10`)*, `T1-06`, `T1-07`, `T1-08`, `T1-09`, `T1-10`, `T1-11`, `T1-14`, `T1-15`, `T1-16`, `T1-17`, `SEAM-A2`, `T4A-16`, `T5-15`, `T4B-17`, `T4A-17`
- **Exact Files Touched:**
  - *Added:* `src/lib/hlc.ts` *(HLC clock, drift guard & deterministic CRDT merge helpers)*, `src/lib/opaqueIds.ts` *(`crs_*`, `ch_*`, `lsn_*`, `sup_*`, `res_*`, `q_*`, `fil_*` generators & display position-tag formatters)*, `src/i18n/{index.ts,en.ts,ar.ts}` *(lightweight zero-dependency typed i18n dictionary, `"Term"` formatters, `<html lang dir>` sync)*, plus unit test suites
  - *Modified:* `index.html` *(pre-paint `lang`/`dir` sync alongside `.dark`, updating CSP SHA-256 hash in `public/_headers`)*, `src/types/course.ts`, `src/lib/coursePrefix.ts`, `src/lib/courseIds.ts`, `src/lib/courseItems.ts`, `src/lib/courseValidation.ts`, `src/lib/courseZip.ts`, `src/lib/courseExchange.ts`, `src/lib/assessmentExchange.ts`, `src/lib/assessmentBuilderUtils.ts`, `src/lib/assessmentGrading.ts`, `src/lib/weekRange.ts`, `src/lib/layoutTree.ts`, `src/lib/storage/types.ts`, `src/lib/storage/localRepositories.ts`, `src/data/courses/{index.ts,guide101-quick-start.ts,demo201-feature-showcase.ts,cs101-native-viewer-showcase.ts,bundledSampleFiles.ts}`, `src/data/validateCourse.ts`, `src/data/dataFormatsContent.ts`, `src/store/{useCourseStore.ts,CourseProvider.tsx,useProgressStore.ts,ProgressProvider.tsx}`, `src/pages/{CatalogPage.tsx,CoursePage.tsx,CourseEditorPage.tsx}`, `src/hooks/useCourseEditorDraft.ts`, `src/components/{CourseCard.tsx,CourseHeader.tsx,CourseItemDrawer.tsx,MaterialList.tsx}`, `src/components/editor/{CourseMetadataSection.tsx,ChapterEditorCard.tsx,SupplementEditorCard.tsx,EditorCardHeader.tsx,EditorPreviewPanel.tsx}`, `src/components/assessment/AssessmentRunnerModal.tsx`, `src/components/formats/DataFormatsSections.tsx`
- **Key Implementation Notes:**
  1. Implement the complete clean-break **v3 canonical schema** from [`SYNC_DRIVE_ARCHITECTURE_RFC.md`](./SYNC_DRIVE_ARCHITECTURE_RFC.md) §2: opaque immutable IDs (retiring `rekeyCourseContentIdsWithMap`), required `LessonResource.id` (`res_*`) + `assessmentScores` keyed by `resourceId` (`T1-08`, `T4B-17`), discriminated `FileRefSchema` (`local | bundled | remote` + `sha256` — `T1-09`), separated read-only Premade Registry + User/Forked `CourseDefinition` + `UserCourseOverlay` + `forkCourseDefinition` (`T1-05`), HLC stamps + tombstones + CRDT merge reducers (`T1-10`), and locked **`term: 1..4`** nomenclature replacing `semester` everywhere (`T1-11`).
  2. Enforce contiguous `chapter.order` `1..N`, `afterChapterOrder <= chapters.length`, `O(V + E)` DFS multi-hop prerequisite cycle checks (`T1-14`), unified `isSafeHttpUrl` + `.trim()` + structured `weekRange` validation (`T1-15`), shared trackable/leaf-chapter traversal (`SEAM-A2`), and NFC/unrounded/prototype-safe assessment grading (`T1-16`).
  3. Ship Unicode/Arabic slug support + per-course `dir`/`locale`, `src/i18n/` (`en` + `ar` scaffold), script-aware `estimateTextWidth` in `layoutTree.ts`, `layoutCourseTree(course, { rtl })` wiring in `CoursePage` and `useCourseEditorDraft` (`T1-06`, `T4A-16`, `T5-15`), ASCII `files/<fil_id>.<ext>` + NFC `.course.zip` paths (`T1-07`), and updated `GUIDE101` / `DEMO201` / `CS101` / `DataFormatsSections` v3 copy (`T1-17`, `T4A-17`).
- **Verification Commands:**
  ```bash
  npm run typecheck && npm run lint && npm run test && npm run test:e2e && VITE_BASE_PATH=/ npm run build && VITE_BASE_PATH=/Trillis/ npm run build
  ```
- **Done Criteria:** Zero legacy v1/v2 `semester` or `rekeyCourseContentIdsWithMap` callers remain; bundled courses validate cleanly against `CourseDefinitionSchema` v3 without startup Zod re-parse tax; personal notes on premade courses persist to `UserCourseOverlay` without copying premade syllabi; Arabic course titles/slugs, RTL `layoutCourseTree`, and HLC CRDT merge reducers pass dedicated unit tests.

---

### Wave 5 — Async `trillis_v3` IndexedDB Persistence, GC/Multi-Tab Resilience & Headless Google Sync / Drive / Cloudflare OAuth Engine (Goal 5)

- **Recommended Execution Mode (Pro Quota-Smart):** **`Orchestrator (Carbon High + Hydrogen High)`** *(concurrency, IndexedDB transaction lifetimes, Web Locks, GC safety, and Google Drive/Cloudflare PKCE OAuth security).*
- **Included Finding IDs (`16` cards — `4` S0, `6` S1, `6` S2, `0` S3):**
  - `T2-01`, `SEAM-A1`, `T2-02`, `T1-02`, `T4A-10`, `T2-03`, `T2-04`, `T2-05`, `T2-06`, `T2-09`, `T2-11`, `T2-12`, `T2-14`, `T2-15`, `T2-17`, `T2-18`
- **Exact Files Touched:**
  - *Added:* `src/lib/storage/idbV3Database.ts` *(shared connection-cached `trillis_v3` IndexedDB handle + synchronous `waitForTransaction` helper)*, `src/lib/storage/v3Repositories.ts` *(async `user_courses`, `course_overlays`, `progress`, `files_meta`, `files_blobs`, `corrupt_backups`, `sync_meta` repositories + `BroadcastChannel` bus)*, `src/lib/storage/progressReducers.ts`, `src/lib/sync/{types.ts,syncEngine.ts,googleAuthProvider.ts,googleDriveAppDataProvider.ts,googleDriveFileProvider.ts}`, `src/store/{SyncProvider.tsx,useSyncStore.ts}`, `functions/api/auth/google/{_crypto.ts,login.ts,callback.ts,refresh.ts,logout.ts}`, plus comprehensive unit/integration mock-Drive & Pages-Function tests
  - *Modified:* `src/lib/fileStore.ts`, `src/lib/browserDownload.ts`, `src/lib/courseExchange.ts`, `src/lib/storage/{types.ts,localRepositories.ts}`, `src/store/{CourseProvider.tsx,useCourseStore.ts,ProgressProvider.tsx,useProgressStore.ts,ThemeProvider.tsx}`, `src/App.tsx`, `src/pages/{CatalogPage.tsx,CoursePage.tsx,CourseEditorPage.tsx}`, `src/hooks/useCourseEditorDraft.ts`, `src/components/{ExportCourseDialog.tsx,ProgressBackupDialog.tsx}`
- **Key Implementation Notes:**
  1. **Eliminate all 4 `S0` storage/GC/export data-loss bugs (`T2-01`, `SEAM-A1`, `T2-02`, `T1-02`):** Block `garbageCollectFiles` centrally whenever `corrupt_backups` is non-empty (plus latch `hadCatalogRecoveryRef` in `App.tsx`); await/confirm storage writes *before* committing React state or returning `{ ok: true }` (keeping editor dirty and aborting GC/navigation on failure); return `missingFiles` / `warnings` from `buildCoursePackageExport` and surface missing local / offline Drive file warnings + metadata-only file sizes (zero HTTP blob fetches — `T4A-10`) in `ExportCourseDialog`.
  2. **Harden IndexedDB & Multi-Tab Concurrency (`T2-03`..`T2-06`, `T2-09`, `T2-14`, `T2-15`, `T2-17`, `T2-18`):** Attach `waitForTransaction(tx)` synchronously before issuing IDB requests; cache one shared `IDBDatabase` connection and 1-byte `Blob` `structuredClone` probe; expose `getStorageHealth()` + retryable `requestPersist()`; hold editor leases via `navigator.locks` (with `localStorage` fallback + 10-min blob `createdAt` grace window + centralized post-delete GC); sync tabs via `BroadcastChannel` + HLC read-merge-write; reject empty-match `importCourseProgressJson`; preserve first corrupt backup with Download/Clear controls & stacked alerts; reject `text/html` 200-OK responses and dynamically import `bundledSampleFiles.ts` in `fetchBundledSampleFile`; raise `downloadBlob` revocation to `60_000 ms`.
  3. **Implement Headless Goal 5 Sync/Drive Engine & Split Contexts (`T2-11`, `T2-12`):** Implement `AuthTokenProvider` (Cloudflare PKCE Pages Functions + GitHub Pages GIS fallback, standalone-PWA redirect-safe), `GoogleDriveAppDataSyncProvider`, `GoogleDriveFileProvider` (`"Trillis Study Files"` + resumable upload + local LRU cache), `SyncEngine`, isolated `SyncStatusContext`, split state/actions contexts, `1..99%` clamped progress math, and memoized `computeCourseProgressSummary` (with per-chapter status segments for `ui-rebuild`).
- **Verification Commands:**
  ```bash
  npm run typecheck && npm run lint && npm run test && npm run test:e2e && npm run build
  ```
- **Done Criteria:** Synchronous immediate-completion IDB mock tests pass (`T2-03`); dismissing recovery banners or saving another course while a corrupt backup exists deletes `0` files (`T2-01`, `SEAM-A1`); simulated `QuotaExceededError` aborts editor clear/GC (`T2-02`); headless two-client + offline-conflict + `drive.file` + Cloudflare Pages Function AES-GCM cookie tests pass 100%.

---

### Wave 6 — Study, Editor & Assessment Workflow Integrity, Data-Router Navigation Blocker & Crash Recovery

- **Recommended Execution Mode (Pro Quota-Smart):** **`Orchestrator (Neon Medium + Hydrogen High)`** *(well-bounded React Router v7 `useBlocker` migration across 10 test mounts + deterministic React 18 batching/timer/guard fixes).*
- **Included Finding IDs (`21` cards — `3` S0, `8` S1, `9` S2, `1` S3):**
  - `T4B-01`, `T4B-02`, `T4B-06`, `SEAM-C1`, `T2-16` *(promoted)*, `T4A-04`, `T4B-15`, `T2-13`, `T4A-03`, `T5-09`, `T4B-03`, `T4B-04`, `T4B-05`, `T4B-07`, `T4B-09`, `T4B-10`, `T4B-11`, `T4B-12`, `T4B-13`, `T4B-14`, `T4A-15`
- **Exact Files Touched:**
  - *Added:* `src/router.tsx` *(route table factory supporting `createBrowserRouter` in `main.tsx` and `createMemoryRouter` in tests)*, `src/components/ChunkErrorBoundary.tsx`
  - *Modified:* `src/main.tsx`, `src/App.tsx`, `src/lib/dialogStack.ts`, `src/lib/courseValidation.ts`, `src/lib/assessmentBuilderUtils.ts`, `src/context/{navigationGuardContext.ts,NavigationGuardProvider.tsx}`, `src/hooks/{useEditorNavigationGuards.ts,useCourseEditorDraft.ts,useMaterialsEditorState.ts}`, `src/components/{ErrorBoundary.tsx,CourseItemDrawer.tsx,ProgressBackupDialog.tsx}`, `src/components/editor/{CourseMetadataSection.tsx,ChapterEditorCard.tsx,EditorStickyBar.tsx,CustomFieldsEditor.tsx,MaterialsEditor.tsx}`, `src/components/assessment/{AssessmentBuilderModal.tsx,AssessmentRunnerModal.tsx,AssessmentReviewPhase.tsx,AssessmentPreviewPane.tsx,AssessmentResultsPhase.tsx,AssessmentSettingsBar.tsx,QuestionEditorPane.tsx}`, `src/pages/{CoursePage.tsx,CourseEditorPage.tsx}`, plus the 9 `MemoryRouter` unit test files & `tests/e2e/helpers/appHarness.ts`
- **Key Implementation Notes:**
  1. **Fix all 3 `S0` authoring bugs (`T4B-01`, `T4B-02`, `T4B-06`) & `SEAM-C1` / `T2-16`:** Gate destructive `ResourceKind` changes behind `ConfirmDialog` without stripping hints in draft; fix `AssessmentBuilderModal.handleUploadImage` React 18 batched `setDraft` race so uploaded question images are never deleted; migrate to React Router v7 Data Router `useBlocker` + LIFO multi-guard stack in `NavigationGuardProvider` uniformly guarding `CourseEditorPage`, `AssessmentBuilderModal`, `AssessmentRunnerModal` (`T4B-15`), and `CourseItemDrawer` (`T4A-04`) across Browser Back, `<Link>` clicks, and `SearchModal`; block global `Ctrl/Cmd+K` and `/` when blocking modals are open (`dialogStack.hasOpenDialogs()`).
  2. **Crash & Chunk-Load Recovery (`T2-13`, `T4A-03`, `T5-09`):** Add dependency-free `"Export Emergency Backup (.json)"` and two-step `"Reset Local Storage"` with visible `focus-visible:ring-2` buttons to root `ErrorBoundary`, and wrap lazy routes + all lazy `<Suspense>` modals in `ChunkErrorBoundary`.
  3. **Assessment & Editor Reliability (`T4B-03`..`T4B-05`, `T4B-07`, `T4B-09`..`T4B-14`, `T4A-15`):** Wall-clock deadline exam timer with `visibilitychange`/`focus` catch-up; stable identity-key modal initialization (preventing sync/prop-refresh state wipes); clean up leaked IDB blobs on stale imports, unmounted builder, and discarded editor sessions; prototype-safe `getOwn` dictionary reads; synchronous `draftRef` in add handlers; `isSupplementPopulated` delete confirmation; `AssessmentSettingsBar` Title input + numeric bounds; `weekTo` error jump + `CustomFieldsEditor` stable keys; and pre-validation in `ProgressBackupDialog` before showing destructive confirmation.
- **Verification Commands:**
  ```bash
  npm run typecheck && npm run lint && npm run test && npm run test:e2e && npm run build
  ```
- **Done Criteria:** Uploading an assessment header image persists cleanly in IDB (`T4B-06`); Browser Back, `<Link>`, and `Ctrl+K` are deterministically blocked across dirty Editor, Builder, active Exam Runner, and dirty Drawer Notes; simulated background-tab sleep expires timed exams accurately; simulated lazy-chunk failure recovers inside `ChunkErrorBoundary` without crashing the app shell.

---

### Wave 7 — Canvas, Editor & Bundle Performance, High-Risk Unit Tests, Dead-Code Cleanup & Doc Sync

- **Recommended Execution Mode (Pro Quota-Smart):** **`Orchestrator (Neon Medium + Hydrogen High)`** *(or standalone **`Hydrogen High`** if splitting mechanical dead-code/doc/unit-test tasks).*
- **Included Finding IDs (`14` cards — `0` S0, `3` S1, `8` S2, `3` S3):**
  - `T4A-02`, `T4A-07`, `T4A-08`, `T5-10`, `T4A-05`, `T4A-06`, `T4A-09`, `T4A-12`, `T4B-08`, `T6-05`, `T6-06`, `T6-11`, `T6-13`, `T6-14`
- **Exact Files Touched:**
  - *Added:* `src/hooks/__tests__/{useCanvasViewport.test.ts,useCourseEditorDraft.test.ts,useEditorNavigationGuards.test.tsx,useMaterialsEditorState.test.ts}`, `src/lib/__tests__/{scrollLock.test.ts,dialogStack.test.ts}`, `src/components/__tests__/ErrorBoundary.test.tsx`
  - *Modified:* `vite.config.ts`, `src/index.css`, `src/config/brand.ts`, `src/App.tsx`, `src/hooks/{useCanvasViewport.ts,useDrawerNavigation.ts,useStickyHeader.ts,useCourseEditorDraft.ts,useEditorNavigationGuards.ts}`, `src/components/{CourseTreeCanvas.tsx,CourseHeader.tsx,ModalLoadingFallback.tsx,RichMathText.tsx}`, `src/components/ui/TrillisLogo.tsx`, `src/components/editor/{ChapterEditorCard.tsx,SupplementEditorCard.tsx,PrerequisitePicker.tsx,MaterialUploadPanel.tsx,MaterialRow.tsx}`, `src/components/viewer/{viewerRegistry.ts,MaterialViewerModal.tsx}`, `src/data/validateCourse.ts`, `src/pages/{CatalogPage.tsx,CoursePage.tsx,CourseEditorPage.tsx}`, `src/pages/__tests__/CoursePage.test.tsx`, `src/lib/__tests__/{localRepositories.test.ts,fileStore.test.ts}`, `docs/{SPEC.md,CODE_QUALITY.md,DESIGN.md,COMPONENTS.md,DATA_MODEL.md,CONTRIBUTING_COURSES.md,CHANGELOG.md}`, `README.md`
- **Key Implementation Notes:**
  1. **Canvas, Drawer & Editor Performance (`T4A-02`, `T4A-05`..`T4A-09`, `T4A-12`, `T4B-08`, `T5-10`):** Cache viewport rect/padding in `useCanvasViewport` (zero per-frame `getComputedStyle`/`getBoundingClientRect` layout thrash), commit React state on gesture end, and reset `pointersRef` on `blur`/`visibilitychange`/`lostpointercapture`; auto-pan `CourseTreeCanvas` when keyboard focus lands on an offscreen `<g>` node and preserve `React.memo` across unaffected `ChapterNode`/`SupplementNode` items; guard `useDrawerNavigation` against `Ctrl`/`Cmd`/`Alt` modifiers, register `ModalLoadingFallback` on `dialogStack`, and flip `ArrowLeft`/`ArrowRight` under `dir="rtl"`; replace O(N) `useStickyHeader` scroll listeners; memoize editor cards & gate collapsed `PrerequisitePicker`; lazy-load `SearchModal`, `ProgressBackupDialog`, `ExportCourseDialog`, and KaTeX (only when `hasMathDelimiters` matches) + use function-form `manualChunks` in `vite.config.ts`.
  2. **Unit Test Coverage, Dead Code & Authoritative Doc Sync (`T6-05`, `T6-06`, `T6-11`, `T6-13`, `T6-14`):** Add direct unit suites for the 4 core hooks, `ErrorBoundary`, `scrollLock`, `dialogStack`, repository recovery/quota paths, and `fetchBundledSampleFile` 404/HTML-fallback paths (replacing `vi.mock('react')` in `CoursePage.test.tsx`); delete `--viewer-cream-*`, `BRAND.mark`, `getAllLessonIds`, `expectedHint`, and redundant per-entry `flushViewport: true` (**explicitly preserving `assets/Trillis-Dark-Tile-onlight.svg` and `ViewerShell.flushViewport`**); strip colons from `useId()` in `TrillisLogo.tsx`; and synchronize all authoritative docs (`SPEC.md`, `CODE_QUALITY.md`, `DESIGN.md`, `COMPONENTS.md`, `DATA_MODEL.md`, `CONTRIBUTING_COURSES.md`, `README.md`, `CHANGELOG.md`) with the post-Wave-7 v3 codebase.
- **Verification Commands:**
  ```bash
  npm audit --omit=dev --audit-level=high
  npm run typecheck
  npm run lint
  npm run test
  npm run test:e2e
  VITE_BASE_PATH=/ npm run build
  VITE_BASE_PATH=/Trillis/ npm run build
  ```
- **Done Criteria:** Root `index.js` and `/course/:slug` non-math initial bundle load drops substantially (KaTeX deferred until math delimiters appear); all 7 new high-risk unit test suites pass; `0` doc-vs-code token/schema discrepancies across `docs/*.md`.

---

### Final Closeout Wave — Audit Cleanup, `main` Merge & `ui-rebuild` Rebase

- **Recommended Execution Mode (Pro Quota-Smart):** **`Orchestrator (Neon Medium + Hydrogen High)`** *(Step 5 in [`PLAYBOOK.md`](./PLAYBOOK.md)).*
- **Exact Tasks & Files Touched:**
  1. Verify every row in [`DASHBOARD.md`](./DASHBOARD.md) §4–§5 has reached a terminal status (`FIXED`, `ROUTED-TO-UI-REBUILD`, `LEAVE-ALONE`, or `MERGED`).
  2. Export a clean handoff copy of [`UI_REBUILD_FEEDBACK.md`](./UI_REBUILD_FEEDBACK.md) to an external scratch path before removing `docs/audit/` so it is ready to fold directly into `docs/UI-UX rebuild/UI-Component-Checklist.md` on `ui-rebuild`.
  3. Delete the temporary `docs/audit/` workspace and remove temporary audit workspace lines from `AGENTS.md` (§3) and `docs/SPEC.md` (L15); finalize `docs/CHANGELOG.md` (`[3.0.0]` clean-break v3 & security/sync/hosting release entry + `package.json` `"version": "3.0.0"`).
  4. Run full verification (`npm audit --omit=dev --audit-level=high && npm run typecheck && npm run lint && npm run test && npm run test:e2e && VITE_BASE_PATH=/ npm run build && VITE_BASE_PATH=/Trillis/ npm run build`).
  5. Provide exact git commands to merge `audit-hardening` → `main`, rebase `ui-rebuild` onto `main`, and apply [`UI_REBUILD_FEEDBACK.md`](./UI_REBUILD_FEEDBACK.md) §3 Patches A–D onto `docs/UI-UX rebuild/UI-Component-Checklist.md`.

---

## 4. Complete `LEAVE-ALONE`, `DEFERRED`, `ROUTE-UI-REBUILD` & `MERGED` Ledger

### 4.1 Explicit `LEAVE-ALONE` Findings (`7` Cards — Zero Phase 3 Edits)

| Finding ID | Severity | Verified Module(s) | Why Leaving Alone Beats Refactoring (`CHARTER.md` §1.3) |
|---|---|---|---|
| **`T1-18`** | `S3` | `src/types/course.ts`, `src/lib/coursePrefix.ts`, `src/lib/dateValidation.ts` | The 15 exported Zod sub-schemas cost zero bundle bytes, maintain the circular-import firewall between `src/types/` and `src/lib/`, and compose directly into v3 `UserCourseOverlay` and unit tests. |
| **`T2-19`** | `S3` | `src/lib/fileRead.ts`, `src/lib/theme.ts` | `fileRead.ts` has clean, tested 3-tier `Blob` → `FileReader` → `Response` fallbacks with zero casts; `theme.ts` holds exact Light/Dark parity until `ui-rebuild` replaces visual tokens. |
| **`T3A-17`** | `S3` | `src/lib/syntaxHighlight.ts` (932 LOC), `src/lib/mathRender.ts` | Both use linear-time `/y` sticky regexes and React text-node rendering (`trust: false`, zero `innerHTML`). Splitting pure tokenizers adds indirection without benefit; Prism/Shiki adds 60–300 kB and HTML injection surface. |
| **`T3B-19`** | `S3` | `pptxParser.ts`, `workbookParser.ts`, `odsParser.ts`, `epubParser.ts`, `pdfWorkerSetup.ts` | Custom archive parsers and local Vite `?url` PDF worker keep bundles offline-capable and strict-CSP compliant (`worker-src 'self'`) without SheetJS/SDK bloat or supply-chain CVEs (only targeted bounds land in Waves 2–3). |
| **`T4A-18`** | `S3` | `CourseTreeCanvas.tsx`, `useCanvasViewport.ts`, `layoutTree.ts`, `CourseItemDrawer.tsx`, `useTouchPinchZoom.ts` | `<5 ms` deterministic SVG layout + native `<g>` keyboard/ARIA semantics + separate 1-finger momentum-preserving `useTouchPinchZoom` outperform heavy DAG/canvas rewrites; line-count splits right before `ui-rebuild` create merge conflicts for zero user gain. |
| **`T4B-18`** | `S3` | `AssessmentBuilderModal.tsx`, `QuestionHeaderImage.tsx`, `DateFieldInput.tsx`, `ChapterEditorCard.tsx`, `useCourseEditorDraft.ts`, `AssessmentRunnerModal.tsx` | Domain logic is already cleanly extracted (`assessmentBuilderUtils.ts`, `assessmentGrading.ts`, `courseValidation.ts`), Blob URLs revoke cleanly, `scoreRecordedRef` prevents double-grading, and single-draft `useCourseEditorDraft` avoids normalization bugs pre-`ui-rebuild`. |
| **`T6-12`** | `S3` | `src/types/course.ts`, `src/components/ui/TrillisLogo.tsx` + 24 internal-only exports | 39 of 45 baseline symbols are actively used inside their own module (`self >= 2`), and `TrillisLogo.tsx` intentionally keeps light-tile stops while the legacy `Navbar` remains dark pre-`ui-rebuild`. |

### 4.2 Explicitly `DEFERRED` Items (Scheduled Post-Phase 3 Alongside/After `ui-rebuild`)

| Item / Scope | Linked ID / Rule | Why Deferred Out of Phase 3 & Where It Lands |
|---|---|---|
| **Comprehensive Real-Browser E2E & Automated WCAG Suite (`Playwright` + `@axe-core/playwright`)** | `T6-01` (Locked Playwright Timing Rule) | Rewriting 67 legacy `jsdom` UI-scraping tests against legacy DOM markup that `ui-rebuild` immediately replaces is negative-ROI churn. Wave 1 ships a fast `appSmoke.e2e.tsx` integration gate; full visual/keyboard/RTL/a11y E2E lands with Playwright + `@axe-core/playwright` on `ui-rebuild`. |
| **PWA Runtime (`vite-plugin-pwa`, Workbox Service Worker & Installable Web App Manifest)** | Locked PWA Rule (`DASHBOARD.md` §3) | Offline Service Worker caching during rapid `ui-rebuild` asset iteration causes cache-invalidation friction. Waves 1 & 5 ensure CSP (`worker-src 'self'`, `manifest-src 'self'`), `_redirects`, standalone-safe redirect OAuth, and `navigator.storage.persist()` are 100% PWA-ready for post-`ui-rebuild` activation. |
| **Visible Goal 5, Goal 11 & Goal 12 UI Screens & Full Arabic Translation Copy** | `CHARTER.md` §2 (`T5-12`, `T5-13`, `T5-16`, `T5-17`) | Building Sign-in/Sync popovers, Conflict dialogs, Language Switcher, `About Us`, and `FAQ` twice (once in legacy tokens, once in `ui-rebuild` squircle/`shadcn` tokens) wastes quota. Phase 3 ships all headless v3/Sync/Drive/i18n engines; `ui-rebuild` builds the UI once using [`UI_REBUILD_FEEDBACK.md`](./UI_REBUILD_FEEDBACK.md). |

### 4.3 `ROUTE-UI-REBUILD` (`21` Cards) & Phase 2A `MERGED` (`2` Cards) Accounting

- **21 `ROUTE-UI-REBUILD` Cards (All specified in [`UI_REBUILD_FEEDBACK.md`](./UI_REBUILD_FEEDBACK.md)):**
  - *`shadcn/ui` Primitive Replacements (`9`):* `T4A-01`, `T5-01` (`Dialog`/`Sheet` `SVGGElement` `onCloseAutoFocus`), `T4A-11`, `T5-02` (`DropdownMenuRadioGroup` virtual SVG anchor & keyboard focus), `T5-03` (`Sheet` replacing `ModalSideDrawer`), `T4A-13`, `T5-04` (`CommandDialog` lazy indexing, ranking, materials & truncation count), `T5-05` (`Tabs` across 8 tablists), `SEAM-D2` (`Field` `useId()` `aria-describedby`).
  - *UX, A11y, Goal 5, Goal 11, Goal 12 & Checklist Alignment (`12`):* `T4A-14` (`ProgressStrip` `@container` queries), `T4B-16` (RTL authoring logical CSS & `dir="ltr"` inputs), `T5-07` (exam `role="timer"` + milestone `aria-live`), `T5-08` (`CatalogPage` `Import Course` entry), `T5-11` (`CourseCard` `aria-pressed` & Premade Overlay/Fork vs. User Edit/Delete), `T5-12` (Goal 12 `"New to Trillis?"`, `About Us`, `FAQ`), `T5-13` (Goal 11 logical CSS & RTL drawer transforms), `T5-16` (Arabic font pairing & `EN`/`ع` switcher), `T5-17` (Goal 5 Sync/Drive/Conflict/Overlay surfaces `#57`–`#61`), `T5-18` (Checklist §3.3 locked `"Term"` nomenclature), `T5-19` (`AGENTS.md`/`DESIGN.md` theme-adaptive `Navbar` & `Sparkles` reconciliation), `T6-09` (strict token/primitive/focus-ring reuse).
- **2 Phase 2A Merged Cards (Preserved for 100% Traceability):**
  - `T2-10` → **`MERGED-INTO-T1-05`** (Wave 4 — Premade Personal Overlay + explicit Fork-a-Copy storage/provider architecture).
  - `T6-08` → **`MERGED-INTO-T5-13`** (`ROUTE-UI-REBUILD` — `ModalSideDrawer` physical RTL positioning & transforms).
