# Code Quality & Engineering Standards

Follow these standards alongside [`DESIGN.md`](./DESIGN.md), [`COMPONENTS.md`](./COMPONENTS.md), and [`DATA_MODEL.md`](./DATA_MODEL.md) on every change.

---

## 1. File Size, Decomposition & Naming Conventions
- **Soft file/component limit:** Aim to keep runtime modules and React components under **~300–450 lines**. Monolithic surfaces (`CourseEditorPage.tsx`, `MaterialsEditor.tsx`, `AssessmentBuilderModal.tsx`, `AssessmentRunnerModal.tsx`, `MaterialViewerModal.tsx`, `DataFormatsPage.tsx`) are decomposed into focused hooks, `.ts` domain helpers, and feature subcomponents—never re-inline helper clusters or duplicate subcomponents back into those shells.
- **Separation of concerns:**
  - `src/types/` — Pure Zod schemas and TypeScript types only (import leaf prefix helper `src/lib/coursePrefix.ts` and `src/lib/dateValidation.ts`; do **not** import from `src/lib/courseIds.ts` or other heavy domain modules so circular dependencies stay broken).
  - `src/lib/` — Pure domain logic, storage repositories, validation, layout geometry, and exchange parsers. Browser/DOM helpers (`openStoredFile.ts`, `browserDownload.ts`, `domEvents.ts`) stay separated from storage/domain modules (`fileStore.ts`).
  - `src/hooks/` — Reusable stateful React hooks (`use*.ts`).
  - `src/components/` — Presentational and interactive UI (`PascalCase.tsx`; group multi-file features under `ui/`, `assessment/`, `editor/`, `formats/`, `viewer/`).
  - `src/pages/` — Route-level compositions (`*Page.tsx`).
- **Naming consistency:** Use current `Supplement` / `supplements` terminology (`sup`, `spineSup`, `supIdx`), with zero legacy `cn` / `scn` custom-node names in runtime source.
- **Zero ESLint warnings (`react-refresh` clean):** Keep `.tsx` component/provider files limited to React component exports (`0` ESLint errors, `0` ESLint warnings, `0` `eslint-disable` comments in `src/`). Place pure helper functions, contexts/hooks (`useCourseStore.ts`, `useProgressStore.ts`, `useThemeStore.ts`, `navigationGuardContext.ts`), style builders (`buttonStyles.ts`, `formFieldStyles.ts`), schemas, and fixtures (`dataFormatsContent.ts`) in `.ts` modules.

---

## 2. Hook Discipline & React Purity
- **Derived state:** Compute filtered lists, counts, and stats inline or via `useMemo`—never mirror props or derived values into `useState` + `useEffect`.
- **Event-driven updates:** Clear errors or reset transient UI state directly inside event handlers or route-transition effects (e.g., `useCourseEditorDraft.ts` clears `storeErrorMsg` inside `updateDraft` and slug-change resets rather than `useEffect([draft])`).
- **`exhaustive-deps`:** Keep dependency arrays complete and accurate (`0` `react-hooks/exhaustive-deps` warnings and `0` `eslint-disable` suppressions; e.g., `useEditorScrollJump.ts` uses a single `trigger` parameter).
- **Render performance & cleanup:** Keep pan/hover high-frequency updates isolated from heavy SVG/tree subtrees (`CourseTreeCanvas` `EdgesLayer`, `ChapterNode`, `LessonNode`, `SupplementNode`, and `MemoizedTreeSvg` via `React.memo`), defer `CourseEditorPage` preview rekeying to Live Tree Preview, and lazy-load heavy modals (`MaterialViewerModal`, `AssessmentRunnerModal`, `AssessmentBuilderModal`, `ImportCourseDialog`), per-format viewer chunks/parsers (`pdfjs-dist` + Vite `?url` worker, `marked`, `docx-preview`, `dompurify` kept out of `vite.config.ts` `manualChunks`), and `katex/dist/katex.min.css` (inside `RichMathText.tsx` / Markdown viewers). Always revoke Blob URLs and cancel/destroy PDF.js workers/documents, `AudioContext`, `requestAnimationFrame` loops, and listeners on unmount or rapid file switching.

---

## 3. TypeScript Strictness
- `tsconfig.json` enforces `strict: true`, `noUnusedLocals`, and `noUnusedParameters`:
  - **Zero `any`:** Never use `any`; validate untrusted JSON/storage boundaries with Zod (`src/types/course.ts`, `src/lib/storage/types.ts`).
  - **Zero runtime `!.` or `as unknown as`:** `0` non-null assertions (`!.` / `getElementById(...)!`) and `0` `as unknown as T` casts exist in runtime `src/` (`rekeyCourseContentIdsWithMap` uses generic constraints and a type predicate `canRekeyCourseStructure` in `courseExchange.ts`). Narrow types explicitly or use Zod `.safeParse()`.
  - **Canonical interfaces:** Share one `StorageLike` adapter contract in `src/lib/storage/types.ts` instead of per-store shims.

---

## 4. Copy-Paste Threshold & Dead-Code Policy
- **Extraction threshold:** Extract a shared component, hook, or `src/lib/` helper whenever non-trivial UI markup, class recipes, or domain logic appears in **>= 2–3 places** (or immediately when sibling entry types—Chapters, Sub-Lessons, Supplements—share behavior).
- **Dead-code policy:** Remove unused CSS variables (`88` exact `:root`/`.dark` token pairs), unused `ROADMAP_COLORS` / `BRAND` properties, unused exports, and dead branches immediately. Only retain uncalled-at-runtime exports that are actively imported by Vitest suites. Never leave commented-out code blocks or orphaned `TODO` comments.

---

## 5. Error Handling & Local-First Storage Safety
- **Explicit persistence results:** Repository writes return `PersistResult` (`{ ok: true } | { ok: false; error }`), detect `QuotaExceededError`, and surface recovery/error alerts in `App.tsx`.
- **Corrupt backup & no mount-time data loss:** Both catalog and progress repositories back up malformed JSON (`_corrupt_backup`) and alert the user rather than silently wiping state, and stores skip initial-mount `localStorage` writes unless a user mutation occurred.
- **Multi-tab IndexedDB lease safety:** Use per-tab lease entries under `EDITOR_LEASE_STORAGE_KEY` (never unconditionally clear another tab's lease on unmount) and guard save/delete GC calls when another editor tab holds an active lease.
- **Delete & rekey integrity:** Deleting chapters, lessons, or supplements collects all nested item IDs, prunes dangling `prerequisites` across every placement (`pruneDanglingPrerequisites`), and cleans up orphaned IndexedDB files safely.

---

## 6. Local-First Security Rules
- **URL & link safety:** Validate every user-supplied URL with `isSafeHttpUrl` / `normalizeSafeHttpUrl` from `src/lib/materialValidation.ts` (zero duplicate URL checks). Set `rel="noopener noreferrer"` / `'noopener,noreferrer'` on all external `target="_blank"` anchors and `window.open` calls, confirm before leaving the app via `ConfirmDialog` (`variant="external"`) on external links, and set `referrerPolicy="no-referrer"` on external `<img>` elements and non-video `<iframe>` elements (using `strict-origin-when-cross-origin` on `youtube`/`vimeo` video embeds so YouTube origin checks succeed without leaking paths).
- **Iframe sandboxing & active-markup isolation:** Generic `https://` embeds keep `sandbox` without `allow-same-origin` or `allow-top-navigation`; `allow=` permissions are restricted to video providers (`youtube` / `vimeo`); `http://` links render as new-tab fallback cards; stored `.html`/`.htm` previews render strictly inside `<iframe sandbox="" srcDoc={buildSandboxedHtmlSrcDoc(...)} referrerPolicy="no-referrer" />` with comment-aware CSP `<meta>` injection; `.svg` previews render strictly via `<img>` (zero inline `<svg>` DOM injection); `.xml` renders strictly as non-executing syntax-highlighted text; stored files never expose raw `blob:` `"Open in new tab"` links.
- **Upload, sanitization & MIME allowlisting:** Reject `0`-byte files, enforce `DANGEROUS_EXTENSIONS` / `DANGEROUS_MIME_TYPES` (executables, `.xhtml`, `.xsl`, `.mhtml`, `.svgz`), validate `ACTIVE_MARKUP_EXTENSIONS` (`.svg`, `.html`, `.htm`, `.xml`) against extension-to-MIME spoofing, centralize `BLOCKED_INLINE_EXTENSIONS` / `BLOCKED_INLINE_MIME_TYPES`, and allowlist explicit raster image MIME types via `isAllowedRasterImage`. Sanitize Markdown/EPUB/Notebook HTML fragments with `sanitizeViewerHtml` (`DOMPurify` + `SAFE_URI_REGEX` on `src`/`srcset`), post-sanitize `docx-preview` DOM/CSS/SVG `xlink:href` via `sanitizeDocxContainer`, and validate spreadsheet cell hex colors against `/^#[0-9a-f]{6}$/i`.
- **Pre-read size guards, zip-bomb caps & Blob URL cleanup:** Check `file.size <= MAX_IMPORT_FILE_BYTES` (50 MB) **before** calling `readBlobAsText` on `.course.json`, `.assessment.json`, and progress backup imports, and enforce `MAX_ARCHIVE_*` caps (`25 MB` compressed / `100 MB` uncompressed via up-front streaming byte verification / `2,000` entries + `Reader.close()`) on `.docx`, `.epub`, `.pptx`, `.xlsx`, `.ods`, and `.ipynb` previews. Always revoke Blob URLs on unmount/replacement/completion via `downloadBlob` or explicit `URL.revokeObjectURL` cleanup.
- **`.course.zip` archive hardening (`src/lib/courseZip.ts`, `src/lib/courseExchange.ts`):** Reject the entire import on any zip-slip or unsafe archive/attachment path (`isSafeArchiveEntryPath`, `isSafeZipAttachmentPath`), enforce `MAX_IMPORT_FILE_BYTES` (50 MB) on `course.json` both pre-read (`entry.uncompressedSize`) and post-read (`courseJsonText.length`), validate every extracted attachment `Blob` with `validateMaterialFile` (and `isAllowedRasterImage` for question header images), and roll back any created IndexedDB records (`deleteFile`) on storage failure.
- **Prototype-key safety & KaTeX bounds:** Reject `__proto__`, `constructor`, and `prototype` via `isReservedPrototypeKey` and use `Object.hasOwn()` (`getOwn`/`setOwn`/`omitOwn`/`cloneSafeRecord`) for dynamic dictionary lookups. Keep KaTeX `trust: false` and bound layout expansion (`maxSize: 20`, `maxExpand: 1000`).

---

## 7. Testing Expectations & Definition of Done
- **Behavior-focused tests:** Add/update Vitest + Testing Library tests in co-located `__tests__/` directories for every bug fix, schema invariant, security guard, progress calculation, ID rekey, import/export limit, GC rule, embed resolver branch, and layout edge case.
- **Viewer fixtures (`test-fixtures/`):** Use the committed 12-category CS101 fixture suite (documented in [`../test-fixtures/README.md`](../test-fixtures/README.md)) **only** for changes that directly or indirectly affect the native file viewer, file classification/validation, or rendering pipeline—and **scope verification to the affected category subfolder(s)** (e.g., test `01-video/` for video changes, not unrelated document/slide fixtures) to avoid wasted token/runtime overhead. Never import `test-fixtures/` into `src/`/`public/` or make Vitest suites depend on binary fixtures outside `src/`/`public/`.
- **Multi-viewport responsive checks:** Verify UI, layout, and styling changes across **mobile (`375px`)**, **tablet (`768px`)**, and **desktop (`1280px`)** viewports in both **Light** and **Dark** modes (with `0` horizontal overflow and intact keyboard `Tab` order).
- **Definition of Done:**
  1. Follows [`DESIGN.md`](./DESIGN.md), [`COMPONENTS.md`](./COMPONENTS.md), [`DATA_MODEL.md`](./DATA_MODEL.md), and this document.
  2. All checks pass with zero errors and zero warnings: `npm run typecheck && npm run lint && npm run test && npm run build`.
  3. UI/responsive changes are verified across mobile (`375px`), tablet (`768px`), and desktop (`1280px`) viewports in both Light and Dark modes.
  4. Affected docs (`CHANGELOG.md`, `COMPONENTS.md`, `dataFormatsContent.ts`) are updated per [`CHANGE_PROTOCOL.md`](./CHANGE_PROTOCOL.md).
  5. Working tree is clean of `.agents/teamwork/` metadata and any background `npm run dev` servers are stopped.
