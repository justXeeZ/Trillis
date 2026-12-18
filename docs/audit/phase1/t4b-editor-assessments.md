# Phase 1B Track T4B — Course Editor, Materials & Interactive Assessments Audit

> **Track:** T4B (`@t4b-authoring`)
> **Branch:** `audit-hardening` (read-only audit against `main` @ `0cee11b`, `v2.12.0.a`)
> **Owned Scope (36 files):** `src/pages/CourseEditorPage.tsx`, `src/components/editor/*`, `src/components/assessment/*`, `src/hooks/{useCourseEditorDraft,useEditorNavigationGuards,useEditorScrollJump,useMaterialsEditorState}.ts`
> **Findings:** **18** (`S0`: 3 · `S1`: 5 · `S2`: 9 · `S3`: 1)

---

## Executive Summary

| ID | Sev | Disposition | Effort / Radius | Title |
|---|---|---|---|---|
| `T4B-01` | `S0` | `FIX-NOW` | `XS` — Isolated | Changing `ResourceKind` in `useMaterialsEditorState` silently wipes entire interactive assessments or strips all question hints |
| `T4B-02` | `S0` | `FIX-NOW` | `M` — Cross-Cutting | Browser Back (`popstate`) guard in `useEditorNavigationGuards` races React Router and pushes the destination URL instead of preserving the editor |
| `T4B-03` | `S1` | `FIX-NOW` | `S` — Isolated | IndexedDB file leaks on stale/cancelled assessment JSON imports and discarded course-editor uploads |
| `T4B-04` | `S1` | `FIX-NOW` | `XS` — Isolated | `AssessmentRunnerModal` countdown timer uses naive 1s `setInterval`, drifting or freezing in background tabs and device sleep |
| `T4B-05` | `S1` | `FIX-NOW` | `S` — Isolated | `AssessmentRunnerModal` (and `AssessmentBuilderModal`) silently wipe in-progress state whenever parent passes a new object reference |
| `T4B-06` | `S0` | `FIX-NOW` | `XS` — Isolated | `AssessmentBuilderModal.handleUploadImage` reads `attached` mutated inside React 18 batched `setDraft`, immediately deleting freshly uploaded header images from IndexedDB |
| `T4B-07` | `S2` | `FIX-NOW` | `XS` — Isolated | Inconsistent prototype-key (`Object.hasOwn`) guards in `AssessmentReviewPhase`, `AssessmentRunnerModal`, and `AssessmentPreviewPane` |
| `T4B-08` | `S1` | `FIX-NOW` | `M` — Isolated | Full-tree keystroke re-renders, unmemoized collapsed `PrerequisitePicker` sorting, and 300ms `JSON.stringify(draft)` lag large-course editing |
| `T4B-09` | `S1` | `FIX-NOW` | `XS` — Isolated | Route transition to `/editor/new` leaves `activeTab` stuck on `Live Tree Preview`, collapses Chapter 1/Lesson 1, and `handleCourseImported` leaks `expandedSupplements` |
| `T4B-10` | `S2` | `FIX-NOW` | `XS` — Isolated | Stale-closure ID derivation in `useCourseEditorDraft` add handlers can emit duplicate IDs on rapid consecutive clicks |
| `T4B-11` | `S2` | `FIX-NOW` | `S` — Isolated | `useMaterialsEditorState` retains stale row-key UI state on equal-length resource replacement and leaves `pendingModeSwitch` / `builderRowIndex` desynced on reorder/delete |
| `T4B-12` | `S2` | `FIX-NOW` | `XS` — Isolated | Deleting populated supplements (including spine supplements with children, materials, and exams) has zero confirmation dialog |
| `T4B-13` | `S2` | `FIX-NOW` | `S` — Isolated | Missing Title input in `AssessmentSettingsBar` (drifting from `COMPONENTS.md`), plus unvalidated numeric inputs in Builder and `CourseMetadataSection` |
| `T4B-14` | `S2` | `FIX-NOW` | `S` — Isolated | Editor a11y & scroll-jump defects: `useEditorScrollJump` ignores `prefers-reduced-motion`, `weekTo` lacks `data-field-error`, `EditorStickyBar` menu lacks keyboard nav, `CustomFieldsEditor` uses index keys |
| `T4B-15` | `S2` | `FIX-NOW` | `XS` — Cross-Cutting | `AssessmentRunnerModal` lacks `beforeunload` / `NavigationGuard` protection during active timed exams (refresh, Back, or `Ctrl+K` loses attempt) |
| `T4B-16` | `S2` | `ROUTE-UI-REBUILD` | `M` — Cross-Cutting | Arabic/RTL authoring & assessment gaps: ASCII-only slug stripping, missing `dir="ltr"` on URL/code/slug/date inputs, and physical directional CSS |
| `T4B-17` | `S2` | `RFC-SYNC` | `L` — Cross-Cutting | Editor & Assessment v3 readiness: mutable `resource.title` assessment score keys orphan scores on rename, premade overlay/fork seam, and derived-ID UI coupling |
| `T4B-18` | `S3` | `LEAVE-ALONE` | `XS` — Isolated | Stability-over-churn: retain current editor/builder file boundaries, `QuestionHeaderImage` Blob lifecycle, and `DateFieldInput` architecture |

---

## Detailed Findings

### [T4B-01] Changing `ResourceKind` in `useMaterialsEditorState` silently wipes entire interactive assessments or strips all question hints
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/hooks/useMaterialsEditorState.ts:L185-L208`
- **Category:** Persistence
- **Evidence & Failure Mode:** Switching a material row's source mode tab via `handleSwitchMode` (`src/hooks/useMaterialsEditorState.ts:L168-L183`) properly opens a `ConfirmDialog` (`pendingModeSwitch`) when an interactive assessment or uploaded file would be discarded. However, changing the `ResourceKindSelect` dropdown invokes `handleKindChange` (`L185-L208`), which bypasses confirmation completely:
  1. Selecting any non-`exam`/non-`assignment` kind while in `'interactive'` mode immediately executes `updateRow(index, { kind: nextKind, assessment: undefined, url: current.url ?? '' })` (`L190-L192`), permanently wiping an entire multi-question assessment on a single accidental dropdown change (with no undo).
  2. Switching `Kind` from `'assignment'` to `'exam'` (`L193-L205`) immediately strips `hint` from every question (`questions.map(({ hint: _hint, ...rest }) => rest)`), permanently destroying all authored hints even if the user immediately switches back to `'assignment'` (inconsistent with `AssessmentBuilderModal.tsx:L715-L718`, which preserves hints in draft until save).
- **Why Worth Fixing (or Leaving Alone):** Prevents catastrophic, irreversible one-click authoring data loss by routing destructive `ResourceKind` changes through the existing `pendingModeSwitch` confirmation flow (or preserving hints until save).
- **Cross-Track Pings:** None

---

### [T4B-02] Browser Back (`popstate`) guard in `useEditorNavigationGuards` races React Router and pushes the destination URL instead of preserving the editor
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/hooks/useEditorNavigationGuards.ts:L125-L137`, `src/hooks/useEditorNavigationGuards.ts:L222-L234`
- **Category:** Persistence
- **Evidence & Failure Mode:** Because `BrowserRouter` registers its `window` `popstate` listener at app root before `useEditorNavigationGuards` mounts, pressing Browser Back with unsaved edits fails in three ways:
  1. The browser updates `window.location.href` to the *previous* route before firing `popstate`, and React Router's listener runs first—unmounting `CourseEditorPage` and silently discarding the unsaved draft.
  2. Even when `handlePopState` (`L125-L137`) runs, `window.history.pushState(null, '', window.location.href)` (`L135`) pushes the *already-changed destination URL* rather than the editor URL, corrupting browser history instead of keeping the user on the editor.
  3. `navigateAway('__BACK__')` (`L224-L228`) arms a 150ms `bypassPopStateRef` timer and calls `navigate(-1)`, which either races under main-thread load or only pops the synthetic entry.
  This directly corresponds to the failing dirty-editor guard test in `tests/e2e/courseEditor.e2e.tsx` (`00-baseline-metrics.md:L44`).
- **Why Worth Fixing (or Leaving Alone):** Browser Back is the single most common accidental exit on mobile (edge-swipe) and desktop; fixing this (e.g., via React Router Data Router `createBrowserRouter` + `useBlocker`, or capturing the editor href in a ref before `popstate`) eliminates silent draft loss.
- **Cross-Track Pings:** `@t2-persistence` (coordinates with `T2-16` `NavigationGuardProvider`), `@t6-hygiene` (root cause of `courseEditor.e2e.tsx` dirty-guard failure)

---

### [T4B-03] IndexedDB file leaks on stale/cancelled assessment JSON imports and discarded course-editor uploads
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/hooks/useMaterialsEditorState.ts:L253-L275`, `src/hooks/useMaterialsEditorState.ts:L344-L387`, `src/pages/CourseEditorPage.tsx:L432-L436`
- **Category:** Persistence
- **Evidence & Failure Mode:**
  1. Both `processFileUpload` (`L265-L266`) and `handleImportFileChange` (`L371-L380`) await `parseAssessmentImport(content, courseCode)`, which writes extracted base64 question header images into IndexedDB before resolving. If the material row is deleted, superseded by a newer operation (`rowOpSeqRef`), or unmounted while `parseAssessmentImport` is in flight, `if (isRowOpStale(key, seq)) return;` exits **without calling `deleteFile`** on the newly created `imageFile.id`s (unlike `AssessmentBuilderModal.tsx:L421-L428` which properly deletes stale imported image IDs, and unlike `processFileUpload` `L299-L302` which cleans up regular uploaded `fileId`s).
  2. Unlike `AssessmentBuilderModal` (`sessionUploadedFileIdsRef` at `L122,L131-L138`), `useMaterialsEditorState` / `CourseEditorPage` never track staged uploads for the current editor session. Uploading large video/PDF files and clicking `Discard Edits` (`CourseEditorPage.tsx:L432-L436`) or removing/replacing files and leaving without saving orphans those blobs in IndexedDB until a future startup GC succeeds.
- **Why Worth Fixing (or Leaving Alone):** Because Trillis intentionally allows uncapped video/PDF uploads, leaking even a single discarded 200 MB upload can exhaust browser quota (`QuotaExceededError`) for subsequent saves. Tracking session-created file IDs and deleting unreferenced ones on stale import or `Discard Edits` is low-risk and mirrors `AssessmentBuilderModal`'s existing pattern.
- **Cross-Track Pings:** `@t2-persistence` (interacts with `T2-01`/`T2-05` GC gaps)

---

### [T4B-04] `AssessmentRunnerModal` countdown timer uses naive 1s `setInterval`, drifting or freezing in background tabs and device sleep
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L115-L139`
- **Category:** Persistence
- **Evidence & Failure Mode:** The timed assessment countdown (`L122-L128`) decrements `secondsLeft` by `1` inside `window.setInterval(..., 1000)`. Modern browsers throttle `setInterval` in background tabs (up to 60s intervals) and freeze timers completely during OS/mobile sleep. As a result:
  - Switching tabs or locking a phone pauses the exam timer indefinitely and causes severe drift between wall-clock time and remaining time.
  - Auto-submission (`L130-L139`) does not fire on time when the tab is backgrounded or resumed after the deadline has already passed.
- **Why Worth Fixing (or Leaving Alone):** Replacing tick-counting with a monotonic deadline (`deadlineMs = Date.now() + timeLimitMinutes * 60_000`), computing `Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))`, and recalculating on `visibilitychange` is an XS isolated change that guarantees accurate exam timing across desktop and mobile.
- **Cross-Track Pings:** None

---

### [T4B-05] `AssessmentRunnerModal` (and `AssessmentBuilderModal`) silently wipe in-progress state whenever parent passes a new object reference
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L84-L87`, `src/components/assessment/AssessmentBuilderModal.tsx:L149-L190`
- **Category:** Persistence
- **Evidence & Failure Mode:**
  - `AssessmentRunnerModal.tsx:L84-L87` runs `initAttempt()` inside `useLayoutEffect([isOpen, courseSlug, itemId, resource, assessment, initAttempt])`. Any unrelated catalog re-render that produces a fresh `CourseTree` / `resource` object reference (e.g., cross-tab `storage` sync in `CourseProvider`, future cloud sync in Goal 5, or parent state refresh) triggers `initAttempt()`, **silently wiping all student answers, flags, and timer progress** and jumping back to `'overview'`.
  - Similarly, `AssessmentBuilderModal.tsx:L156-L190` compares `prev.initialAssessment === initialAssessment` by object reference; if the parent re-renders with a cloned/rekeyed `initialAssessment` while the builder is open, it wipes the author's unsaved builder draft and clears `sessionUploadedFileIdsRef` without deleting uploaded files (`L173`).
- **Why Worth Fixing (or Leaving Alone):** In a multi-tab / future sync-enabled app, referential prop changes during a 30-minute exam or authoring session are guaranteed to occur. Keying initialization strictly on `isOpen` transitioning `false -> true` (and stable identity IDs) prevents sudden mid-session state loss.
- **Cross-Track Pings:** `@t4a-study` (`MaterialList` / `CourseItemDrawer` pass `resource` into `AssessmentRunnerModal`)

---

### [T4B-06] `AssessmentBuilderModal.handleUploadImage` reads `attached` mutated inside React 18 batched `setDraft`, immediately deleting freshly uploaded header images from IndexedDB
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/assessment/AssessmentBuilderModal.tsx:L315-L340`
- **Category:** Persistence
- **Evidence & Failure Mode:** After `await storeAssessmentHeaderImage(file, courseCode)` (`L306`), `handleUploadImage` runs:
  ```ts
  let attached = false;
  setValidationError(null);
  setDraft((prev) => {
    const idx = prev.questions.findIndex((q) => q.id === targetQuestionId);
    if (idx === -1) return prev;
    attached = true;
    return { ... };
  });
  if (attached) {
    sessionUploadedFileIdsRef.current.add(result.ref.id);
  } else {
    void deleteFile(result.ref.id);
  }
  ```
  In React 18+ automatic batching (which applies to `async` event handlers after `await`), functional state updaters passed to `setDraft` are **queued for the next render, not executed synchronously**. Consequently, `attached` is still `false` when `if (attached)` executes on `L336`, causing `void deleteFile(result.ref.id)` (`L339`) to **immediately delete the newly uploaded image from IndexedDB** while the draft simultaneously attaches `imageFile: result.ref`! `QuestionHeaderImage` then fails to load the blob (`"Image ... unavailable in local storage"`), and subsequent `.assessment.json` exports fail to embed the image.
- **Why Worth Fixing (or Leaving Alone):** Severe, deterministic data-loss bug on a core authoring path; trivially fixed by checking `draftRef.current.questions.some((q) => q.id === targetQuestionId)` (or tracking `sessionUploadedFileIdsRef.current.add(result.ref.id)` unconditionally before `setDraft` and letting `cleanupSessionFiles(keptIds)` on save/close prune unused IDs).
- **Cross-Track Pings:** None

---

### [T4B-07] Inconsistent prototype-key (`Object.hasOwn`) guards in `AssessmentReviewPhase`, `AssessmentRunnerModal`, and `AssessmentPreviewPane`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/assessment/AssessmentReviewPhase.tsx:L77`, `src/components/assessment/AssessmentRunnerModal.tsx:L164-L172,L269-L272`, `src/components/assessment/AssessmentPreviewPane.tsx:L171-L181,L245-L248`
- **Category:** Security
- **Evidence & Failure Mode:** While `AssessmentActivePhase.tsx:L76-L78` and `AssessmentRunnerModal.tsx:L149` use `Object.prototype.hasOwnProperty.call(...)` to guard dictionary lookups by `question.id`, sibling sites read raw properties without `Object.hasOwn`:
  - `AssessmentReviewPhase.tsx:L77`: `const ans = answers[q.id];`
  - `AssessmentRunnerModal.tsx:L166,L269`: `prev[questionId]` / `!prev[qId]`
  - `AssessmentPreviewPane.tsx:L173,L247`: `prev[currentQuestion.id]` / `!prev[currentQuestion.id]`
  If an imported `.assessment.json` contains a question with `id: "toString"` or `"constructor"`, `answers[q.id]` resolves to `Object.prototype` functions instead of `undefined`, causing wrong review/hint state or runtime errors (and `src/lib/assessmentGrading.ts:L99` similarly indexes `answers[q.id]` directly).
- **Why Worth Fixing (or Leaving Alone):** Enforces `docs/CODE_QUALITY.md` §6 prototype-key hygiene uniformly with minimal diff (use `Object.hasOwn` / `Map` or `getOwn`).
- **Cross-Track Pings:** `@t1-domain` (`src/lib/assessmentGrading.ts:L99` and `AssessmentQuestionSchema` ID prototype-key guard)

---

### [T4B-08] Full-tree keystroke re-renders, unmemoized collapsed `PrerequisitePicker` sorting, and 300ms `JSON.stringify(draft)` lag large-course editing
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Location:** `src/pages/CourseEditorPage.tsx:L285-L376`, `src/hooks/useEditorNavigationGuards.ts:L75-L94`, `src/hooks/useCourseEditorDraft.ts:L144-L168`, `src/components/editor/PrerequisitePicker.tsx:L46-L145`
- **Category:** Performance
- **Evidence & Failure Mode:** On a large course (e.g., 10–15 chapters × 8–10 lessons), every single keystroke in any metadata, chapter, lesson, or supplement field triggers:
  1. Full re-render of `CourseEditorPage`, all `ChapterEditorCard`s, all expanded `LessonEditorCard`s, and all `SupplementEditorCard`s—none are wrapped in `React.memo`, and `CourseEditorPage.tsx:L287-L373` allocates fresh inline closures and `Object.fromEntries(...)` per chapter every render.
  2. Every mounted `PrerequisitePicker` (`PrerequisitePicker.tsx:L46-L145`) sorts `chapters` and loops over all chapters, lessons, and supplements on **every render even when `isOpen === false`** (collapsed).
  3. `useEditorNavigationGuards.ts:L86-L94` runs `JSON.stringify(draft)` on the main thread 300ms after every edit.
  4. When any validation error is active, `useCourseEditorDraft.ts:L144-L168` runs full `validateCourseDraft(draft, yearError, otherSlugs)` (including KaTeX `validateMathText` on every note in the course) synchronously on every keystroke.
- **Why Worth Fixing (or Leaving Alone):** Directly degrades authoring responsiveness on real college syllabi (especially on mobile). Skipping `PrerequisitePicker` option-group construction when `!isOpen`, debouncing live validation, and memoizing chapter/lesson cards deliver high perf ROI without architectural churn.
- **Cross-Track Pings:** None

---

### [T4B-09] Route transition to `/editor/new` leaves `activeTab` stuck on `Live Tree Preview`, collapses Chapter 1/Lesson 1, and `handleCourseImported` leaks `expandedSupplements`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/hooks/useCourseEditorDraft.ts:L87-L94`, `src/hooks/useCourseEditorDraft.ts:L116-L135`, `src/hooks/useCourseEditorDraft.ts:L545-L557`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  1. Navigating from `/editor/:slug` (while viewing the `Live Tree Preview` tab) to `/editor/new` (via Navbar `+ New Course`) triggers the `slug`-change effect at `L116-L135`, which never calls `setActiveTab('editor')`—leaving the user on the Preview tab of a blank course.
  2. On that same route transition to `/editor/new` (`slug === undefined`), `L125-L126` sets `collapsedChapters = buildCollapsedChaptersMap(nextDraft)` and `expandedLessons = {}`, collapsing Chapter 1 and Lesson 1, whereas mounting `/editor/new` directly (`L87-L94`) opens Chapter 1 and Lesson 1 expanded.
  3. `handleCourseImported` (`L545-L557`) resets `collapsedChapters` and `expandedLessons` (`L554-L555`), but omits `setExpandedSupplements({})`, leaving stale supplement IDs expanded from a prior draft.
- **Why Worth Fixing (or Leaving Alone):** Trivially fixed in ~5 lines; eliminates jarring navigation state bleed when creating or importing courses.
- **Cross-Track Pings:** None

---

### [T4B-10] Stale-closure ID derivation in `useCourseEditorDraft` add handlers can emit duplicate IDs on rapid consecutive clicks
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/hooks/useCourseEditorDraft.ts:L248-L274`, `src/hooks/useCourseEditorDraft.ts:L314-L326`, `src/hooks/useCourseEditorDraft.ts:L345-L382`, `src/hooks/useCourseEditorDraft.ts:L403-L438`
- **Category:** Persistence
- **Evidence & Failure Mode:** `addChapter`, `addLesson`, `addChapterSupplement`, `addLessonSupplement`, `addSpineSupplement`, and `addSpineChildSupplement` compute `nextOrder` / `nextNum` and `derive*Id(..., collectAllCourseItemIds(draft))` from the render-closure `draft` *outside* `updateDraft((prev) => ...)`, and `addSpineSupplement` (`L414`) also reads `draft.chapters.length` instead of `prev.chapters.length`. Two rapid clicks within one render batch (e.g., mobile double-tap or automated tests) produce two items with the exact same `id`, causing duplicate React keys, broken expand/collapse toggles, and save-time rejection in `validateRawCourseReferences`.
- **Why Worth Fixing (or Leaving Alone):** Computing IDs via a ref or inside the functional state updater (or using v3 opaque UUID/ULID generation) completely eliminates duplicate-ID collisions.
- **Cross-Track Pings:** None

---

### [T4B-11] `useMaterialsEditorState` retains stale row-key UI state on equal-length resource replacement and leaves `pendingModeSwitch` / `builderRowIndex` desynced on reorder/delete
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/hooks/useMaterialsEditorState.ts:L57-L68`, `src/hooks/useMaterialsEditorState.ts:L115-L143`, `src/hooks/useMaterialsEditorState.ts:L409-L427`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  1. `resolvedRowKeys` (`L65-L68`) only reconciles when `rowKeys.length !== resources.length`. If `resources` is replaced by a different array of the same length (e.g., course import reusing the default chapter ID), `modes['row-init-0']`, `touchedKinds['row-init-0']`, and `feedbackByRow['row-init-0']` stay attached to the new resource—potentially forcing an imported `'upload'` or `'interactive'` resource to render in `'link'` mode (`getMode` prioritizes `modes[key]` at `L88`).
  2. `handleRemoveMaterial` (`L118-L119`) adjusts `builderRowIndex`, but does not clear or adjust `pendingModeSwitch`, and `handleSwapMaterials` (`L133-L143`) adjusts neither `builderRowIndex` nor `pendingModeSwitch`.
- **Why Worth Fixing (or Leaving Alone):** Prevents confusing mode/feedback bleed after imports or rapid row edits; cleanly resolved once `LessonResource` has a stable `id` (or by deriving mode cleanly when payload type contradicts `modes[key]`).
- **Cross-Track Pings:** None

---

### [T4B-12] Deleting populated supplements (including spine supplements with children, materials, and exams) has zero confirmation dialog
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/pages/CourseEditorPage.tsx:L87-L103`, `src/pages/CourseEditorPage.tsx:L325,L328,L366,L370`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** Deleting a populated chapter (`L87-L96`) or sub-lesson (`L98-L103`) prompts a `ConfirmDialog` before removing content. By contrast, deleting any supplement—spine (`L366`), spine-child (`L370`), chapter (`L325`), or lesson (`L328`)—invokes `remove*Supplement` immediately on a single click with no confirmation, even if the supplement contains child supplements, custom fields, notes, uploaded files, and interactive assessments. On mobile, the delete button sits directly adjacent to the reorder arrows (`EditorCardHeader.tsx:L141-L162`), making accidental one-tap loss likely (with no editor undo).
- **Why Worth Fixing (or Leaving Alone):** Reusing the existing `ConfirmDialog` pattern with an `isSupplementPopulated` helper aligns supplement deletion safety with chapters and lessons at minimal effort.
- **Cross-Track Pings:** None

---

### [T4B-13] Missing Title input in `AssessmentSettingsBar` (drifting from `COMPONENTS.md`), plus unvalidated numeric inputs in Builder and `CourseMetadataSection`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/assessment/AssessmentSettingsBar.tsx:L103-L146`, `src/components/assessment/QuestionEditorPane.tsx:L150-L169`, `src/components/assessment/AssessmentBuilderModal.tsx:L98,L508-L514`, `src/components/editor/CourseMetadataSection.tsx:L163-L179`
- **Category:** Consistency
- **Evidence & Failure Mode:**
  1. `docs/COMPONENTS.md:L92` documents `AssessmentSettingsBar` as containing a **Title** input, and `AssessmentBuilderModal.tsx:L98,L381` maintains `draftTitle` and passes `suggestedTitle` back on save, yet `AssessmentSettingsBar.tsx` renders no Title field—users cannot edit the assessment title inside the builder.
  2. `AssessmentSettingsBar.tsx:L114-L117` (`Time Limit`), `L139-L142` (`Passing Score`), and `QuestionEditorPane.tsx:L160-L166` (`Points`) write raw `Number(raw)` into draft with zero inline validation feedback (`FormField` has no `error` prop). Typing `0.4` into Time Limit gets silently rounded to `0` by `normalizeAssessmentDraft` (`assessmentBuilderUtils.ts:L83`), failing Zod only on Save; typing non-binary decimals like `0.1` + `0.2` into Points produces floating-point display artifacts (`0.30000000000000004 pts`) in `AssessmentResultsPhase.tsx:L85`.
  3. `CourseMetadataSection.tsx:L163-L179` (`Credits`) declares HTML `max={12}` but parses `parseInt` with no upper bound and renders no `error={fieldErrors.credits}`.
- **Why Worth Fixing (or Leaving Alone):** Small, isolated form-validation and parity fixes that eliminate confusing deferred save errors and doc/code drift.
- **Cross-Track Pings:** `@t6-hygiene` (doc drift in `docs/COMPONENTS.md:L92`, plus unused `expectedHint` prop in `src/components/editor/MaterialUploadPanel.tsx:L130` passed from `src/components/editor/MaterialRow.tsx:L192`)

---

### [T4B-14] Editor a11y & scroll-jump defects: `useEditorScrollJump` ignores `prefers-reduced-motion`, `weekTo` lacks `data-field-error`, `EditorStickyBar` menu lacks keyboard nav, `CustomFieldsEditor` uses index keys
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/hooks/useEditorScrollJump.ts:L52-L54`, `src/components/editor/ChapterEditorCard.tsx:L287-L301`, `src/components/editor/EditorStickyBar.tsx:L63-L81,L146-L177`, `src/components/editor/CustomFieldsEditor.tsx:L85,L196-L204`
- **Category:** UX-A11y
- **Evidence & Failure Mode:**
  1. `useEditorScrollJump.ts:L52-L54` unconditionally calls `targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' })` without checking `prefers-reduced-motion: reduce` (violating `docs/DESIGN.md` §4; compare `useCourseEditorDraft.ts:L36-L40`).
  2. `ChapterEditorCard.tsx:L287-L301` validates `weekTo < weekFrom` inline and `validateCourseDraft` (`courseValidation.ts:L314`) records `chapters.${cIdx}.weekRange`, but the `weekTo` `<input>` omits `data-field-error` and `data-error-key`, so `scrollFirstErrorIntoView()` (`useCourseEditorDraft.ts:L33`) cannot scroll to or focus an invalid week range on Save.
  3. `EditorStickyBar.tsx:L63-L81` uses `mousedown` instead of `pointerdown` for outside-click dismissal, does not return focus to the `+ Add` trigger on `Escape`, and lacks `ArrowUp`/`ArrowDown` navigation across its `role="menu"` items (`L148-L176`).
  4. `CustomFieldsEditor.tsx:L85` keys rows by array index `key={fIdx}` (causing `DateFieldInput` focus/DOM mismatch on reorder) and its `DangerButton` (`L196-L204`) omits `touchTargetCompact` (unlike sibling editor toolbars).
- **Why Worth Fixing (or Leaving Alone):** Low-risk, high-value a11y and validation UX fixes that prevent broken scroll-to-error and keyboard/touch traps.
- **Cross-Track Pings:** `@t5-ux` (keyboard menu and reduced-motion contracts for `ui-rebuild`)

---

### [T4B-15] `AssessmentRunnerModal` lacks `beforeunload` / `NavigationGuard` protection during active timed exams (refresh, Back, or `Ctrl+K` loses attempt)
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Cross-Cutting
- **Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L89-L95,L193-L207`
- **Category:** Persistence
- **Evidence & Failure Mode:** While `AssessmentRunnerModal` guards modal close (`X`, backdrop, `Escape`) with `confirmLeaveOpen` during `phase === 'active' || phase === 'review'` (`L89-L95`), it registers neither a `window` `beforeunload` listener nor a `NavigationGuard`. Pressing Browser Back (mobile swipe-back), refreshing the tab, or opening global `SearchModal` (`Ctrl+K`) and jumping to a result immediately destroys an active exam attempt with zero confirmation.
- **Why Worth Fixing (or Leaving Alone):** Protects students from losing long exam attempts to accidental browser navigation or global search shortcuts; requires only a small `beforeunload` + guard effect while `phase === 'active' || phase === 'review'`.
- **Cross-Track Pings:** `@t4a-study` (`SearchModal` global `Ctrl+K` / `/` shortcut can trigger navigation while `AssessmentRunnerModal` is open)

---

### [T4B-16] Arabic/RTL authoring & assessment gaps: ASCII-only slug stripping, missing `dir="ltr"` on URL/code/slug/date inputs, and physical directional CSS
- **Severity:** S2
- **Disposition:** ROUTE-UI-REBUILD
- **Effort / Radius:** M — Cross-Cutting
- **Location:** `src/components/editor/CourseMetadataSection.tsx:L39-L52,L187-L206`, `src/components/editor/DateFieldInput.tsx:L46-L113`, `src/components/editor/MaterialRow.tsx:L125-L135,L153`, `src/components/assessment/AssessmentActivePhase.tsx:L322,L346-L378`, `src/components/editor/EditorCardHeader.tsx:L106`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. `CourseMetadataSection.tsx:L194` strips all non-ASCII characters (`replace(/[^a-z0-9-]/g, '-')`), so Arabic course codes/titles auto-derive empty/invalid slugs that block saving (must be solved by Goal 11 / v3 opaque IDs).
  2. Technical LTR-only inputs—course code/slug (`CourseMetadataSection.tsx:L39,L187`), material URL (`MaterialRow.tsx:L125`), custom link value (`CustomFieldsEditor.tsx:L156`), `DD/MM/YYYY` segmented date input (`DateFieldInput.tsx:L46-L113`), and question image URL (`QuestionEditorPane.tsx:L248`)—lack `dir="ltr"` isolation, reversing slashes and cursor behavior in Arabic RTL mode.
  3. Physical directional classes (`border-l-4` in `EditorCardHeader.tsx:L106`, `ml-auto` in `MaterialRow.tsx:L153` and `CustomFieldsEditor.tsx:L188`, `border-l` in `QuestionListSidebar.tsx:L148` and `AssessmentActivePhase.tsx:L322`, and unflipped `ArrowLeft`/`ArrowRight` in `AssessmentActivePhase.tsx:L348,L370`, `AssessmentPreviewPane.tsx:L523,L535`, and `ChapterEditorCard.tsx:L261`) will break visual hierarchy in RTL.
- **Why Worth Fixing (or Leaving Alone):** Essential groundwork for Goal 11 (`Arabic Translation & RTL`). Routing layout/CSS logical-property fixes to `ui-rebuild` avoids wasting effort on legacy CSS while ensuring the rebuilt editor/assessment screens are RTL-native from day one.
- **Cross-Track Pings:** `@t5-ux` (include in `UI_REBUILD_FEEDBACK.md` RTL checklist), `@t1-domain` (Arabic-safe v3 slug/ID generation)

---

### [T4B-17] Editor & Assessment v3 readiness: mutable `resource.title` assessment score keys orphan scores on rename, premade overlay/fork seam, and derived-ID UI coupling
- **Severity:** S2
- **Disposition:** RFC-SYNC
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `src/components/assessment/AssessmentRunnerModal.tsx:L106-L112`, `src/hooks/useCourseEditorDraft.ts:L480-L506`, `src/pages/CourseEditorPage.tsx:L158-L160`, `src/components/editor/EditorCardHeader.tsx:L130-L137`
- **Category:** Sync-Drive
- **Evidence & Failure Mode:**
  1. **Score Key Fragility:** `AssessmentRunnerModal.tsx:L106-L112` calls `recordAssessmentScore(courseSlug, itemId, resource.title, ...)`. Because scores are keyed by mutable `resource.title`, renaming an exam in `MaterialsEditor` (e.g., `"Midterm 1"` -> `"Midterm Exam 1"`) silently **orphans all previous student scores**—`remapCourseProgress` only remaps `itemId`, never `resource.title`. In v3, `LessonResource` must carry an opaque `id` (`res_*`), and `AssessmentRunnerModal` must record scores against `(courseId, itemId, resourceId)`.
  2. **Premade Course Fork vs. Overlay Seam:** `CourseEditorPage` / `useCourseEditorDraft.ts:L480-L490` mutates premade courses directly via `updateCourse(slug, draft)`, triggering `T2-10`'s copy-on-write into user `localStorage` and severing upstream updates. In v3, `CourseEditorPage` should explicitly gate premade courses behind `"Fork a Copy"` while routing personal notes/materials to the user overlay.
  3. **Derived-ID Coupling:** `CourseEditorPage.tsx:L158-L160`, `EditorCardHeader.tsx:L130-L137`, and `EditorPreviewPanel.tsx:L42-L46` display and depend on save-time rekeyed slug IDs (`${prefix}-ch1-...`). Moving to v3 opaque stable IDs removes rekeying complexity from `useCourseEditorDraft` and eliminates sync merge conflicts on renames/reorders.
- **Why Worth Fixing (or Leaving Alone):** Directly informs `SYNC_DRIVE_ARCHITECTURE_RFC.md` (Goal 5) so v3 schemas eliminate title-based score loss and rekeying races cleanly before production.
- **Cross-Track Pings:** `@t1-domain` (v3 opaque `LessonResource.id` & `CourseTree` IDs), `@t2-persistence` (aligns with `T2-10` premade overlay/fork model)

---

### [T4B-18] Stability-over-churn: retain current editor/builder file boundaries, `QuestionHeaderImage` Blob lifecycle, and `DateFieldInput` architecture
- **Severity:** S3
- **Disposition:** LEAVE-ALONE
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/assessment/AssessmentBuilderModal.tsx:L1-L836`, `src/components/assessment/QuestionHeaderImage.tsx:L32-L73`, `src/components/editor/DateFieldInput.tsx:L12-L115`, `src/components/editor/ChapterEditorCard.tsx:L1-L485`
- **Category:** Technique-ROI
- **Evidence & Failure Mode:** Although several T4B modules exceed the 450-line soft limit (`AssessmentBuilderModal.tsx` 836 LOC, `useCourseEditorDraft.ts` 675 LOC, `AssessmentPreviewPane.tsx` 561 LOC, `ChapterEditorCard.tsx` 485 LOC, `useMaterialsEditorState.ts` 456 LOC, `SupplementEditorCard.tsx` 451 LOC), their internal responsibilities are already cleanly separated from domain utilities (`assessmentBuilderUtils.ts`, `assessmentGrading.ts`, `courseValidation.ts`, `dateValidation.ts`). Verified clean invariants:
  - `QuestionHeaderImage.tsx:L32-L73` uses a `cancelled` flag + synchronous `URL.revokeObjectURL` cleanup on unmount and `imageFile?.id` change (zero Blob URL leaks).
  - `DateFieldInput.tsx:L12-L115` cleanly delegates DMY parsing/joining to `dateValidation.ts` with proper auto-advance and Backspace focus handling.
  - `AssessmentRunnerModal.tsx:L59,L98-L99` guards duplicate score submission cleanly with `scoreRecordedRef` and resets it on Retake (`L81`).
- **Why Worth Fixing (or Leaving Alone):** Per Charter §1.3 (*Stability Over Churn*), splitting these files purely to satisfy a soft line count ahead of `ui-rebuild` adds prop-drilling and regression risk with negligible value. Apply targeted fixes for `T4B-01`–`T4B-15` and leave the surrounding module boundaries untouched.
- **Cross-Track Pings:** None
