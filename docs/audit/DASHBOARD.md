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
| **Phase 2B: Consolidation & RFC** | Single Full **Carbon `High`** Architect | `REMEDIATION_PLAN.md`, `SYNC_DRIVE_ARCHITECTURE_RFC.md`, `UI_REBUILD_FEEDBACK.md` | `PENDING` | Step 3 in `PLAYBOOK.md` |
| **Human Approval Gate** | Project Owner (YOU) | Sign-off / vetoes on Waves & RFC | `PENDING` | Blocks Phase 3 until `APPROVED` |
| **Phase 3: Fix Rounds (Waves 1..N)** | Fresh remote chat per Wave (`Orchestrator` / `Hydrogen High`) | Code + tests + `CHANGELOG.md` | `PENDING` | Waves defined in Phase 2B |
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

## 4. Phase 3 Approved Waves Ledger *(Populated in Phase 2B)*

| Wave | Scope Summary | Execution Mode | Linked Finding IDs | Status | Commit SHA | Notes |
|---|---|---|---|---|---|---|
| *(Populated in Phase 2B)* | — | — | — | `PENDING` | — | — |

---

## 5. Master Verified Findings Ledger *(Populated in Phase 2B)*

| ID | Severity | Disposition | Wave | Title | Status | Commit |
|---|---|---|---|---|---|---|
| *(Populated in Phase 2B)* | — | — | — | — | — | — |

---

## 6. Cross-Wave Decisions & Handoff Log

- **Phase 0 / 1A:** Created `audit-hardening` branch off `main` (`0cee11b`), locked Charter/Playbook/Dashboard, added temporary pointers to `AGENTS.md` and `docs/SPEC.md`, and recorded Phase 1A automated reconnaissance in `phase1/00-baseline-metrics.md`.
- **Phase 1B-1:** Completed 4 read-only core discovery tracks (`T1`: 18, `T2`: 19, `T3A`: 17, `T3B`: 19 — 73 raw findings total, including 8 `S0` findings across all 4 tracks) with cross-track seam coordination on the Swarm Board; verified report format, ≤25 cap, `file:line` citations, and zero edits outside `docs/audit/`. Ready for Phase 1B-2 (`T4A`–`T6`).
- **Phase 1B-2:** Completed remaining 4 read-only discovery tracks (`T4A`: 18, `T4B`: 18, `T5`: 19, `T6`: 14 — 69 raw findings total, including 3 `S0` findings in `T4B`; 142 raw findings combined across all 8 Phase 1B tracks); verified `CHARTER.md` template, ≤25 cap, `file:line` citations, and zero edits outside `docs/audit/`. Ready for Phase 2A-1 (`Clusters A & B`).
- **Owner Decision (Post-1B-2):** Resolved the `Fall / Spring / Summer / Winter` vs. `Term / Semester` collision (`T1-11`, `T5-18`): **`"Term"` nomenclature wins** across both the v3 schema and `ui-rebuild` Checklist §3.3.
- **Phase 2A-1 (Clusters A & B):** Independently verified all 73 raw findings across `T1`–`T3B` against live `file:line` code: `72` verified (`63` confirmed, `9` downgraded), `1` merged (`T2-10` → `T1-05`), `0` rejected, and `5` new cross-track seam bugs uncovered (`SEAM-A1` S0, `SEAM-A2` S2, `SEAM-B1` S2, `SEAM-B2` S1, `SEAM-B3` S2) — compressed into `77` cards across `phase2/cluster-a-domain-storage.md` (`38` cards) and `phase2/cluster-b-security-viewers.md` (`39` cards) with zero edits outside `docs/audit/`. Ready for Phase 2A-2 (`Clusters C & D`).
- **Phase 2A-2 (Clusters C & D):** Independently verified all 69 raw findings across `T4A`–`T6` against live `file:line` code: `68` verified (`61` confirmed, `7` downgraded), `1` merged (`T6-08` → `T5-13`), `0` rejected, and `4` new cross-track/sweep seam bugs uncovered (`SEAM-C1` S1, `SEAM-D1` S2, `SEAM-D2` S2, `SEAM-D3` S2) — compressed into `72` cards across `phase2/cluster-c-workflows-perf.md` (`37` cards; explicit `LEAVE-ALONE` macro verdicts on `useTouchPinchZoom` and `useCourseEditorDraft`) and `phase2/cluster-d-ux-hygiene.md` (`35` cards; `src/components/ui/*` + `src/hooks/*` sanity sweep completed) with zero edits outside `docs/audit/`. **All 4 Phase 2A clusters complete (`142` raw → `140` verified, `2` merged, `0` rejected, `+9` new seams = `149` compressed cards: `9` S0, `58` S1, `66` S2, `16` S3).** Ready for Phase 2B (`REMEDIATION_PLAN.md`, `SYNC_DRIVE_ARCHITECTURE_RFC.md`, `UI_REBUILD_FEEDBACK.md`).
