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
| **Phase 1B: 8-Track Audit** | `/swarm` (Carbon `High` T1–T3B + `@verifier`; Neon `High` T4A–T6) | `phase1/t1-*.md` … `phase1/t6-*.md` (8 reports) | `PENDING` | Ready to launch (Step 1 in `PLAYBOOK.md`) |
| **Phase 2A: Verification & Compression** | `/swarm` (4× Carbon `High` verifiers) | `phase2/cluster-{a,b,c,d}.md` | `PENDING` | Step 2 in `PLAYBOOK.md` |
| **Phase 2B: Consolidation & RFC** | Single Carbon `High` Architect | `REMEDIATION_PLAN.md`, `SYNC_DRIVE_ARCHITECTURE_RFC.md`, `UI_REBUILD_FEEDBACK.md` | `PENDING` | Step 3 in `PLAYBOOK.md` |
| **Human Approval Gate** | Project Owner (YOU) | Sign-off / vetoes on Waves & RFC | `PENDING` | Blocks Phase 3 until `APPROVED` |
| **Phase 3: Fix Rounds (Waves 1..N)** | Fresh chat per Wave | Code + tests + `CHANGELOG.md` | `PENDING` | Waves defined in Phase 2B |
| **Final Closeout Wave** | Single Neon/Orchestrator | Merge `main`, rebase `ui-rebuild`, fold `UI_REBUILD_FEEDBACK.md`, delete `docs/audit/` | `PENDING` | Step 5 in `PLAYBOOK.md` |

---

## 2. Phase 1B Track Status (100% `src/` Coverage, Every Track <12k LOC)

| Track | Worker | Model | Report File | Raw Count | Verified (2A) | Rejected/Merged (2A) | Status |
|---|---|---|---|---:|---:|---:|---|
| **T1** Domain, Exchange & Sync Readiness | `@t1-domain` | Carbon `High` | `phase1/t1-domain-sync.md` | — | — | — | `PENDING` |
| **T2** State, Persistence, App & Resilience | `@t2-persistence` | Carbon `High` | `phase1/t2-persistence-resilience.md` | — | — | — | `PENDING` |
| **T3A** Core Security, Embeds, Math & Hosting/CI | `@t3a-security` | Carbon `High` | `phase1/t3a-security-hosting.md` | — | — | — | `PENDING` |
| **T3B** Binary/Media Native Viewer Engines & Parsers | `@t3b-viewers` | Carbon `High` | `phase1/t3b-viewers-parsers.md` | — | — | — | `PENDING` |
| **T4A** Study Surface, Canvas, Drawer, Search & Perf | `@t4a-study` | Neon `High` | `phase1/t4a-study-canvas.md` | — | — | — | `PENDING` |
| **T4B** Course Editor & Interactive Assessments | `@t4b-authoring` | Neon `High` | `phase1/t4b-editor-assessments.md` | — | — | — | `PENDING` |
| **T5** End-User UX, IA, A11y, Onboarding & `ui-rebuild` | `@t5-ux` | Neon `High` | `phase1/t5-ux-a11y-rebuild.md` | — | — | — | `PENDING` |
| **T6** Code Hygiene, Doc Drift & Targeted Test Forensics | `@t6-hygiene` | Neon `High` | `phase1/t6-hygiene-tests.md` | — | — | — | `PENDING` |

---

## 3. Locked Goal Boundaries (Quick Reference)

- **Premade courses:** Support **BOTH** personal overlay (notes/personal files while receiving upstream syllabus updates) AND explicit "Fork a Copy" into user courses.
- **Zero-cost hosting & storage:** Production on **Cloudflare Pages** (`/` + `_headers` CSP + `_redirects` + free Pages Function OAuth refresh) + Active Dev on **GitHub Pages** (`/Trillis/`); user progress/courses/overlays in Google Drive `drive.appdata` and user files in `drive.file`, behind transport-agnostic `SyncProvider` & `RemoteFileProvider` interfaces.
- **Clean-break v3 schema:** Allowed (not in production yet; no v1/v2 migration baggage).
- **Phase 3 scope vs. `ui-rebuild`:**
  - **Goal 5 (Google Sync & Drive):** Headless v3 schema + transport-agnostic sync/Drive engine + Cloudflare OAuth adapter + tests in Phase 3 -> visible Sync/Account/Drive UI in `ui-rebuild`.
  - **Goal 6 (Cloudflare Pages + GitHub Pages):** Full implementation in Phase 3.
  - **Goal 11 (Arabic / RTL):** Unicode-safe v3 schema + `src/i18n/` scaffold + RTL rules for `ui-rebuild` in Phase 3 -> translation keys & Arabic QA during/after `ui-rebuild`.
  - **Goal 12 ("New to Trillis?", About Us, FAQ):** Cold-start UX audit + outlines in `UI_REBUILD_FEEDBACK.md` -> built in `ui-rebuild`.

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
