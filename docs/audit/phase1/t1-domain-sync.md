# Phase 1B — Track T1: Domain Schema, Course/Assessment Exchange, Seed Data & v3 Sync/RTL Readiness

> **Track:** `T1` (`@t1-domain`)
> **Branch:** `audit-hardening` (`main` @ `0cee11b`, `v2.12.0.a`)
> **Owned Scope:** `src/types/*`, `src/data/*`, `src/lib/course*.ts`, `src/lib/assessment*.ts`, `src/lib/dateValidation.ts`, `src/lib/weekRange.ts`, `public/sample-courses/*` (~7.5k LOC across 21 runtime modules + 62 static sample assets)
> **Total Findings:** **18** (`2 S0`, `11 S1`, `4 S2`, `1 S3` · `9 FIX-NOW`, `8 RFC-SYNC`, `1 LEAVE-ALONE`)

---

## Executive Summary & Clean-Break v3 Schema Readiness Map

Trillis's domain layer has strong TypeScript strictness (`0` `any`, `0` `as unknown as`, clean circular-import separation via `coursePrefix.ts` and `dateValidation.ts`) and thoughtful single-device rekeying. However, the audit uncovered **2 `S0 Critical` vulnerabilities/data-loss bugs** in `.course.zip` import/export, **11 `S1 High` bugs and architectural blockers** (including the root cause of `validateCourse.test.ts` failing on `main` plus two masked asset defects, a contract-breaking `.assessment.json` `version: 2` documentation bug, `zod` CVE `GHSA-mrhx-c7xc-m3w5` paired with unbounded schema arrays, and fundamental Sync/Drive/Arabic blockers), **4 `S2 Medium` domain/validation defects**, and **1 `S3` `LEAVE-ALONE` boundary decision**.

| v3 Architectural Pillar (Goals 5, 6, 11, `ui-rebuild`) | Current v2 Blocker in Owned Code | Findings |
|---|---|---|
| **Opaque Stable Entity IDs** | Position- & title-derived IDs (`${prefix}-ch${order}-${slug}`) mutate on every title fix, code edit, or sibling reorder; `LessonResource` has no `id` at all (`${itemId}::${resourceTitle}` score keys). | `T1-04`, `T1-08` |
| **Premade Personal Overlay + Explicit Fork-a-Copy** | Single monolithic `CourseTree` conflates upstream syllabus definition with personal `notes` and user attachments; editing one note snapshots all premade courses into user storage. | `T1-05` |
| **Unicode / Arabic Slugs, Filenames & Per-Course `dir`/`locale`** | `/[^a-z0-9]+/g` collapses every Arabic course to `slug: "course"`, allows `"---"` slugs, mangles Arabic filenames in `.course.zip`, lacks UTF-8 NFC normalization, and omits course `dir`/`locale`. | `T1-06`, `T1-07`, `T1-16` |
| **Conflict-Free Sync Merge (`drive.appdata`)** | Zero per-entity HLC/revision stamps and zero deletion tombstones (resetting to `'todo'` or unbookmarking deletes keys, causing zombie resurrections on merge). | `T1-10` |
| **Provider-Agnostic `FileRef` (`drive.file` + Bundled + Local)** | Flat `StoredFileRef` lacks provider discriminator and `sha256` digest; exporting `CS101` fetches and re-bundles 62 public static assets into user IndexedDB on re-import. | `T1-09` |
| **Academic Term & `ui-rebuild` Contract Alignment** | `CourseSemesterSchema` enforces `1 \| 2` with hardcoded English strings, blocking `ui-rebuild` §3.3 (`Fall / Spring / Summer / Winter`). | `T1-11`, `T1-15` |

---

## Findings

### [T1-01] Spoofed-Header Zip-Bomb & Unbounded Main-Thread Decompression in `.course.zip` Import
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/lib/courseZip.ts:L12-L15`, `src/lib/courseZip.ts:L191-L246`, `src/lib/courseExchange.ts:L289-L319`, `src/lib/courseExchange.ts:L489-L518`
- **Category:** Security
- **Evidence & Failure Mode:**
  1. `openCourseZipArchive` (`src/lib/courseZip.ts:L216-L231`) checks the untrusted ZIP central-directory field `courseEntry.uncompressedSize > maxCourseJsonBytes` (`L216`) and then calls `await courseEntry.getData(new TextWriter())` (`L224`) on the main thread (`zip.configure({ useWebWorkers: false })` at `L13`) before checking `courseJsonText.length > maxCourseJsonBytes` (`L225`). A crafted `.course.zip` with a spoofed `uncompressedSize: 100` header on a multi-gigabyte deflate stream decompresses gigabytes directly into the V8 heap and crashes the tab before line `225` is reached.
  2. `reader.getEntries()` (`src/lib/courseZip.ts:L191`) enforces zero archive entry-count cap (iterating `entries` three times at `L193`, `L203`, `L234`), and `buildAttachmentMap` (`src/lib/courseExchange.ts:L289-L319`) places zero cap on `rawAttachments.length`.
  3. `readAttachmentBlob` (`src/lib/courseZip.ts:L240-L245`) extracts each attachment into an in-memory `Blob` via `entry.getData(new BlobWriter(mimeType))` with no streaming byte counter, no header-vs-actual byte check, and no per-archive/per-attachment uncompressed byte safeguard against deflate bombs.
- **Why Worth Fixing (or Leaving Alone):** Importing a shared `.course.zip` from classmates or external sources is a core workflow; adding an entry-count cap (e.g., `MAX_COURSE_ZIP_ENTRIES`) and a byte-counting streaming writer for `course.json` and attachment extraction closes an immediate browser OOM DoS vector with minimal code churn.
- **Cross-Track Pings:** `@t3a-security` (main-thread `.course.zip` zip-bomb DoS vector; share streaming byte-limit primitive with viewer archive parsers).

### [T1-02] Silent Backup Data Loss When Exporting Courses With Missing/Evicted IndexedDB Files
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/lib/courseExchange.ts:L49-L115`
- **Category:** Persistence
- **Evidence & Failure Mode:**
  - In `buildCoursePackageExport` (`src/lib/courseExchange.ts:L78-L95`), when `includeFiles` is `true` (default full-backup mode), any referenced file ID missing from IndexedDB (`const record = await getFile(fileId); if (!record) continue;` at `L83-L84`) is silently omitted. Unlike `buildAssessmentExport` (`src/lib/assessmentExchange.ts:L141-L145`), `CourseExportPackage` (`L49-L51`) returns zero `warnings` or `missingFileIds`.
  - Worse, if all referenced files in a course were evicted or lost (e.g., Safari ITP storage eviction or premature GC), `attachments.length` is `0` (`L96`), so `buildCoursePackageExport(course, { includeFiles: true })` silently downgrades the export from `.course.zip` to `.course.json` (`L108-L114`) while leaving dangling `resource.file` and `question.header.imageFile` `StoredFileRef` objects embedded in `course.json`. When the user later restores that backup, `parseCourseEnvelopeAndResolve` (`L462-L472`, `L542-L548`) drops every file resource, causing irreversible silent backup data loss.
- **Why Worth Fixing (or Leaving Alone):** Users rely on **Export Course** as their durable local-first backup before clearing browser storage or migrating devices; `buildCoursePackageExport` must report `missingFiles: StoredFileRef[]` / `warnings: string[]` (and strip or explicitly flag unbundled `file` refs when `includeFiles: false`) so the UI never presents a broken backup as complete.
- **Cross-Track Pings:** `@t4a-study` (`src/components/ExportCourseDialog.tsx:L41-L49,L70-L72` silently counts only non-null `getFile` hits and closes on export without warning when `foundCount < referencedIds.length`).

### [T1-03] Missing `autograder-run.log` Asset & CRLF/LF Byte-Size Drift in Bundled CS101 Showcase Break `validateCourse.test.ts` and Production Previews
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/data/courses/bundledSampleFiles.ts:L301-L319`, `src/data/courses/bundledSampleFiles.ts:L381-L389`, `src/data/courses/cs101-native-viewer-showcase.ts:L371-L390`, `src/data/courses/cs101-native-viewer-showcase.ts:L481-L490`, `.gitignore:L4`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  - Auditing all 63 declared entries in `BUNDLED_SAMPLE_FILES` (`src/data/courses/bundledSampleFiles.ts`) against `public/sample-courses/native-viewer-showcase/files/` (which contains only **62** files on disk) revealed three defects behind the failing `validateCourse.test.ts` baseline test:
    1. `cs101-file-ef5b49ca` (`cs101-student-submissions.csv`, `bundledSampleFiles.ts:L306`, `cs101-native-viewer-showcase.ts:L378`): declares `sizeBytes: 3611`, actual on LF checkout is `3585` (`-26` bytes across 26 CRLF->LF normalized record endings; repository has no `.gitattributes` locking EOL rules).
    2. `cs101-file-4589c6ae` (`cs101-student-submissions.tsv`, `bundledSampleFiles.ts:L316`, `cs101-native-viewer-showcase.ts:L388`): masked behind the first assertion failure, declares `sizeBytes: 3561`, actual on disk is `3535` (`-26` bytes).
    3. `cs101-file-d88ed604` (`autograder-run.log`, `bundledSampleFiles.ts:L381-L389`, `cs101-native-viewer-showcase.ts:L481-L490`): **completely missing from Git and `public/`** because `.gitignore:L4` specifies unanchored `*.log`. Clicking `autograder-run.log` in CS101 Chapter 10 in production either fails with HTTP 404 (GitHub Pages) or ingests the SPA `index.html` fallback as `200 OK` (Cloudflare Pages `_redirects`) and renders raw HTML inside the log viewer.
- **Why Worth Fixing (or Leaving Alone):** Restores green unit tests on `main`, fixes a broken showcase material in production, and prevents future OS-dependent Windows vs. Linux byte-size drift via `.gitattributes` (`eol=lf`) and `!public/sample-courses/**/*.log` in `.gitignore`.
- **Cross-Track Pings:** `@t2-persistence` (directly triggers `fetchBundledSampleFile` SPA HTML fallback noted in `T2-15`), `@t6-hygiene` (`.gitignore:L4` `*.log` also excluded `test-fixtures/10-code-plain-text/autograder-run.log`, explaining the `19 vs 20` count failure in `viewerFixtures.integration.test.ts`).

### [T1-04] Position- & Title-Derived IDs (`rekeyCourseContentIdsWithMap`) Break Multi-Device Sync, Shareable URLs, and Out-of-Order Imports
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `src/lib/courseIds.ts:L97-L178`, `src/lib/courseIds.ts:L212-L348`, `src/lib/courseExchange.ts:L158-L161`, `src/lib/courseExchange.ts:L393-L404`, `src/types/course.ts:L343-L363`
- **Category:** Schema
- **Evidence & Failure Mode:**
  - `CourseTreeSchema.superRefine` (`src/types/course.ts:L344-L355`) requires every chapter, lesson, and supplement ID to start with `${deriveCoursePrefix(course.code)}-`, and `rekeyCourseContentIdsWithMap` (`src/lib/courseIds.ts:L212-L348`) regenerates primary keys from `${prefix}-ch${order}-${slug}` / `...-l${lessonOrder}-${slug}` on every save and import:
    1. **Multi-device sync & overlay corruption:** Fixing a title typo, changing `course.code`, or inserting/reordering Chapter 1 mutates its ID and shifts every subsequent sibling's ID. Progress statuses, personal overlay notes, or assessment scores recorded offline on another device against the previous ID become orphaned—or silently attach to a different item that shifted into the old `(order, slug)` slot.
    2. **Volatile deep links:** Shareable query URLs (`/course/:slug?lesson=<id>`) break whenever titles or item ordering change.
    3. **Out-of-order import bug (`src/lib/courseIds.ts:L219-L221,L261`):** `rekeyCourseContentIdsWithMap` overwrites `order = idx + 1` by array index **without** sorting `course.chapters` by `chapter.order` first, silently scrambling chapter order and `spineSupplement.afterChapterOrder` anchors if an imported JSON lists chapters out of order.
    4. **Pre-pass temporary ID collision (`src/lib/courseExchange.ts:L158-L161,L393-L403`):** `applyLenientPrepass` injects `__tmp_ch_${cIdx + 1}` *after* `validateRawCourseReferences`, so a raw item using a `__tmp_*` ID overwrites `idMap.set` (`courseIds.ts:L222`) and silently rewires prerequisites.
- **Why Worth Fixing (or Leaving Alone):** Clean-break v3 schema permission (`CHARTER.md` §1.4 & Goal 5) allows replacing mutable position/title IDs with immutable opaque stable IDs (`crs_*`, `ch_*`, `lsn_*`, `sup_*`, `q_*`) minted once at creation/import, eliminating the entire 350-line rekey/remap machinery while computing `Ch1 / L3` position tags purely from array order.
- **Cross-Track Pings:** `@t2-persistence` (domain foundation for `T2-11` `SyncProvider` and eliminating `remapCourseProgress` cross-device drift).

### [T1-05] Monolithic `CourseTree` Conflates Upstream Premade Syllabi With Personal User Edits (Missing `UserCourseOverlay` & Explicit `"Fork a Copy"`)
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `src/types/course.ts:L313-L342`, `src/lib/courseItems.ts:L301-L384`, `src/data/courses/index.ts:L7-L15`
- **Category:** Sync-Drive
- **Evidence & Failure Mode:**
  - `CourseTreeSchema` (`src/types/course.ts:L327-L342`) has no separation between author syllabus definitions and end-user study overlays, and `updateCourseItemNotes` (`src/lib/courseItems.ts:L301-L384`) mutates `chapter.notes` / `lesson.notes` / `supplement.notes` directly inside `CourseTree` (overwriting author-provided study tips!).
  - Consequently, writing a single personal study note on a premade course snapshots all premade `CourseTree` objects into `localStorage`, permanently shadowing upstream syllabus updates in `src/data/courses/` and leaving `PREMADE_COURSE_SLUGS` (`src/data/courses/index.ts:L13-L15`) / `isPremadeCourse` completely unused in runtime UI (`0` UI callers).
  - Violates `CHARTER.md` §1.7, which requires **both** a non-destructive **Personal Overlay by default** (`UserCourseOverlaySchema`: personal `studyNotes` distinct from author `notes`, user-attached `addedResources`, custom links, and timestamps keyed by `(courseId, itemId)`) **and** an explicit **`"Fork a Copy"`** domain operation (`forkCourseDefinition`) that deep-clones a premade course into a user-owned editable course with fresh opaque IDs and `forkedFrom` provenance.
- **Why Worth Fixing (or Leaving Alone):** Separating immutable Premade `CourseDefinition`, `UserCourseOverlay`, and forked user `CourseDefinition` in v3 lets students annotate premade courses and attach personal Google Drive / local files while receiving upstream syllabus fixes seamlessly—and shrinks `drive.appdata` sync payloads to tiny user deltas.
- **Cross-Track Pings:** `@t2-persistence` (pairs with `T2-10` repository split), `@t5-ux` (needs Overlay vs. `"Fork a Copy"` UX affordance in `UI_REBUILD_FEEDBACK.md`).

### [T1-06] ASCII-Only Slug & Prefix Derivation Collapses Arabic Courses to Colliding `'course'` Slugs, Accepts `'---'` Slugs, and Lacks Per-Course `dir`/`locale`
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/lib/coursePrefix.ts:L1-L4`, `src/lib/courseIds.ts:L36-L53`, `src/types/course.ts:L329-L342`, `src/lib/courseValidation.ts:L290-L295`, `src/lib/assessmentBuilderUtils.ts:L289-L290`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. `deriveCoursePrefix` (`src/lib/coursePrefix.ts:L2`) and `slugify` (`src/lib/courseIds.ts:L40`) strip everything outside ASCII `[a-z0-9]`. Any Arabic course (e.g., code `"ريض ١٠١"`, title `"الجبر الخطي"`) collapses to `prefix = "course"`, `titleSlug = ""`, and `slug = "course"` (`courseIds.ts:L46-L52`), blocking creation of a second Arabic course (`A course with slug "course" already exists` at `src/lib/courseValidation.ts:L294`).
  2. `CourseTreeSchema` (`src/types/course.ts:L331`) and `validateCourseDraft` (`src/lib/courseValidation.ts:L292`) validate slugs with `/^[a-z0-9-]+$/`, which permits degenerate all-hyphen slugs like `"-"`, `"---"`, or `"--a--"` (and `CourseMetadataSection.tsx:L194` converts typed Arabic letters directly into `"-"` characters).
  3. `exportAssessmentJsonFile` (`src/lib/assessmentBuilderUtils.ts:L289-L290`) runs `slugify(draftTitle || assessment.mode) || 'assessment'`, collapsing every Arabic assessment filename to `assessment.assessment.json`.
  4. `CourseTreeSchema` (`src/types/course.ts:L327-L342`) lacks per-course `dir?: 'ltr' | 'rtl' | 'auto'` and `locale?: string`, blocking Goal 11's requirement that course content direction be independent of UI language.
- **Why Worth Fixing (or Leaving Alone):** Directly required by Charter Goal 11 (Arabic Translation & RTL Groundwork). Using opaque `courseId` keys + Unicode-aware NFC slugs (`/^(?!-)(?!.*--)[\p{L}\p{N}-]+(?<!-)$/u` with Eastern Arabic digit normalization `٠-٩` -> `0-9`) + per-course `dir`/`locale` unlocks first-class Arabic authoring without breaking English kebab-case slugs.
- **Cross-Track Pings:** `@t5-ux` (Course Metadata slug input sanitization & per-course content direction control for `ui-rebuild`).

### [T1-07] `.course.zip` Attachment Paths Destroy Non-ASCII Filenames and Lack UTF-8 NFC/NFD Normalization
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** S — Isolated
- **Location:** `src/lib/courseZip.ts:L45-L70`, `src/lib/courseZip.ts:L233-L245`, `src/lib/courseExchange.ts:L289-L319`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  - `buildZipAttachmentPath` (`src/lib/courseZip.ts:L48`) strips all non-ASCII characters via `.replace(/[^a-zA-Z0-9._-]/g, '_')`, turning Arabic or accented filenames inside exported `.course.zip` archives into underscores (`files/<fileId>-________.pdf`).
  - Neither `openCourseZipArchive` (`src/lib/courseZip.ts:L234-L244`) nor `buildAttachmentMap` (`src/lib/courseExchange.ts:L308-L314`) normalizes archive entry paths or `attachment.name` to Unicode NFC (`.normalize('NFC')`). If an archive with Unicode paths is created or re-packed on macOS (NFD) while `course.json` references NFC paths, `attachmentEntries.get(path)` (`courseZip.ts:L242`) fails exact UTF-16 code-unit matching and silently drops the user's uploaded file on import.
- **Why Worth Fixing (or Leaving Alone):** Explicitly mandated by Charter Goal 11 (*"UTF-8 NFC/NFD ZIP safety"*). Storing deterministic `files/<opaqueFileId>.<asciiExt>` paths inside the ZIP (while keeping the NFC-normalized human filename in `attachments[].name`) or NFC-normalizing both sides eliminates OS-dependent Unicode path mismatches completely.
- **Cross-Track Pings:** None.

### [T1-08] `LessonResourceSchema` Lacks Stable `id`, Causing Silent Score Loss on Title Edits and Blocking Resource-Level Overlays
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/types/course.ts:L210-L237`, `src/data/dataFormatsContent.ts:L530-L570`, `src/data/dataFormatsContent.ts:L790-L796`, `src/data/exampleProgressBackup.ts:L16-L24`
- **Category:** Schema
- **Evidence & Failure Mode:**
  - `LessonResourceSchema` (`src/types/course.ts:L210-L237`) is the only content entity in `CourseTreeSchema` without an `id` field.
  - Because resources lack IDs, interactive exam/assignment scores are persisted under `${itemId}::${resourceTitle}` (`dataFormatsContent.ts:L795`, `exampleProgressBackup.ts:L17`):
    1. Fixing a typo in an exam's `title` (or translating a premade course title) permanently orphans the user's `bestScorePercent`, `attempts`, and `passed` record.
    2. Two assessments with the same `title` under one item collide and overwrite each other's scores.
    3. A v3 `UserCourseOverlay` or multi-device sync engine cannot reliably reference, pin/unpin, hide, or merge individual resources without positional array clobbering.
- **Why Worth Fixing (or Leaving Alone):** Adding `id: z.string().min(1)` (`res_<opaque>`) to v3 `LessonResourceSchema` (auto-minted in the editor and backfilled in lenient import pre-pass) makes assessment score persistence (`assessmentScores[courseId][resourceId]`) and overlay targeting immune to title edits.
- **Cross-Track Pings:** `@t2-persistence` (domain schema side of `T2-18` `ProgressProvider` assessment score key migration).

### [T1-09] `StoredFileRefSchema` Lacks Provider Discriminator & Content Hash (`FileRef`), Re-Bundling Static Demo Files Into User IndexedDB and Blocking `drive.file`
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/types/course.ts:L56-L62`, `src/lib/courseExchange.ts:L77-L106`, `src/lib/courseExchange.ts:L515-L539`, `src/data/courses/bundledSampleFiles.ts:L1-L8`
- **Category:** Sync-Drive
- **Evidence & Failure Mode:**
  - `StoredFileRefSchema` (`src/types/course.ts:L56-L62`) has only `{ id, name, mimeType, sizeBytes }`—no storage source discriminator (`local` vs `bundled` vs `remote`), no `sha256` content hash, and no remote provider fields (`provider: 'gdrive'`, `remoteId`, `revision`).
  - Concrete bug today: bundled CS101 static assets (`src/data/courses/bundledSampleFiles.ts`) pose as local `StoredFileRef`s. When a user exports `CS101 Native Viewer: Full Showcase`, `buildCoursePackageExport` (`src/lib/courseExchange.ts:L78-L99`) fetches all 62 static files over HTTP and packs them into `.course.zip`; re-importing (`L515-L518`) mints 62 fresh `cs101-file-*` IDs and **permanently duplicates static public demo assets into user IndexedDB**.
  - For Goal 5 (`drive.file`), lacking a discriminated `FileRefSchema` + `sha256` prevents deduplicating identical files across devices/imports and prevents distinguishing local-only blobs, bundled public assets, and Google Drive files (which may be cached locally or fetched on demand during export/viewing).
- **Why Worth Fixing (or Leaving Alone):** Introducing a discriminated v3 `FileRefSchema` (`local` | `bundled` | `remote` with `sha256`) cleanly decouples bundled demo assets from user IndexedDB, prevents duplicate blob storage on import/sync, and defines clear export/import semantics for Drive-backed files.
- **Cross-Track Pings:** `@t2-persistence` (enables clean `RemoteFileProvider` + static asset separation out of `src/lib/fileStore.ts`).

### [T1-10] Domain & Progress Schemas Lack HLC Revision Metadata and Deletion Tombstones Required for Non-Destructive Sync Merge
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/types/course.ts:L281-L342`, `src/data/dataFormatsContent.ts:L770-L797`
- **Category:** Sync-Drive
- **Evidence & Failure Mode:**
  - `CourseTreeSchema`, `ChapterSchema`, `SubLessonSchema`, and `SupplementSchema` (`src/types/course.ts:L281-L342`) have zero `updatedAt`, `hlc` (Hybrid Logical Clock), or `deletedAt` tombstones. Likewise, `ProgressState` (`dataFormatsContent.ts:L770-L797`) models `'todo'` statuses and removed bookmarks by **key/entry omission** with zero timestamps (`AssessmentScoreRecord.updatedAt` is the sole timestamp in the entire data model).
  - Under multi-device Google Drive sync (`drive.appdata`), key omission makes deletions indistinguishable from "never touched": resetting a lesson from `'done'` to `'todo'`, unbookmarking a course, or deleting a user course/item on Device A will be **resurrected** as a zombie when merged with an older snapshot from Device B.
- **Why Worth Fixing (or Leaving Alone):** Adding `hlc` (`<wallMs>:<counter>:<nodeId>`) + soft-delete tombstones (with bounded TTL compaction) to v3 `ProgressState`, `UserCourseOverlay`, and user `CourseDefinition` enables deterministic, server-free CRDT merges over static JSON files in `drive.appdata`.
- **Cross-Track Pings:** `@t2-persistence` (pairs with `T2-11` `SyncProvider` `ETag` / `If-Match` transport concurrency).

### [T1-11] `CourseSemesterSchema` (`1 | 2`) Conflicts With `ui-rebuild` Seasonal Selector (`Fall / Spring / Summer / Winter`) and Hardcodes English Term Copy
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/types/course.ts:L35-L54`, `src/data/courses/index.ts:L17-L27`, `src/data/dataFormatsContent.ts:L112`, `src/data/dataFormatsContent.ts:L302-L307`
- **Category:** Schema
- **Evidence & Failure Mode:**
  - `CourseSemesterSchema` (`src/types/course.ts:L35`) restricts `semester` to `1 | 2`, `formatCourseTerm` (`L38-L54`) hardcodes English strings (`"Year 2 · 1st Semester"`), and `compareCoursesByTermAndCode` (`src/data/courses/index.ts:L22-L25`) sorts via numeric subtraction `semA - semB`.
  - This directly conflicts with `origin/ui-rebuild` Checklist §3.3 (`Fall / Spring / Summer / Winter`, optional/clearable), cannot represent Summer or Winter terms at all, and leaks hardcoded English copy into UI surfaces that Goal 11 must localize into Arabic.
- **Why Worth Fixing (or Leaving Alone):** Clean-break v3 schema is the exact moment to replace `1 | 2` with a canonical enum (`z.enum(['fall', 'spring', 'summer', 'winter'])`, or a 6-value enum also permitting `'semester-1' | 'semester-2'` if numbered terms remain desired alongside seasons—to lock in `SYNC_DRIVE_ARCHITECTURE_RFC.md`), backed by an explicit `SEMESTER_SORT_RANK` map in `compareCoursesByTermAndCode` and i18n formatting keys.
- **Cross-Track Pings:** `@t5-ux` (reconciles `ui-rebuild` §3.3 Semester selector with v3 schema and i18n labels).

### [T1-12] `zod@^3.25.0` Vulnerability (`GHSA-mrhx-c7xc-m3w5`) Compounded by Unbounded Arrays & Strings Across All Domain Schemas
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `package.json:L27`, `src/types/course.ts:L95-L107`, `src/types/course.ts:L186-L194`, `src/types/course.ts:L281-L342`
- **Category:** Security
- **Evidence & Failure Mode:**
  1. `package.json:L27` specifies `"zod": "^3.25.0"` (locked at `3.25.76`), triggering a **HIGH** production vulnerability in `npm audit --omit=dev` (`GHSA-mrhx-c7xc-m3w5`: memory exhaustion when validating oversized collections).
  2. Compounding this CVE, **zero** `z.array(...)` or `z.string(...)` definitions in `src/types/course.ts` specify `.max(...)` upper bounds (`chapters` `L340`, `lessons` `L322`, `supplements` `L297,L309,L323,L341`, `prerequisites` `L289,L307,L320`, `resources` `L290,L308,L321`, `questions` `L193`, `options`/`correctIndices`/`acceptedAnswers` `L100-L102`). Within the 50 MB `MAX_IMPORT_FILE_BYTES` JSON cap, an untrusted `.course.json` or `.assessment.json` can pack >300,000 items/questions, freezing the main thread across Zod validation, ID derivation, and SVG layout.
  3. **Verified `zod@4` Upgrade Impact:** Only **4 files** in `src/` import `zod` (`src/types/course.ts`, `src/lib/storage/types.ts`, `src/lib/storage/localRepositories.ts`, `src/components/viewer/markdown/notebookTypes.ts`). Upgrading to `"zod": "^4.6.6"` requires only localized edits: replace `z.ZodIssueCode.custom` (16 sites in `course.ts`) with `'custom'`, replace `z.string().url()` (`course.ts:L69,L217`) with `isSafeHttpUrl` refinement, replace `z.ZodTypeAny` (`storage/types.ts:L20`) with `z.ZodType`, and replace `.passthrough()` (`notebookTypes.ts:L74,L81,L91`) with `z.looseObject(...)`—while also shrinking `vendor-zod.js` (`55.68 kB`).
- **Why Worth Fixing (or Leaving Alone):** Eliminates the sole production CVE in `npm audit`, bounds worst-case untrusted JSON parse/layout complexity with generous domain caps (e.g., 250 chapters, 250 lessons/chapter, 500 questions/assessment, 50 options/question), and has tiny 4-file blast radius.
- **Cross-Track Pings:** `@t3a-security` (complete 4-file call-site audit for `GHSA-mrhx-c7xc-m3w5` `zod@4.6.6+` upgrade).

### [T1-13] `.assessment.json` Format Guide Documents `version: 2` (Rejected by `parseAssessmentImport`), Plus Synchronous Base64 Heap Spike & Missing Raster Magic-Byte Check
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/data/dataFormatsContent.ts:L607-L612`, `src/lib/assessmentExchange.ts:L17`, `src/lib/assessmentExchange.ts:L42-L50`, `src/lib/assessmentExchange.ts:L205-L213`, `src/lib/assessmentExchange.ts:L279-L310`, `src/lib/assessmentBuilderUtils.ts:L236-L253`
- **Category:** Schema
- **Evidence & Failure Mode:**
  1. **Contract-breaking schema table bug:** `ASSESSMENT_ENVELOPE_ROWS` (`src/data/dataFormatsContent.ts:L607-L612`) documents `.assessment.json` `version` as `type: '2'` (`"Schema version integer (currently 2)."`), whereas `ASSESSMENT_EXPORT_VERSION` is `1` (`src/lib/assessmentExchange.ts:L17`) and `parseAssessmentImport` (`L205-L213`) rejects `version: 2` with `Unsupported assessment export version: 2.`. Anyone authoring `.assessment.json` from the `/docs/data-formats` table gets an immediate import error.
  2. **Base64 memory amplification & unverified raster bytes:** `parseAssessmentImport` (`L279-L310`) decodes base64 attachments inside a up-to-50 MB JSON file synchronously via `atob` + JS string allocation (`L42-L50`, >200 MB peak V8 heap) with no per-image size cap, and validates images solely via `isAllowedRasterImage(name, mimeType)` (`L301`; also `storeAssessmentHeaderImage` in `assessmentBuilderUtils.ts:L239` and `courseExchange.ts:L509`), which checks only filename extension and declared MIME string—never sniffing actual PNG/JPEG/GIF/WebP/BMP/AVIF magic bytes before persisting to IndexedDB.
- **Why Worth Fixing (or Leaving Alone):** Fixes an outright broken public format specification (and updates envelope versions coherently in v3), caps per-image header attachment size, and prevents disguised non-image payloads from entering IndexedDB as question header images.
- **Cross-Track Pings:** `@t3a-security` (`isAllowedRasterImage` callers in `assessmentExchange.ts`, `assessmentBuilderUtils.ts`, and `courseExchange.ts` lack magic-byte sniffing).

### [T1-14] Spine Supplements Vanish or Duplicate on Non-Sequential `chapter.order`, `afterChapterOrder` Is Unbounded, and Multi-Hop Prerequisite Cycles Pass Validation
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/types/course.ts:L295-L299`, `src/types/course.ts:L313-L325`, `src/types/course.ts:L365-L457`, `src/lib/courseItems.ts:L52-L77`, `src/lib/courseIds.ts:L453-L476`
- **Category:** Schema
- **Evidence & Failure Mode:**
  1. **Spine supplement disappearance / duplication:** `CourseTreeSchema` (`src/types/course.ts:L315,L296`) validates `chapter.order` only as `.int().positive()` (neither unique nor sequential `1..N`) and `afterChapterOrder` only as `.int().min(0)` (no upper bound `<= chapters.length`). In `getOrderedSpineEntries` (`src/lib/courseItems.ts:L63-L74`), if `course.chapters` has non-contiguous orders (e.g., `[1, 3]`), a spine supplement with `afterChapterOrder: 2` matches neither chapter (`2 === 1` false; `isLastChapter: 2 >= 3` false) and **disappears completely** from `getTrackableItems`, `ChecklistView`, and drawer navigation. Conversely, duplicate chapter orders (`[1, 1]`) **duplicate** the spine supplement across both chapters, corrupting progress totals; and `afterChapterOrder > chapters.length` leaves `SupplementEditorCard.tsx:L223` without a matching `<option>`.
  2. **Unchecked prerequisite cycles:** Both `CourseTreeSchema.superRefine` (`src/types/course.ts:L372`) and `validateRawCourseReferences` (`src/lib/courseIds.ts:L468`) reject only 1-hop self-dependencies (`A -> A`), permitting 2+-hop cycles (`A -> B -> A`) and parent-depends-on-own-child cycles (`Ch1 -> Ch1/L1`).
- **Why Worth Fixing (or Leaving Alone):** Enforcing unique sequential chapter order (or clamping/matching spine placement safely), bounding `afterChapterOrder`, and adding a fast `O(V + E)` DFS cycle check in `CourseTreeSchema` / `validateRawCourseReferences` guarantees syllabus DAG integrity everywhere.
- **Cross-Track Pings:** None.

### [T1-15] Validation Drift Between `validateCourseDraft` and `CourseTreeSchema` (Untrimmed URL Save Failures, Unchecked Assessment/XOR Drafts, and Non-i18n `weekRange`)
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/lib/courseValidation.ts:L179-L199`, `src/lib/courseValidation.ts:L228-L253`, `src/lib/courseValidation.ts:L311-L316`, `src/types/course.ts:L67-L73`, `src/types/course.ts:L215-L221`, `src/types/course.ts:L249-L267`, `src/lib/weekRange.ts:L1-L24`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  1. **Untrimmed URL pre-save pass -> post-save Zod failure & 3 duplicate URL checks:** `MaterialRow.tsx:L128` stores raw untrimmed input in `res.url`. On Save, `validateCourseDraft` (`src/lib/courseValidation.ts:L191`) runs `isSafeHttpUrl(res.url)`—which trims whitespace and passes `" https://ocw.mit.edu/ "` with 0 field errors—after which `CourseTreeSchema.safeParse` (`src/types/course.ts:L215-L220`) runs `z.string().url().refine((v) => /^https?:\/\//i.test(v))` on the untrimmed string and aborts save with a raw Zod path banner and no highlighted input! Moreover, `src/types/course.ts` duplicates URL checks at `L67-L73` and `L249-L267` instead of sharing `isSafeHttpUrl` (`docs/CODE_QUALITY.md` §6).
  2. **Shallow draft resource check (`src/lib/courseValidation.ts:L182-L199`):** `validateResource` checks `payloadCount === 0` (ignoring `> 1`) and checks only `res.assessment.questions.length === 0` instead of `AssessmentSchema.safeParse(res.assessment)`, failing to expand cards with malformed imported assessment questions.
  3. **`weekRange` validation gap & hardcoded English persistence (`src/lib/weekRange.ts:L3,L17-L23`, `src/lib/courseValidation.ts:L311-L316`):** `parseWeekRangeBounds` (`weekRange.ts:L3`) accepts `"Weeks 5–2"` (plural + en-dash), bypassing `courseValidation.ts:L312` (`/^Week\s+(\d+)\s*-\s*(\d+)$/i`), `validateSupplement` (`L228-L253`) omits `sup.weekRange` validation, and storing formatted English `"Week 1-3"` strings instead of structured `{ startWeek, endWeek? }` in v3 complicates Arabic localization.
- **Why Worth Fixing (or Leaving Alone):** Centralizing a single leaf `isSafeHttpUrl` + `.trim()` normalization across Zod and `validateCourseDraft` eliminates confusing save errors and satisfies `CODE_QUALITY.md` §6, while structured week bounds in v3 make localization trivial.
- **Cross-Track Pings:** `@t4b-authoring` (`SupplementEditorCard` also lacks an input for `Supplement.weekRange` even though `ChecklistView` and `CourseItemDrawer` render it).

### [T1-16] Assessment Builder & Grading Edge Bugs: Mode Toggle Destroys Question Hints, Short-Answer Lacks Unicode NFC Normalization, and Premature Rounding Grants False Passes
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/lib/assessmentBuilderUtils.ts:L100-L106`, `src/lib/assessmentBuilderUtils.ts:L448-L457`, `src/lib/assessmentGrading.ts:L71-L82`, `src/lib/assessmentGrading.ts:L100-L106`, `src/lib/assessmentGrading.ts:L127-L129`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  1. **Silent hint data loss on mode switch (`src/lib/assessmentBuilderUtils.ts:L100`):** `normalizeAssessmentDraft` sets `trimmedHint = draft.mode === 'assignment' ? q.hint?.trim() : undefined`, permanently deleting all question hints whenever an author switches an assessment to `exam` mode and saves—even though `AssessmentQuestionSchema` (`src/types/course.ts:L105`) permits `hint` in both modes and the runner already hides hints during exams.
  2. **Duplicate `'q-1'` fallback & key-order-sensitive snapshot comparison (`assessmentBuilderUtils.ts:L106,L448-L457`):** `q.id.trim() || 'q-1'` produces duplicate `'q-1'` IDs if >1 imported question has a blank ID, and `areBuilderSnapshotsEqual` uses `JSON.stringify(a.draft) === JSON.stringify(b.draft)`, triggering false unsaved-changes dialogs when imported JSON property order differs from normalized order.
  3. **Short-answer Unicode NFC mismatch (`src/lib/assessmentGrading.ts:L71-L82`):** `gradeQuestion` compares `answer.trim()` and `accepted.trim()` without `.normalize('NFC')`, marking visually identical composed vs. decomposed Arabic/accented answers wrong (e.g., macOS/iOS NFD keyboard input vs. NFC answer key).
  4. **Premature rounding before `passed` check & float formatting (`src/lib/assessmentGrading.ts:L102-L105,L127-L129`):** `passed = scorePercent >= passThreshold` evaluates against `Math.round((earnedPoints / totalPoints) * 100)` rather than exact `(earnedPoints / totalPoints) * 100 >= passThreshold`, passing a `69.5%` (`139/200`) attempt against a `70%` threshold and displaying `100%` / `passed` on `199/200` (`99.5%`) against a `100%` threshold; fractional `points` (`0.1 + 0.2`) also render raw IEEE-754 noise (`"0.30000000000000004 pts"`) in `formatPointsLabel`.
- **Why Worth Fixing (or Leaving Alone):** Each fix is 2–5 lines in pure domain helpers (`assessmentBuilderUtils.ts` / `assessmentGrading.ts`), preventing irreversible authoring data loss and grading inaccuracies for English and Arabic learners alike.
- **Cross-Track Pings:** `@t4b-authoring` (surfaces in `AssessmentBuilderModal` and `AssessmentRunnerModal`).

### [T1-17] Eager Seed-Course Bundling & Startup Zod Parse Tax + Stale Pre-v2.9/v2.11 Onboarding Guidance in `GUIDE101` and `DEMO201`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/data/courses/index.ts:L1-L15`, `src/data/courses/guide101-quick-start.ts:L115`, `src/data/courses/guide101-quick-start.ts:L239`, `src/data/courses/guide101-quick-start.ts:L275-L290`, `src/data/courses/guide101-quick-start.ts:L327`, `src/data/courses/demo201-feature-showcase.ts:L12`
- **Category:** Performance
- **Evidence & Failure Mode:**
  1. **Eager ~90 kB seed data + synchronous startup Zod parse (`src/data/courses/index.ts:L1-L11`):** Eagerly bundles all three seed courses (`guide101` 19 kB, `demo201` 22 kB, `cs101` 30 kB) alongside `bundledSampleFiles.ts` (19 kB) into the main entry graph and executes `.map(parseCourseTree)` synchronously on module load—even when returning users load from storage or open `/docs/quick-start`, directly inflating `index.js` (`373.70 kB` in `00-baseline-metrics.md` §5). Seed courses are already validated at build/test time by `validateCourse.test.ts`.
  2. **Factually outdated tutorial copy in `GUIDE101` & `DEMO201`:**
     - `guide101-quick-start.ts:L239` tells users `.html` and `.svg` files are *"blocked for safety"* (both are allowed and natively previewed in `CS101` Chapters 3 & 9).
     - `guide101-quick-start.ts:L275-L290` tells users **Export Course** embeds uploaded files as **base64 inside `.course.json`** (replaced by streaming `.course.zip` archives).
     - `guide101-quick-start.ts:L115` claims *"the Notes tab appears only when study notes are present"* (replaced by inline `+ Add Notes` authoring in v2.11).
     - `guide101-quick-start.ts:L327` links custom field `Format Docs` to external unregistered `https://trillis.app/docs/data-formats` (triggers external leaving-app confirmation and fails to resolve on GitHub Pages).
     - `demo201-feature-showcase.ts:L12` states *"all 11 material kinds"* (there are 12 kinds; `'image'` is missing).
- **Why Worth Fixing (or Leaving Alone):** Dropping redundant runtime `CourseTreeSchema.parse` on immutable build-verified seed constants (and lazy-loading heavy seed payloads when needed) trims main-bundle parse/payload overhead, while updating `GUIDE101`/`DEMO201` stops misleading first-time users about core app capabilities.
- **Cross-Track Pings:** `@t4a-study` (accounts for ~90 kB of `index.js` entry bundle size), `@t5-ux` (Goal 12 cold-start onboarding accuracy).

### [T1-18] Preserve Composable Sub-Schema Exports in `src/types/course.ts` & Zero-Dependency Leaf Split (`coursePrefix.ts`, `dateValidation.ts`)
- **Severity:** S3
- **Disposition:** LEAVE-ALONE
- **Effort / Radius:** XS — Isolated
- **Location:** `src/types/course.ts:L5-L325`, `src/lib/coursePrefix.ts:L1-L4`, `src/lib/dateValidation.ts:L1-L40`
- **Category:** Technique-ROI
- **Evidence & Failure Mode:**
  - `00-baseline-metrics.md` §6 listed 15 exported sub-schemas/constants in `src/types/course.ts` (`ChapterSchema`, `SubLessonSchema`, `SupplementSchema`, `LessonResourceSchema`, `StoredFileRefSchema`, `CourseYearSchema`, `CourseSemesterSchema`, etc.) as having no external runtime callers outside `src/types/course.ts` and tests.
  - Meanwhile, `coursePrefix.ts` (4 lines) and `dateValidation.ts` (40 lines) are small standalone leaf modules imported by `src/types/course.ts`.
- **Why Worth Fixing (or Leaving Alone):** Per `CHARTER.md` §1.3 (*Stability Over Churn*): (1) exporting granular Zod sub-schemas from `src/types/course.ts` incurs zero bundle or runtime cost, aids isolated unit testing, and will be directly consumed by v3 `UserCourseOverlaySchema` and incremental sync validators; (2) keeping `coursePrefix.ts` and `dateValidation.ts` as zero-dependency leaf helpers preserves the zero-circular-import invariant between `src/types/` and `src/lib/`; and (3) `isValidDmyDate` (`dateValidation.ts:L6-L22`) accurately validates `1000..9999` calendar dates and should not be rewritten unless v3 custom date fields switch to ISO-8601 storage. *(Note: `getAllLessonIds` in `src/data/validateCourse.ts:L31-L33` has 0 runtime and 0 test callers and is flagged to `@t6-hygiene` for dead-code removal).*
- **Cross-Track Pings:** `@t6-hygiene` (confirms `src/types/course.ts` sub-schema exports are intentional composable domain APIs, whereas `src/data/validateCourse.ts:L31-L33` `getAllLessonIds` is genuine dead code).
