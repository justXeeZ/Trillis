# Track T2 Audit Report — Persistence, State Resilience & Sync/Drive Architecture

> **Track:** T2 (`@t2-persistence`) · **Phase:** 1B-1 (Read-Only Discovery)
> **Branch:** `audit-hardening` (base `main` @ `0cee11b`, `v2.12.0.a`)
> **Primary Owned Files Audited (17 runtime files, ~2.6k LOC):**
> `src/main.tsx`, `src/App.tsx`, `src/store/{CourseProvider.tsx,useCourseStore.ts,ProgressProvider.tsx,useProgressStore.ts,ThemeProvider.tsx,useThemeStore.ts}`, `src/lib/storage/{types.ts,localRepositories.ts}`, `src/lib/{fileStore.ts,openStoredFile.ts,browserDownload.ts,fileRead.ts,theme.ts}`, `src/context/{NavigationGuardProvider.tsx,navigationGuardContext.ts}` *(plus cross-boundary context inspection of `ErrorBoundary.tsx`, `CatalogPage.tsx`, `CoursePage.tsx`, `CourseEditorPage.tsx`, `useCourseEditorDraft.ts`, `useMaterialsEditorState.ts`, `ProgressBackupDialog.tsx`, `MaterialList.tsx`)*.

---

## Executive Summary

| Severity | Count | Findings |
|---|---:|---|
| **S0 Critical** | 2 | `T2-01`, `T2-02` |
| **S1 High** | 11 | `T2-03`, `T2-04`, `T2-05`, `T2-06`, `T2-07`, `T2-08`, `T2-09`, `T2-10`, `T2-11`, `T2-12`, `T2-13` |
| **S2 Medium** | 5 | `T2-14`, `T2-15`, `T2-16`, `T2-17`, `T2-18` |
| **S3 Low** | 1 | `T2-19` (`LEAVE-ALONE`) |
| **Total** | **19** | *(Hard cap: 25)* |

| Disposition | Count | Findings |
|---|---:|---|
| **`FIX-NOW`** | 16 | `T2-01`–`T2-09`, `T2-12`–`T2-18` |
| **`RFC-SYNC`** | 2 | `T2-10`, `T2-11` *(architectural foundations for Phase 2B RFC + clean-break v3)* |
| **`LEAVE-ALONE`** | 1 | `T2-19` |

### Top Highlights
1. **Two S0 Silent Data-Loss Traps:**
   - Dismissing the `catalogRecovery` alert banner in `src/App.tsx` re-triggers startup GC against the reset premade-only catalog and **permanently deletes every user file in IndexedDB** (`T2-01`).
   - Store mutations (`addCourse`, `updateCourse`, `importProgressJson`) synchronously return `{ ok: true }` before `useEffect` attempts `localStorage.setItem`, causing split-brain state, prematurely remapped progress, and destructive IndexedDB GC on `QuotaExceededError` (`T2-02`).
2. **Real-Browser IndexedDB Hang Masked by `fake-indexeddb`:** Every IDB operation in `src/lib/fileStore.ts` attaches `waitForTransaction(tx)` *after* `await runRequest(...)`, risking permanent Promise hangs and leaked connections in Safari/Chromium when `tx.oncomplete` fires before the microtask resumes (`T2-03`).
3. **Security & Data-Integrity Catches:** `openStoredFile.ts` fails to check `record.blob.type` against the inline-tab blocklist when `record.mimeType` is benign (same-origin `blob:` XSS vector, `T2-08`); `importCourseProgressJson` silently wipes a course's progress when given a backup lacking that course slug (`T2-06`); unguarded `window.localStorage` getter access crashes app startup in restricted/sandboxed contexts (`T2-07`).
4. **Sync/Drive, Safari Resilience & `ui-rebuild` Readiness:** Premade courses are copied into user `localStorage` on first edit (`T2-10`), blocking upstream updates and personal overlays; `ProgressProvider` lacks memoized per-chapter summary selectors and rounds `99.5%` to `100%` (`T2-12`); `fileStore` hides Safari 7-day eviction (`navigator.storage.persist()`) and lacks `SyncProvider` / `RemoteFileProvider` / Cloudflare OAuth interfaces (`T2-09`, `T2-11`).

---

## Findings

### [T2-01] Dismissing `catalogRecovery` Alert Triggers Destructive Startup GC, Wiping All User IndexedDB Files
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/App.tsx:L66-L79`, `src/App.tsx:L96-L103`
- **Category:** Persistence
- **Evidence & Failure Mode:** When `localStorage[COURSES_STORAGE_KEY]` is corrupt at startup, `CourseProvider` backs up the raw JSON to `college_course_trees_catalog_v2_corrupt_backup`, falls back `courses` to the 3 premade defaults, and sets `catalogRecovery = { status: 'corrupt', ... }`. In `App.tsx:L66-L79`:
  ```ts
  useEffect(() => {
    if (gcRanRef.current) return;
    if (catalogRecovery !== null) return;
    ...
    gcRanRef.current = true;
    void garbageCollectFiles(collectReferencedFileIds(courses)).catch(() => {});
  }, [courses, location.pathname, catalogRecovery]);
  ```
  On initial mount, `catalogRecovery !== null` returns early **without setting `gcRanRef.current = true`**. The moment the user clicks the `X` button (`dismissCatalogRecovery`) to dismiss the alert banner, `catalogRecovery` transitions to `null`, the `useEffect` re-runs because `catalogRecovery` is in the dependency array, and `garbageCollectFiles(collectReferencedFileIds(courses))` immediately runs against the 3 premade defaults—**permanently deleting every uploaded PDF, video, audio file, and assessment image in IndexedDB** belonging to the user's courses stored in `_corrupt_backup`.
- **Why Worth Fixing (or Leaving Alone):** Dismissing an informational warning banner must never silently destroy binary user assets that were explicitly preserved via corrupt-backup recovery. Fixing this requires latching a session-wide `hadCatalogRecoveryRef` (or refusing startup GC whenever a `_corrupt_backup` key exists until the user explicitly clears/restores it), with near-zero regression risk.
- **Cross-Track Pings:** None

---

### [T2-02] Optimistic Store Mutations Return Success Before `localStorage` Persistence, Causing Split-Brain Data Loss & Premature GC on `QuotaExceededError`
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/store/CourseProvider.tsx:L62-L71`, `src/store/CourseProvider.tsx:L118-L168`, `src/store/ProgressProvider.tsx:L42-L49`, `src/store/ProgressProvider.tsx:L321-L389`, `src/hooks/useCourseEditorDraft.ts:L480-L531`
- **Category:** Persistence
- **Evidence & Failure Mode:** `CourseProvider.addCourse` (`L94-L123`) and `updateCourse` (`L125-L171`) increment `mutationVersionRef`, call `setCourses(...)`, and **synchronously return `{ ok: true, ... }`** before persistence is attempted in the subsequent `useEffect` (`L62-L71`). When `localStorage.setItem` throws `QuotaExceededError` (or `SecurityError`):
  1. `useCourseEditorDraft.ts:L480-L531` trusts `result.ok === true`, calls `remapCourseProgress(...)`, sets `setBaselineDraft(draft)` (disabling the unsaved-changes guard), runs `garbageCollectFiles(collectReferencedFileIds(nextCourses))` (which **deletes old IndexedDB files still referenced by the last persisted catalog**), and navigates away to `/course/${savedSlug}`.
  2. Afterwards, `CourseProvider`'s `useEffect` fails `saveCoursesCatalog(courses)`, sets `savedVersionRef.current = mutationVersionRef.current` **despite failure**, and leaves in-memory state permanently diverged from `localStorage`. On reload, all edits vanish and remapped progress is orphaned.
  3. Identically, `ProgressProvider.importProgressJson` (`L321-L329`) and `importCourseProgressJson` (`L347-L389`) return `{ ok: true }` so `ProgressBackupDialog` displays `"Progress restored..."` even if `localProgressRepository.saveProgress(state)` fails with `QuotaExceededError` in the post-render effect (`L42-L49`).
- **Why Worth Fixing (or Leaving Alone):** Writing to `localStorage` (or the v3 IndexedDB store) **before** committing state and returning `{ ok: false, error }` on persistence failure eliminates split-brain data loss, stops destructive GC from deleting files referenced by the persisted catalog, and keeps the editor open/dirty so the user can export a backup before losing work.
- **Cross-Track Pings:** `@t4b-authoring` (`useCourseEditorDraft.ts:L480-L531` assumes synchronous `{ ok: true }` means saved and immediately runs GC/navigation); `@t4a-study` (`ProgressBackupDialog.tsx:L91-L108`)

---

### [T2-03] IndexedDB `waitForTransaction(tx)` Attached After `await runRequest(...)` Risks Permanent Hang & Connection Leak in Real Browsers
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/lib/fileStore.ts:L213-L219`, `src/lib/fileStore.ts:L248-L265`, `src/lib/fileStore.ts:L304-L326`, `src/lib/fileStore.ts:L337-L383`
- **Category:** Persistence
- **Evidence & Failure Mode:** All five IndexedDB operations (`putFile` `L261-L262`, `getFile` `L308-L309`, `deleteFile` `L342-L343`, `listFileIds` `L354-L355`, `garbageCollectFiles` `L367-L378`) follow:
  ```ts
  const tx = db.transaction(FILE_STORE_NAME, 'readwrite');
  const store = tx.objectStore(FILE_STORE_NAME);
  await runRequest(store.put(record));
  await waitForTransaction(tx);
  ```
  `waitForTransaction(tx)` attaches `tx.oncomplete` / `tx.onerror` / `tx.onabort` **only after** `await runRequest(...)` resolves in a microtask. In real browsers (especially WebKit/Safari and Chromium on `readonly` transactions or `garbageCollectFiles` when `deletedCount === 0`), once the final `IDBRequest`'s `onsuccess` finishes with no new requests queued synchronously, the transaction can fire `complete` before the microtask attaches `tx.oncomplete`. When that happens, `waitForTransaction(tx)` **hangs indefinitely**, `finally { db.close(); }` never runs, and the open connection blocks future `indexedDB.open` version upgrades. `fake-indexeddb` in Vitest masks this bug because it schedules `tx.oncomplete` on a macrotask. Additionally, `garbageCollectFiles` (`L370-L376`) awaits each `store.delete(key)` sequentially instead of queuing all deletes synchronously within the single transaction.
- **Why Worth Fixing (or Leaving Alone):** Attaching `const txDone = waitForTransaction(tx)` synchronously immediately after `db.transaction(...)` (before issuing requests) and queuing GC deletes synchronously is a small, zero-risk fix that prevents catastrophic real-browser hangs in file upload/view/export/GC flows.
- **Cross-Track Pings:** None

---

### [T2-04] Cross-Tab Whole-Blob State Clobbering and Incomplete `StorageEvent` Sync in `CourseProvider` and `ProgressProvider`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/store/CourseProvider.tsx:L62-L85`, `src/store/ProgressProvider.tsx:L42-L65`
- **Category:** Persistence
- **Evidence & Failure Mode:** Both providers serialize the entire catalog or entire `ProgressState` as a single monolithic `localStorage` JSON blob on every write:
  1. **Lost updates across tabs:** If Tab A toggles a lesson in Course 1 while Tab B toggles a lesson in Course 2 (or edits another course) before `StorageEvent` delivery—or while one tab is background-suspended/bfcached—each tab overwrites the entire key with its own in-memory snapshot, silently erasing the other tab's changes.
  2. **Stale state on external clear/remove in `CourseProvider` (`L79-L81`):** `handleStorage` calls `localUserRoadmapRepository.loadCatalog()` and returns early on `if (!result.courses) return;`. If another tab clears `localStorage` (`event.key === null`) or removes `COURSES_STORAGE_KEY`, `status` is `'missing'` (`courses: null`), so Tab A stays stuck showing deleted courses instead of resetting to premade defaults.
  3. **Corrupt external write & stale alert banners:** If another tab writes corrupt catalog JSON, `CourseProvider` silently ignores it (`if (!result.courses) return;`) instead of updating `catalogRecovery`. Conversely, when another tab writes valid catalog/progress state, neither `CourseProvider.tsx:L81` nor `ProgressProvider.tsx:L61` clears stale `catalogRecovery` / `progressRecovery` / `persistError` banners.
- **Why Worth Fixing (or Leaving Alone):** Multi-tab study (e.g., studying one course while authoring or tracking another) is a core desktop workflow. Read-merge-write against fresh storage on mutation (keyed per course/item with `BroadcastChannel` + `StorageEvent`, and full entity-level isolation in v3) prevents silent cross-tab data loss and directly prepares the local store for multi-device sync merge semantics.
- **Cross-Track Pings:** `@t1-domain` (v3 per-course / per-overlay / per-progress entity boundaries and HLC merge)

---

### [T2-05] Multi-Tab Editor Lease & GC Architecture Has Background-Tab Expiry, Non-Atomic Lease Writes, Lazy-Chunk TOCTOU, and Uncollected Catalog/CoursePage Deletes
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/lib/fileStore.ts:L15`, `src/lib/fileStore.ts:L52-L123`, `src/App.tsx:L26-L28`, `src/App.tsx:L66-L79`, `src/store/CourseProvider.tsx:L173-L181`, `src/pages/CourseEditorPage.tsx:L65-L73`, `src/pages/CatalogPage.tsx:L211-L216`, `src/pages/CoursePage.tsx:L369-L374`
- **Category:** Persistence
- **Evidence & Failure Mode:** Four concrete flaws weaken IndexedDB garbage collection and multi-tab editor protection:
  1. **Background-tab timer throttling expires active editor leases:** `CourseEditorPage.tsx:L68` renews the lease via `setInterval(..., 20_000)` against `EDITOR_LEASE_TTL_MS = 60_000` (`fileStore.ts:L15`). Chromium Intensive Wake-Up Throttling and Safari/iOS background suspension throttle or freeze `setInterval` to `>= 60s` (or indefinitely), causing Tab A's lease to expire while still open with unsaved uploads; Tab B's save or reload then deletes Tab A's uploaded files. Using `navigator.locks` (Web Locks API, held automatically by the browser until tab close/crash with zero polling!) with a `localStorage` fallback fixes this fundamentally.
  2. **Non-atomic read-modify-write on `EDITOR_LEASE_STORAGE_KEY` (`fileStore.ts:L85-L111`):** Two editor tabs calling `touchEditorLease` / `clearEditorLease` concurrently can overwrite each other's entries in the shared JSON map.
  3. **Lazy-chunk + async-GC TOCTOU window:** `CourseEditorPage` is `React.lazy` (`App.tsx:L26-L28`), so `touchEditorLease` does not run until the JS chunk loads, AND `App.tsx:L72-L76` checks `hasActiveEditorLease()` once before starting async `garbageCollectFiles` (which has no grace period on `record.createdAt`, e.g., never GC blobs created in the last N minutes).
  4. **Orphaned files leaked on Catalog/CoursePage deletes:** `CatalogPage.tsx:L213-L214` and `CoursePage.tsx:L370-L371` call `deleteCourse(slug)` without triggering GC (and `CourseProvider.tsx:L173-L181` `deleteCourse` / `resetCatalogToDefaults` never schedules GC), leaving deleted courses' multi-hundred-MB blobs in IndexedDB until a full reload because `App.tsx` sets `gcRanRef.current = true` once per session.
- **Why Worth Fixing (or Leaving Alone):** Replacing timer-based leases with Web Locks API (`navigator.locks` + `localStorage` fallback), adding a minimum blob age grace period (e.g., `createdAt` grace window) inside `garbageCollectFiles`, and centralizing post-delete GC inside `CourseProvider` closes both data-loss races and disk-quota leaks cleanly.
- **Cross-Track Pings:** `@t4b-authoring` (`CourseEditorPage.tsx:L65-L73` lease lifecycle); `@t6-hygiene` (E2E `[SEC-002]` multi-tab lease assertions in `tests/e2e/courseEditor.e2e.tsx`)

---

### [T2-06] `importCourseProgressJson` Silently Wipes Target Course Progress When Backup Does Not Contain That Course Slug
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/store/ProgressProvider.tsx:L347-L389`
- **Category:** Persistence
- **Evidence & Failure Mode:** When restoring single-course progress via `importCourseProgressJson(courseSlug, raw)`:
  ```ts
  const importedStatuses = getOwn(result.state.statuses, courseSlug);
  const importedBookmarked = result.state.bookmarks.includes(courseSlug);
  const importedScores = getOwn(result.state.assessmentScores, courseSlug);
  ...
  const nextStatuses =
    importedStatuses && Object.keys(importedStatuses).length > 0
      ? setOwn(prev.statuses, courseSlug, importedStatuses)
      : omitOwn(prev.statuses, courseSlug);
  ```
  If a user accidentally selects a backup from a *different* course (or from before the course's slug was renamed, or a backup that only has entries for other courses), `parseImportedProgressJson` succeeds, all three lookups for `courseSlug` are `undefined`/`false`, and `importCourseProgressJson` **silently deletes all of `courseSlug`'s lesson statuses, bookmark, and assessment scores**, then returns `{ ok: true }`—causing `ProgressBackupDialog.tsx:L96-L103` to show a green success banner: `"Progress restored for <CODE>."`
- **Why Worth Fixing (or Leaving Alone):** Accidental wrong-file selection during backup restore is a common user mistake and currently results in irreversible silent wipe of a course's entire study history. Checking whether the imported payload contains any entry for `courseSlug` (and returning `{ ok: false, error: ... }` when the backup has other courses but no matching entry for `courseSlug`) is a 10-line, zero-risk guard.
- **Cross-Track Pings:** `@t4a-study` (`ProgressBackupDialog.tsx:L89-L109` restore confirmation flow)

---

### [T2-07] Unguarded `window.localStorage` Property Access Crashes App Startup in Restricted/Sandboxed Browser Contexts
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Cross-Cutting
- **Location:** `src/lib/storage/localRepositories.ts:L19-L22`, `src/store/ThemeProvider.tsx:L14-L36`, `src/store/useCourseStore.ts:L51-L56`, `src/store/useCourseStore.ts:L83-L88`, `src/store/CourseProvider.tsx:L77`, `src/store/ProgressProvider.tsx:L54`
- **Category:** Persistence
- **Evidence & Failure Mode:** In browsers with third-party storage blocked, strict privacy profiles, or sandboxed contexts, merely reading the `window.localStorage` getter throws `DOMException('SecurityError')` before `.getItem()` or `.setItem()` is ever invoked.
  - `localRepositories.ts:L19-L22` (`resolveStorage`) reads `window.localStorage` outside any `try/catch` and is called at the top of `loadCatalog`, `saveCourses`, `clear`, `loadProgressDetailed`, `saveProgress`, and `clearProgress`.
  - `ThemeProvider.tsx:L15` and `L28` evaluate `typeof window !== 'undefined' ? window.localStorage : null` in the **default parameter initializer**—*before* entering the `try/catch` block inside `loadThemeMode` / `saveThemeMode`!
  - `useCourseStore.ts:L55` & `L87`, `CourseProvider.tsx:L77`, and `ProgressProvider.tsx:L54` similarly dereference `window.localStorage` outside `try/catch`.
  As a result, `<ThemeProvider>` throws synchronously during initial render and crashes the entire app into `ErrorBoundary` before `AppShell` can mount—even though `index.html:L27-L37` and `fileStore.ts:L32-L45` explicitly try to handle blocked storage gracefully.
- **Why Worth Fixing (or Leaving Alone):** Centralizing a single `getSafeLocalStorage(): StorageLike | null` helper wrapped in `try/catch` eliminates a full-app startup crash in restricted browsers with minimal diff and zero downside.
- **Cross-Track Pings:** None

---

### [T2-08] `openStoredFile` Fails to Inspect `record.blob.type` Against Inline-Tab Blocklist, Permitting Same-Origin `blob:` XSS on Mismatched MIME
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/lib/openStoredFile.ts:L28-L43`, `src/lib/openStoredFile.ts:L88-L136`
- **Category:** Security
- **Evidence & Failure Mode:** In `src/lib/openStoredFile.ts:L92`, `mimeType` is resolved via `record.mimeType || record.blob.type || ''`, so whenever `record.mimeType` is non-empty, `record.blob.type` is **never inspected** by `isBlockedFromInlineTab` (`L55-L62`). If an IndexedDB record has a benign `record.mimeType` (e.g., `'image/png'` or `'video/mp4'`) while its underlying `record.blob.type` is `'text/html'` or `'image/svg+xml'` (for example, via a crafted `.course.zip` or tampered blob), `isInlineTabMedia` returns `true`, `L110` skips re-wrapping because `record.blob.type` is truthy and not `'application/octet-stream'`, and `L117-L123` executes `window.open(URL.createObjectURL(record.blob), '_blank', 'noopener,noreferrer')`. A `blob:` URL inherits Trillis's **same origin** (full access to `localStorage` and IndexedDB), turning this into a same-origin stored XSS vector. Secondary defects in the same function:
  1. `window.open(...)` return value (`null` when blocked by popup blockers) is ignored while returning `true` (`L123`, `L135`).
  2. `L125-L133` duplicates `downloadBlob` (`src/lib/browserDownload.ts`), violating the Reuse-First Gate.
  3. `INLINE_EXTENSION_MIME_FALLBACKS` (`L28-L43`) omits `.bmp`, `.avif`, `.aac`, `.flac`, `.oga`, `.opus`, `.ogv`, `.weba` even though `materialValidation.ts` allows them.
  4. Opening raw `blob:` tabs contradicts `docs/CODE_QUALITY.md` §6 (*"stored files never expose raw `blob:` 'Open in new tab' links"*); the fallback in `MaterialList.tsx:L73` should default to safe download (via `downloadBlob`) or strictly re-wrap with an allowlisted MIME `new Blob([record.blob], { type: allowlistedMime })` after checking both `record.mimeType` and `record.blob.type`.
- **Why Worth Fixing (or Leaving Alone):** Defense-in-depth against same-origin `blob:` script execution is mandatory (`S1`). Always checking both `record.mimeType` and `record.blob.type` and forcing safe download or explicit allowlisted-MIME re-wrapping takes <20 lines and eliminates the vector completely.
- **Cross-Track Pings:** `@t3a-security` (align `openStoredFile.ts` same-origin `blob:` policy with `materialValidation.ts` & `MaterialViewerModal`)

---

### [T2-09] `fileStore` Per-Op DB Open/Close, Full-Blob `structuredClone(file)` Per Upload, and Opaque `navigator.storage.persist()` Leave Safari Users Vulnerable to 7-Day Eviction and Unhandled IDB Quota Errors
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Location:** `src/lib/fileStore.ts:L153-L204`, `src/lib/fileStore.ts:L225-L266`, `src/lib/storage/localRepositories.ts:L31-L40`
- **Category:** Persistence
- **Evidence & Failure Mode:** `src/lib/fileStore.ts` has four compounding storage-resilience flaws:
  1. **Safari 7-day eviction blindness (`L153-L169`):** `requestPersistentStorageOnce()` discards the boolean returned by `navigator.storage.persist()`, locks `persistRequested = true` permanently even when initially denied (browsers frequently deny `persist()` before user interaction or first upload), and never exposes `persisted` status or `navigator.storage.estimate()` (`usage`, `quota`) to the UI. On iOS/macOS Safari (ITP), non-persisted IndexedDB + `localStorage` data is evicted after 7 days of inactivity without warning.
  2. **Uncached full-Blob `structuredClone(file)` on every upload (`L225-L246`):** `shouldStoreFallbackBytes(file)` runs `structuredClone(file)` on the *actual uploaded user file* (which has no size cap—e.g. a 500 MB lecture video) on every `putFile` call instead of caching a one-time 1-byte `Blob` capability test. When fallback triggers, `L257-L258` writes **both** `blob: file` and `data: Uint8Array` into the same IDB record, doubling RAM and disk consumption.
  3. **Per-operation `indexedDB.open()` / `db.close()` + immediate `onblocked` rejection (`L171-L204`):** Exporting or importing a 40-file `.course.zip` opens and closes 40 sequential IDB connections, and `request.onblocked` immediately rejects instead of sharing a cached singleton `IDBDatabase` promise invalidated on `onversionchange` / `onclose`.
  4. **Raw IndexedDB `QuotaExceededError` leaks to UI (`L237-L266`):** `putFile` does not normalize IDB `QuotaExceededError` via `isQuotaExceededError` (`localRepositories.ts:L31-L40`), so `useMaterialsEditorState.ts:L294` and `courseExchange.ts:L689` display opaque browser errors instead of actionable quota guidance.
- **Why Worth Fixing (or Leaving Alone):** Directly prevents silent Safari storage eviction surprises, eliminates O(fileSize) wasted clones on large video uploads, improves batch import/export throughput, and gives `ui-rebuild` (Goal 5) the `getStorageHealth()` (`persisted`, `usageBytes`, `quotaBytes`) primitive it needs.
- **Cross-Track Pings:** `@t4b-authoring` (`useMaterialsEditorState.ts:L291-L296` error messaging on failed upload)

---

### [T2-10] Premade Courses Are Copied Into User `localStorage` on First Mutation, Blocking Upstream Updates, Personal Overlays, and Clean Sync
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `src/store/CourseProvider.tsx:L37-L53`, `src/store/CourseProvider.tsx:L118-L181`, `src/lib/storage/localRepositories.ts:L48-L146`, `src/pages/CoursePage.tsx:L318-L321`
- **Category:** Sync-Drive
- **Evidence & Failure Mode:** `PremadeRoadmapRepository` is consulted only when `localStorage[USER_ROADMAPS_STORAGE_KEY]` is missing (`CourseProvider.tsx:L48`, `useCourseStore.ts:L70`). On the first mutation—even saving a single inline study note in `CourseItemDrawer` (`CoursePage.tsx:L318-L321` calls `updateCourse(course.slug, updated)`)—`CourseProvider` serializes **every premade course** alongside user courses into `USER_ROADMAPS_STORAGE_KEY`. Consequently:
  1. **Upstream premade updates never reach existing users:** New or updated bundled courses are permanently masked unless the user runs `resetCatalogToDefaults()` (which destroys all user-created courses).
  2. **Violates `CHARTER.md` Rule 7 (Premade End-User Model):** Personal study notes, custom links, and personal Drive/local materials cannot be layered as a **Personal Overlay** on top of immutable premade courses while keeping an explicit **"Fork a Copy"** action for structural syllabus edits.
  3. **Quota & Sync bloat:** Storing full copies of `CS101`, `DEMO201`, and `GUIDE101` in `localStorage` consumes scarce 5 MB quota and would sync immutable premade JSON into Google Drive `drive.appdata` with version conflicts across devices.
  4. **Expensive note edits:** Every single inline note save in `CoursePage.tsx:L318-L321` triggers full-course `validateRawCourseReferences` + `rekeyCourseContentIdsWithMap` + `CourseTreeSchema.safeParse` + full-catalog `JSON.stringify`, and `CoursePage.tsx:L320` ignores the returned `CourseUpdateResult`.
- **Why Worth Fixing (or Leaving Alone):** Separating storage into **Premade Registry (read-only bundled)** + **User-Owned / Forked Courses (`user_courses`)** + **Personal Overlays (`course_overlays`, keyed by stable `courseId` & `itemId`)** + **Hidden/Dismissed Premade Tombstones** is a hard prerequisite for Goal 5 Sync/Drive and `CHARTER.md` Rule 7, and is explicitly permitted under Clean-Break v3 Schema Permission.
- **Cross-Track Pings:** `@t1-domain` (v3 Course Definition vs. User Overlay vs. Fork schema contracts)

---

### [T2-11] Repository Layer Lacks Sync/Drive & Dual-Host OAuth Contracts (`SyncProvider`, `RemoteFileProvider`, `AuthTokenProvider`, Tombstones/HLC, Async Local Store)
- **Severity:** S1
- **Disposition:** RFC-SYNC
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `src/lib/storage/types.ts:L86-L138`, `src/lib/storage/localRepositories.ts:L60-L237`, `src/store/ProgressProvider.tsx:L30-L65`
- **Category:** Sync-Drive
- **Evidence & Failure Mode:** Inspecting `src/lib/storage/types.ts` and the store providers reveals five structural blockers to Goal 5 (Zero-Cost Google Drive Sync + Cloudflare Pages OAuth / GitHub Pages GIS fallback):
  1. **Synchronous `StorageLike` coupling & 5 MB `localStorage` ceiling:** `UserRoadmapRepository` and `ProgressRepository` are synchronous and coupled to `localStorage`, whereas `ProgressProvider.tsx:L30-L65` does not even accept a `progressRepository` DI prop (unlike `CourseProviderProps`), hardcoding `localProgressRepository` on lines 31, 47, and 56.
  2. **Zero conflict/deletion metadata:** Neither courses nor progress carry opaque stable entity IDs, per-entity `updatedAt` / Hybrid Logical Clock (HLC), `etag`/`rev`, or **tombstones** (`deletedAt`)—making multi-device merge impossible without resurrecting deleted courses/bookmarks/notes.
  3. **No `SyncProvider` interface:** No transport-agnostic sync contract exists for `drive.appdata` JSON sync (`pullDelta(cursor)`, `pushBatch(ops, expectedEtag)`, `getStatus()`, `onStatusChange()`).
  4. **No `RemoteFileProvider` / provider-agnostic `FileRef`:** `MaterialFileRepository` (`types.ts:L132-L138`) assumes local-only IndexedDB `StoredFileRecord` without `provider: 'local' | 'bundled' | 'google-drive'`, `remoteId`, `sha256`, upload progress, or bounded local LRU caching over `drive.file` (user-visible `Trillis/` folder in My Drive) and lacks metadata-only listing (`ExportCourseDialog.tsx:L42` currently reads full `Blob` records from IDB just to sum `sizeBytes`).
  5. **No dual-mode `AuthTokenProvider` boundary:** Production (Cloudflare Pages at `/`) needs Authorization Code + PKCE backed by stateless **Cloudflare Pages Functions** (`functions/api/auth/{login,callback,refresh,logout}.ts`) keeping `GOOGLE_CLIENT_SECRET` server-side and storing an encrypted refresh token in an `HttpOnly; Secure; SameSite=Lax` cookie (\$0/mo, zero DB), while active dev/staging (GitHub Pages at `/Trillis/`) needs automatic graceful fallback to browser-only Google Identity Services (GIS) Token Client with in-memory access token + reconnect prompt on 1h expiry.
- **Why Worth Fixing (or Leaving Alone):** Designing these exact clean-break v3 interfaces in `SYNC_DRIVE_ARCHITECTURE_RFC.md` (with IndexedDB as the unified async v3 primary store for courses, overlays, progress, sync outbox, and file cache—leaving `localStorage` only for tiny sync-free UI preferences like theme/locale) achieves \$0 recurring cost and allows swapping Google Drive for a future real-time backend without rewriting schemas or UI.
- **Cross-Track Pings:** `@t1-domain` (v3 opaque IDs, tombstones, HLC, provider-agnostic `FileRef`); `@t3a-security` (Cloudflare Pages `_headers` CSP for Google OAuth/Drive APIs, cookie security flags, `_redirects` `/api/*` bypass)

---

### [T2-12] Progress Rounding Bug (`99.5% -> 100%`) and Missing Memoized Per-Chapter / Catalog Summary Selectors for `ui-rebuild`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/store/useProgressStore.ts:L125-L220`, `src/store/ProgressProvider.tsx:L391-L453`, `src/pages/CatalogPage.tsx:L34-L41`, `src/pages/CatalogPage.tsx:L147-L156`
- **Category:** Performance
- **Evidence & Failure Mode:**
  1. **False `100%` completion rounding bug (`useProgressStore.ts:L144`, `L217`):** `percentDone` computes `Math.round((done / required) * 100)`. Whenever `done < required` and `done / required >= 0.995` (e.g., `200 / 201` items done = `99.502%`), `Math.round` returns **`100`**, turning progress bars green (`CourseCard.tsx:L89`) while items remain unfinished! Conversely, `1 / 201` (`0.497%`) rounds to `0%`. Additionally, an all-skipped course (`total > 0, skipped === total, required === 0, done === 0`) reports `percentDone: 100` while `CatalogPage.tsx:L38` (`stats.done > 0 || stats.learning > 0`) excludes it from `In Progress`—creating contradictory filter states for `ui-rebuild`'s `All / In Progress / Completed / Bookmarked` tray.
  2. **Missing single-pass per-chapter summary selectors for `ui-rebuild` Catalog cards:** `CHARTER.md` §3 specifies that rebuilt `CourseCard`s render a **sectioned chapter progress bar** (completed / active learning / untouched per chapter) alongside live status-filter and department counts. Today, `computeCourseStats` (`L185-L220`) calls `computeChapterStats` for every chapter and **discards** the per-chapter results, and `CatalogPage.tsx` calls `getCourseStats(course)` **twice per course per render** (`L37` and `L151`) with zero caching.
  3. **Monolithic Context re-render fanout (`ProgressProvider.tsx:L402-L453`):** `ProgressContext` bundles `state` (`statuses`, `bookmarks`, `assessmentScores`) and all actions in one context value; every single lesson toggle or bookmark invalidates every consumer across the entire tree.
- **Why Worth Fixing (or Leaving Alone):** Fixing the rounding invariant (`done === required ? 100 : Math.min(99, Math.max(done > 0 ? 1 : 0, Math.round((done / required) * 100)))` plus an explicit `isCompleted` boolean) and exposing a WeakMap-memoized `computeCourseProgressSummary(course, courseStatuses)` returning `{ stats, chapters: ChapterProgressSegment[], statusBucket }` gives `ui-rebuild` O(1) cached selectors and avoids redundant O(courses × lessons) work on every render.
- **Cross-Track Pings:** `@t4a-study` (`CatalogPage.tsx` & `CourseCard.tsx` selector consumption and `ui-rebuild` sectioned progress bar)

---

### [T2-13] Root `ErrorBoundary` Lacks Safe-Mode Recovery, Emergency Local-Data Export, and Route/Lazy-Chunk Isolation
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/main.tsx:L13-L20`, `src/components/ErrorBoundary.tsx:L13-L66`, `src/App.tsx:L23-L34`, `src/App.tsx:L157-L174`
- **Category:** Persistence
- **Evidence & Failure Mode:**
  1. **Unrecoverable crash loops (`main.tsx:L15-L19`, `ErrorBoundary.tsx:L42-L58`):** The root `ErrorBoundary` only offers `"Reload App"` (`window.location.reload()`) and `"Return to Catalog"` (`href={BASE_URL}`). If a corrupt persisted record or runtime defect crashes during render on `/` or inside a root provider, both buttons loop directly back into the same crash with **no way to rescue user data**. `CHARTER.md` §3 notes `ui-rebuild`'s Error Boundary explicitly expects safe recovery + export guidance.
  2. **No route-level ErrorBoundary or lazy-chunk failure recovery (`App.tsx:L23-L34`, `L157-L174`):** All lazy routes (`CoursePage`, `CourseEditorPage`, `DataFormatsPage`, `QuickStartPage`) share a single `<Suspense>` without a nested route `ErrorBoundary` or chunk-load retry helper. After a new deployment on Cloudflare Pages or GitHub Pages, an open tab navigating to a stale hashed lazy chunk throws a network `TypeError: Failed to fetch dynamically imported module`, tearing down the entire `Navbar` and app shell instead of isolating the route or prompting a clean refresh.
- **Why Worth Fixing (or Leaving Alone):** Adding (a) an **"Export Emergency Backup (JSON)"** button directly in `ErrorBoundary` (reading raw `localStorage` keys safely without React providers) + diagnostic details + optional post-export Safe Mode/Reset, and (b) a route-level `ErrorBoundary` with chunk-load detection inside `App.tsx`, protects local-first user data against unrecoverable client crashes with low effort.
- **Cross-Track Pings:** `@t4a-study` (`ErrorBoundary.tsx` design alignment with `ui-rebuild` Checklist)

---

### [T2-14] Corrupt-State Backups Have No User Export/Restore Path, Weak Catalog Version/Duplicate-Slug Validation, and Single-Slot `App.tsx` Alert Masking
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/lib/storage/localRepositories.ts:L26-L29`, `src/lib/storage/localRepositories.ts:L83-L120`, `src/lib/storage/localRepositories.ts:L173-L200`, `src/App.tsx:L96-L156`
- **Category:** Persistence
- **Evidence & Failure Mode:**
  1. **Inaccessible `_corrupt_backup`:** `App.tsx:L100-L106` tells users *"A backup of the raw data was saved in browser storage"*, yet no button or UI exists anywhere to download that raw backup JSON (or clear it once rescued). Worse, repeated corrupt loads overwrite `${storageKey}_corrupt_backup` unconditionally (`L85`, `L175`) without preserving the first backup.
  2. **Permissive catalog envelope version (`localRepositories.ts:L26-L29`):** `StoredCatalogEnvelopeSchema` accepts `version: z.number().int().positive().optional()` instead of strictly gating supported schema versions (unlike `ProgressStateSchema` `version: z.literal(1)`). Future v3 envelopes would silently fall through per-course v2 parsing and get dropped/marked corrupt.
  3. **No duplicate-slug guard on catalog load (`localRepositories.ts:L104-L110`):** `loadCatalog()` accepts duplicate `slug` entries inside `valid[]`, causing `CourseProvider.updateCourse` (`L161`) to overwrite multiple entries and breaking React `key={course.slug}` uniqueness.
  4. **Single-slot `activeAlert` masks live errors (`App.tsx:L96-L119`):** The chained ternary shows only one alert (`catalogRecovery` > `progressRecovery` > `coursePersistError` > `progressPersistError`). If `catalogRecovery` is displayed and a user edit hits `QuotaExceededError`, `coursePersistError` is completely hidden until recovery is dismissed.
- **Why Worth Fixing (or Leaving Alone):** Adding a direct "Download Corrupt Backup" action in the recovery banner, enforcing strict envelope version + unique slugs on load, and rendering multiple concurrent storage alerts makes recovery genuinely usable by students without DevTools.
- **Cross-Track Pings:** `@t1-domain` (strict v3 envelope version contract)

---

### [T2-15] `fetchBundledSampleFile` Vulnerable to SPA `index.html` 200-OK Poisoning on Cloudflare Pages, Lacks Timeout/Cache, and Eagerly Bundles 645-Line Manifest in `index.js`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/lib/fileStore.ts:L1`, `src/lib/fileStore.ts:L268-L299`, `src/App.tsx:L11-L15`
- **Category:** Persistence
- **Evidence & Failure Mode:**
  1. **SPA fallback poisoning (`fileStore.ts:L281-L287`):** Under Cloudflare Pages `_redirects` (`/* /index.html 200`), any missing or stale static asset returns `index.html` with **HTTP 200 OK** and `Content-Type: text/html`. `fetchBundledSampleFile` only checks `if (!response.ok) return undefined;` and does **not** reject `text/html` responses when `entry.mimeType` is non-HTML (e.g., PDF/MP4/PNG), silently passing Trillis's own HTML page as a corrupt binary asset into native viewers.
  2. **No timeout or caching (`L280-L296`):** `fetch(assetUrl)` has no `AbortSignal.timeout(...)` and does not cache fetched blobs in memory or IndexedDB, re-downloading bundled assets on every modal open and failing offline.
  3. **Eager main-bundle bloat (`fileStore.ts:L1`, `App.tsx:L11-L15`):** Because `App.tsx` statically imports `fileStore.ts` for startup GC, `fileStore.ts:L1` pulls the entire 645-line `BUNDLED_SAMPLE_FILES` manifest into the root `index.js` chunk (`373.7 kB` per `00-baseline-metrics.md`), even though bundled sample fallback is only needed on demand inside `getFile()`.
- **Why Worth Fixing (or Leaving Alone):** Checking `Content-Type` against `text/html` for non-HTML assets, adding a fetch timeout + cache, and dynamically importing `bundledSampleFiles.ts` inside `fetchBundledSampleFile` prevents Cloudflare SPA fallback corruption and trims initial JS payload.
- **Cross-Track Pings:** `@t3a-security` (Cloudflare Pages `_redirects` SPA routing); `@t4a-study` (`index.js` bundle size)

---

### [T2-16] `NavigationGuardProvider` Single-Slot Guard Overwrite & Unconditional `useNavigate()` Fallback
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/context/NavigationGuardProvider.tsx:L10-L20`, `src/context/navigationGuardContext.ts:L21-L33`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  1. `NavigationGuardProvider.tsx:L10-L20` stores only a single `guardRef = useRef<NavigationGuard | null>(null)`. If two dirty surfaces coexist (e.g., `CourseEditorPage` plus an inner guarded surface or `ui-rebuild` inline drawer notes editor), registering the inner guard silently overwrites the outer guard, and unmounting the inner guard clears `guardRef.current = null`—leaving the outer dirty editor completely unguarded against navigation from `SearchModal`.
  2. `navigationGuardContext.ts:L21-L33` calls `useNavigate()` unconditionally even when `ctx` is present, and allocates a fresh fallback object literal on every render when `!ctx` (unstable effect dependencies). If used outside a `<BrowserRouter>` (e.g., in isolated tests or ErrorBoundary fallback), `useNavigate()` throws before reaching the graceful fallback branch.
- **Why Worth Fixing (or Leaving Alone):** Replacing `guardRef` with a `Set<NavigationGuard>` (checking the newest dirty guard LIFO on `navigateWithGuard`) and memoizing/fixing the fallback takes ~20 lines and prevents future nested-editor guard regressions in `ui-rebuild`.
- **Cross-Track Pings:** `@t4b-authoring` (`useEditorNavigationGuards.ts`)

---

### [T2-17] `ThemeProvider` Writes `localStorage` on Initial Mount and Does Not Sync Across Tabs; `App.tsx` Counts Orphaned Bookmarks
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/store/ThemeProvider.tsx:L51-L82`, `src/App.tsx:L132-L135`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  1. **Mount-time `localStorage` write (`ThemeProvider.tsx:L73-L75`):** `useEffect(() => { saveThemeMode(mode); }, [mode]);` writes `'system'` to `college_course_trees_theme` on every initial mount even when the user never changed theme, violating `docs/CODE_QUALITY.md` §5 (*"stores skip initial-mount `localStorage` writes unless a user mutation occurred"*).
  2. **No cross-tab theme sync (`ThemeProvider.tsx:L51-L82`):** Unlike `CourseProvider` and `ProgressProvider`, `ThemeProvider` attaches no `storage` event listener for `THEME_STORAGE_KEY`, so switching light/dark mode in Tab A leaves Tab B out of sync until reload.
  3. **Orphaned bookmark count (`App.tsx:L133`):** `<Navbar bookmarkCount={state.bookmarks.length} ... />` passes the raw array length without intersecting against existing `courses`. Importing a progress backup containing bookmarks for courses not in the catalog (or after partial catalog recovery) displays a non-zero `Bookmarked (N)` pill while the Bookmarked tab is empty.
- **Why Worth Fixing (or Leaving Alone):** Small, isolated fixes that uphold `CODE_QUALITY.md` §5, unify multi-tab UX, and ensure `ui-rebuild`'s live `Bookmarked` pill count matches actual visible bookmarked courses.
- **Cross-Track Pings:** None

---

### [T2-18] `downloadBlob` 1-Second Revocation Delay Risks Aborting Large `.course.zip` Exports; `saveProgressState` Drops `PersistResult`; `ProgressProvider.tsx` Exceeds 450-Line Limit
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/lib/browserDownload.ts:L1-L16`, `src/store/useProgressStore.ts:L73-L77`, `src/store/useProgressStore.ts:L96-L105`, `src/store/ProgressProvider.tsx:L1-L455`
- **Category:** Persistence
- **Evidence & Failure Mode:**
  1. **Short Blob URL revocation (`browserDownload.ts:L4`, `L16`):** `downloadBlob` defaults to `revokeDelayMs = 1000` (1 second), which `ExportCourseDialog.tsx:L71` uses for `.course.zip` bundles that can exceed hundreds of MB. On Safari, Firefox, and mobile browsers (especially with a download permission prompt), revoking the object URL after 1s can abort or truncate the download before the browser starts reading the Blob. Raising the default to `30_000`–`60_000` ms (while keeping the returned immediate-cleanup disposer) prevents truncated exports.
  2. **Discarded `PersistResult` (`useProgressStore.ts:L96-L105`):** `saveProgressState` returns `void` and discards the `PersistResult` from `saveProgress(state)`, asymmetric with `saveCoursesCatalog` (`useCourseStore.ts:L78-L98`) which returns `PersistResult`.
  3. **Provider bloat & assessment title keying (`ProgressProvider.tsx:L1-L455`, `L260-L273`):** At 455 lines (above `CODE_QUALITY.md` §1's 450-line soft limit), `ProgressProvider.tsx` embeds ~250 lines of pure state-transition/remapping/import reducers inside React `useCallback`s. Additionally, `remapCourseProgress` (`L260-L273`) keys assessment scores by `${itemId}::${resourceTitle}` (`useProgressStore.ts:L75-L77`), so renaming an exam/assignment title silently orphans the student's score history (to be resolved via opaque `resourceId` in v3 schema).
- **Why Worth Fixing (or Leaving Alone):** Increasing `downloadBlob`'s default revocation timeout and returning `PersistResult` from `saveProgressState` are trivial resilience wins; extracting pure progress reducers into `src/lib/storage/progressReducers.ts` cuts `ProgressProvider.tsx` below 200 lines and makes v3 sync merge/testing dramatically cleaner.
- **Cross-Track Pings:** `@t1-domain` (replace mutable `${itemId}::${resourceTitle}` score keying with opaque `resourceId` in v3 schema)

---

### [T2-19] `fileRead.ts` and `theme.ts` Stability Assessment (`LEAVE-ALONE`)
- **Severity:** S3
- **Disposition:** LEAVE-ALONE
- **Effort / Radius:** XS — Isolated
- **Location:** `src/lib/fileRead.ts:L1-L39`, `src/lib/theme.ts:L1-L77`
- **Category:** Technique-ROI
- **Evidence & Failure Mode:**
  - `src/lib/fileRead.ts` implements clean 3-tier `readBlobAsText` and `blobToUint8Array` fallbacks (`Blob` API → `FileReader` → `Response`) with strict TypeScript (`Uint8Array<ArrayBuffer>`), zero unsafe casts, and full unit coverage (`src/lib/__tests__/fileRead.test.ts`).
  - `src/lib/theme.ts` (`ROADMAP_COLORS`, `DARK_ROADMAP_SVG_COLORS`, `RESOURCE_BADGE_STYLES`) currently maintains 1:1 parity with `src/index.css` Light/Dark tokens and will naturally be replaced by the new visual token system during `ui-rebuild`.
- **Why Worth Fixing (or Leaving Alone):** Explicitly **LEAVE-ALONE** per `CHARTER.md` Rule 3 (*Stability Over Churn*) and Rule 5 (*No Legacy UI Polish*). Refactoring either module before `ui-rebuild` carries regression risk with zero functional, security, or sync-readiness ROI.
- **Cross-Track Pings:** None

---

## Architecture Input for Phase 2B (`SYNC_DRIVE_ARCHITECTURE_RFC.md`)

To satisfy `CHARTER.md` §1 Rule 6 (\$0 recurring cost), Rule 7 (Premade Personal Overlay + Explicit Fork), and §2 Goal 5 without schema or UI rewrites later, Track T2 recommends the following persistence & sync boundaries for the clean-break **v3** layer:

1. **Unified Async Local Store (IndexedDB v3, `trillis_v3`):**
   - Move user-owned/forked courses (`courses`), premade overlays (`overlays`), per-course progress (`progress`), deletion tombstones (`tombstones`), sync metadata/outbox (`sync_meta`), and cached binary files (`files` + `file_meta`) into IndexedDB with a **single cached `IDBDatabase` connection** and atomic per-entity transactions. Keep `localStorage` strictly for tiny synchronous pre-paint UI prefs (`theme`, `locale`).
   - Eliminates the 5 MB `localStorage` quota cliff, eliminates whole-catalog serialization on note/status edits, and allows proper `PersistResult` (`Promise<PersistResult>`) confirmation before UI navigation/GC.
2. **Transport-Agnostic Interfaces (`src/lib/storage/syncTypes.ts`):**
   - `AuthTokenProvider`: `{ mode: 'cloudflare-pkce' | 'gis-implicit'; getAccessToken(): Promise<string>; signIn(): Promise<AuthUser>; signOut(): Promise<void>; subscribe(cb): () => void }`.
     - **Cloudflare Pages (Prod, `/`):** Stateless Pages Functions (`functions/api/auth/{login,callback,refresh,logout}.ts`) with `GOOGLE_CLIENT_SECRET` in Cloudflare secrets and AES-GCM encrypted refresh token in `HttpOnly; Secure; SameSite=Lax` cookie—zero database, \$0/mo, silent refresh.
     - **GitHub Pages (Dev/Staging, `/Trillis/`):** Automatic detection (build-time `VITE_AUTH_MODE=gis` or `/api/auth/status` probe) falling back to browser-only Google Identity Services Token Client (`drive.appdata` + `drive.file` scopes) with non-intrusive reconnect UI on token expiry.
   - `SyncProvider`: `{ pullManifest(cursor?): Promise<RemoteManifest>; pullEntity(key): Promise<VersionedBlob>; pushEntity(key, payload, expectedEtag?): Promise<PushResult>; deleteEntity(key, expectedEtag?): Promise<void> }` backed by Google Drive `appDataFolder` (`drive.appdata`), merging per-entity records via HLC timestamps + tombstones (`If-Match` / `412 Precondition Failed` retry loop).
   - `RemoteFileProvider`: `{ uploadFile(blob, meta, onProgress?): Promise<RemoteFileRef>; downloadFile(ref, onProgress?): Promise<Blob>; deleteFile(ref): Promise<void>; getQuota(): Promise<QuotaInfo> }` backed by Google Drive `drive.file` (user-visible `Trillis/` folder), with local IndexedDB acting as a bounded LRU read-through cache + offline upload queue.
3. **Storage Resilience & Safari Eviction UX:**
   - Expose `useStorageHealth()` (`persisted: boolean | null`, `usageBytes`, `quotaBytes`, `retryPersist()`) so `ui-rebuild` can surface a calm, non-forcing advisory on Safari/non-persisted browsers recommending Google Drive sync or manual backup export, and replace polling editor leases with Web Locks API (`navigator.locks`) + `createdAt` GC grace period.
