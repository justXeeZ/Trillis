# Phase 2A — Cluster A Adversarial Verification: Domain & Storage (T1 + T2)

> **Verifier:** `@verify-cluster-a` (Independent Adversarial Verifier) · **Phase:** 2A-1  
> **Branch:** `audit-hardening` (`main` @ `0cee11b`, `v2.12.0.a`)  
> **Source Reports Verified:** `docs/audit/phase1/t1-domain-sync.md` (`18` raw) · `docs/audit/phase1/t2-persistence-resilience.md` (`19` raw)  
> **Locked Owner Decision Applied:** `"Term"` nomenclature wins over both seasonal (`Fall / Spring / Summer / Winter`) and `"Semester"` naming across the v3 schema (`SYNC_DRIVE_ARCHITECTURE_RFC.md`) and `ui-rebuild` Checklist §3.3 (`UI_REBUILD_FEEDBACK.md`).

---

## 1. Executive Summary

Every cited `file:line` across all **37** raw findings in Tracks T1 (`18`) and T2 (`19`) was independently verified against runtime source, tests, and on-disk sample assets. Code verification confirmed high discovery precision (**0 false positives**), calibrated **6** over-rated or shifted findings (`T1-01` S0→S1, `T1-07` S1→S2, `T1-11` S1→S2 + locked `"Term"` decision, `T1-13` S1→S2, `T2-12` S1→S2, `T2-16` S2 FIX-NOW→S3 ROUTE-UI-REBUILD while correcting its invalid conditional-`useNavigate()` claim), merged **1** cross-track duplicate (`T2-10` → `T1-05` for the unified Premade Personal Overlay + Fork-a-Copy model), and uncovered **2 new cross-track seam bugs** missed by both Phase 1B tracks (`SEAM-A1` S0, `SEAM-A2` S2).

- **Kept Cards Total: 38** (`36` verified T1+T2 + `2` new `SEAM-A*`)
- **Severity Breakdown:** **4 `S0 Critical`** (`T1-02`, `T2-01`, `T2-02`, `SEAM-A1`) · **18 `S1 High`** · **13 `S2 Medium`** · **3 `S3 Low`**
- **Disposition Breakdown:** **26 `FIX-NOW`** · **9 `RFC-SYNC`** · **1 `ROUTE-UI-REBUILD`** · **2 `LEAVE-ALONE`**
- **Immediate S0 Priorities:** Guard IndexedDB GC against `_corrupt_backup` across BOTH `App.tsx` banner dismissal (`T2-01`) and `useCourseEditorDraft.ts` save/delete (`SEAM-A1`), persist before committing/returning `{ ok: true }` in `CourseProvider`/`ProgressProvider` (`T2-02`), and surface missing/evicted attachments during `.course.zip` export (`T1-02`).

---

## 2. Track Reconciliation Table

| Track | Raw | Confirmed | Downgraded (Kept) | Merged | Rejected | Verified Total (Conf. + Down.) | Rejected/Merged Total (Merg. + Rej.) | New Seam Bugs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **T1** (`t1-domain-sync.md`) | 18 | 14 | 4 | 0 | 0 | **18** | **0** | — |
| **T2** (`t2-persistence-resilience.md`) | 19 | 16 | 2 | 1 | 0 | **18** | **1** | — |
| **Cross-Track Seams (`T1 <-> T2`)** | — | — | — | — | — | — | — | **2** (`SEAM-A1`, `SEAM-A2`) |
| **Cluster A Total** | **37** | **30** | **6** | **1** | **0** | **36** | **1** | **2** (**38** kept cards) |

*(Invariant check: T1 `18 + 0 = 18`; T2 `18 + 1 = 19`; Combined `36 + 1 = 37`.)*

---

## 3. Verified & Seam Findings (Compressed Cards)

### New Cross-Track Seam Bugs (`T1 <-> T2`)

### [SEAM-A1] Editor Save/Delete GC Wipes Dropped/Corrupt Course Files While `catalogRecovery` / `_corrupt_backup` Is Active
- **Status:** `NEW SEAM`
- **Severity:** `S0`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/hooks/useCourseEditorDraft.ts:L504-L506`, `src/hooks/useCourseEditorDraft.ts:L538-L540`, `src/lib/storage/localRepositories.ts:L104-L119`, `src/store/CourseProvider.tsx:L55-L71`, `src/lib/fileStore.ts:L362-L383`
- **Root Cause:** When `localRepositories.ts` drops an invalid course during `CourseTreeSchema.safeParse` (`status: 'recovered'` or `'corrupt'`) and saves raw JSON to `_corrupt_backup`, `useCourseEditorDraft.ts` still runs `garbageCollectFiles(collectReferencedFileIds(nextCourses))` on any subsequent course save or delete without checking `catalogRecovery` or `_corrupt_backup`. Even if `T2-01` is fixed in `App.tsx` and the recovery alert is never dismissed, editing or creating any unrelated course permanently deletes every IndexedDB binary file belonging to the dropped/backed-up course(s).
- **Recommended Direction:** Guard `garbageCollectFiles` inside a centralized storage/GC boundary so GC refuses to delete blobs whenever `${USER_ROADMAPS_STORAGE_KEY}_corrupt_backup` exists (or unions file IDs extracted from the backup payload until the user explicitly exports/clears it). Pair this with `T2-01` and `T2-14` so binary recovery stays intact across both startup and editor flows.

### [SEAM-A2] Trackable-Item & Leaf-Chapter Divergence Between `courseItems.ts` and `useProgressStore.ts`
- **Status:** `NEW SEAM`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/lib/courseItems.ts:L38-L40`, `src/lib/courseItems.ts:L63-L74`, `src/lib/courseItems.ts:L79-L184`, `src/store/useProgressStore.ts:L149-L220`
- **Root Cause:** `isLeafChapter` checks `lessons.length === 0 && (supplements?.length ?? 0) === 0` ignoring `isSupplementTrackable`, so attaching a single informational (`trackable: false`) supplement to a milestone chapter flips `isLeafChapter` to `false` and zeroes out `computeChapterStats` (`total: 0`), making the milestone untrackable. Separately, `computeCourseStats` iterates `course.supplements` directly while `getOrderedSpineEntries` drops gap-positioned spine supplements, counting invisible items in `stats.total` and making `100%` completion mathematically unreachable.
- **Recommended Direction:** Define `isLeafChapter` (or a canonical `getTrackableChapterItemIds` helper in `courseItems.ts`) based on whether the chapter has any lessons or *trackable* supplements, and have `useProgressStore.ts` derive chapter/course totals from that single shared traversal. Pair with `T1-14` sequential chapter ordering so spine supplements and progress totals can never drift.

---

### Track T1 Findings (Domain, Schema, Exchange & Sync/i18n Readiness)

### [T1-01] Spoofed-Header Zip-Bomb & Unbounded Main-Thread Decompression in `.course.zip` Import
- **Status:** `DOWNGRADED` (`S0 -> S1`: client-side tab-crash DoS on `/editor/new`, no XSS or persistent data corruption)
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/lib/courseZip.ts:L12-L15`, `src/lib/courseZip.ts:L191-L246`, `src/lib/courseExchange.ts:L289-L319`, `src/lib/courseExchange.ts:L489-L518`
- **Root Cause:** `openCourseZipArchive` trusts the spoofable central-directory `courseEntry.uncompressedSize` before calling `courseEntry.getData(new TextWriter())` on the main thread (`useWebWorkers: false`), decompressing multi-GB deflate payloads into V8 heap before checking `courseJsonText.length`. Neither `reader.getEntries()`, `buildAttachmentMap`, nor `readAttachmentBlob` caps entry counts or enforces streaming byte limits during attachment decompression.
- **Recommended Direction:** Enforce a hard archive entry cap (`MAX_COURSE_ZIP_ENTRIES`) and `rawAttachments.length` cap, and wrap `course.json` and attachment extraction in a streaming byte-counting writer (shared with T3B archive parsers) that aborts immediately when decompressed bytes exceed configured limits. Also verify `courseJsonText` byte length (UTF-8) rather than UTF-16 `.length`.

### [T1-02] Silent Backup Data Loss When Exporting Courses With Missing/Evicted IndexedDB Files
- **Status:** `CONFIRMED`
- **Severity:** `S0`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/lib/courseExchange.ts:L49-L115`, `src/components/ExportCourseDialog.tsx:L41-L49`, `src/components/ExportCourseDialog.tsx:L70-L72`
- **Root Cause:** `buildCoursePackageExport` silently skips any missing IndexedDB record (`if (!record) continue`) and returns zero `warnings` or `missingFiles`; if all referenced files are missing, `attachments.length === 0` silently downgrades the backup from `.course.zip` to `.course.json` while leaving dangling `StoredFileRef` objects inside `course.json`. `ExportCourseDialog` counts only non-null hits and closes without alerting the user, so restoring that backup later drops every missing file resource.
- **Recommended Direction:** Return `missingFileIds` / `warnings` from `buildCoursePackageExport` (mirroring `buildAssessmentExport`) and surface missing-file counts clearly in `ExportCourseDialog` before and after export. When `includeFiles: false`, explicitly flag or strip unbundled file references so link-only exports never impersonate complete backups.

### [T1-03] Missing `autograder-run.log` Asset & CRLF/LF Byte-Size Drift in Bundled CS101 Showcase
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/data/courses/bundledSampleFiles.ts:L301-L319`, `src/data/courses/bundledSampleFiles.ts:L381-L389`, `src/data/courses/cs101-native-viewer-showcase.ts:L371-L390`, `src/data/courses/cs101-native-viewer-showcase.ts:L481-L490`, `.gitignore:L4`
- **Root Cause:** On disk, `public/sample-courses/native-viewer-showcase/files/` holds `62` files versus `63` declared entries because unanchored `*.log` in `.gitignore:L4` excluded `cs101-file-d88ed604-autograder-run.log` from Git. In addition, `cs101-student-submissions.csv` (`3585` vs `3611`) and `.tsv` (`3535` vs `3561`) drifted by `-26` bytes each on LF checkout without a `.gitattributes` EOL lock, breaking `validateCourse.test.ts` on `main`.
- **Recommended Direction:** Add `!public/sample-courses/**/*.log` (and fixture log exception) to `.gitignore`, commit the missing `autograder-run.log` asset, and add `.gitattributes` locking LF line endings for text assets. Update `bundledSampleFiles.ts` and `cs101-native-viewer-showcase.ts` byte counts to match the canonical LF files so `validateCourse.test.ts` passes deterministically cross-OS.

### [T1-04] Position- & Title-Derived IDs (`rekeyCourseContentIdsWithMap`) Break Sync, Deep Links & Out-of-Order Imports
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `L — Cross-Cutting`
- **Verified Location:** `src/lib/courseIds.ts:L97-L178`, `src/lib/courseIds.ts:L212-L348`, `src/lib/courseExchange.ts:L158-L161`, `src/lib/courseExchange.ts:L393-L404`, `src/types/course.ts:L343-L363`
- **Root Cause:** Re-deriving primary keys from `${prefix}-ch${order}-${slug}` on every save/import mutates entity IDs whenever titles, course codes, or chapter positions change, breaking multi-device sync merges and shareable `?lesson=<id>` URLs. Furthermore, `rekeyCourseContentIdsWithMap` overwrites `order = idx + 1` without sorting chapters by `chapter.order` first, and `applyLenientPrepass` injects `__tmp_ch_*` IDs after `validateRawCourseReferences`, permitting `idMap` overwrites.
- **Recommended Direction:** In the clean-break v3 schema (`SYNC_DRIVE_ARCHITECTURE_RFC.md`), mint immutable opaque entity IDs (`crs_*`, `ch_*`, `lsn_*`, `sup_*`, `q_*`) once at creation/import and compute `Ch1 / L3` display tags purely from array order. Remove the 350-line rekey/remap machinery once v3 ships, and sort chapters by `order` before normalizing any imported v2/lenient payloads.

### [T1-05] Monolithic `CourseTree` & `localStorage` Copy Conflate Premade Syllabi With User Edits (Missing Overlay & Fork)
- **Status:** `CONFIRMED` *(absorbs `T2-10`)*
- **Severity:** `S1`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `L — Cross-Cutting`
- **Verified Location:** `src/types/course.ts:L313-L342`, `src/lib/courseItems.ts:L301-L384`, `src/data/courses/index.ts:L7-L15`, `src/store/CourseProvider.tsx:L37-L53`, `src/store/CourseProvider.tsx:L118-L181`, `src/lib/storage/localRepositories.ts:L48-L146`, `src/pages/CoursePage.tsx:L318-L321`
- **Root Cause:** `CourseProvider` snapshots all premade courses into `USER_ROADMAPS_STORAGE_KEY` on the first mutation—including inline note edits via `updateCourseItemNotes` (`CoursePage.tsx:L318-L321`, which also ignores the returned `CourseUpdateResult` and skips `remapCourseProgress` if non-canonical IDs rekey)—permanently shadowing upstream syllabus updates and leaving `PREMADE_COURSE_SLUGS`/`isPremadeCourse` with `0` UI callers. This violates `CHARTER.md` §1.7, inflates `localStorage` quota, and would sync immutable premade JSON into `drive.appdata`.
- **Recommended Direction:** Split v3 storage into a read-only **Premade Registry**, user-owned/forked **User Courses**, and per-user **Personal Overlays** (`UserCourseOverlaySchema` storing personal `studyNotes`, custom links, and user Drive/local materials keyed by opaque `(courseId, itemId)`), plus hidden-premade tombstones. Provide an explicit `forkCourseDefinition` operation for structural edits and route overlay vs. fork controls to `UI_REBUILD_FEEDBACK.md`.

### [T1-06] ASCII-Only Slug & Prefix Derivation Breaks Arabic Courses, Accepts `'---'` Slugs, and Lacks `dir`/`locale`
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/lib/coursePrefix.ts:L1-L4`, `src/lib/courseIds.ts:L36-L53`, `src/types/course.ts:L329-L342`, `src/lib/courseValidation.ts:L290-L295`, `src/components/editor/CourseMetadataSection.tsx:L194`, `src/lib/assessmentBuilderUtils.ts:L289-L290`
- **Root Cause:** `deriveCoursePrefix` and `slugify` strip all characters outside `[a-z0-9]`, collapsing every Arabic course to `slug: "course"` (blocking creation of a second Arabic course) and every Arabic assessment export to `assessment.assessment.json`. Meanwhile `/^[a-z0-9-]+$/` permits degenerate `"---"` slugs, `CourseMetadataSection` converts typed Arabic letters into hyphens, and `CourseTreeSchema` lacks per-course `dir`/`locale` fields required by Goal 11.
- **Recommended Direction:** Decouple identity from slugs via opaque v3 `courseId` keys, support NFC-normalized Unicode slugs (`/^(?!-)(?!.*--)[\p{L}\p{N}-]+(?<!-)$/u` with Eastern Arabic digit normalization `٠-٩` → `0-9`), and add optional `dir: 'ltr' | 'rtl' | 'auto'` and `locale` fields to v3 `CourseDefinition`. Route the slug-input filter fix and content-direction selector to `UI_REBUILD_FEEDBACK.md`.

### [T1-07] `.course.zip` Attachment Paths Mangle Non-ASCII Names and Lack UTF-8 NFC/NFD Normalization
- **Status:** `DOWNGRADED` (`S1 -> S2`: Trillis export/import round-trips Arabic names via `attachments[].name`; only external macOS NFD-packed ZIPs fail lookup)
- **Severity:** `S2`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/lib/courseZip.ts:L45-L70`, `src/lib/courseZip.ts:L233-L245`, `src/lib/courseExchange.ts:L289-L319`
- **Root Cause:** `buildZipAttachmentPath` replaces all non-ASCII characters with `_` (`files/<id>-________.pdf`), and neither `openCourseZipArchive` nor `buildAttachmentMap` normalizes archive entry paths or `attachment.name` to Unicode NFC. Externally created or macOS-repacked `.course.zip` archives using NFD entry paths fail exact UTF-16 `Map.get(path)` lookups and silently drop attachments on import.
- **Recommended Direction:** Store deterministic ASCII archive paths (`files/<opaqueFileId>.<asciiExt>`) inside v3 `.course.zip` packages while preserving the NFC-normalized human filename in `attachments[].name`. On import, `.normalize('NFC')` both ZIP entry map keys and requested `attachment.path` / `attachment.name` strings for cross-OS UTF-8 safety.

### [T1-08] `LessonResourceSchema` Lacks Stable `id`, Causing Silent Assessment Score Loss on Title Edits
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/types/course.ts:L210-L237`, `src/store/useProgressStore.ts:L73-L77`, `src/store/ProgressProvider.tsx:L147`, `src/store/ProgressProvider.tsx:L262-L268`, `src/data/dataFormatsContent.ts:L790-L796`
- **Root Cause:** `LessonResourceSchema` has no `id` field, forcing `ProgressProvider` to key assessment scores under `${itemId}::${resourceTitle}` (`getAssessmentScoreKey`). Renaming an exam/assignment title permanently orphans the student's `bestScorePercent`/`attempts`/`passed` history, two resources with the same title under one item collide, and v3 overlays cannot target individual resources stably.
- **Recommended Direction:** Add a required opaque `id` (`res_*`) to v3 `LessonResourceSchema` (auto-minted on creation and lenient import) and rekey `assessmentScores` to `courseId -> resourceId`. Eliminate `${itemId}::${resourceTitle}` parsing from `ProgressProvider` in the clean-break v3 schema.

### [T1-09] `StoredFileRefSchema` Lacks Provider Discriminator & `sha256` Hash, Re-Bundling Static Assets and Blocking `drive.file`
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/types/course.ts:L56-L62`, `src/lib/courseExchange.ts:L77-L106`, `src/lib/courseExchange.ts:L515-L539`, `src/data/courses/bundledSampleFiles.ts:L1-L8`
- **Root Cause:** `StoredFileRefSchema` carries only `{ id, name, mimeType, sizeBytes }` with no storage-source discriminator or `sha256` digest, so bundled CS101 static assets masquerade as user IndexedDB records. Exporting `CS101` fetches all 62 static assets over HTTP into `.course.zip` and re-importing writes 62 permanent duplicate blobs into user IndexedDB, while Goal 5 `drive.file` references cannot be represented or deduplicated.
- **Recommended Direction:** Replace `StoredFileRefSchema` with a discriminated v3 `FileRefSchema` (`local` | `bundled` | `remote` with optional `sha256`, `provider`, `remoteId`, `revision`). Keep `bundled` assets out of user IndexedDB and out of `.course.zip` re-imports unless explicitly exported for offline sharing.

### [T1-10] Domain & Progress Schemas Lack HLC Revision Metadata and Deletion Tombstones for Sync Merge
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/types/course.ts:L281-L342`, `src/lib/storage/types.ts:L29-L49`, `src/store/ProgressProvider.tsx:L90-L92`, `src/store/ProgressProvider.tsx:L132-L134`
- **Root Cause:** Course entities have zero `updatedAt`/`hlc`/`deletedAt` fields, and `ProgressProvider` represents `'todo'` resets and unbookmarks by deleting keys/elements (`omitOwn`, `filter`) with no timestamps outside `AssessmentScoreRecord.updatedAt`. Merging offline snapshots across devices in Google Drive `drive.appdata` cannot distinguish a deletion from an untouched item, causing deleted progress, bookmarks, notes, or courses to resurrect.
- **Recommended Direction:** Attach per-entity Hybrid Logical Clock (`hlc`) stamps and TTL-bounded soft-delete tombstones (`deletedAt` / explicit `'todo'` entry with `hlc`) to v3 `ProgressState`, `UserCourseOverlay`, and user `CourseDefinition` records. Pair with `T2-11` `SyncProvider` ETag concurrency for deterministic server-free CRDT merges.

### [T1-11] `CourseSemesterSchema` (`1 | 2`) Must Standardize on Locked `"Term"` Nomenclature & i18n Formatting
- **Status:** `DOWNGRADED` (`S1 -> S2`: owner decision locked `"Term"` nomenclature; schema/enum alignment & i18n formatting rather than an unresolved blocker)
- **Severity:** `S2`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/types/course.ts:L35-L54`, `src/data/courses/index.ts:L17-L27`, `src/data/dataFormatsContent.ts:L112`, `src/data/dataFormatsContent.ts:L302-L307`
- **Root Cause:** `CourseSemesterSchema` hardcodes `semester: 1 | 2`, `formatCourseTerm` emits hardcoded English strings (`"1st Semester"`, `"Year N"`), and `compareCoursesByTermAndCode` sorts via raw `semA - semB`. Per the locked post-1B-2 owner decision (`DASHBOARD.md`), `"Term"` nomenclature wins over both `"Semester"` and `ui-rebuild` Checklist §3.3's seasonal (`Fall / Spring / Summer / Winter`) proposal.
- **Recommended Direction:** Standardize the v3 schema on `term` (supporting numbered/optional academic terms cleanly with an explicit sort rank map in `compareCoursesByTermAndCode`) and move `"Year / Term"` display labels to `src/i18n/` keys. Document the Checklist §3.3 update from seasonal labels to `"Term"` in `UI_REBUILD_FEEDBACK.md`.

### [T1-12] `zod@^3.25.0` Production CVE (`GHSA-mrhx-c7xc-m3w5`) Compounded by Unbounded Schema Collections
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `package.json:L27`, `src/types/course.ts:L95-L107`, `src/types/course.ts:L186-L194`, `src/types/course.ts:L281-L342`, `src/lib/storage/types.ts:L20-L47`, `src/components/viewer/markdown/notebookTypes.ts:L74-L93`
- **Root Cause:** `package.json` depends on `zod@^3.25.0` (high-severity CVE `GHSA-mrhx-c7xc-m3w5` in `npm audit --omit=dev`), and zero `z.array(...)`, `z.record(...)`, or `z.string(...)` fields in `course.ts` or `ProgressStateSchema` enforce `.max(...)` bounds. A crafted 50 MB `.course.json` or progress JSON can pack >300k items/entries and freeze or exhaust memory during validation and layout.
- **Recommended Direction:** Upgrade to `zod@^4.6.6` across the verified 4 import sites (`course.ts`, `storage/types.ts`, `localRepositories.ts`, `notebookTypes.ts`: migrate `z.ZodIssueCode.custom` → `'custom'`, `z.ZodTypeAny` → `z.ZodType`, `.passthrough()` → `z.looseObject`, and `z.string().url()` → `isSafeHttpUrl`). Add generous `.max(...)` collection/string caps across course, assessment, and progress schemas.

### [T1-13] `.assessment.json` Docs Specify Rejected `version: 2`, Plus Sync Base64 Heap Spike & No Image Magic-Byte Sniff
- **Status:** `DOWNGRADED` (`S1 -> S2`: doc contract bug + transient heap spike bounded by 50 MB + defense-in-depth raster sniffing; no direct XSS since `<img>` does not execute HTML/JS)
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/data/dataFormatsContent.ts:L607-L612`, `src/lib/assessmentExchange.ts:L17`, `src/lib/assessmentExchange.ts:L42-L50`, `src/lib/assessmentExchange.ts:L205-L213`, `src/lib/assessmentExchange.ts:L279-L310`, `src/lib/assessmentBuilderUtils.ts:L236-L253`
- **Root Cause:** `ASSESSMENT_ENVELOPE_ROWS` documents `.assessment.json` `version` as `2` while `ASSESSMENT_EXPORT_VERSION` is `1` and `parseAssessmentImport` rejects `version: 2`, breaking anyone authoring assessments from the format table. Additionally, `parseAssessmentImport` decodes arbitrarily large base64 attachments synchronously via `atob` without a per-image cap, and `isAllowedRasterImage` checks only extension/MIME strings without inspecting magic bytes.
- **Recommended Direction:** Fix `ASSESSMENT_ENVELOPE_ROWS` to `1` (or synchronize versions in v3), enforce a sensible per-image size cap on question header attachments, and add lightweight PNG/JPEG/GIF/WebP/BMP/AVIF magic-byte header verification before persisting header images in `assessmentExchange.ts`, `assessmentBuilderUtils.ts`, and `courseExchange.ts`.

### [T1-14] Spine Supplements Drop/Duplicate on Non-Sequential `chapter.order`, Unbounded `afterChapterOrder`, and Multi-Hop Prereq Cycles
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/types/course.ts:L295-L299`, `src/types/course.ts:L313-L325`, `src/types/course.ts:L365-L457`, `src/lib/courseItems.ts:L52-L77`, `src/lib/courseIds.ts:L453-L476`, `src/components/editor/SupplementEditorCard.tsx:L223`
- **Root Cause:** `CourseTreeSchema` checks `chapter.order` only as `.int().positive()` and `afterChapterOrder` only as `.int().min(0)`, so non-contiguous orders (`[1, 3]`) drop `afterChapterOrder: 2` supplements from `getOrderedSpineEntries`, duplicate orders (`[1, 1]`) emit them twice, and out-of-range values leave `SupplementEditorCard` without a matching `<option>`. Meanwhile, prerequisite validation only rejects 1-hop self-dependencies (`A -> A`), permitting multi-hop cycles (`A -> B -> A`) and parent→child cycles.
- **Recommended Direction:** Enforce unique sequential `chapter.order` (`1..N`) and `afterChapterOrder <= chapters.length` in `CourseTreeSchema` (with clamping in lenient import prepass), and add an `O(V + E)` DFS cycle check in `CourseTreeSchema.superRefine` and `validateRawCourseReferences`.

### [T1-15] Validation Drift Between `validateCourseDraft` and `CourseTreeSchema` (Untrimmed URL Failures, Shallow Checks, `weekRange`)
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/lib/courseValidation.ts:L179-L199`, `src/lib/courseValidation.ts:L228-L253`, `src/lib/courseValidation.ts:L311-L316`, `src/types/course.ts:L67-L73`, `src/types/course.ts:L215-L221`, `src/types/course.ts:L249-L267`, `src/lib/weekRange.ts:L1-L24`, `src/components/editor/MaterialRow.tsx:L128`
- **Root Cause:** `MaterialRow` stores raw untrimmed URLs that pass `validateCourseDraft` (`isSafeHttpUrl` trims whitespace) and then fail `CourseTreeSchema.safeParse` (`z.string().url()` does not trim), aborting save with an unhighlighted Zod banner; `course.ts` also duplicates URL validation three times. Additionally, `validateResource` checks `payloadCount === 0` (not `!== 1`) and skips `AssessmentSchema.safeParse`, while `validateSupplement` omits `weekRange` checks and `courseValidation.ts:L312` disagrees with `weekRange.ts:L3` on `"Weeks 5–2"`.
- **Recommended Direction:** Share one zero-dependency leaf `isSafeHttpUrl` + `.trim()` normalization across Zod schemas and `validateCourseDraft`, validate `payloadCount === 1` and `AssessmentSchema.safeParse` in draft checks, and unify `weekRange` parsing/validation across chapters and supplements (migrating to structured `{ startWeek, endWeek? }` in v3 for i18n).

### [T1-16] Assessment Builder & Grading Edge Bugs (Hint Loss on Mode Switch, Missing NFC, Premature Rounding, Proto Key Lookup)
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/lib/assessmentBuilderUtils.ts:L100-L106`, `src/lib/assessmentBuilderUtils.ts:L448-L457`, `src/lib/assessmentGrading.ts:L71-L82`, `src/lib/assessmentGrading.ts:L99-L106`, `src/lib/assessmentGrading.ts:L127-L129`, `src/types/course.ts:L97`
- **Root Cause:** `normalizeAssessmentDraft` deletes all `hint` text when `mode === 'exam'`, falls back blank IDs to colliding `'q-1'`, and compares snapshots with key-order-sensitive `JSON.stringify`. In `assessmentGrading.ts`, short-answer comparison lacks `.normalize('NFC')`, `passed` checks rounded `scorePercent` (passing `139/200 = 69.5%` on a `70%` threshold), `formatPointsLabel` prints IEEE-754 noise, and `answers[q.id]` (`L99`) lacks `Object.hasOwn` while `AssessmentQuestionSchema.id` allows prototype keys.
- **Recommended Direction:** Preserve trimmed hints across mode switches, generate unique fallback IDs (`generateQuestionId`), normalize short answers with `.normalize('NFC')`, evaluate `passed` against exact `(earnedPoints / totalPoints) * 100 >= passThreshold`, format points cleanly, and guard `q.id` / `answers[q.id]` with `isReservedPrototypeKey` + `Object.hasOwn`.

### [T1-17] Eager Seed-Course Bundling & Startup Zod Parse Tax + Factually Outdated Copy in `GUIDE101` and `DEMO201`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/data/courses/index.ts:L1-L15`, `src/data/courses/guide101-quick-start.ts:L115`, `src/data/courses/guide101-quick-start.ts:L239`, `src/data/courses/guide101-quick-start.ts:L275-L290`, `src/data/courses/guide101-quick-start.ts:L327`, `src/data/courses/demo201-feature-showcase.ts:L12`
- **Root Cause:** `courses/index.ts` statically imports all three seed courses (~70 kB raw TS) into the root entry bundle and synchronously runs `.map(parseCourseTree)` at module load even when returning users load from storage or open `/docs/*`. Meanwhile `GUIDE101` still falsely states `.html`/`.svg` are blocked (`L239`), exports embed base64 inside `.course.json` (`L277`), the Notes tab hides when empty (`L115`), links unregistered `https://trillis.app/docs/data-formats` (`L327`), and `DEMO201` says `11` material kinds instead of `12` (`L12`).
- **Recommended Direction:** Remove redundant runtime `CourseTreeSchema.parse` on build/test-verified immutable seed constants (and lazy-load heavy seed course bodies where feasible) to shrink `index.js` startup parse overhead. Update all five outdated statements in `GUIDE101` and `DEMO201` so first-time users receive accurate guidance.

### [T1-18] Preserve Composable Sub-Schema Exports in `src/types/course.ts` & Zero-Dependency Leaf Split
- **Status:** `CONFIRMED`
- **Severity:** `S3`
- **Disposition:** `LEAVE-ALONE`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/types/course.ts:L5-L325`, `src/lib/coursePrefix.ts:L1-L4`, `src/lib/dateValidation.ts:L1-L40`
- **Root Cause:** Baseline metrics flagged 15 exported Zod sub-schemas in `src/types/course.ts` as lacking external runtime callers, alongside the small leaf modules `coursePrefix.ts` and `dateValidation.ts`. These exports cost zero bundle size, enforce the circular-import firewall between `src/types/` and `src/lib/`, and directly support unit tests and future v3 overlay schemas (`isValidDmyDate` accurately validates `1000..9999`).
- **Recommended Direction:** Leave `src/types/course.ts` sub-schema exports, `coursePrefix.ts`, and `dateValidation.ts` intact per `CHARTER.md` §1.3 (*Stability Over Churn*). Let Track T6 handle true dead code (`getAllLessonIds` in `src/data/validateCourse.ts:L31-L33`, confirmed 0 callers).

---

### Track T2 Findings (State, Persistence, IndexedDB, Recovery & Sync/Drive)

### [T2-01] Dismissing `catalogRecovery` Alert Triggers Destructive Startup GC, Wiping All User IndexedDB Files
- **Status:** `CONFIRMED`
- **Severity:** `S0`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/App.tsx:L66-L79`, `src/App.tsx:L96-L103`
- **Root Cause:** On corrupt or partially recovered startup (`catalogRecovery !== null`), `App.tsx`'s GC `useEffect` returns early without latching `gcRanRef.current = true` while keeping `catalogRecovery` in its dependency array. Clicking `X` (`dismissCatalogRecovery`) transitions `catalogRecovery` to `null`, re-firing the effect and executing `garbageCollectFiles` against only the fallback/partial catalog—permanently erasing all user IndexedDB files referenced by `_corrupt_backup`.
- **Recommended Direction:** Latch a session-level `hadCatalogRecoveryRef` in `App.tsx` AND block startup/editor GC whenever `_corrupt_backup` exists in storage (see `SEAM-A1`) until the user explicitly exports or clears the backup. Add a regression test verifying dismissing `catalogRecovery` never deletes IndexedDB blobs.

### [T2-02] Optimistic Store Mutations Return `{ ok: true }` Before `localStorage` Write, Causing Split-Brain Loss & Premature GC
- **Status:** `CONFIRMED`
- **Severity:** `S0`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/store/CourseProvider.tsx:L62-L71`, `src/store/CourseProvider.tsx:L118-L168`, `src/store/ProgressProvider.tsx:L42-L49`, `src/store/ProgressProvider.tsx:L321-L389`, `src/hooks/useCourseEditorDraft.ts:L480-L531`
- **Root Cause:** `CourseProvider.addCourse`/`updateCourse` and `ProgressProvider.importProgressJson`/`importCourseProgressJson` synchronously return `{ ok: true }` before `useEffect` attempts `localStorage.setItem`, and the effect advances `savedVersionRef` even on write failure. On `QuotaExceededError`, `useCourseEditorDraft` trusts `{ ok: true }`, remaps progress, clears dirty state, runs `garbageCollectFiles` (deleting files still referenced by the last persisted catalog), and navigates away while edits silently vanish on reload.
- **Recommended Direction:** Persist synchronously to storage (or await the async v3 IndexedDB write) *before* committing React state and returning `{ ok: true }`, returning `{ ok: false, error }` immediately on `QuotaExceededError`/`SecurityError`. Keep the editor dirty and abort remap/GC/navigation whenever persistence fails.

### [T2-03] IndexedDB `waitForTransaction(tx)` Attached After `await runRequest(...)` Risks Permanent Hang & Connection Leak
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/lib/fileStore.ts:L213-L219`, `src/lib/fileStore.ts:L248-L265`, `src/lib/fileStore.ts:L304-L326`, `src/lib/fileStore.ts:L337-L383`
- **Root Cause:** All five IndexedDB operations (`putFile`, `getFile`, `deleteFile`, `listFileIds`, `garbageCollectFiles`) attach `waitForTransaction(tx)` only after `await runRequest(...)` resolves in a microtask, and `garbageCollectFiles` awaits each `store.delete(key)` sequentially. In real Chromium/Safari browsers (masked by `fake-indexeddb`'s macrotask timing), `tx.oncomplete` can fire before the microtask attaches listeners, permanently hanging the Promise and leaking open `IDBDatabase` connections that block future upgrades.
- **Recommended Direction:** Create `const txDone = waitForTransaction(tx)` synchronously right after `db.transaction(...)` before issuing any IDB requests, and queue all `store.delete(key)` calls synchronously inside the single GC transaction before awaiting `txDone`. Add tests with immediate synchronous transaction completion mocks to prevent regression.

### [T2-04] Cross-Tab Whole-Blob State Clobbering and Incomplete `StorageEvent` Sync in `CourseProvider` & `ProgressProvider`
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/store/CourseProvider.tsx:L62-L85`, `src/store/ProgressProvider.tsx:L42-L65`
- **Root Cause:** Both providers overwrite one monolithic `localStorage` key from stale in-memory state, so concurrent edits in two tabs (or after background-tab suspension) silently clobber each other's changes. Additionally, `CourseProvider`'s `handleStorage` returns early on `!result.courses` (ignoring external `localStorage.clear()`/removal and failing to surface corrupt external writes), and neither provider clears stale recovery/persistError banners when another tab writes valid state.
- **Recommended Direction:** Perform fresh read-merge-write against storage on mutations (and move to per-entity IndexedDB stores + `BroadcastChannel` in v3), handle `status === 'missing'` by resetting to premade defaults and `status === 'corrupt'` by setting `catalogRecovery`, and clear stale recovery/persist errors upon adopting valid external updates.

### [T2-05] Multi-Tab Editor Lease & GC Architecture Has Background-Tab Expiry, Non-Atomic Writes, Lazy-Chunk TOCTOU & Delete Leaks
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Cross-Cutting`
- **Verified Location:** `src/lib/fileStore.ts:L15`, `src/lib/fileStore.ts:L52-L123`, `src/App.tsx:L26-L28`, `src/App.tsx:L66-L79`, `src/store/CourseProvider.tsx:L173-L181`, `src/pages/CourseEditorPage.tsx:L65-L73`, `src/pages/CatalogPage.tsx:L211-L216`, `src/pages/CoursePage.tsx:L369-L374`
- **Root Cause:** Timer-based editor leases (`setInterval` 20s vs 60s TTL) expire under Chromium/Safari background-tab throttling, concurrent tabs race on non-atomic `EDITOR_LEASE_STORAGE_KEY` JSON writes, lazy-loaded `CourseEditorPage` delays lease acquisition, and `garbageCollectFiles` lacks a `createdAt` grace window. Separately, `CatalogPage` and `CoursePage` call `deleteCourse` without triggering GC (and `CourseProvider.deleteCourse`/`resetCatalogToDefaults` never schedules GC), leaking orphaned blobs until full reload.
- **Recommended Direction:** Hold editor leases via the Web Locks API (`navigator.locks`, auto-released on tab close/crash without polling) with a `localStorage` fallback, enforce a minimum blob age grace window (`createdAt`) inside `garbageCollectFiles`, and centralize lease-checked post-delete GC inside `CourseProvider`.

### [T2-06] `importCourseProgressJson` Silently Wipes Target Course Progress When Backup Lacks That Course Slug
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/store/ProgressProvider.tsx:L347-L389`, `src/components/ProgressBackupDialog.tsx:L91-L108`
- **Root Cause:** When restoring a single course's progress, `importCourseProgressJson` looks up `courseSlug` in the parsed backup and unconditionally calls `omitOwn` / filters out the bookmark whenever no entry matches, then returns `{ ok: true }`. Selecting a backup from another course (or pre-rename slug) silently deletes all of the target course's statuses, bookmark, and assessment scores while displaying a green `"Progress restored"` confirmation.
- **Recommended Direction:** Check whether the imported backup contains any statuses, bookmark, or assessment scores for `courseSlug`; if none exist (especially when other course keys are present), reject with `{ ok: false, error: 'Backup file does not contain progress for this course.' }` instead of wiping local progress.

### [T2-07] Unguarded `window.localStorage` Property Access Crashes App Startup in Restricted/Sandboxed Contexts
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Cross-Cutting`
- **Verified Location:** `src/lib/storage/localRepositories.ts:L19-L22`, `src/store/ThemeProvider.tsx:L14-L36`, `src/store/useCourseStore.ts:L51-L56`, `src/store/useCourseStore.ts:L83-L88`, `src/store/CourseProvider.tsx:L77`, `src/store/ProgressProvider.tsx:L54`
- **Root Cause:** In browsers with blocked third-party/local storage or sandboxed frames, evaluating the `window.localStorage` property getter itself throws `DOMException('SecurityError')` before `.getItem()`/`.setItem()` is called. `resolveStorage`, `ThemeProvider` default parameter initializers (`L15, L28`), `useCourseStore`, `CourseProvider`, and `ProgressProvider` all access `window.localStorage` outside `try/catch`, crashing `<ThemeProvider>` on initial render into `ErrorBoundary`.
- **Recommended Direction:** Extract a single `getSafeLocalStorage(): StorageLike | null` helper wrapped in `try/catch` and use it across all repositories, providers, and `storage` event handlers so restricted browsers degrade cleanly to in-memory operation.

### [T2-08] `openStoredFile` Ignores `record.blob.type` Against Inline-Tab Blocklist, Permitting Same-Origin `blob:` XSS
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/lib/openStoredFile.ts:L28-L43`, `src/lib/openStoredFile.ts:L88-L136`, `src/components/MaterialList.tsx:L73`, `src/components/MaterialList.tsx:L178-L184`
- **Root Cause:** `openStoredFile` resolves `mimeType` as `record.mimeType || record.blob.type || ''`, so whenever `record.mimeType` is a benign media type (e.g., from `fetchBundledSampleFile` when SPA fallback returns `text/html` or a tampered record), `record.blob.type` (`text/html` / `image/svg+xml`) is never checked by `isBlockedFromInlineTab` and opens raw in a same-origin `blob:` tab. It also ignores `window.open` returning `null`, duplicates `downloadBlob`, omits 8 allowed media extensions from `INLINE_EXTENSION_MIME_FALLBACKS`, and violates `CODE_QUALITY.md` §6's ban on raw `blob:` tabs for stored files.
- **Recommended Direction:** Inspect *both* `record.mimeType` and `record.blob.type` against `isBlockedFromInlineTab`, default fallback openings in `openStoredFile` to safe `downloadBlob` (or always re-wrap allowed inline media with `new Blob([record.blob], { type: allowlistedMime })`), check `window.open` return values, and sync extension maps with `materialValidation.ts`.

### [T2-09] `fileStore` Per-Op DB Open/Close, Full-Blob `structuredClone(file)` Per Upload, and Opaque `persist()` / IDB Quota Errors
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `M — Isolated`
- **Verified Location:** `src/lib/fileStore.ts:L153-L204`, `src/lib/fileStore.ts:L225-L266`, `src/lib/storage/localRepositories.ts:L31-L40`, `src/hooks/useMaterialsEditorState.ts:L291-L296`
- **Root Cause:** `requestPersistentStorageOnce` discards the `navigator.storage.persist()` result, latches permanently even when denied pre-gesture, and hides `navigator.storage.estimate()` from Safari users facing 7-day ITP eviction. Meanwhile, `shouldStoreFallbackBytes` runs `structuredClone(file)` on the entire uploaded user file on every `putFile` (and writes both `blob` and `data` bytes on fallback), `openDatabase` opens/closes a new IDB connection per call with immediate `onblocked` rejection, and IDB `QuotaExceededError` leaks raw browser errors to the UI.
- **Recommended Direction:** Cache a single shared `IDBDatabase` connection (invalidated on `onversionchange`/`onclose`), cache a one-time 1-byte `Blob` `structuredClone` probe (storing only `data` when Blob storage fails), normalize IDB quota errors via `isQuotaExceededError`, and expose `getStorageHealth()` (`persisted`, `usageBytes`, `quotaBytes`, retryable `requestPersist()`) for `ui-rebuild`.

### [T2-11] Repository Layer Lacks Sync/Drive & Dual-Host OAuth Contracts (`SyncProvider`, `RemoteFileProvider`, `AuthTokenProvider`, Async Store)
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `RFC-SYNC`
- **Effort / Radius:** `L — Cross-Cutting`
- **Verified Location:** `src/lib/storage/types.ts:L86-L138`, `src/lib/storage/localRepositories.ts:L60-L237`, `src/store/ProgressProvider.tsx:L30-L65`, `src/components/ExportCourseDialog.tsx:L42`
- **Root Cause:** `UserRoadmapRepository` and `ProgressRepository` are synchronous and coupled to 5 MB `localStorage` (with `ProgressProvider` hardcoding `localProgressRepository` instead of accepting a DI prop), and `MaterialFileRepository` lacks metadata-only listing (`ExportCourseDialog` reads full Blobs just to sum `sizeBytes`). No transport-agnostic `SyncProvider` (`drive.appdata`), `RemoteFileProvider` (`drive.file` + local LRU cache), or dual-mode `AuthTokenProvider` (Cloudflare Pages Function PKCE vs. GitHub Pages GIS fallback) interfaces exist to support Goal 5 at \$0 recurring cost.
- **Recommended Direction:** Specify clean-break v3 async IndexedDB repositories (`trillis_v3` for courses, overlays, progress, tombstones, sync outbox, and file metadata/cache) plus transport-agnostic `SyncProvider`, `RemoteFileProvider`, and `AuthTokenProvider` contracts in `SYNC_DRIVE_ARCHITECTURE_RFC.md`. Keep `localStorage` strictly for tiny synchronous pre-paint UI prefs (`theme`, `locale`).

### [T2-12] Progress Rounding Bug (`99.5% -> 100%`) and Missing Memoized Per-Chapter / Catalog Summary Selectors
- **Status:** `DOWNGRADED` (`S1 -> S2`: rounding edge case triggers only at >=200 items and current catalog size is small; still `FIX-NOW` for `ui-rebuild` card/filter contracts)
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/store/useProgressStore.ts:L125-L220`, `src/store/ProgressProvider.tsx:L391-L453`, `src/pages/CatalogPage.tsx:L34-L41`, `src/pages/CatalogPage.tsx:L147-L156`, `src/components/CourseCard.tsx:L89`
- **Root Cause:** `Math.round((done / required) * 100)` reports `100%` (green completion styling) at `200/201` (`99.5%`) and `0%` at `1/201`, while an all-skipped course reports `100%` yet is excluded from `In Progress` (`stats.done > 0 || stats.learning > 0`). In addition, `computeCourseStats` discards per-chapter stats needed by `ui-rebuild`'s sectioned progress bars, `CatalogPage` invokes `getCourseStats` twice per course per render without caching, and `ProgressContext` couples state and actions in one re-render fanout.
- **Recommended Direction:** Clamp non-complete progress strictly to `1..99%` when `0 < done < required`, expose an explicit `isCompleted` / `statusBucket` flag (defining all-skipped semantics cleanly), and provide a memoized `computeCourseProgressSummary(course, courseStatuses)` returning course stats plus per-chapter status segments for `ui-rebuild`.

### [T2-13] Root `ErrorBoundary` Lacks Safe-Mode Recovery, Emergency Export, and Route/Lazy-Chunk Isolation
- **Status:** `CONFIRMED`
- **Severity:** `S1`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/main.tsx:L13-L20`, `src/components/ErrorBoundary.tsx:L13-L66`, `src/App.tsx:L23-L34`, `src/App.tsx:L157-L174`
- **Root Cause:** The root `ErrorBoundary` offers only `"Reload App"` and `"Return to Catalog"`, trapping users in an unrecoverable crash loop with zero way to export local-first data if stored state or a root provider throws. Furthermore, all four lazy routes share one `<Suspense>` with no nested route `ErrorBoundary` or stale-chunk retry, so post-deploy dynamic import failures tear down the entire app shell.
- **Recommended Direction:** Add a provider-free `"Export Emergency Backup (JSON)"` button (safely dumping raw `localStorage` keys + diagnostic details) and optional post-export Safe Mode/Reset to `ErrorBoundary` (aligning with `CHARTER.md` §3). Wrap `<Routes>` in a route-level `ErrorBoundary` with dynamic-import chunk-failure detection and clean reload recovery.

### [T2-14] Corrupt-State Backups Lack Export/Restore UI, Weak Catalog Version/Duplicate-Slug Guards, and Single-Slot Alert Masking
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/lib/storage/localRepositories.ts:L26-L29`, `src/lib/storage/localRepositories.ts:L83-L120`, `src/lib/storage/localRepositories.ts:L173-L200`, `src/App.tsx:L96-L156`
- **Root Cause:** `App.tsx` tells users a corrupt backup was saved in browser storage without any UI to download or clear it, while repeated corrupt loads unconditionally overwrite `_corrupt_backup`. Meanwhile, `StoredCatalogEnvelopeSchema` accepts any positive integer `version` (rather than gating supported versions), `loadCatalog` allows duplicate `slug` entries in `valid[]`, and `App.tsx`'s single-slot `activeAlert` ternary hides live `QuotaExceededError` banners behind recovery banners.
- **Recommended Direction:** Preserve the first `_corrupt_backup` (do not overwrite an existing unacknowledged backup), add a `"Download Backup"` / `"Clear Backup"` control to the recovery alert, strictly gate envelope `version` and deduplicate slugs on load, and render all concurrent storage alerts as a stack.

### [T2-15] `fetchBundledSampleFile` Vulnerable to SPA `index.html` 200-OK Poisoning, Lacks Timeout/Cache, and Bloats `index.js`
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Cross-Cutting`
- **Verified Location:** `src/lib/fileStore.ts:L1`, `src/lib/fileStore.ts:L268-L299`, `src/App.tsx:L11-L15`
- **Root Cause:** Under Cloudflare Pages `_redirects` (`/* /index.html 200`), any missing bundled sample asset returns `index.html` with `200 OK` and `Content-Type: text/html`, which `fetchBundledSampleFile` accepts as a binary asset (creating a `record.mimeType` vs `record.blob.type = 'text/html'` mismatch that also feeds `T2-08` and `.course.zip` export). Additionally, `fetch(assetUrl)` has no timeout or in-memory/IDB cache, and `fileStore.ts:L1` eagerly pulls the 645-line `bundledSampleFiles.ts` manifest into root `index.js`.
- **Recommended Direction:** Reject `text/html` responses in `fetchBundledSampleFile` whenever `entry.mimeType` is non-HTML (and verify `Content-Type`), add `AbortSignal.timeout` + session blob caching, and dynamically `import('@/data/courses/bundledSampleFiles')` on demand inside `fetchBundledSampleFile` to keep the manifest out of `index.js`.

### [T2-16] `NavigationGuardProvider` Single-Slot Guard Overwrite & Unmemoized Context Fallback
- **Status:** `DOWNGRADED` (`S2 FIX-NOW -> S3 ROUTE-UI-REBUILD`: only 1 `registerGuard` caller exists today, and Phase 1B's claim to move `useNavigate()` after `if (!ctx)` would violate React's Rules of Hooks)
- **Severity:** `S3`
- **Disposition:** `ROUTE-UI-REBUILD`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/context/NavigationGuardProvider.tsx:L10-L20`, `src/context/navigationGuardContext.ts:L21-L33`, `src/hooks/useEditorNavigationGuards.ts:L97`
- **Root Cause:** `NavigationGuardProvider` stores a single `guardRef`, so registering a second concurrent dirty surface would overwrite the outer guard and clear it on unmount; separately, `useNavigationGuard`'s `!ctx` fallback allocates a fresh object literal each render (though `useNavigate()` *must* remain unconditional under `react-hooks/rules-of-hooks` unless replaced with a router-safe check). Today `useEditorNavigationGuards.ts` is the sole caller and `App` always mounts inside `<BrowserRouter>`, so no active user bug exists pre-`ui-rebuild`.
- **Recommended Direction:** Route to `UI_REBUILD_FEEDBACK.md`: when `ui-rebuild` introduces a second concurrent guarded surface (e.g., inline guarded drawer notes), upgrade `guardRef` to a LIFO `Set<NavigationGuard>` and memoize the `!ctx` fallback with `useMemo` (using `useInRouterContext()` if router-free testing is needed) without introducing conditional hooks.

### [T2-17] `ThemeProvider` Writes `localStorage` on Initial Mount Without Cross-Tab Sync; `App.tsx` Counts Orphaned Bookmarks
- **Status:** `CONFIRMED`
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/store/ThemeProvider.tsx:L51-L82`, `src/App.tsx:L132-L135`
- **Root Cause:** `ThemeProvider` runs `saveThemeMode(mode)` unconditionally on mount (`L73-L75`), violating `CODE_QUALITY.md` §5's no-initial-mount-write rule, and lacks a `storage` listener so theme toggles do not synchronize across open tabs. Separately, `App.tsx:L133` passes raw `state.bookmarks.length` to `Navbar` without intersecting against `courses`, inflating the `Bookmarked` pill when imported backups contain deleted/unknown course slugs.
- **Recommended Direction:** Gate `saveThemeMode` behind a user-mutation ref (matching `CourseProvider`/`ProgressProvider`), add a `storage` listener for `THEME_STORAGE_KEY`, and compute `bookmarkCount` by intersecting `state.bookmarks` with active `courses` slugs.

### [T2-18] `downloadBlob` 1-Second Revocation Risk on Large `.course.zip` Exports & `saveProgressState` Discards `PersistResult`
- **Status:** `CONFIRMED` *(note: `${itemId}::${resourceTitle}` score-key aspect is canonical in `T1-08`)*
- **Severity:** `S2`
- **Disposition:** `FIX-NOW`
- **Effort / Radius:** `S — Isolated`
- **Verified Location:** `src/lib/browserDownload.ts:L1-L16`, `src/store/useProgressStore.ts:L96-L105`, `src/store/ProgressProvider.tsx:L1-L455`
- **Root Cause:** `downloadBlob` defaults to `revokeDelayMs = 1000` (1s), which can revoke large multi-hundred-MB `.course.zip` Blob URLs before Safari, Firefox, or mobile download prompts finish reading the stream. Additionally, `saveProgressState` returns `void` and discards `PersistResult` (asymmetric with `saveCoursesCatalog`), and `ProgressProvider.tsx` (`455` lines) mixes pure state reducers into React callbacks.
- **Recommended Direction:** Raise `downloadBlob`'s default `revokeDelayMs` to `30_000`–`60_000` ms while preserving its returned cleanup disposer, and return `PersistResult` from `saveProgressState`. Extract pure progress transition/import reducers into `src/lib/storage/progressReducers.ts` alongside `T2-02`/`T2-04` remediation to keep `ProgressProvider.tsx` concise and testable.

### [T2-19] `fileRead.ts` and `theme.ts` Stability Assessment
- **Status:** `CONFIRMED`
- **Severity:** `S3`
- **Disposition:** `LEAVE-ALONE`
- **Effort / Radius:** `XS — Isolated`
- **Verified Location:** `src/lib/fileRead.ts:L1-L39`, `src/lib/theme.ts:L1-L77`
- **Root Cause:** `fileRead.ts` implements strict, tested 3-tier `Blob` → `FileReader` → `Response` fallbacks with zero unsafe casts, and `theme.ts` maintains exact Light/Dark parity with `src/index.css` until `ui-rebuild` replaces the visual token system. Neither module carries security, persistence, or sync defects.
- **Recommended Direction:** Leave both modules untouched in Phase 3 per `CHARTER.md` §1.3 (*Stability Over Churn*) and §1.5 (*No Legacy UI Polish*). Let `ui-rebuild` supersede `theme.ts` cleanly during visual token migration.

---

## 4. Rejected / Merged Log

| Original ID | Disposition | Cited Location | 1-Sentence Evidence-Backed Reason |
|---|---|---|---|
| `T2-10` | `MERGED-INTO-T1-05` | `src/store/CourseProvider.tsx:L37-L53, L118-L181`; `src/lib/storage/localRepositories.ts:L48-L146`; `src/pages/CoursePage.tsx:L318-L321` | Storage/provider half of the exact same `S1 RFC-SYNC` architectural issue as `T1-05` (monolithic premade courses copied into `localStorage` on first edit instead of Personal Overlay + Fork-a-Copy); all `file:line` evidence and `CoursePage.tsx:L320` details were absorbed into `T1-05`. |
