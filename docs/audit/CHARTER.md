# Trillis Full-Repository Audit Charter (Phase 0 — LOCKED)

> **Status:** LOCKED on branch `audit-hardening` (branched from `main` @ `0cee11b`, `v2.12.0.a`).
> **Lifecycle:** Temporary audit workspace (`docs/audit/`). All files under `docs/audit/` and temporary pointers in `AGENTS.md` / `docs/SPEC.md` MUST be deleted in the Final Closeout Wave once all approved remediation waves are merged and verified.

---

## 1. Mission & Non-Negotiable Principles

Conduct a rigorous, evidence-backed, end-to-end engineering audit of **Trillis** before the `ui-rebuild` branch builds new UI screens, ensuring the codebase, security posture, data schema, storage/sync foundation, hosting setup, and test suite are rock-solid.

### Core Rules for Every Auditor & Implementer
1. **Read-Only Discovery (Phases 1 & 2):** Phase 1B and Phase 2A/2B agents MUST NOT edit runtime `src/`, config, or test files—only write their designated audit report files under `docs/audit/`.
2. **Full-Doc Compliance:** Per `AGENTS.md` (full-repository audit exception), every auditor MUST read the authoritative docs relevant to its track (and all 9 docs for cross-cutting tracks/Phase 2B) before judging code. Do NOT treat `docs/TODO.md` as an authoritative spec.
3. **Stability Over Churn ("Old Resolved Bugs > New Uncaught Ones"):** Never recommend refactoring working, tested code solely for aesthetic or marginal stylistic preference. Every recommended code change MUST justify its regression risk against concrete security, correctness, performance, sync-readiness, or maintenance ROI.
4. **Clean-Break Schema Permission:** Trillis is **not yet in production**. Legacy `localStorage`, IndexedDB, `.course.json`, `.course.zip`, `.assessment.json`, and progress backup schemas MAY be cleanly broken and redesigned into a strict canonical **v3 schema** with zero legacy v1/v2 compatibility baggage—provided all bundled courses, sample files, docs, and tests are updated consistently.
5. **No Legacy UI Polish:** Do NOT report or fix cosmetic CSS/visual polish bugs on legacy UI components that `ui-rebuild` is replacing. Audit **structural UX, user flows, state bugs, accessibility contracts, and `ui-rebuild` checklist gaps** instead.
6. **Zero-Cost Hosting & Storage Goal:** All hosting and sync/storage designs MUST keep recurring infrastructure cost at **\$0**:
   - **Production hosting:** Cloudflare Pages (custom domain at `/`, real HTTP `_headers` CSP, `_redirects` SPA routing, free Pages Functions for stateless OAuth token refresh).
   - **Active dev/staging hosting:** GitHub Pages (subpath `/Trillis/` via configurable `VITE_BASE_PATH`, graceful browser-only GIS fallback).
   - **User sync & personal files:** User's own Google Drive (`drive.appdata` for private progress/courses/overlays JSON + `drive.file` for user-visible personal uploaded files), accessed behind **transport-agnostic** `SyncProvider` and `RemoteFileProvider` interfaces so future paid/real-time backends can be swapped in without schema or UI rewrites.
7. **Premade Course End-User Model:** Must support **BOTH**:
   - **Personal Overlay by default:** End users can attach personal study notes, personal Drive/local materials, and custom links onto a premade course while continuing to receive upstream syllabus updates cleanly.
   - **Explicit "Fork a Copy" option:** End users can duplicate a premade course into their own editable courses when they want to modify the syllabus structure itself.
8. **Fixture & Workspace Hygiene:** Never import or copy files from `test-fixtures/` into `src/` or `public/`. Only run targeted `test-fixtures/` subfolder checks when viewer/upload code is touched. Never create `.agents/teamwork/` inside the repository.

---

## 2. Locked Goal Boundaries (What Lands in Phase 3 vs. `ui-rebuild`)

| Roadmap Goal | In-Scope for **Phase 3 (Audit Hardening, Pre-`ui-rebuild`)** | Routed to **`ui-rebuild`** (via `UI_REBUILD_FEEDBACK.md`) |
|---|---|---|
| **Audit Catches (`S0`/`S1` + High-ROI `S2`)** | Fix all approved security, schema, persistence, race-condition, core perf, dead-code, and edge-case test catches on `audit-hardening` -> merge to `main` -> rebase `ui-rebuild`. | Structural UX, flow redesigns, accessibility contracts, and component-level UI improvements. |
| **Goal 5: Optional Google Sync & User Drive** | Clean-break v3 schema (opaque stable IDs for courses/chapters/lessons/supplements/resources/questions; separated Course Definition / User Overlay / Progress; tombstones + HLC/ETag conflict merge; provider-agnostic `FileRef`), `SyncProvider` & `RemoteFileProvider` interfaces, Google Drive + Cloudflare OAuth adapter, full unit/integration test harness. | User-facing Sign-in, Sync Status, Conflict Resolution, Storage Quota, and Drive Picker UI screens/components. |
| **Goal 6: Cloudflare Pages (Prod) + GitHub Pages (Dev)** | Full implementation: configurable `VITE_BASE_PATH`, `public/_headers` (strict CSP & security headers), `public/_redirects`, Cloudflare Pages Function scaffold (`functions/`), CI workflow checks, dual-build verification. | Connect production custom domain & Cloudflare project when ready to deploy. |
| **Goal 11: Arabic Translation & RTL Groundwork** | Unicode/Arabic-safe v3 schema (opaque IDs prevent empty Arabic slugs; UTF-8 NFC/NFD ZIP safety; per-course content `dir`/`locale` independent of UI language), lightweight `src/i18n/` scaffold (`en` default + `ar` scaffold + `dir`/`lang` DOM sync). | Enforce CSS logical properties (`ms-*`/`ps-*`/`start-*`), directional icon flipping, `dir="ltr"` isolation on KaTeX/code/URLs, Arabic font pairing, translation keys on all rebuilt screens, followed by full Arabic copy & RTL QA. |
| **Goal 12: Non-Forcing Onboarding ("New to Trillis?"), About Us & FAQ** | Audit cold-start UX to eliminate friction at the root (no forced tutorial pop-up modals); write IA & content outlines for "New to Trillis?" / Quick Start, About Us, and FAQ in `UI_REBUILD_FEEDBACK.md`. | Build the unified content pages and hero "New to Trillis?" entry point inside `ui-rebuild`. |

---

## 3. Compact `ui-rebuild` Contract Summary (Read by ALL Tracks)

Extracted from `origin/ui-rebuild` (`0a2a11d`, `docs/UI-UX rebuild/UI-Component-Checklist.md` — 56 surfaces):

- **Visual System Shift:** Moves to `DM Sans` (UI/body), `Fredoka` (display/roadmap), `JetBrains Mono` (tabular mono), `KaTeX` (math), and concentric squircle surfaces (`--canvas`, `--paper`, `--tray`, `--elevated`, `--hero`, `--stage`, `--scrim`).
- **Navbar Rule Change:** Replaces the legacy always-dark `Navbar` with a **theme-adaptive sticky Top Navigation Bar on `--paper`** with `Courses`, `Bookmarked` (with live count pill), `Search anything…` (`Cmd+K`), theme toggle, and `+ New Course`. *(Note: conflicts with legacy `AGENTS.md` always-dark navbar rule—must be reconciled for `ui-rebuild`.)*
- **Data / Store Implications Spotted in Checklist:**
  - **Course Cards (`CatalogPage`)** render a **sectioned chapter progress bar** (per-chapter status segments: completed / active learning / untouched)—requires efficient per-chapter summary selectors.
  - **Catalog Status Filter Tray** filters by `All` / `In Progress` / `Completed` / `Bookmarked` with live counts, alongside sticky Department rail counts.
  - **Term Selector resolution (LOCKED):** Checklist §3.3 mentioned `Fall / Spring / Summer / Winter`, whereas current `CourseTreeSchema` enforces `semester: 1 | 2`. **Owner Decision:** `"Term"` nomenclature wins over both seasonal (`Fall / Spring / Summer / Winter`) and `"Semester"` naming — use `term` / `Term` nomenclature consistently in the v3 schema (`SYNC_DRIVE_ARCHITECTURE_RFC.md`) and update `UI-Component-Checklist.md` §3.3 accordingly via `UI_REBUILD_FEEDBACK.md`.
  - **Drawer / Inspection Surface** supports inline Study Notes editing (Markdown + KaTeX), `Materials` / `Overview` / `Notes` (+ `Add Notes`), status segmented control, prerequisites, and custom fields.
  - **Error Boundary View** explicitly expects safe recovery + reload/export guidance (aligns with diagnostic/safe-mode recovery).
  - **All 14 Native Viewer Stages** remain in scope (Video, Audio Studio Deck, Image, PDF + encrypted unlock, DOCX, EPUB, PPTX + thumbnails/speaker notes, Spreadsheet + sort/filter/sheets, Code/Text, Sandboxed HTML, Markdown, Jupyter Notebook, External Embed, Unsupported Fallback).
- **Known Gaps in Current `ui-rebuild` Checklist (to capture in `UI_REBUILD_FEEDBACK.md`):**
  1. No surfaces yet for **Google Sign-in, Sync Status, Conflict Prompt, Drive Storage Quota, or Premade Overlay vs. Fork controls** (Goal 5).
  2. No **Language Switcher (`EN`/`AR`)**, no **Arabic font pairing** (`DM Sans`/`Fredoka` lack Arabic glyphs), and LTR-hardcoded motion (`translateX(100%)` for slide-over drawers in §2.4) instead of logical CSS/RTL transforms (Goal 11).
  3. No **"New to Trillis?"** hero entry, **About Us**, or **FAQ** content surfaces yet (Goal 12).

---

## 4. Phase 1B File-Ownership Matrix (100% `src/` Coverage, Zero Overlap, Balanced Context Budget)

Every runtime file in `src/` has **exactly one primary owner** (`0` unowned files, `0` overlapping files), and every track stays under **~12k LOC (~23% of a 512K context window)** so no worker ever suffers context compaction or skimming. Other tracks may *read* any file for context and `@mention` its owner on the Swarm Board for cross-track seam checks, but MUST NOT duplicate findings owned by another track.

| Track | Worker Name | Model Pin (Pro Quota-Smart) | Size Budget | Primary Owned Paths | Primary Audit Lenses |
|---|---|---|---:|---|---|
| **T1** | `@t1-domain` | **Carbon `Medium`** | ~7.5k LOC (21 files) | `src/types/*`, `src/data/*`, `src/lib/course*.ts`, `src/lib/assessment*.ts`, `src/lib/dateValidation.ts`, `src/lib/weekRange.ts`, `public/sample-courses/*` | Schema invariants, ID/rekeying flaws, premade vs. user overlay/fork model, JSON/ZIP exchange integrity, clean-break v3 Sync/Drive/Arabic-safe schema readiness |
| **T2** | `@t2-persistence` | **Neon `High`** | ~2.6k LOC (17 files) | `src/App.tsx`, `src/main.tsx`, `src/store/*`, `src/lib/storage/*`, `src/lib/fileStore.ts`, `src/lib/openStoredFile.ts`, `src/lib/browserDownload.ts`, `src/lib/fileRead.ts`, `src/lib/theme.ts`, `src/context/*` | Provider wiring, startup GC & multi-tab leases, cross-tab state clobbering, `QuotaExceededError`, Safari eviction / `navigator.storage.persist()`, corrupt-state recovery, Sync/Drive adapter & Cloudflare OAuth architecture |
| **T3A** | `@t3a-security` | **Carbon `High`** | ~8.3k LOC (46 files) | `src/lib/htmlSanitize.ts`, `src/lib/materialValidation.ts`, `src/lib/viewer*.ts`, `src/lib/embedResolver.ts`, `src/lib/mathRender.ts`, `src/lib/syntaxHighlight.ts`, `src/components/RichMathText.*`, `src/components/viewer/*.{ts,tsx}`, `src/components/viewer/{web,markdown,code,shared,fallback}/*`, `index.html`, `vite.config.ts`, `public/404.html`, `.github/workflows/*` | XSS (SVG/HTML/MD/IPYNB/KaTeX/Code), MIME spoofing, prototype pollution, CSP & Cloudflare `_headers`, embed privacy/timeouts, static hosting/CI gates, supply-chain CVEs (`zod`, etc.) |
| **T3B** | `@t3b-viewers` | **Neon `High`** | ~11.9k LOC (36 files) | `src/components/viewer/{pdf,document,slides,spreadsheet,player,image}/*` | Zip-bomb/archive bounds in DOCX/EPUB/PPTX/XLSX/ODS parsers, DOCX/EPUB sanitization, PDF worker & Blob URL/AudioContext memory leaks, viewer pinch-zoom/mobile/perf stability |
| **T4A** | `@t4a-study` | **Neon `Medium`** | ~10.4k LOC (51 files) | `src/pages/{CatalogPage,CoursePage,DataFormatsPage,QuickStartPage,NotFoundPage}.tsx`, all top-level `src/components/*.tsx` (except `RichMathText.tsx`), `src/components/{content,formats}/*`, `src/hooks/{useCanvasViewport,useDrawerNavigation,useDialogFocus,useBodyScrollLock,useCopyToClipboard,useMeasuredHeight,useScrollSpy,useStickyHeader,useTouchPinchZoom}.ts`, `src/lib/{layoutTree,canvasViewport,dialogStack,domEvents,scrollLock}.ts` | Render perf, large-course canvas scaling (`useCanvasViewport.ts`, `layoutTree.ts`), bundle size (`index.js` 373 kB), drawer/search/backup/error-boundary bugs, slow-network & loading states, **techniques & approaches (ROI)** |
| **T4B** | `@t4b-authoring` | **Neon `Medium`** | ~9.5k LOC (36 files) | `src/pages/CourseEditorPage.tsx`, `src/components/editor/*`, `src/components/assessment/*`, `src/hooks/{useCourseEditorDraft,useEditorNavigationGuards,useEditorScrollJump,useMaterialsEditorState}.ts` | Editor draft loss, navigation guards, undo/save races, assessment builder/runner grading & timer edge cases, mobile authoring bugs, **techniques & approaches (ROI)** |
| **T5** | `@t5-ux` | **Neon `Medium`** | Journey-scoped (~50k tok) | End-user journeys across all screens + `docs/DESIGN.md`, `origin/ui-rebuild`'s `UI-Component-Checklist.md` *(spot-check interaction code; no bulk code dump)* | Bad UX to remove/edit, missing UX to add, cold-start onboarding ("New to Trillis?", About Us, FAQ — Goal 12), keyboard/focus/screen-reader/touch a11y contracts, Arabic/RTL readiness (Goal 11), `ui-rebuild` checklist gaps *(skip legacy CSS polish!)* |
| **T6** | `@t6-hygiene` | **Hydrogen `High`** | ~2.2k LOC + targeted tests | `src/components/ui/*`, `src/config/*`, `src/index.css`, `src/vite-env.d.ts`, `src/test/*`, `public/favicon.svg`, `public/screenshots/*`, `assets/*`, `docs/*.md`, `package.json`, `eslint.config.js`, `tsconfig.json`, `docs/audit/phase1/00-baseline-metrics.md`, plus **targeted** test forensics (`tests/e2e/*` + failing/high-risk unit tests—do NOT brute-force all 35.9k test LOC) | Dead/sloppy code, Reuse-First violations, cross-app inconsistencies, docs-vs-code drift, failing baseline tests, weak/mock-heavy tests, untested edge cases & failure scenarios |

---

## 5. Mandatory Finding Format, Hard Cap & 3-Axis Rubric

### Hard Rules for Phase 1B Reports
- **Output Path:** `docs/audit/phase1/<track-file>.md` (`t1-domain-sync.md`, `t2-persistence-resilience.md`, `t3a-security-hosting.md`, `t3b-viewers-parsers.md`, `t4a-study-canvas.md`, `t4b-editor-assessments.md`, `t5-ux-a11y-rebuild.md`, `t6-hygiene-tests.md`)
- **Hard Cap:** Maximum **25 findings per track** (aim for 12–20 high-signal findings). Do NOT pad with trivial style nits—prioritize real bugs, architectural traps, security flaws, perf bottlenecks, sync/i18n blockers, and meaningful UX/test gaps.
- **Finding IDs:** Globally unique `T<track>-<nn>` (e.g., `T1-01`, `T3A-07`, `T4B-12`).
- **Proof Requirement:** Every finding MUST cite exact `path/to/file.ts:L10-L25` (verified by reading the file) and explain the concrete trigger/reproduction or failure mode. Unverified speculation is banned.

### 3-Axis Classification Rubric
1. **Severity:**
   - `S0 Critical` — Security vulnerability / XSS / data loss / silent corruption
   - `S1 High` — Broken core behavior, sync/schema blocker, multi-tab race, severe perf/memory leak, major a11y barrier
   - `S2 Medium` — Edge-case failure, bad UX flow, notable inconsistency, missing failure-mode test, moderate perf issue
   - `S3 Low` — Dead code, doc drift, minor hygiene cleanup
2. **Disposition (Stability-vs-ROI Gate):**
   - `FIX-NOW` — Must land in Phase 3 before `ui-rebuild`
   - `RFC-SYNC` — Architectural input for `SYNC_DRIVE_ARCHITECTURE_RFC.md` (clean-break v3 schema / Sync / Drive / Hosting)
   - `ROUTE-UI-REBUILD` — Structural UX, a11y, RTL, onboarding, or checklist gap for `UI_REBUILD_FEEDBACK.md`
   - `LEAVE-ALONE` — Working code where rewrite/refactor risk exceeds practical benefit *(explicitly document why!)*
3. **Effort & Blast Radius:** `XS` (<1h) · `S` (1–3h) · `M` (half day) · `L` (1+ day) paired with `Isolated` vs. `Cross-Cutting`.

### Required Per-Finding Markdown Template
```markdown
### [T3A-01] Short descriptive title
- **Severity:** S0 | S1 | S2 | S3
- **Disposition:** FIX-NOW | RFC-SYNC | ROUTE-UI-REBUILD | LEAVE-ALONE
- **Effort / Radius:** XS|S|M|L — Isolated | Cross-Cutting
- **Location:** `src/path/to/file.ts:L42-L68`
- **Category:** Security | Schema | Persistence | Performance | Technique-ROI | Dead-Code | UX-A11y | Consistency | Sync-Drive | i18n-RTL | Testing | Hosting-CI
- **Evidence & Failure Mode:** Concrete description of what the code does today and how it fails or blocks future goals.
- **Why Worth Fixing (or Leaving Alone):** Explicit risk vs. value justification.
- **Cross-Track Pings:** None | `@t1-domain` (reason)
```

---

## 6. Verification & Phase Gates Summary (Remote-Session & Pro Quota-Smart)

- **Remote-Session Rule:** Every fresh remote conversation starts on a fresh VM cloned from `main`. Every step MUST begin with `git fetch origin && git checkout audit-hardening && git pull` and end by committing & pushing to `origin/audit-hardening`.
- **Phase 0 -> 1A:** Charter, Playbook, Dashboard, and automated `00-baseline-metrics.md` complete.
- **Phase 1B-1 & 1B-2 -> 2A:** Run as two paced 4-worker `/swarm` mini-waves (`T1–T3B`, then `T4A–T6`), committing & pushing after each half so zero work is lost to 5-hour quota walls. All 8 `docs/audit/phase1/t*.md` reports follow the template and stay within 25 findings.
- **Phase 2A-1 & 2A-2 -> 2B:** Run as two paced 2-verifier `/swarm` mini-waves (`Cluster A: Neon High` + `Cluster B: Carbon High`, then `Cluster C: Neon High` + `Cluster D: Neon High`), verifying every cited `file:line` in code and writing compressed cards to `docs/audit/phase2/cluster-{a,b,c,d}.md`.
- **Phase 2B -> Human Gate:** Single **Carbon `High`** lead architect reads the 4 compressed cluster files and produces `REMEDIATION_PLAN.md`, `SYNC_DRIVE_ARCHITECTURE_RFC.md`, and `UI_REBUILD_FEEDBACK.md`, and populates `DASHBOARD.md`.
- **Human Gate -> Phase 3:** User explicitly approves/edits/vetoes waves before ANY code change occurs.
- **Phase 3 Waves:** One fresh conversation per Wave (using `Orchestrator` where appropriate to save ~24% quota); every wave runs `test -d node_modules || npm ci`, passes `npm run typecheck && npm run lint && npm run test && npx vitest run --config tests/e2e/vitest.config.ts && npm run build` (+ scoped `test-fixtures/` if viewer/upload touched), commits & pushes cleanly, and updates `DASHBOARD.md`.
- **Final Closeout Wave:** Merge `audit-hardening` -> `main`, rebase `ui-rebuild` onto `main`, apply `UI_REBUILD_FEEDBACK.md` to `ui-rebuild`, remove `docs/audit/` and temporary pointers in `AGENTS.md` / `docs/SPEC.md`, and finalize `docs/CHANGELOG.md`.
