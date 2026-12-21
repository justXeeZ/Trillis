# Trillis Audit Dashboard — Single Source of Truth

> **Branch:** `audit-hardening` (branched from `main` @ `0cee11b`, `v2.12.0.a`)
> **Runbook:** See [`PLAYBOOK.md`](./PLAYBOOK.md) for your step-by-step instructions and copy-paste prompts.
> **Rules:** See [`CHARTER.md`](./CHARTER.md) for locked scopes, file ownership, and classification rubric.

---

## 1. Phase Tracker

| Phase | Owner / Mode | Deliverable(s) | Status | Commit / Notes |
|---|---|---|---|---|
| **Phase 0: Charter & Setup** | Single Agent | `CHARTER.md`, `PLAYBOOK.md`, `DASHBOARD.md`, temporary doc pointers | `DONE` | Locked on `audit-hardening` |
| **Phase 1A: Automated Recon** | Scripted Baseline | `phase1/00-baseline-metrics.md` | `DONE` | Baseline recorded (see findings below) |
| **Phase 1B-1: Core Discovery (4 tracks)** | `/swarm` (Coord `Neon Med`; `T1` Carbon Med, `T2`/`T3B` Neon High, `T3A` Carbon High) | `phase1/t1-*.md`, `t2-*.md`, `t3a-*.md`, `t3b-*.md` | `DONE` | 73 raw findings across T1–T3B (`18` / `19` / `17` / `19`); verified template, ≤25 cap, `file:line` refs, zero edits outside `docs/audit/` |
| **Phase 1B-2: App/UX/Hygiene (4 tracks)** | `/swarm` (Coord `Neon Med`; `T4A`/`T4B`/`T5` Neon Med, `T6` Hydrogen High) | `phase1/t4a-*.md`, `t4b-*.md`, `t5-*.md`, `t6-*.md` | `DONE` | 69 raw findings across T4A–T6 (`18` / `18` / `19` / `14`); verified template, ≤25 cap, `file:line` refs, zero edits outside `docs/audit/` |
| **Phase 2A-1: Verify Clusters A & B** | `/swarm` (Coord `Neon Med`; A `Neon High`, B `Carbon High`) | `phase2/cluster-{a,b}-*.md` | `DONE` | 73 raw -> 72 verified (63 confirmed, 9 downgraded), 1 merged (`T2-10`->`T1-05`), 0 rejected, +5 new seam bugs (`SEAM-A1`..`A2`, `SEAM-B1`..`B3`) = 77 compressed cards (`6` S0, `38` S1, `27` S2, `6` S3) |
| **Phase 2A-2: Verify Clusters C & D** | `/swarm` (Coord `Neon Med`; C `Neon High`, D `Neon High`) | `phase2/cluster-{c,d}-*.md` | `DONE` | 69 raw -> 68 verified (61 confirmed, 7 downgraded), 1 merged (`T6-08`->`T5-13`), 0 rejected, +4 new seam bugs (`SEAM-C1`, `SEAM-D1`..`D3`) = 72 compressed cards (`3` S0, `20` S1, `39` S2, `10` S3) |
| **Phase 2B: Consolidation & RFC** | Single Full **Carbon `High`** Architect | `REMEDIATION_PLAN.md`, `SYNC_DRIVE_ARCHITECTURE_RFC.md`, `UI_REBUILD_FEEDBACK.md` | `DONE` | 7 Waves + Closeout planned; 149 cards mapped (`121` Phase 3, `21` `ROUTE-UI-REBUILD`, `7` `LEAVE-ALONE` + `2` merged); awaiting Human Approval Gate |
| **Human Approval Gate** | Project Owner (YOU) | Sign-off / vetoes on Waves & RFC | `PENDING` | Blocks Phase 3 until `APPROVED` |
| **Phase 3: Fix Rounds (Waves 1..7)** | Fresh remote chat per Wave (`Orchestrator` / `Hydrogen High`) | Code + tests + `CHANGELOG.md` | `PENDING` | 7 cohesive dependency-ordered Waves in `REMEDIATION_PLAN.md` |
| **Final Closeout Wave** | Single `Orchestrator` (`Neon Med` + `Hydrogen High`) | Merge `main`, rebase `ui-rebuild`, fold `UI_REBUILD_FEEDBACK.md`, delete `docs/audit/` | `PENDING` | Step 5 in `PLAYBOOK.md` |

---

## 2. Phase 1B Track Status (100% `src/` Coverage, Every Track <12k LOC)

| Track | Mini-Wave | Worker | Model (Pro Quota-Smart) | Report File | Raw Count | Verified (2A) | Rejected/Merged (2A) | Status |
|---|---|---|---|---|---:|---:|---:|---|
| **T1** Domain, Exchange & Sync Readiness | `1B-1` | `@t1-domain` | Carbon `Medium` | `phase1/t1-domain-sync.md` | `18` | `18` (`14` conf, `4` down) | `0` | `DONE` |
| **T2** State, Persistence, App & Resilience | `1B-1` | `@t2-persistence` | Neon `High` | `phase1/t2-persistence-resilience.md` | `19` | `18` (`16` conf, `2` down) | `1` (`T2-10`->`T1-05`) | `DONE` |
| **T3A** Core Security, Embeds, Math & Hosting/CI | `1B-1` | `@t3a-security` | Carbon `High` | `phase1/t3a-security-hosting.md` | `17` | `17` (`15` conf, `2` down) | `0` | `DONE` |
| **T3B** Binary/Media Native Viewer Engines & Parsers | `1B-1` | `@t3b-viewers` | Neon `High` | `phase1/t3b-viewers-parsers.md` | `19` | `19` (`18` conf, `1` down) | `0` | `DONE` |
| **T4A** Study Surface, Canvas, Drawer, Search & Perf | `1B-2` | `@t4a-study` | Neon `Medium` | `phase1/t4a-study-canvas.md` | `18` | `18` (`16` conf, `2` down) | `0` | `DONE` |
| **T4B** Course Editor & Interactive Assessments | `1B-2` | `@t4b-authoring` | Neon `Medium` | `phase1/t4b-editor-assessments.md` | `18` | `18` (`16` conf, `2` down) | `0` | `DONE` |
| **T5** End-User UX, IA, A11y, Onboarding & `ui-rebuild` | `1B-2` | `@t5-ux` | Neon `Medium` | `phase1/t5-ux-a11y-rebuild.md` | `19` | `19` (`18` conf, `1` down) | `0` | `DONE` |
| **T6** Code Hygiene, Doc Drift & Targeted Test Forensics | `1B-2` | `@t6-hygiene` | Hydrogen `High` | `phase1/t6-hygiene-tests.md` | `14` | `13` (`11` conf, `2` down) | `1` (`T6-08`->`T5-13`) | `DONE` |

---

## 3. Locked Goal Boundaries (Quick Reference)

- **Premade courses:** Support **BOTH** personal overlay (notes/personal files while receiving upstream syllabus updates) AND explicit "Fork a Copy" into user courses.
- **Zero-cost hosting & storage:** Production on **Cloudflare Pages** (`/` + `_headers` CSP + `_redirects` + free Pages Function OAuth refresh) + Active Dev on **GitHub Pages** (`/Trillis/`); user progress/courses/overlays in Google Drive `drive.appdata` and user files in `drive.file`, behind transport-agnostic `SyncProvider` & `RemoteFileProvider` interfaces.
- **Clean-break v3 schema:** Allowed (not in production yet; no v1/v2 migration baggage).
- **Academic Term nomenclature (LOCKED):** `"Term"` nomenclature wins over both seasonal names (`Fall / Spring / Summer / Winter`) and `"Semester"` — standardize on `term` / `Term` across the v3 schema (`SYNC_DRIVE_ARCHITECTURE_RFC.md`) and `ui-rebuild` Checklist §3.3 (`UI_REBUILD_FEEDBACK.md`).
- **Phase 3 scope vs. `ui-rebuild`:**
  - **Goal 5 (Google Sync & Drive):** Headless v3 schema + transport-agnostic sync/Drive engine + Cloudflare OAuth adapter + tests in Phase 3 -> visible Sync/Account/Drive UI in `ui-rebuild`.
  - **Goal 6 (Cloudflare Pages + GitHub Pages):** Full implementation in Phase 3.
  - **Goal 11 (Arabic / RTL):** Unicode-safe v3 schema + `src/i18n/` scaffold + RTL rules for `ui-rebuild` in Phase 3 -> translation keys & Arabic QA during/after `ui-rebuild`.
  - **Goal 12 ("New to Trillis?", About Us, FAQ):** Cold-start UX audit + outlines in `UI_REBUILD_FEEDBACK.md` -> built in `ui-rebuild`.
- **`shadcn/ui` adoption in `ui-rebuild` (LOCKED):** The `ui-rebuild` front-end redesign adopts `shadcn/ui`, which takes over standard overlay, dialog/sheet/drawer, focus-trapping, pointer/keyboard capture, popover/menu/combobox, and form-field `aria-describedby` primitives. Route replaced legacy custom-primitive fixes (`useDialogFocus`, `QuickStatusPill`, `ModalSideDrawer`, `SearchModal`, `FormField`, etc.) to `ROUTE-UI-REBUILD` (as `shadcn/ui` integration notes & Trillis-specific edge cases in `UI_REBUILD_FEEDBACK.md`) rather than fixing dead legacy code in Phase 3; keep non-`shadcn` engine, security, viewer, canvas, router-blocker, and exam-shortcut fixes in Phase 3.
- **Playwright + `axe-core` E2E plan (LOCKED):** Full real-browser E2E + automated accessibility testing (Playwright + `@axe-core/playwright`) is planned alongside/after `ui-rebuild` rather than rewriting the legacy `jsdom` `tests/e2e/` suite in Phase 3. Keep Phase 3 test work focused on unit/integration stability and minimal smoke checks.
- **PWA compatibility (LOCKED — implementation post-Phase 3):** PWA support (`vite-plugin-pwa`, offline caching, installable app) will be added after/during `ui-rebuild`, not in Phase 3. Phase 2B's `SYNC_DRIVE_ARCHITECTURE_RFC.md` must stay PWA-compatible: CSP allows `worker-src 'self'`, OAuth supports redirect-safe standalone/PWA mode without caching auth endpoints, and `navigator.storage.persist()` is noted alongside Drive backups.

---

## 4. Phase 3 Approved Waves Ledger

| Wave | Scope Summary | Execution Mode (Pro Quota-Smart) | Linked Finding IDs | Status | Commit SHA | Notes |
|---|---|---|---|---|---|---|
| **Wave 1** | Baseline Test Unblocking, Supply-Chain CVEs (`zod@^4.6.7`, `vitest`), Goal 6 Static Hosting (`_headers` CSP, `_redirects`, `404.html`), Safe Storage & CI Gates (`13` cards) | `Orchestrator (Neon Medium + Hydrogen High)` | `T1-03`, `T1-12`, `T2-07`, `T3A-07`, `T3A-08`, `T3A-09`, `T3A-10`, `T6-01` *(smoke)*, `T6-02`, `T6-03`, `T6-04`, `T6-07`, `T6-10` | `PENDING` | — | Turns all unit, E2E smoke, typecheck, lint, `npm audit`, and dual `/` + `/Trillis/` build gates 100% green |
| **Wave 2** | Security Boundaries, Same-Origin `blob:`/SVG XSS Defense, HTML/Markdown/DOCX/EPUB/CSS Sanitizers, Embed Sandboxing & Bounded Archive Streaming (`17` cards) | `Orchestrator (Carbon High + Hydrogen High)` | `T3A-01`, `T3B-01`, `T1-01`, `T3B-13`, `T2-08`, `SEAM-B2`, `T3A-02`, `T3A-03`, `T3B-02`, `T3B-03`, `T3B-04`, `SEAM-B3`, `T3A-04`, `T3A-05`, `T3A-06`, `T1-13`, `T3A-15` | `PENDING` | — | Eliminates all `S0` XSS & zip-bomb vectors + XML `<!ENTITY` bombs + DOCX `ShadowRoot` isolation |
| **Wave 3** | Native Viewer Engines (`PDF`, `PPTX`, `Spreadsheet`, `EPUB`, `DOCX`, `Notebook`, `Media`, `Image`, `Embed`), Reduced Motion & RTL BiDi Isolation (`23` cards) | `Orchestrator (Neon Medium + Hydrogen High)` | `T3B-05`, `T3B-06`, `T3B-07`, `T3B-08`, `T3B-09`, `T3B-10`, `T3B-11`, `T3B-12`, `T3B-14`, `T3B-15`, `T3B-16`, `T3B-17`, `T3B-18`, `T3A-11`, `T3A-12`, `T3A-13`, `T3A-14`, `T3A-16`, `SEAM-B1`, `T5-06`, `T5-14`, `SEAM-D1`, `SEAM-D3` | `PENDING` | — | Splits `PdfViewerView.js` `<500 kB`, fixes `AudioContext` leak, lazy CSV, BiDi `dir="ltr"` math/code/dates |
| **Wave 4** | Clean-Break v3 Canonical Schema, Opaque IDs, Premade Overlay vs. Fork, Locked `"Term"` Nomenclature & `src/i18n/` + RTL Layout Groundwork (`17` cards) | `Orchestrator (Carbon High + Hydrogen High)` | `T1-04`, `T1-05` (`T2-10`), `T1-06`, `T1-07`, `T1-08`, `T1-09`, `T1-10`, `T1-11`, `T1-14`, `T1-15`, `T1-16`, `T1-17`, `SEAM-A2`, `T4A-16`, `T5-15`, `T4B-17`, `T4A-17` | `PENDING` | — | Implements `SYNC_DRIVE_ARCHITECTURE_RFC.md` §2 cleanly without v1/v2 legacy baggage |
| **Wave 5** | Async `trillis_v3` IndexedDB Persistence, GC/Web-Locks/Backup `S0` Safety, Split Contexts & Headless Google Sync / Drive / Cloudflare OAuth Engine (`16` cards) | `Orchestrator (Carbon High + Hydrogen High)` | `T2-01`, `SEAM-A1`, `T2-02`, `T1-02`, `T4A-10`, `T2-03`, `T2-04`, `T2-05`, `T2-06`, `T2-09`, `T2-11`, `T2-12`, `T2-14`, `T2-15`, `T2-17`, `T2-18` | `PENDING` | — | Fixes all 4 `S0` storage/GC/export data-loss bugs + lands Goal 5 headless sync/Drive + Pages Functions OAuth |
| **Wave 6** | Study, Editor & Assessment Workflow Integrity, React Router v7 Data-Router `useBlocker` + LIFO Guard Stack, Exam Shortcut Blocking & Crash Recovery (`21` cards) | `Orchestrator (Neon Medium + Hydrogen High)` | `T4B-01`, `T4B-02`, `T4B-06`, `SEAM-C1`, `T2-16`, `T4A-04`, `T4B-15`, `T2-13`, `T4A-03`, `T5-09`, `T4B-03`, `T4B-04`, `T4B-05`, `T4B-07`, `T4B-09`, `T4B-10`, `T4B-11`, `T4B-12`, `T4B-13`, `T4B-14`, `T4A-15` | `PENDING` | — | Fixes all 3 `S0` editor/builder bugs, wall-clock exam timer, `ChunkErrorBoundary`, emergency backup export |
| **Wave 7** | Canvas, Editor & Bundle Performance, High-Risk Hook/Store Unit Tests, Dead-Code Cleanup & Authoritative Doc Sync (`14` cards) | `Orchestrator (Neon Medium + Hydrogen High)` | `T4A-02`, `T4A-07`, `T4A-08`, `T5-10`, `T4A-05`, `T4A-06`, `T4A-09`, `T4A-12`, `T4B-08`, `T6-05`, `T6-06`, `T6-11`, `T6-13`, `T6-14` | `PENDING` | — | Defers KaTeX/modals out of cold-start bundle, adds 7 high-risk unit suites, syncs all `docs/*.md` |
| **Closeout** | Final Audit Closeout: Verify Ledgers, Export `UI_REBUILD_FEEDBACK.md`, Delete `docs/audit/`, Finalize `CHANGELOG.md` `[3.0.0]`, Merge `main` & Rebase `ui-rebuild` | `Orchestrator (Neon Medium + Hydrogen High)` | All `149` verified + `2` merged IDs verified terminal | `PENDING` | — | Step 5 in `PLAYBOOK.md` |

---

## 5. Master Verified Findings Ledger (`149` Verified Cards + `2` Phase 2A Merged IDs)

> **Summary:** `121` Phase 3 (`109` `FIX-NOW` + `12` `RFC-SYNC` across Waves 1–7) · `21` `ROUTE-UI-REBUILD` (`UI_REBUILD_FEEDBACK.md`) · `7` `LEAVE-ALONE` · `2` `MERGED` (`T2-10` → `T1-05`, `T6-08` → `T5-13`).

| ID | Severity | Disposition | Wave | Title | Status | Commit |
|---|---|---|---|---|---|---|
| `T1-01` | `S1` | `FIX-NOW` | `Wave 2` | Spoofed-Header Zip-Bomb & Unbounded Main-Thread Decompression in `.course.zip` Import | `OPEN` | — |
| `T1-02` | `S0` | `FIX-NOW` | `Wave 5` | Silent Backup Data Loss When Exporting Courses With Missing/Evicted IndexedDB Files | `OPEN` | — |
| `T1-03` | `S1` | `FIX-NOW` | `Wave 1` | Missing `autograder-run.log` Asset & CRLF/LF Byte-Size Drift in Bundled CS101 Showcase | `OPEN` | — |
| `T1-04` | `S1` | `RFC-SYNC` | `Wave 4` | Position- & Title-Derived IDs (`rekeyCourseContentIdsWithMap`) Break Sync, Deep Links & Out-of-Order Imports | `OPEN` | — |
| `T1-05` | `S1` | `RFC-SYNC` | `Wave 4` | Monolithic `CourseTree` & `localStorage` Copy Conflate Premade Syllabi With User Edits (Missing Overlay & Fork) | `OPEN` | — |
| `T1-06` | `S1` | `RFC-SYNC` | `Wave 4` | ASCII-Only Slug & Prefix Derivation Breaks Arabic Courses, Accepts `'---'` Slugs, and Lacks `dir`/`locale` | `OPEN` | — |
| `T1-07` | `S2` | `RFC-SYNC` | `Wave 4` | `.course.zip` Attachment Paths Mangle Non-ASCII Names and Lack UTF-8 NFC/NFD Normalization | `OPEN` | — |
| `T1-08` | `S1` | `RFC-SYNC` | `Wave 4` | `LessonResourceSchema` Lacks Stable `id`, Causing Silent Assessment Score Loss on Title Edits | `OPEN` | — |
| `T1-09` | `S1` | `RFC-SYNC` | `Wave 4` | `StoredFileRefSchema` Lacks Provider Discriminator & `sha256` Hash, Re-Bundling Static Assets and Blocking `drive.file` | `OPEN` | — |
| `T1-10` | `S1` | `RFC-SYNC` | `Wave 4` | Domain & Progress Schemas Lack HLC Revision Metadata and Deletion Tombstones for Sync Merge | `OPEN` | — |
| `T1-11` | `S2` | `RFC-SYNC` | `Wave 4` | `CourseSemesterSchema` (`1 \| 2`) Must Standardize on Locked `"Term"` Nomenclature & i18n Formatting | `OPEN` | — |
| `T1-12` | `S1` | `FIX-NOW` | `Wave 1` | `zod@^3.25.0` Production CVE (`GHSA-mrhx-c7xc-m3w5`) Compounded by Unbounded Schema Collections | `OPEN` | — |
| `T1-13` | `S2` | `FIX-NOW` | `Wave 2` | `.assessment.json` Docs Specify Rejected `version: 2`, Plus Sync Base64 Heap Spike & No Image Magic-Byte Sniff | `OPEN` | — |
| `T1-14` | `S2` | `FIX-NOW` | `Wave 4` | Spine Supplements Drop/Duplicate on Non-Sequential `chapter.order`, Unbounded `afterChapterOrder`, and Multi-Hop Prereq Cycles | `OPEN` | — |
| `T1-15` | `S2` | `FIX-NOW` | `Wave 4` | Validation Drift Between `validateCourseDraft` and `CourseTreeSchema` (Untrimmed URL Failures, Shallow Checks, `weekRange`) | `OPEN` | — |
| `T1-16` | `S2` | `FIX-NOW` | `Wave 4` | Assessment Builder & Grading Edge Bugs (Hint Loss on Mode Switch, Missing NFC, Premature Rounding, Proto Key Lookup) | `OPEN` | — |
| `T1-17` | `S2` | `FIX-NOW` | `Wave 4` | Eager Seed-Course Bundling & Startup Zod Parse Tax + Factually Outdated Copy in `GUIDE101` and `DEMO201` | `OPEN` | — |
| `T1-18` | `S3` | `LEAVE-ALONE` | — | Preserve Composable Sub-Schema Exports in `src/types/course.ts` & Zero-Dependency Leaf Split | `LEAVE-ALONE` | — |
| `T2-01` | `S0` | `FIX-NOW` | `Wave 5` | Dismissing `catalogRecovery` Alert Triggers Destructive Startup GC, Wiping All User IndexedDB Files | `OPEN` | — |
| `T2-02` | `S0` | `FIX-NOW` | `Wave 5` | Optimistic Store Mutations Return `{ ok: true }` Before `localStorage` Write, Causing Split-Brain Loss & Premature GC | `OPEN` | — |
| `T2-03` | `S1` | `FIX-NOW` | `Wave 5` | IndexedDB `waitForTransaction(tx)` Attached After `await runRequest(...)` Risks Permanent Hang & Connection Leak | `OPEN` | — |
| `T2-04` | `S1` | `FIX-NOW` | `Wave 5` | Cross-Tab Whole-Blob State Clobbering and Incomplete `StorageEvent` Sync in `CourseProvider` & `ProgressProvider` | `OPEN` | — |
| `T2-05` | `S1` | `FIX-NOW` | `Wave 5` | Multi-Tab Editor Lease & GC Architecture Has Background-Tab Expiry, Non-Atomic Writes, Lazy-Chunk TOCTOU & Delete Leaks | `OPEN` | — |
| `T2-06` | `S1` | `FIX-NOW` | `Wave 5` | `importCourseProgressJson` Silently Wipes Target Course Progress When Backup Lacks That Course Slug | `OPEN` | — |
| `T2-07` | `S1` | `FIX-NOW` | `Wave 1` | Unguarded `window.localStorage` Property Access Crashes App Startup in Restricted/Sandboxed Contexts | `OPEN` | — |
| `T2-08` | `S1` | `FIX-NOW` | `Wave 2` | `openStoredFile` Ignores `record.blob.type` Against Inline-Tab Blocklist, Permitting Same-Origin `blob:` XSS | `OPEN` | — |
| `T2-09` | `S1` | `FIX-NOW` | `Wave 5` | `fileStore` Per-Op DB Open/Close, Full-Blob `structuredClone(file)` Per Upload, and Opaque `persist()` / IDB Quota Errors | `OPEN` | — |
| `T2-10` | `S1` | `MERGED-INTO-T1-05` | `Wave 4` | *(Merged in Phase 2A-1 into `T1-05`: Monolithic Premade Course Storage vs. Personal Overlay & Fork-a-Copy)* | `MERGED` | — |
| `T2-11` | `S1` | `RFC-SYNC` | `Wave 5` | Repository Layer Lacks Sync/Drive & Dual-Host OAuth Contracts (`SyncProvider`, `RemoteFileProvider`, `AuthTokenProvider`, Async Store) | `OPEN` | — |
| `T2-12` | `S2` | `FIX-NOW` | `Wave 5` | Progress Rounding Bug (`99.5% -> 100%`) and Missing Memoized Per-Chapter / Catalog Summary Selectors | `OPEN` | — |
| `T2-13` | `S1` | `FIX-NOW` | `Wave 6` | Root `ErrorBoundary` Lacks Safe-Mode Recovery, Emergency Export, and Route/Lazy-Chunk Isolation | `OPEN` | — |
| `T2-14` | `S2` | `FIX-NOW` | `Wave 5` | Corrupt-State Backups Lack Export/Restore UI, Weak Catalog Version/Duplicate-Slug Guards, and Single-Slot Alert Masking | `OPEN` | — |
| `T2-15` | `S2` | `FIX-NOW` | `Wave 5` | `fetchBundledSampleFile` Vulnerable to SPA `index.html` 200-OK Poisoning, Lacks Timeout/Cache, and Bloats `index.js` | `OPEN` | — |
| `T2-16` | `S3` | `FIX-NOW` | `Wave 6` | `NavigationGuardProvider` Single-Slot Guard Overwrite & Unmemoized Context Fallback *(Promoted for `SEAM-C1` / `T4B-02`)* | `OPEN` | — |
| `T2-17` | `S2` | `FIX-NOW` | `Wave 5` | `ThemeProvider` Writes `localStorage` on Initial Mount Without Cross-Tab Sync; `App.tsx` Counts Orphaned Bookmarks | `OPEN` | — |
| `T2-18` | `S2` | `FIX-NOW` | `Wave 5` | `downloadBlob` 1-Second Revocation Risk on Large `.course.zip` Exports & `saveProgressState` Discards `PersistResult` | `OPEN` | — |
| `T2-19` | `S3` | `LEAVE-ALONE` | — | `fileRead.ts` and `theme.ts` Stability Assessment | `LEAVE-ALONE` | — |
| `SEAM-A1` | `S0` | `FIX-NOW` | `Wave 5` | Editor Save/Delete GC Wipes Dropped/Corrupt Course Files While `catalogRecovery` / `_corrupt_backup` Is Active | `OPEN` | — |
| `SEAM-A2` | `S2` | `FIX-NOW` | `Wave 4` | Trackable-Item & Leaf-Chapter Divergence Between `courseItems.ts` and `useProgressStore.ts` | `OPEN` | — |
| `T3A-01` | `S0` | `FIX-NOW` | `Wave 2` | Stored SVG previews and un-rewrapped `Blob.type` values expose same-origin `blob:` XSS on new-tab open | `OPEN` | — |
| `T3A-02` | `S1` | `FIX-NOW` | `Wave 2` | `buildSandboxedHtmlSrcDoc` regex `<head>` injection bypass disables HTML viewer sandbox CSP | `OPEN` | — |
| `T3A-03` | `S1` | `FIX-NOW` | `Wave 2` | `sanitizeViewerHtml` allows full-viewport inline `style` overlays/beacons and DOM clobbering, and `markdownRenderer` mutates HTML post-DOMPurify | `OPEN` | — |
| `T3A-04` | `S1` | `FIX-NOW` | `Wave 2` | External embed `<iframe>` in `ViewerEmbedContent` lacks `sandbox`, exposing top-navigation hijack, modals, and drive-by downloads | `OPEN` | — |
| `T3A-05` | `S1` | `FIX-NOW` | `Wave 2` | `ImageLightboxModal` and `ViewerErrorCard` expose raw `blob:` `"Open in new tab"` links and unvalidated `externalUrl` anchors | `OPEN` | — |
| `T3A-06` | `S1` | `FIX-NOW` | `Wave 2` | One-way active-markup MIME check, Windows trailing-dot/`.xht` bypass, and `user@host` URL spoofing in `materialValidation.ts` | `OPEN` | — |
| `T3A-07` | `S1` | `FIX-NOW` | `Wave 1` | Supply-chain CVEs: production `zod <4.6.6` memory-exhaustion DoS (`GHSA-mrhx-c7xc-m3w5`) and critical `vitest`/`tinypool` advisories | `OPEN` | — |
| `T3A-08` | `S1` | `FIX-NOW` | `Wave 1` | Missing `public/_headers` (CSP & security headers), missing `public/_redirects`, and `pdfjs-dist` `isEvalSupported` gap block Goal 6 | `OPEN` | — |
| `T3A-09` | `S1` | `FIX-NOW` | `Wave 1` | `public/404.html` hardcodes `keep = 1` and `index.html` SPA redirect decoder corrupts multi-param queries and slashless base paths | `OPEN` | — |
| `T3A-10` | `S1` | `FIX-NOW` | `Wave 1` | `deploy.yml` publishes to production without `lint`, `test`, E2E, or dual-base-path checks, and no `pull_request` CI workflow exists | `OPEN` | — |
| `T3A-11` | `S2` | `FIX-NOW` | `Wave 3` | `NotebookViewerView` bypasses `useStoredFileLoader`'s 2 MB guard up to 25 MB and mounts unbounded cells/outputs | `OPEN` | — |
| `T3A-12` | `S2` | `FIX-NOW` | `Wave 3` | Suffix-based `direct-*` URL classification in `embedResolver` misclassifies GitHub/GitLab/Dropbox HTML wrapper URLs as raw binaries | `OPEN` | — |
| `T3A-13` | `S2` | `FIX-NOW` | `Wave 3` | `ViewerEmbedContent` 10s timeout drifts from documented 5s behavior and is suppressed when blocked frames fire `onLoad` | `OPEN` | — |
| `T3A-14` | `S2` | `FIX-NOW` | `Wave 3` | Missing `dir="ltr"` bidi isolation on KaTeX math (`RichMathText`, `markdownRenderer`) and code views breaks RTL/Arabic rendering | `OPEN` | — |
| `T3A-15` | `S2` | `FIX-NOW` | `Wave 2` | `MaterialViewerModal` bypasses `downloadBlob` with MIME-overridden `blobUrl`, and Markdown/Notebook drop `mailto:` links | `OPEN` | — |
| `T3A-16` | `S3` | `FIX-NOW` | `Wave 3` | Orphaned 219-line `xmlFormat.ts` module and unused exports across viewer/validation modules | `OPEN` | — |
| `T3A-17` | `S3` | `LEAVE-ALONE` | — | Retain zero-dependency `syntaxHighlight.ts` (932 LOC) and `mathRender.ts` tokenizers without third-party replacement | `LEAVE-ALONE` | — |
| `T3B-01` | `S0` | `FIX-NOW` | `Wave 2` | Spoofed-header ZIP-bomb bypasses 100 MB cap in `.xlsx` and `.ods` parser | `OPEN` | — |
| `T3B-02` | `S1` | `FIX-NOW` | `Wave 2` | DOCX CSS/DOM sanitization bypasses, unscoped light-DOM `<style>` injection, and live-document pre-sanitization window | `OPEN` | — |
| `T3B-03` | `S1` | `FIX-NOW` | `Wave 2` | Unbounded XML DTD / `<!ENTITY` expansion ("Billion Laughs") across EPUB, PPTX, and XLSX/ODS parsers | `OPEN` | — |
| `T3B-04` | `S1` | `FIX-NOW` | `Wave 2` | EPUB inline CSS regex bypass, unrewritten `<img srcset>` / `<picture><source srcset>`, and external image beacons | `OPEN` | — |
| `T3B-05` | `S1` | `FIX-NOW` | `Wave 3` | `AudioContext` hardware leak on error and permanent audio silence on effect re-run in `useAudioAnalyser` | `OPEN` | — |
| `T3B-06` | `S1` | `FIX-NOW` | `Wave 3` | Overlapping merge-range DoS amplification (`buildMergeMaps`) and corrupted `rowSpan` column alignment under windowing | `OPEN` | — |
| `T3B-07` | `S1` | `FIX-NOW` | `Wave 3` | Unmemoized full-sheet `serializeRowsToCsv` runs on every scroll, arrow-key, and 60 fps pinch-zoom frame | `OPEN` | — |
| `T3B-08` | `S1` | `FIX-NOW` | `Wave 3` | PDF `page.cleanup()` race corrupts active renders, full-PDF search lacks debounce, and multi-span matches fail to highlight | `OPEN` | — |
| `T3B-09` | `S1` | `FIX-NOW` | `Wave 3` | `PdfPageCanvas` stale off-screen `measuredSize` on zoom/rotate, permanently blank visible pages after LRU eviction, and per-page `IntersectionObserver`s | `OPEN` | — |
| `T3B-10` | `S1` | `FIX-NOW` | `Wave 3` | PPTX unbounded `<p:grpSp>` recursion DoS, duplicate React keys across nested groups, and eager mounting of all slide thumbnails | `OPEN` | — |
| `T3B-11` | `S1` | `FIX-NOW` | `Wave 3` | Zoomed slide top/left Flexbox clipping (`SlideDeckViewerView`) and pinch-zoom focal jump / uncancelled rAF (`useTouchPinchZoom`) | `OPEN` | — |
| `T3B-12` | `S2` | `FIX-NOW` | `Wave 3` | `PdfViewerView.js` 522.32 kB monolithic chunk, uncapped `blobToUint8Array` RAM duplication, and `MaterialViewerModal.test.tsx` timeout | `OPEN` | — |
| `T3B-13` | `S2` | `FIX-NOW` | `Wave 2` | Main-thread double-decompression of full ZIP archives (up to 200 MB) and missing mid-stream `AbortSignal` checks | `OPEN` | — |
| `T3B-14` | `S2` | `FIX-NOW` | `Wave 3` | LibreOffice `.ods` styled trailing empty cells/rows bypass trimming, inflating small sheets to 10,000 × 100 and 1M style keys | `OPEN` | — |
| `T3B-15` | `S2` | `FIX-NOW` | `Wave 3` | OOXML `.rels` path resolvers skip `decodeURIComponent` (breaking Arabic/Unicode & spaced filenames) and PPTX drops `headArrow` / polygon gradients | `OPEN` | — |
| `T3B-16` | `S2` | `FIX-NOW` | `Wave 3` | `VideoPlayerView` & `MediaControlBar` mobile/codec defects (touch-stuck scrim, silent H.265 video drop to Audio UI, `mousedown` menus) | `OPEN` | — |
| `T3B-17` | `S2` | `FIX-NOW` | `Wave 3` | EPUB & DOCX search and Arabic/RTL defects (EPUB entity-blind unhighlighted search, DOCX double-counted matches, outer-only `dir="auto"`) | `OPEN` | — |
| `T3B-18` | `S2` | `FIX-NOW` | `Wave 3` | `ImageViewerView` cached-image `onLoad` race breaks Fit/pan bounds, and `imageTransform.ts` retains dead exports | `OPEN` | — |
| `T3B-19` | `S3` | `LEAVE-ALONE` | — | Retain zero-dependency custom OOXML/ODF/EPUB parsers and local Vite PDF worker (Stability-vs-ROI ruling) | `LEAVE-ALONE` | — |
| `SEAM-B1` | `S2` | `FIX-NOW` | `Wave 3` | `sniffFileMagic` / `magicWarning` pipeline is unreachable on real format mismatches, omitted in `SpreadsheetViewerView`, and 0-offset-only on PDFs | `OPEN` | — |
| `SEAM-B2` | `S1` | `FIX-NOW` | `Wave 2` | Global `blob:` allowlist in `htmlSanitize.ts`, unused `text/html` `blob:` URLs in `useStoredFileLoader`, and un-rewrapped blobs in `QuestionHeaderImage` | `OPEN` | — |
| `SEAM-B3` | `S2` | `FIX-NOW` | `Wave 2` | Fragmented host-DOM prose contracts across Markdown, Notebook, EPUB, and DOCX (`position:fixed` overlays, dropped `mailto:`, and nested search counts) | `OPEN` | — |
| `T4A-01` | `S1` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `useDialogFocus` Fails to Restore Focus to SVG Tree Nodes and Traps Focus on Hidden/`inert` Descendants *(Routed under `shadcn/ui` rule)* | `ROUTED-TO-UI-REBUILD` | — |
| `T4A-02` | `S1` | `FIX-NOW` | `Wave 7` | `useCanvasViewport` Thrashes Layout on Every Gesture Frame, Re-Renders Mid-Gesture, and Leaks Pointers Into Stuck Pinch Mode | `OPEN` | — |
| `T4A-03` | `S1` | `FIX-NOW` | `Wave 6` | Missing Chunk-Load `ErrorBoundary` Around Lazy Modals/Routes and Missing Safe-Mode Recovery in Root `ErrorBoundary` | `OPEN` | — |
| `T4A-04` | `S1` | `FIX-NOW` | `Wave 6` | `CoursePage` Discards `updateCourse` Results on Note Saves, and `CourseItemDrawer` Loses Dirty Notes on External Navigation | `OPEN` | — |
| `T4A-05` | `S2` | `FIX-NOW` | `Wave 7` | Bundle Bloat: `index.js` (373.7 kB) Eagerly Loads Bundled Courses, Sample Metadata & Modals; `CoursePage` Eagerly Loads `vendor-katex.js` (261.9 kB) | `OPEN` | — |
| `T4A-06` | `S2` | `FIX-NOW` | `Wave 7` | `CourseHeader` "Download SVG" Silently No-Ops on Checklist Tab, and Mobile-Expanded `inert` Disables Desktop Bookmark on Resize | `OPEN` | — |
| `T4A-07` | `S1` | `FIX-NOW` | `Wave 7` | `CourseTreeCanvas` Clips Keyboard-Focused Nodes Offscreen Without Auto-Panning on Large Courses | `OPEN` | — |
| `T4A-08` | `S1` | `FIX-NOW` | `Wave 7` | `useDrawerNavigation` Hijacks Browser/OS Modifier Shortcuts (`Ctrl/Cmd+S/D/L`, `Alt+Arrows`) and Fires Behind `ModalLoadingFallback` | `OPEN` | — |
| `T4A-09` | `S2` | `FIX-NOW` | `Wave 7` | `CourseTreeCanvas` Defeats `React.memo` on All Chapter/Spine Nodes on Every Status Change and Mirrors `viewportSize.width` in `useEffect` | `OPEN` | — |
| `T4A-10` | `S2` | `FIX-NOW` | `Wave 5` | `ExportCourseDialog` Sequentially Downloads All Bundled Sample Files Over HTTP Just to Count Bytes, With No Loading State or Close Guard | `OPEN` | — |
| `T4A-11` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `QuickStatusPill` Clips Half the Menu Offscreen on Edge Nodes/Narrow Viewports, Drifts on Canvas Pan/Zoom, and Bypasses `dialogStack` *(Routed under `shadcn/ui` rule)* | `ROUTED-TO-UI-REBUILD` | — |
| `T4A-12` | `S2` | `FIX-NOW` | `Wave 7` | `useStickyHeader` Attaches O(N) Synchronous Scroll Listeners Across Expanded Editor Cards, Causing Layout Thrashing | `OPEN` | — |
| `T4A-13` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `SearchModal` Recomputes While Closed, Floods the Silent 18-Result Cap on Department Matches, and Lacks `combobox` Semantics *(Routed under `shadcn/ui` rule)* | `ROUTED-TO-UI-REBUILD` | — |
| `T4A-14` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `ProgressStrip` Calls `setCompactLevel` Inside `setContainerWidth`'s State Updater and Flickers on Every Status Toggle | `ROUTED-TO-UI-REBUILD` | — |
| `T4A-15` | `S2` | `FIX-NOW` | `Wave 6` | `ProgressBackupDialog` Prompts Destructive Overwrite Confirmation Before Validating JSON and Leaks `confirmRestoreOpen` on External Close | `OPEN` | — |
| `T4A-16` | `S2` | `RFC-SYNC` | `Wave 4` | `layoutTree.ts` Uses Latin-Only Fixed Width Estimation and `CoursePage`/`useCourseEditorDraft` Never Thread `rtl` Into `layoutCourseTree` | `OPEN` | — |
| `T4A-17` | `S3` | `FIX-NOW` | `Wave 4` | `DataFormatsSections` `OverviewSection` Contradicts `CourseJsonSection` on `.course.zip` vs. Base64 Attachments | `OPEN` | — |
| `T4A-18` | `S3` | `LEAVE-ALONE` | — | Techniques & Approaches ROI: Retain Core SVG Canvas, Layout, Drawer, and `useTouchPinchZoom` Architectures (`LEAVE-ALONE`) | `LEAVE-ALONE` | — |
| `T4B-01` | `S0` | `FIX-NOW` | `Wave 6` | Changing `ResourceKind` in `useMaterialsEditorState` Silently Wipes Entire Interactive Assessments or Strips All Question Hints | `OPEN` | — |
| `T4B-02` | `S0` | `FIX-NOW` | `Wave 6` | Browser Back (`popstate`) Guard in `useEditorNavigationGuards` Races React Router and Pushes the Destination URL Instead of Preserving the Editor | `OPEN` | — |
| `T4B-03` | `S1` | `FIX-NOW` | `Wave 6` | IndexedDB File Leaks on Stale/Cancelled Assessment JSON Imports and Discarded Course-Editor Uploads | `OPEN` | — |
| `T4B-04` | `S1` | `FIX-NOW` | `Wave 6` | `AssessmentRunnerModal` Countdown Timer Uses Naive 1s `setInterval`, Drifting or Freezing in Background Tabs and Device Sleep | `OPEN` | — |
| `T4B-05` | `S1` | `FIX-NOW` | `Wave 6` | `AssessmentRunnerModal` and `AssessmentBuilderModal` Silently Wipe In-Progress State Whenever Parent Passes a New Object Reference | `OPEN` | — |
| `T4B-06` | `S0` | `FIX-NOW` | `Wave 6` | `AssessmentBuilderModal.handleUploadImage` Reads `attached` Mutated Inside React 18 Batched `setDraft`, Immediately Deleting Freshly Uploaded Header Images | `OPEN` | — |
| `T4B-07` | `S2` | `FIX-NOW` | `Wave 6` | Inconsistent Prototype-Key (`Object.hasOwn`) Guards in `AssessmentReviewPhase`, `AssessmentRunnerModal`, and `AssessmentPreviewPane` | `OPEN` | — |
| `T4B-08` | `S2` | `FIX-NOW` | `Wave 7` | Full-Tree Keystroke Re-Renders, Unmemoized Collapsed `PrerequisitePicker` Sorting, and 300ms `JSON.stringify(draft)` Lag Large-Course Editing | `OPEN` | — |
| `T4B-09` | `S2` | `FIX-NOW` | `Wave 6` | Route Transition to `/editor/new` Leaves `activeTab` Stuck on `Live Tree Preview`, Collapses Chapter 1/Lesson 1, and `handleCourseImported` Leaks `expandedSupplements` | `OPEN` | — |
| `T4B-10` | `S2` | `FIX-NOW` | `Wave 6` | Stale-Closure ID Derivation in `useCourseEditorDraft` Add Handlers Can Emit Duplicate IDs on Rapid Consecutive Clicks | `OPEN` | — |
| `T4B-11` | `S2` | `FIX-NOW` | `Wave 6` | `useMaterialsEditorState` Retains Stale Row-Key UI State on Equal-Length Resource Replacement and Desyncs `pendingModeSwitch`/`builderRowIndex` on Reorder/Delete | `OPEN` | — |
| `T4B-12` | `S2` | `FIX-NOW` | `Wave 6` | Deleting Populated Supplements (Including Spine Supplements With Children, Materials & Exams) Has Zero Confirmation Dialog | `OPEN` | — |
| `T4B-13` | `S2` | `FIX-NOW` | `Wave 6` | Missing Title Input in `AssessmentSettingsBar` (`COMPONENTS.md` Drift) Plus Unvalidated Numeric Inputs in Builder & `CourseMetadataSection` | `OPEN` | — |
| `T4B-14` | `S2` | `FIX-NOW` | `Wave 6` | Editor A11y & Scroll-Jump Defects: `useEditorScrollJump` Ignores Reduced Motion, `weekTo` Lacks `data-field-error`, `EditorStickyBar` Menu Lacks Keyboard Nav, `CustomFieldsEditor` Uses Index Keys | `OPEN` | — |
| `T4B-15` | `S2` | `FIX-NOW` | `Wave 6` | `AssessmentRunnerModal` Lacks `beforeunload` / Router Guard Protection During Active Timed Exams | `OPEN` | — |
| `T4B-16` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | Arabic/RTL Authoring & Assessment Gaps: ASCII-Only Slug Stripping, Missing `dir="ltr"` on Technical Inputs, and Physical Directional CSS | `ROUTED-TO-UI-REBUILD` | — |
| `T4B-17` | `S2` | `RFC-SYNC` | `Wave 4` | Editor & Assessment v3 Readiness: Mutable `resource.title` Score Keys, Premade Overlay/Fork Seam & Derived-ID UI Coupling | `OPEN` | — |
| `T4B-18` | `S3` | `LEAVE-ALONE` | — | Stability-Over-Churn: Retain Editor/Builder File Boundaries, `useCourseEditorDraft` Pattern, `QuestionHeaderImage` Blob Lifecycle & `DateFieldInput` | `LEAVE-ALONE` | — |
| `SEAM-C1` | `S1` | `FIX-NOW` | `Wave 6` | Global `Ctrl+K`/`/` Hijacks Active Exams & Unsaved Builder; Single-Slot `NavigationGuardProvider` Clobbers Nested Guards & Misses `<Link>` Clicks | `OPEN` | — |
| `T5-01` | `S1` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `useDialogFocus` Drops Focus on SVG Nodes, Leaks `Shift+Tab` Backwards, and Traps on `inert`/`hidden` Descendants *(Routed under `shadcn/ui` rule)* | `ROUTED-TO-UI-REBUILD` | — |
| `T5-02` | `S1` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `QuickStatusPill` Is Unreachable by Keyboard (`M`/`Shift+F10`), Lacks Menu Arrow Nav, and Clips Horizontally *(Routed under `shadcn/ui` rule)* | `ROUTED-TO-UI-REBUILD` | — |
| `T5-03` | `S1` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `ModalSideDrawer` Lacks `role="dialog"`, Focus Trapping, `dialogStack` Registration, and Generic `closeLabel` | `ROUTED-TO-UI-REBUILD` | — |
| `T5-04` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `SearchModal` Lacks ARIA Combobox/Listbox Semantics, Silently Truncates at 18 Results, and Omits Materials | `ROUTED-TO-UI-REBUILD` | — |
| `T5-05` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | All 8 `role="tablist"` Controls Omit `role="tabpanel"`, `aria-controls`, and Roving Arrow-Key Navigation | `ROUTED-TO-UI-REBUILD` | — |
| `T5-06` | `S2` | `FIX-NOW` | `Wave 3` | `ViewerPageNav` `Escape` Handler Is Preempted by Capture-Phase `useDialogFocus`, Closing the Viewer | `OPEN` | — |
| `T5-07` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | Timed `AssessmentRunnerModal` Countdown Lacks `role="timer"` and Milestone Screen-Reader Warnings Before Auto-Submit | `ROUTED-TO-UI-REBUILD` | — |
| `T5-08` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `Import Course` Is Buried Inside `/editor/new` With Zero Entry Point on `CatalogPage` | `ROUTED-TO-UI-REBUILD` | — |
| `T5-09` | `S1` | `FIX-NOW` | `Wave 6` | `ErrorBoundary` Crash Screen Traps Users in a Corrupt-State Crash Loop Without Emergency Export or Safe Reset | `OPEN` | — |
| `T5-10` | `S2` | `FIX-NOW` | `Wave 7` | `useDrawerNavigation` Intercepts Modifier+Key Browser Shortcuts (`Ctrl/Cmd+S/D/L`, `Alt+Arrows`) and Hardcodes LTR Arrows | `OPEN` | — |
| `T5-11` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `CourseCard` Bookmark Toggle Lacks `aria-pressed` and Conflates Premade vs. User Course Edit/Delete Controls | `ROUTED-TO-UI-REBUILD` | — |
| `T5-12` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | Cold-Start Onboarding ("New to Trillis?") Absent From `CatalogPage` Hero, `Quick Start` Buried, and No `About Us` / `FAQ` | `ROUTED-TO-UI-REBUILD` | — |
| `T5-13` | `S1` | `ROUTE-UI-REBUILD` | `ui-rebuild` | Zero RTL / Logical CSS Readiness Across App Shell, Drawers (`DrawerShell`, `ModalSideDrawer`), Icons & `ui-rebuild` Motion | `ROUTED-TO-UI-REBUILD` | — |
| `T5-14` | `S1` | `FIX-NOW` | `Wave 3` | `RichMathText` and `DateFieldInput` Lack `dir="ltr"` / Bidi Isolation, Breaking KaTeX and `DD/MM/YYYY` Under RTL | `OPEN` | — |
| `T5-15` | `S1` | `RFC-SYNC` | `Wave 4` | `layoutCourseTree` Supports `{ rtl: true }` But Runtime Callers Never Wire It, and `CourseMetadataSection` Locks ASCII Slugs | `OPEN` | — |
| `T5-16` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `UI-Component-Checklist.md` Lacks Arabic Font Pairing and a Language Switcher (`EN`/`AR`) Control | `ROUTED-TO-UI-REBUILD` | — |
| `T5-17` | `S1` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `UI-Component-Checklist.md` Omits All Goal 5 Google Sync, Drive Quota, Conflict Resolution & Premade Overlay/Fork Surfaces | `ROUTED-TO-UI-REBUILD` | — |
| `T5-18` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | Term Selector Nomenclature & Optional-Clear UX Mismatch Between `UI-Component-Checklist.md` §3.3 and `CourseMetadataSection` | `ROUTED-TO-UI-REBUILD` | — |
| `T5-19` | `S3` | `ROUTE-UI-REBUILD` | `ui-rebuild` | Design-Contract Conflicts Between Legacy `AGENTS.md`/`docs/DESIGN.md` and `origin/ui-rebuild` (`Navbar` Theme & Supplement Icon) | `ROUTED-TO-UI-REBUILD` | — |
| `T6-01` | `S1` | `FIX-NOW` | `Wave 1` | All 7 E2E Test Files Fail (26/67 Tests) and Are Disconnected From `package.json`, `AGENTS.md`, and CI *(Scoped to `appSmoke.e2e.tsx`; full browser E2E deferred to Playwright + `axe-core`)* | `OPEN` | — |
| `T6-02` | `S1` | `FIX-NOW` | `Wave 1` | `viewerFixtures.integration.test.ts` Violates `CODE_QUALITY.md` §7 and Fails 5/16 Tests on Stale Paths & Corrupted MIME | `OPEN` | — |
| `T6-03` | `S2` | `FIX-NOW` | `Wave 1` | `MaterialViewerModal.test.tsx` PDF Lazy-Load Test Flakes on Default 1000ms `findByTestId` Timeout Under Full-Suite Load | `OPEN` | — |
| `T6-04` | `S2` | `FIX-NOW` | `Wave 1` | `tsconfig.json` Excludes `tests/e2e/`, Hiding an Active `TS2322` Type Error in `appHarness.ts` | `OPEN` | — |
| `T6-05` | `S2` | `FIX-NOW` | `Wave 7` | Core Hooks (`useCourseEditorDraft`, `useEditorNavigationGuards`, `useMaterialsEditorState`, `useCanvasViewport`), `ErrorBoundary`, `scrollLock`, `dialogStack` & 3 UI Primitives Lack Direct Unit Tests | `OPEN` | — |
| `T6-06` | `S2` | `FIX-NOW` | `Wave 7` | Missing Failure-Mode Tests for `loadCatalog` & `fetchBundledSampleFile` + Brittle `React.memo` Mock in `CoursePage.test.tsx` | `OPEN` | — |
| `T6-07` | `S3` | `FIX-NOW` | `Wave 1` | `src/test/setup.ts` Omits `window.scrollTo` and Canvas `getContext` Stubs Causing Repeated jsdom Stderr Noise | `OPEN` | — |
| `T6-08` | `S1` | `MERGED-INTO-T5-13` | `ui-rebuild` | *(Merged in Phase 2A-2 into `T5-13`: `ModalSideDrawer` Physical `side`/Transform RTL Positioning)* | `MERGED` | — |
| `T6-09` | `S3` | `ROUTE-UI-REBUILD` | `ui-rebuild` | Legacy Reuse-First / Token Drift & Unused `expectedHint` Prop (`QuickStartPage`, `MaterialList`, `MaterialUploadPanel`, `DrawerShell`) | `ROUTED-TO-UI-REBUILD` | — |
| `T6-10` | `S2` | `FIX-NOW` | `Wave 1` | `eslint.config.js` Globally Disables 4 `jsx-a11y` Rules (and `react-hooks/set-state-in-effect`) Repo-Wide | `OPEN` | — |
| `T6-11` | `S3` | `FIX-NOW` | `Wave 7` | Dead Runtime Functions, Unused `--viewer-cream-*` Vars, Dead `BRAND.mark`, Unused `expectedHint` Prop & Redundant `flushViewport` Registry Entries | `OPEN` | — |
| `T6-12` | `S3` | `LEAVE-ALONE` | — | Classification of 39 Over-Exported Internal Symbols & `TrillisLogo` Static Light-Tile Colors (`LEAVE-ALONE` Boundary) | `LEAVE-ALONE` | — |
| `T6-13` | `S3` | `FIX-NOW` | `Wave 7` | CSS Token Count Drift Across Authoritative Docs (`88` vs `99` vs `114`) | `OPEN` | — |
| `T6-14` | `S3` | `FIX-NOW` | `Wave 7` | Stale Behavioral Claims in `COMPONENTS.md`, `DATA_MODEL.md` & `CONTRIBUTING_COURSES.md`, Plus `TrillisLogo` `useId()` Colons | `OPEN` | — |
| `SEAM-D1` | `S2` | `FIX-NOW` | `Wave 3` | 5 Duplicated `prefersReducedMotion()` Helpers & 11 Unguarded `behavior: 'smooth'` Calls Across Hooks and Viewers | `OPEN` | — |
| `SEAM-D2` | `S2` | `ROUTE-UI-REBUILD` | `ui-rebuild` | `FormField` Emits `role="alert"` Errors & Hints Without `id` / `aria-describedby` Association Across All Forms | `ROUTED-TO-UI-REBUILD` | — |
| `SEAM-D3` | `S2` | `FIX-NOW` | `Wave 3` | `CodeBlock` Lacks `dir="ltr"` Isolation & `useEditorScrollJump` Queries Inputs by Hardcoded English `aria-label` | `OPEN` | — |

---

## 6. Cross-Wave Decisions & Handoff Log

- **Phase 0 / 1A:** Created `audit-hardening` branch off `main` (`0cee11b`), locked Charter/Playbook/Dashboard, added temporary pointers to `AGENTS.md` and `docs/SPEC.md`, and recorded Phase 1A automated reconnaissance in `phase1/00-baseline-metrics.md`.
- **Phase 1B-1:** Completed 4 read-only core discovery tracks (`T1`: 18, `T2`: 19, `T3A`: 17, `T3B`: 19 — 73 raw findings total, including 8 `S0` findings across all 4 tracks) with cross-track seam coordination on the Swarm Board; verified report format, ≤25 cap, `file:line` citations, and zero edits outside `docs/audit/`. Ready for Phase 1B-2 (`T4A`–`T6`).
- **Phase 1B-2:** Completed remaining 4 read-only discovery tracks (`T4A`: 18, `T4B`: 18, `T5`: 19, `T6`: 14 — 69 raw findings total, including 3 `S0` findings in `T4B`; 142 raw findings combined across all 8 Phase 1B tracks); verified `CHARTER.md` template, ≤25 cap, `file:line` citations, and zero edits outside `docs/audit/`. Ready for Phase 2A-1 (`Clusters A & B`).
- **Owner Decision (Post-1B-2):** Resolved the `Fall / Spring / Summer / Winter` vs. `Term / Semester` collision (`T1-11`, `T5-18`): **`"Term"` nomenclature wins** across both the v3 schema and `ui-rebuild` Checklist §3.3.
- **Phase 2A-1 (Clusters A & B):** Independently verified all 73 raw findings across `T1`–`T3B` against live `file:line` code: `72` verified (`63` confirmed, `9` downgraded), `1` merged (`T2-10` → `T1-05`), `0` rejected, and `5` new cross-track seam bugs uncovered (`SEAM-A1` S0, `SEAM-A2` S2, `SEAM-B1` S2, `SEAM-B2` S1, `SEAM-B3` S2) — compressed into `77` cards across `phase2/cluster-a-domain-storage.md` (`38` cards) and `phase2/cluster-b-security-viewers.md` (`39` cards) with zero edits outside `docs/audit/`. Ready for Phase 2A-2 (`Clusters C & D`).
- **Phase 2A-2 (Clusters C & D):** Independently verified all 69 raw findings across `T4A`–`T6` against live `file:line` code: `68` verified (`61` confirmed, `7` downgraded), `1` merged (`T6-08` → `T5-13`), `0` rejected, and `4` new cross-track/sweep seam bugs uncovered (`SEAM-C1` S1, `SEAM-D1` S2, `SEAM-D2` S2, `SEAM-D3` S2) — compressed into `72` cards across `phase2/cluster-c-workflows-perf.md` (`37` cards; explicit `LEAVE-ALONE` macro verdicts on `useTouchPinchZoom` and `useCourseEditorDraft`) and `phase2/cluster-d-ux-hygiene.md` (`35` cards; `src/components/ui/*` + `src/hooks/*` sanity sweep completed) with zero edits outside `docs/audit/`. **All 4 Phase 2A clusters complete (`142` raw → `140` verified, `2` merged, `0` rejected, `+9` new seams = `149` compressed cards: `9` S0, `58` S1, `66` S2, `16` S3).** Ready for Phase 2B (`REMEDIATION_PLAN.md`, `SYNC_DRIVE_ARCHITECTURE_RFC.md`, `UI_REBUILD_FEEDBACK.md`).
- **Phase 2B (Master Consolidation, Wave Plan & Sync/Drive RFC):** Produced `SYNC_DRIVE_ARCHITECTURE_RFC.md` (zero-cost Cloudflare Pages + GitHub Pages stack, PWA-compatible CSP/redirect-OAuth/persist storage, clean-break v3 Zod v4 schema with opaque IDs, Personal Overlay + Fork-a-Copy, HLC/ETag merge, Arabic/Unicode + per-course `dir`/`locale`, locked `"Term"` nomenclature, and local/Drive export-import matrix), `UI_REBUILD_FEEDBACK.md` (`shadcn/ui` primitive adoption + 7 Trillis-specific edge-case contracts + Patch Blocks A–D for `UI-Component-Checklist.md` covering Goals 5, 11, 12, and `"Term"`), and `REMEDIATION_PLAN.md` (**7 dependency-ordered Phase 3 Waves + Final Closeout Wave** covering `121` Phase 3 cards, `21` `ROUTE-UI-REBUILD` cards including 5 `shadcn/ui`-replaced legacy primitive fixes, `7` `LEAVE-ALONE` cards, scoped `appSmoke.e2e.tsx` + Playwright/`axe-core` deferral, and 9 Macro Technique ROI rulings). **Awaiting Human Approval Gate before Phase 3 Wave 1 begins.**
