# Phase 1A — Automated Baseline Reconnaissance

> **Captured On:** Branch `audit-hardening` (head of `main` @ `0cee11b`, `v2.12.0.a`)
> **Purpose:** Deterministic, zero-hallucination ground truth for all Phase 1B auditors (`T1`–`T6`) and Phase 2A/2B verification.

---

## 1. Repository Size & Structure

- **Runtime TypeScript/TSX (`src/`, excluding tests):** ~51,652 lines across ~220 files
- **Test TypeScript/TSX (`src/**/__tests__` + `tests/e2e`):** ~35,869 lines
- **Total TS/TSX:** ~87,521 lines (~303 files in `src/` + 10 files in `tests/`)
- **`origin/ui-rebuild` delta (`0a2a11d`, `v2.12.0.b`):** 1 commit ahead of `main`, touching only docs (`AGENTS.md`, `docs/CHANGELOG.md`, `docs/UI-UX rebuild/UI-Component-Checklist.md` [682 lines], `docs/UI-UX rebuild/visual-identity-kit.html` [3,665 lines]); **zero `src/` UI rewrite commits yet**.

---

## 2. Core Build, Typecheck, Lint & Test Gates

| Check | Command | Result | Key Details |
|---|---|---|---|
| **Typecheck** | `npm run typecheck` | **PASS** | `0` errors (`tsconfig.json` includes only `["src", "vite.config.ts"]` — **`tests/e2e/` is NOT typechecked!**) |
| **Lint** | `npm run lint` | **PASS** | `0` errors, `0` warnings |
| **Production Build** | `npm run build` | **PASS** (`17.17s`) | Vite chunk-size warning: `PdfViewerView` = **522.32 kB** (`157.56 kB` gzip); `pdf.worker.min.mjs` = **1,271.92 kB** |
| **Unit Tests** | `npm run test` | **FAIL** (`7 failed / 564 passed` across `81` files; `117.96s`) | **3 failing test files right on `main`** (details in §3 below) |
| **E2E Tests** | `npx vitest run --config tests/e2e/vitest.config.ts` | **FAIL** (`26 failed / 41 passed` across `7` files; `37.04s`) | **ALL 7 E2E files fail** — `tests/e2e/` is not wired into `package.json` scripts or CI; drifted after `Courser -> Trillis` rebrand & v2.7–v2.12 viewer/drawer changes |

---

## 3. Failing Baseline Tests (Immediate Ground Truth for T3 & T6)

### Unit Suite Failures (`npm run test` — 3 files, 7 tests)
1. **`src/components/__tests__/MaterialViewerModal.test.tsx`** (1 fail):
   - `renders uploaded PDF via PdfViewerView and revokes blob object URL on close and unmount` -> `Unable to find an element by: [data-testid="pdf-page-1"]`
2. **`src/data/__tests__/validateCourse.test.ts`** (1 fail):
   - `validates CS101 Native Viewer: Full Showcase structure and bundled public/ files` -> `AssertionError: expected 3585 to be 3611` (byte-size mismatch between bundled `public/sample-courses/` file and declared metadata!)
3. **`src/components/viewer/__tests__/viewerFixtures.integration.test.ts`** (5 fails):
   - Directly depends on binary files under `test-fixtures/` (conflicts with `docs/CODE_QUALITY.md` §7: *"Never make Vitest suites depend on binary fixtures outside `src/`/`public/`"*).
   - Hardcodes pre-reorganization subfolder names (`test-fixtures/video/...`, `test-fixtures/fallback-samples/...` instead of `01-video/`, `11-graceful-fallback/` -> `ENOENT`).
   - Expects `20` files in `10-code-plain-text/`, actual is `19`.
   - EPUB `toHaveTextContent()` failure & PPTX `getByText('1 / 5')` failure (text split across child `<span>` nodes after v2.12 `ViewerPageNav` refactor).

### E2E Suite Failures (`tests/e2e/` — 7/7 files, 26/67 tests)
- `tests/e2e/catalogNavigation.e2e.tsx` (stale `"Courser"` branding & Data Formats TOC assertions)
- `tests/e2e/courseEditor.e2e.tsx` (3 failures: delete confirm, dirty editor guard, `[SEC-002]` multi-tab lease)
- `tests/e2e/courseTreeProgress.e2e.tsx` (2 failures: drawer tabs/empty Notes tab behavior changed in v2.11, mobile canvas zoom)
- `tests/e2e/crossFeatureCombinations.e2e.tsx` (2 failures: PDF import/viewer + multi-tab lease)
- `tests/e2e/materialsAndSecurity.e2e.tsx` (8 failures: viewer embed/PDF/size-cap/leaving-app expectations drifted from v2.7–v2.12 behavior)
- `tests/e2e/realWorldWorkflows.e2e.tsx` (4+ failures: stale `"Courser"` heading, PDF/viewer & mobile workflow drift)
- `tests/e2e/assessmentsAndBackup.e2e.tsx` (failures present; inspect full log in T6)
- Also emits repeated `jsdom` warnings: `Not implemented: window.scrollTo` and `Not implemented: HTMLCanvasElement.prototype.getContext`.

---

## 4. Security, Dependency & CI/CD Baseline (For T3 & T6)

- **`npm audit --omit=dev`:** **1 HIGH severity vulnerability**:
  - `zod <4.6.6` (`GHSA-mrhx-c7xc-m3w5`): *Zod can exhaust memory while validating oversized constrained collections* (current `package.json`: `"zod": "^3.25.0"` -> upgrade path `zod@4.x` is a breaking change; evaluate in T1/T3 alongside clean-break v3 schema!).
- **Deprecated dev dependencies noted by `npm ci`:** `eslint@9.39.5`, `whatwg-encoding@3.1.1`.
- **CI/CD Workflows (`.github/workflows/`):**
  - Only `deploy.yml` exists (triggers on push to `main`).
  - **Zero PR validation workflow**, and `deploy.yml` runs ONLY `npm ci` + `npm run build` (**does NOT run `typecheck`, `lint`, unit `test`, or E2E tests** before deploying!).
- **Vite Base Path (`vite.config.ts`):** Already reads `process.env.VITE_BASE_PATH ?? '/Trillis/'` (great starting point for Goal 6 dual Cloudflare Pages `/` vs. GitHub Pages `/Trillis/` builds).

---

## 5. Production Bundle Sizes (`npm run build`)

Largest emitted JS/Worker/CSS assets:
- `pdf.worker.min.mjs`: **1,271.92 kB** (lazy PDF worker)
- `PdfViewerView.js`: **522.32 kB** (`157.56 kB` gzip) — triggers Vite `>500 kB` chunk warning
- `index.js` (main entry): **373.70 kB** (`112.54 kB` gzip)
- `vendor-katex.js`: **261.86 kB** (`77.88 kB` gzip)
- `zip.js`: **220.55 kB** (`92.20 kB` gzip)
- `docx-preview.js`: **174.98 kB** (`51.62 kB` gzip)
- `index.css`: **107.19 kB** (`19.02 kB` gzip)
- `CourseEditorPage.js`: **105.24 kB** (`28.82 kB` gzip)
- `CoursePage.js`: **76.11 kB** (`19.66 kB` gzip)
- `markdownRenderer.js`: **61.55 kB** (`19.15 kB` gzip)
- `vendor-zod.js`: **55.68 kB** (`12.75 kB` gzip)
- `AssessmentBuilderModal.js`: **53.40 kB** (`13.95 kB` gzip)
- `DataFormatsPage.js`: **53.29 kB** (`12.77 kB` gzip)
- `vendor-react.js`: **51.75 kB** (`18.26 kB` gzip)

*(T4 should investigate why `index.js` is 373.7 kB—likely eager bundling of all bundled course data/sample files or `vendor-katex` eager imports—and whether `PdfViewerView` / `pdfjs-dist` chunking can be improved.)*

---

## 6. Code Hygiene, Doc Drift & Dead-Code Signals (For T4 & T6)

### Clean Invariants Verified
- `eslint-disable` comments in runtime `src/`: **0**
- `as unknown as` casts in runtime `src/`: **0**
- Explicit `any` in runtime `src/`: **0**
- Non-null assertions (`!.`) in runtime `src/`: **0**
- `TODO` / `FIXME` / `HACK` comments in runtime `src/`: **0**
- `console.*` calls in runtime `src/`: **1** (`src/components/ErrorBoundary.tsx:27`, intentional error boundary log)
- `BRAND` references in `src/lib/`, `src/store/`, `src/types/`: **0** (decoupled cleanly)
- `src/types/course.ts` imports: only `zod`, `@/lib/coursePrefix`, `@/lib/dateValidation` (circular-import boundary intact)

### CSS Token Drift & Unused Variables (`src/index.css`)
- `:root` variables: **114** | `.dark` variables: **114** (parity clean, **0** unmatched vars)
- **Doc drift:** `docs/SPEC.md` and `docs/CODE_QUALITY.md` still claim **`88`** token pairs!
- **Unused CSS variables (2):** `--viewer-cream-bg`, `--viewer-cream-ink`

### Files Exceeding `docs/CODE_QUALITY.md` Soft Limit (`>450` lines, 29 runtime files)
| Lines | File | Primary Track |
|---:|---|---|
| 1,408 | `src/components/viewer/slides/pptxParser.ts` | T3 |
| 1,178 | `src/components/CourseTreeCanvas.tsx` | T4 |
| 931 | `src/lib/syntaxHighlight.ts` | T3 |
| 907 | `src/hooks/useCanvasViewport.ts` | T4 |
| 894 | `src/data/courses/cs101-native-viewer-showcase.ts` | T1 (data file) |
| 885 | `src/lib/layoutTree.ts` | T4 |
| 835 | `src/components/assessment/AssessmentBuilderModal.tsx` | T4 |
| 830 | `src/data/dataFormatsContent.ts` | T1 / T6 (doc data) |
| 802 | `src/components/CourseItemDrawer.tsx` | T4 |
| 724 | `src/lib/courseExchange.ts` | T1 |
| 716 | `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx` | T3 |
| 712 | `src/components/viewer/markdown/NotebookViewerView.tsx` | T3 |
| 688 | `src/components/viewer/document/epubParser.ts` | T3 |
| 674 | `src/hooks/useCourseEditorDraft.ts` | T4 |
| 656 | `src/components/viewer/document/DocxViewerView.tsx` | T3 |
| 651 | `src/lib/courseIds.ts` | T1 |
| 644 | `src/data/courses/bundledSampleFiles.ts` | T1 (data file) |
| 627 | `src/components/viewer/pdf/PdfViewerView.tsx` | T3 |
| 583 | `src/components/viewer/slides/SlideDeckViewerView.tsx` | T3 |
| 566 | `src/components/viewer/spreadsheet/workbookParser.ts` | T3 |
| 560 | `src/components/assessment/AssessmentPreviewPane.tsx` | T4 |
| 539 | `src/lib/embedResolver.ts` | T3 |
| 535 | `src/components/viewer/spreadsheet/odsParser.ts` | T3 |
| 517 | `src/components/viewer/image/ImageViewerView.tsx` | T3 |
| 502 | `src/components/viewer/pdf/PdfPageCanvas.tsx` | T3 |
| 492 | `src/components/viewer/document/EpubViewerView.tsx` | T3 |
| 491 | `src/data/courses/demo201-feature-showcase.ts` | T1 (data file) |
| 484 | `src/components/editor/ChapterEditorCard.tsx` | T4 |
| 459 | `src/types/course.ts` | T1 |
| 458 | `src/pages/QuickStartPage.tsx` | T4 / T5 |
| 457 | `src/lib/assessmentBuilderUtils.ts` | T1 / T4 |
| 456 | `src/components/formats/DataFormatsSections.tsx` | T4 / T6 |
| 455 | `src/hooks/useMaterialsEditorState.ts` | T4 |
| 454 | `src/store/ProgressProvider.tsx` | T2 |

### Potentially Unused Runtime Value Exports (45 symbols not referenced outside own file or tests — verify in T6)
- `src/components/viewer/viewerRegistry.ts`: `VIEWER_REGISTRY`
- `src/components/viewer/image/imageTransform.ts`: `IMAGE_ZOOM_STEP`, `IMAGE_FIT_PADDING`, `nextBackdrop`, `clampPan`, `buildImageTransform`
- `src/components/viewer/markdown/notebookTypes.ts`: `NotebookOutputSchema`, `NotebookCellSchema`, `getNotebookKernelLabel`
- `src/components/viewer/pdf/usePdfDocument.ts`: `MAX_RENDERED_PDF_CANVASES`
- `src/components/viewer/spreadsheet/xlsxNumberFormat.ts`: `formatExcelSerialDate`
- `src/components/viewer/spreadsheet/xlsxTheme.ts`: `SAFE_HEX6_RE`, `OOXML_INDEXED_COLORS`, `applyOoxmlTint`
- `src/data/validateCourse.ts`: `getAllLessonIds`
- `src/lib/assessmentBuilderUtils.ts`: `generateQuestionId`, `cloneAssessmentQuestion`, `createDefaultQuestion`
- `src/lib/assessmentExchange.ts`: `base64ToUint8Array`
- `src/lib/courseExchange.ts`: `COURSE_EXPORT_FORMAT`, `COURSE_EXPORT_VERSION`, `buildCourseJsonExport`
- `src/lib/courseZip.ts`: `ZIP_COURSE_ENTRY_PATH`, `ZIP_FILES_DIR`
- `src/lib/fileStore.ts`: `FILE_DB_VERSION`, `FILE_STORE_NAME`
- `src/lib/materialValidation.ts`: `RASTER_IMAGE_EXTENSIONS`
- `src/lib/scrollLock.ts`: `getActiveBodyScrollLockCount`
- `src/lib/storage/localRepositories.ts`: `isQuotaExceededError`
- `src/lib/storage/types.ts`: `AssessmentScoreRecordSchema`
- `src/types/course.ts`: `RESERVED_PROTOTYPE_KEYS`, `CourseYearSchema`, `CourseSemesterSchema`, `StoredFileRefSchema`, `AssessmentQuestionHeaderSchema`, `AssessmentQuestionTypeSchema`, `AssessmentQuestionSchema`, `LessonResourceSchema`, `CustomFieldTypeSchema`, `CustomFieldSchema`, `SupplementSideSchema`, `SupplementSchema`, `SpineSupplementSchema`, `SubLessonSchema`, `ChapterSchema`

*(Note: Several exports above are used internally within their own file and merely over-exported, while others like `VIEWER_REGISTRY` or `getAllLessonIds` may be true dead code. T6 should classify each accurately.)*
