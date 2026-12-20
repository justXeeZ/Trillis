# Trillis Audit Playbook — Your Human Runbook (Google AI Pro + Remote Sessions)

> **Who this is for:** YOU (the project owner).
> You only ever need **two files** to run this entire audit from start to finish without getting lost:
> 1. **`docs/audit/PLAYBOOK.md`** (this file) — tells you *which chat to open*, *which model to pick*, *what prompt to paste*, and *what your duties are*.
> 2. **`docs/audit/DASHBOARD.md`** — one single status table showing everything done, open, approved, deferred, and committed.
>
> **Important for Remote Sessions:** Every **new** remote chat starts in a fresh cloud VM cloned from `main`. That is why every prompt below begins with `git fetch origin && git checkout audit-hardening && git pull` and ends by reminding you to **commit and push to `origin`**.
> **Important for Google AI Pro Quotas:** This runbook splits heavy steps into small paced mini-waves (`1B-1`/`1B-2`, `2A-1`/`2A-2`), reserves **Carbon `High`** for only the highest-leverage security & master-architecture steps, and avoids burning Claude's fast-draining Pro quota on parallel swarms (keep Claude strictly for surgical single-worker spillover if needed).

---

## Quick Roadmap (Check Off As You Go)

- [x] **Phase 0:** Charter, Playbook, Dashboard locked on branch `audit-hardening`
- [x] **Phase 1A:** Automated baseline reconnaissance (`docs/audit/phase1/00-baseline-metrics.md`)
- [x] **Phase 1B-1:** Core Discovery Mini-Swarm — `T1`, `T2`, `T3A`, `T3B` (4 workers)
- [x] **Phase 1B-2:** App/UX/Hygiene Discovery Mini-Swarm — `T4A`, `T4B`, `T5`, `T6` (4 workers)
- [x] **Phase 2A-1:** Adversarial Verification Mini-Swarm — Clusters `A` & `B` (2 verifiers)
- [x] **Phase 2A-2:** Adversarial Verification Mini-Swarm — Clusters `C` & `D` (2 verifiers)
- [ ] **Phase 2B:** Master Consolidation, Wave Plan & Sync/Drive RFC (Single Carbon `High`)
- [ ] **HUMAN APPROVAL GATE:** You review, edit, and approve/veto Waves & RFC
- [ ] **Phase 3 (Waves 1..N):** Execute approved Waves (one fresh chat per Wave)
- [ ] **Final Closeout Wave:** Merge to `main`, rebase `ui-rebuild`, fold in `UI_REBUILD_FEEDBACK.md`, delete `docs/audit/`

---

## Step 1A — Run Phase 1B-1: Core Architecture, Persistence & Security (4 Workers)

- **Quota Check:** Check `Settings > Models` before starting (aim for ≥50% on your 5-hour Gemini bar).
- **Chat Setup:** Open a **brand-new remote chat** on this project.
- **Model Selector:** **Gemini 4 Neon (`Medium`)** *(for the coordinator; the prompt pins individual workers to `Carbon Medium`, `Neon High`, `Carbon High`, and `Neon High`—no redundant `@verifier` here since Phase 2A verifies every finding)*.
- **Command:** Start your message with `/swarm`.

### Copy-Paste Prompt (Phase 1B-1)
```text
/swarm Run Phase 1B-1 (first 4 tracks) of the Trillis Full-Repository Audit.

First, run `git fetch origin && git checkout audit-hardening && git pull` so this fresh remote workspace is on the latest `audit-hardening` branch.

Read `docs/audit/CHARTER.md` and `docs/audit/phase1/00-baseline-metrics.md` first. Strictly obey every rule in `CHARTER.md` (read-only on `src/`, `tests/`, and config; max 25 findings per track; mandatory `file:line` proof; exact finding template; no legacy CSS polish).

Spawn ONLY these 4 read-only audit workers with disjoint primary file ownership per Section 4 of `docs/audit/CHARTER.md` (do NOT spawn a separate `@verifier` — Phase 2A handles deep verification):
- `@t1-domain` (model: Gemini 4 Carbon Medium) -> writes `docs/audit/phase1/t1-domain-sync.md`
- `@t2-persistence` (model: Gemini 4 Neon High) -> writes `docs/audit/phase1/t2-persistence-resilience.md`
- `@t3a-security` (model: Gemini 4 Carbon High) -> writes `docs/audit/phase1/t3a-security-hosting.md`
- `@t3b-viewers` (model: Gemini 4 Neon High) -> writes `docs/audit/phase1/t3b-viewers-parsers.md`

Every worker MUST read `AGENTS.md` and the authoritative `docs/*.md` files relevant to its track before judging code. Workers should cross-tag each other on the Swarm Board (`@t1-domain`, `@t2-persistence`, etc.) whenever they spot a cross-boundary seam bug.

Before finishing, the coordinator itself MUST verify:
1. All 4 report files exist, follow the `CHARTER.md` template, stay ≤25 findings, and cite real `file:line` locations.
2. Zero files outside `docs/audit/` were modified (`git status`).
3. `docs/audit/DASHBOARD.md` is updated to mark `Phase 1B-1` `DONE` with raw finding counts for `T1`, `T2`, `T3A`, `T3B`.

Once all verification gates pass, explicitly remind the user to **commit and push to `origin`** before closing this chat.
```

### Your Human Duties (Step 1A)
1. Watch the Swarm Board if you like (if any worker pauses on quota, see **Quota-Wall Survival** at the bottom—never kill a paused worker!).
2. Confirm `docs/audit/DASHBOARD.md` shows `T1`, `T2`, `T3A`, `T3B` complete and `git status` shows changes ONLY under `docs/audit/`.
3. Commit and push (`git add docs/audit/ && git commit -m "docs(audit): complete phase 1B-1 core discovery reports (T1-T3B)" && git push`).
4. **Close this chat.**

---

## Step 1B — Run Phase 1B-2: Workflows, UX, Hygiene & Tests (4 Workers)

- **Quota Check:** Check your 5-hour Gemini meter (wait for refresh if low; this half uses **zero Carbon**!).
- **Chat Setup:** Open a **brand-new remote chat** on this project.
- **Model Selector:** **Gemini 4 Neon (`Medium`)**.
- **Command:** Start your message with `/swarm`.

### Copy-Paste Prompt (Phase 1B-2)
```text
/swarm Run Phase 1B-2 (remaining 4 tracks) of the Trillis Full-Repository Audit.

First, run `git fetch origin && git checkout audit-hardening && git pull` so this fresh remote workspace is on the latest `audit-hardening` branch.

Read `docs/audit/CHARTER.md` and `docs/audit/phase1/00-baseline-metrics.md` first. Strictly obey every rule in `CHARTER.md` (read-only on `src/`, `tests/`, and config; max 25 findings per track; mandatory `file:line` proof; exact finding template; no legacy CSS polish).

Spawn ONLY these 4 read-only audit workers with disjoint primary file ownership per Section 4 of `docs/audit/CHARTER.md` (do NOT spawn a separate `@verifier` — Phase 2A handles deep verification):
- `@t4a-study` (model: Gemini 4 Neon Medium) -> writes `docs/audit/phase1/t4a-study-canvas.md`
- `@t4b-authoring` (model: Gemini 4 Neon Medium) -> writes `docs/audit/phase1/t4b-editor-assessments.md`
- `@t5-ux` (model: Gemini 4 Neon Medium) -> writes `docs/audit/phase1/t5-ux-a11y-rebuild.md` (also read `origin/ui-rebuild`'s `docs/UI-UX rebuild/UI-Component-Checklist.md` via `git show origin/ui-rebuild:"docs/UI-UX rebuild/UI-Component-Checklist.md"`)
- `@t6-hygiene` (model: Gemini 4 Hydrogen High) -> writes `docs/audit/phase1/t6-hygiene-tests.md` (use targeted test forensics on `tests/e2e/*` + failing/high-risk unit tests; do NOT brute-force read all 35.9k lines of tests)

Every worker MUST read `AGENTS.md` and the authoritative `docs/*.md` files relevant to its track before judging code. Workers should cross-tag each other on the Swarm Board whenever they spot a cross-boundary seam bug.

Before finishing, the coordinator itself MUST verify:
1. All 4 report files exist, follow the `CHARTER.md` template, stay ≤25 findings, and cite real `file:line` locations.
2. Zero files outside `docs/audit/` were modified (`git status`).
3. `docs/audit/DASHBOARD.md` is updated to mark `Phase 1B-2` `DONE` with raw finding counts for `T4A`, `T4B`, `T5`, `T6`.

Once all verification gates pass, explicitly remind the user to **commit and push to `origin`** before closing this chat.
```

### Your Human Duties (Step 1B)
1. Confirm `docs/audit/DASHBOARD.md` shows all 8 tracks (`T1`–`T6`) complete and `git status` shows changes ONLY under `docs/audit/`.
2. Commit and push (`git add docs/audit/ && git commit -m "docs(audit): complete phase 1B-2 app, UX, and hygiene discovery reports (T4A-T6)" && git push`).
3. **Close this chat.**

---

## Step 2A — Run Phase 2A-1: Adversarial Verification (Clusters A & B — 2 Verifiers)

> **Why split 2A into 2+2:** Running 2 verifiers per mini-swarm keeps quota burn predictable on Google AI Pro while still verifying every cited `file:line` in real code, rejecting false positives/low-ROI churn, and compressing findings into tight cards.

- **Chat Setup:** Open a **brand-new remote chat** on this project.
- **Model Selector:** **Gemini 4 Neon (`Medium`)** *(coordinator; Cluster B Security+Viewers runs on `Carbon High`, Cluster A runs on `Neon High`)*.
- **Command:** Start your message with `/swarm`.

### Copy-Paste Prompt (Phase 2A-1)
```text
/swarm Run Phase 2A-1 (Adversarial Verification & Compression — Clusters A & B) of the Trillis Audit.

First, run `git fetch origin && git checkout audit-hardening && git pull` so this fresh remote workspace is on the latest `audit-hardening` branch.

Read `docs/audit/CHARTER.md` and `docs/audit/DASHBOARD.md`. Do NOT modify any runtime `src/` or test files.

Spawn 2 independent verification workers:
- `@verify-cluster-a` (model: Gemini 4 Neon High) -> audits `docs/audit/phase1/t1-domain-sync.md` + `docs/audit/phase1/t2-persistence-resilience.md` -> writes `docs/audit/phase2/cluster-a-domain-storage.md`
- `@verify-cluster-b` (model: Gemini 4 Carbon High) -> audits `docs/audit/phase1/t3a-security-hosting.md` + `docs/audit/phase1/t3b-viewers-parsers.md` -> writes `docs/audit/phase2/cluster-b-security-viewers.md`

Each verifier MUST:
1. Open the actual cited `file:line` in code for EVERY finding in its pair of Phase 1B reports.
2. Mark each original ID as `CONFIRMED`, `MERGED-INTO-<ID>`, `DOWNGRADED`, or `REJECTED` (false positive / speculative / low-ROI churn violating "old resolved bugs > new uncaught ones"). Include a concise "Rejected / Merged Log" table at the bottom so nothing disappears silently.
3. Check cross-track seams between its two tracks and add any genuine missed seam bug (`SEAM-A1`, `SEAM-B1`, etc.).
4. Compress every `CONFIRMED` catch into a crisp 10–15 line card containing: Canonical ID, Severity (`S0`–`S3`), Disposition (`FIX-NOW` | `RFC-SYNC` | `ROUTE-UI-REBUILD` | `LEAVE-ALONE`), Effort/Radius, verified `file:line`, 2-sentence root cause, and 2-sentence recommended direction.

When both verifiers finish, update `docs/audit/DASHBOARD.md` (`Phase 2A-1` = `DONE`, confirmed vs. rejected counts for `T1`–`T3B`) and confirm zero files outside `docs/audit/` changed.
Once all verification gates pass, explicitly remind the user to **commit and push to `origin`** before closing this chat.
```

### Your Human Duties (Step 2A)
1. Skim the "Rejected / Merged Log" tables at the bottom of `cluster-a-domain-storage.md` and `cluster-b-security-viewers.md`—note any rejection you disagree with for Step 3.
2. Commit and push (`git add docs/audit/ && git commit -m "docs(audit): complete phase 2A-1 verified clusters A and B" && git push`).
3. **Close this chat.**

---

## Step 2B — Run Phase 2A-2: Adversarial Verification (Clusters C & D — 2 Verifiers)

- **Chat Setup:** Open a **brand-new remote chat** on this project.
- **Model Selector:** **Gemini 4 Neon (`Medium`)** *(coordinator; both verifiers on `Neon High`)*.
- **Command:** Start your message with `/swarm`.

### Copy-Paste Prompt (Phase 2A-2)
```text
/swarm Run Phase 2A-2 (Adversarial Verification & Compression — Clusters C & D) of the Trillis Audit.

First, run `git fetch origin && git checkout audit-hardening && git pull` so this fresh remote workspace is on the latest `audit-hardening` branch.

Read `docs/audit/CHARTER.md` and `docs/audit/DASHBOARD.md`. Do NOT modify any runtime `src/` or test files.

Spawn 2 independent verification workers:
- `@verify-cluster-c` (model: Gemini 4 Neon High) -> audits `docs/audit/phase1/t4a-study-canvas.md` + `docs/audit/phase1/t4b-editor-assessments.md` -> writes `docs/audit/phase2/cluster-c-workflows-perf.md`
- `@verify-cluster-d` (model: Gemini 4 Neon High) -> audits `docs/audit/phase1/t5-ux-a11y-rebuild.md` + `docs/audit/phase1/t6-hygiene-tests.md` -> writes `docs/audit/phase2/cluster-d-ux-hygiene.md`

Each verifier MUST:
1. Open the actual cited `file:line` in code for EVERY finding in its pair of Phase 1B reports.
2. Mark each original ID as `CONFIRMED`, `MERGED-INTO-<ID>`, `DOWNGRADED`, or `REJECTED` (false positive / speculative / low-ROI churn violating "old resolved bugs > new uncaught ones"). Include a concise "Rejected / Merged Log" table at the bottom so nothing disappears silently.
3. Check cross-track seams between its two tracks and add any genuine missed seam bug (`SEAM-C1`, `SEAM-D1`, etc.).
4. Compress every `CONFIRMED` catch into a crisp 10–15 line card containing: Canonical ID, Severity (`S0`–`S3`), Disposition (`FIX-NOW` | `RFC-SYNC` | `ROUTE-UI-REBUILD` | `LEAVE-ALONE`), Effort/Radius, verified `file:line`, 2-sentence root cause, and 2-sentence recommended direction.
5. Targeted extra checks:
   - `@verify-cluster-c`: explicitly evaluate macro technique ROI on `useTouchPinchZoom` (especially in spreadsheets) and `useCourseEditorDraft`'s state pattern (adding `SEAM-C*` if a better approach clearly beats regression risk, or recording a `LEAVE-ALONE` verdict).
   - `@verify-cluster-d`: do a quick sanity sweep of `src/components/ui/*` and `src/hooks/*` to verify `T6` (`Hydrogen High`) did not miss any notable sloppy or duplicated cross-app code patterns.

When both verifiers finish, update `docs/audit/DASHBOARD.md` (`Phase 2A-2` = `DONE`, confirmed vs. rejected counts for `T4A`–`T6`) and confirm zero files outside `docs/audit/` changed.
Once all verification gates pass, explicitly remind the user to **commit and push to `origin`** before closing this chat.
```

### Your Human Duties (Step 2B)
1. Skim the "Rejected / Merged Log" tables at the bottom of `cluster-c-workflows-perf.md` and `cluster-d-ux-hygiene.md`—note any rejection you disagree with for Step 3.
2. Commit and push (`git add docs/audit/ && git commit -m "docs(audit): complete phase 2A-2 verified clusters C and D" && git push`).
3. **Close this chat.**

---

## Step 3 — Run Phase 2B: Consolidated Architecture, Wave Plan & Sync/Drive RFC

> **Why a single Carbon `High` agent here:** The 4 compressed Phase 2A files are now compact (~15–25k tokens total) and pre-verified. One **Carbon `High`** lead architect gives maximum coherence with modest token spend.

- **Chat Setup:** Open a **brand-new remote chat** on this project.
- **Model Selector:** **Full Gemini 4 Carbon (`High`)** *(standalone—not Orchestrator, not `/swarm`)*.

### Copy-Paste Prompt (Phase 2B)
```text
Run Phase 2B (Consolidated Architecture, Remediation Wave Planning & Sync/Drive RFC) of the Trillis Audit.

First, run `git fetch origin && git checkout audit-hardening && git pull` so this fresh remote workspace is on the latest `audit-hardening` branch.

Read:
1. `docs/audit/CHARTER.md`
2. `docs/audit/DASHBOARD.md`
3. `docs/audit/phase1/00-baseline-metrics.md`
4. All 4 verified cluster files under `docs/audit/phase2/`
5. `origin/ui-rebuild`'s `docs/UI-UX rebuild/UI-Component-Checklist.md` (via `git show origin/ui-rebuild:"docs/UI-UX rebuild/UI-Component-Checklist.md"`)

Spot-check code directly ONLY when resolving cross-cluster seams or contested items. Do NOT edit any runtime `src/` or test files.

Produce these 3 deliverables and update `docs/audit/DASHBOARD.md`:
1. `docs/audit/SYNC_DRIVE_ARCHITECTURE_RFC.md`:
   - Zero-cost hosting & sync stack recommendation (Cloudflare Pages Prod + Pages Function OAuth refresh + GitHub Pages Dev + User's Google Drive `drive.appdata` & `drive.file`, behind transport-agnostic `SyncProvider` & `RemoteFileProvider` interfaces).
   - **PWA compatibility (implementation post-Phase 3):** Keep the CSP (`worker-src 'self'`), OAuth flow (redirect-safe in standalone/PWA mode; never cache auth endpoints in a Service Worker), and storage notes (`navigator.storage.persist()` alongside Drive backups) ready for future PWA support.
   - Complete clean-break **v3 canonical schema** (opaque stable IDs for courses/chapters/lessons/supplements/resources/questions; separated Course Definition + User Personal Overlay + Fork-a-Copy + Progress; tombstones + HLC/ETag conflict resolution; Arabic/Unicode safety + per-course `dir`/`locale`; enforcing locked **`"Term"` nomenclature** over seasonal/semester naming).
   - Export/import rules for Drive-backed vs. local-backed files.
2. `docs/audit/UI_REBUILD_FEEDBACK.md`:
   - **`shadcn/ui` adoption:** The `ui-rebuild` redesign uses `shadcn/ui`, which takes over standard dialogs/drawers/sheets, focus traps, pointer/keyboard capture, popovers/menus/comboboxes, and form-field `aria-describedby` wiring. Write `UI_REBUILD_FEEDBACK.md` with `shadcn/ui`-aligned integration notes and Trillis-specific edge cases (e.g., restoring focus to `<svg>` roadmap nodes via `onCloseAutoFocus`, blocking global `Ctrl+K` during active exams, RTL `DirectionProvider`).
   - Structural UX fixes, bad UX to delete/change, missing UX to add, and keyboard/a11y contracts.
   - Explicit additions/updates for `origin/ui-rebuild`'s `UI-Component-Checklist.md`: (a) Sync/Login/Drive/Overlay-vs-Fork surfaces, (b) Arabic/RTL logical-property rules, drawer slide direction fix, Arabic font pairing, and language switcher, (c) non-forcing onboarding ("New to Trillis?"), contextual empty states, and outlines for About Us & FAQ (Goal 12), (d) reconciling the theme-adaptive Navbar with `AGENTS.md` and updating Checklist §3.3 to **`"Term"` nomenclature**.
3. `docs/audit/REMEDIATION_PLAN.md`:
   - Ordered, dependency-safe **Phase 3 Fix Waves** (aim for 4–6 cohesive Waves + Final Closeout Wave), explicitly respecting `CHARTER.md`'s Goal 5/6/11/12 boundaries, the **`shadcn/ui` routing rule** (route replaced legacy custom-primitive fixes like `useDialogFocus`, `QuickStatusPill`, `ModalSideDrawer`, `SearchModal`, and `FormField` to `ROUTE-UI-REBUILD` instead of spending Phase 3 waves fixing code `ui-rebuild` will delete; keep non-`shadcn` engine, security, viewer, canvas, router-blocker, and exam-shortcut fixes in Phase 3), the **Playwright + `axe-core` timing note** (don't over-invest Phase 3 in rewriting legacy `jsdom` `tests/e2e/` — keep test fixes focused on unit/integration stability until Playwright + `@axe-core/playwright` land with `ui-rebuild`), and the Stability-vs-ROI gate.
   - For EVERY Wave, specify: exact Finding IDs included, exact files touched, recommended Google AI Pro quota-smart execution mode (`Orchestrator (Carbon High + Hydrogen High)` / `Orchestrator (Neon Medium + Hydrogen High)` / `Hydrogen High` / `/boost` / small `/swarm`), exact verification commands, and clear Done criteria.
   - Include a dedicated section listing every `LEAVE-ALONE` / `DEFERRED` catch and why.
   - Include a short **"Macro Techniques & Approaches ROI Verdict"** table explicitly ruling `Keep (LEAVE-ALONE)` vs. `Replace` (with risk-vs-value justification) on major architectural approaches: `useTouchPinchZoom` (especially spreadsheets), `useCourseEditorDraft` state structure, `CourseProvider`/`ProgressProvider` Context re-render scaling under live Google Sync, and any other cross-cluster technique debates.
4. Populate the master Findings & Waves tables in `docs/audit/DASHBOARD.md` and mark Phase 2B = `DONE` (awaiting Human Approval Gate).
5. Once all deliverables are verified and the user signs off on the Human Approval Gate, explicitly remind the user to **commit and push to `origin`** before closing this chat.
```

### Your Human Duties (Step 3 — THE MOST IMPORTANT GATE!)
1. Read `docs/audit/REMEDIATION_PLAN.md`, `docs/audit/SYNC_DRIVE_ARCHITECTURE_RFC.md`, and `docs/audit/UI_REBUILD_FEEDBACK.md`.
2. **Exercise your veto power ruthlessly:**
   - Move any risky or low-value `S2`/`S3` catch to `LEAVE-ALONE` or `DEFERRED` (keep Phase 3 to 4–6 high-impact Waves!).
   - Confirm the v3 schema decisions (Term options, premade overlay UX, Drive folder layout).
   - Confirm the Wave list & order.
3. Ask the Phase 2B agent to apply any edits you want, mark the **Human Approval Gate** as `APPROVED` in `docs/audit/DASHBOARD.md`, and commit & push (`git add docs/audit/ && git commit -m "docs(audit): finalize phase 2B remediation plan, sync RFC, and ui-rebuild feedback" && git push`).
4. **Close this chat.**

---

## Step 4 — Run Phase 3: Approved Fix Rounds (One Fresh Chat Per Wave)

Repeat this exact pattern for **Wave 1, Wave 2, …, Wave N** (from your approved `REMEDIATION_PLAN.md`):

- **Chat Setup:** Open a **brand-new remote chat** on this project for **each Wave**.
- **Model & Mode Selection (Pro Quota-Smart):** Use the exact mode listed in `REMEDIATION_PLAN.md` for that Wave:
  - **Security / Core v3 Schema / Tricky Storage Races:** **Orchestrator (`Carbon High` planner + `Hydrogen High` executor)** *(~24% less quota than standalone Carbon with near-Carbon accuracy!)* — or `/boost` on `Carbon High` / `Neon High` only for a single genuinely gnarly concurrency/race bug.
  - **Most Multi-File Waves (hosting, i18n scaffold, perf, test fixes):** **Orchestrator (`Neon Medium` planner + `Hydrogen High` executor)**.
  - **Mechanical Cleanup / Docs / Straightforward Unit Tests:** **Gemini 4 Hydrogen (`High`)**.
  - **Small `/swarm` (2–3 workers max):** Only if a Wave touches clearly independent modules and you have plenty of 5-hour quota headroom.

### Copy-Paste Prompt Template (Phase 3 — Replace `<N>`)
```text
Execute **Wave <N>** of the approved Trillis Audit Remediation Plan on branch `audit-hardening`.

First, run:
`git fetch origin && git checkout audit-hardening && git pull && (test -d node_modules || npm ci)`
so this fresh remote workspace is synced to `audit-hardening` with dependencies installed.

Read ONLY:
1. `AGENTS.md` and the authoritative docs required by the files in Wave <N>
2. `docs/audit/DASHBOARD.md` (to see completed waves and any prior notes)
3. The **Wave <N>** section of `docs/audit/REMEDIATION_PLAN.md`
4. The specific verified finding cards referenced by Wave <N> in `docs/audit/phase2/` (and `docs/audit/SYNC_DRIVE_ARCHITECTURE_RFC.md` if Wave <N> touches schema/storage/sync/hosting)

Rules:
- Implement ONLY the approved items in Wave <N>. Do NOT expand scope into later waves or unapproved refactors.
- Follow `AGENTS.md`, `docs/CODE_QUALITY.md`, and `docs/CHANGE_PROTOCOL.md` strictly.
- Add or update unit/E2E tests covering every fixed bug and edge case.
- Run ALL verification gates before finishing:
  `npm run typecheck && npm run lint && npm run test && npx vitest run --config tests/e2e/vitest.config.ts && npm run build`
  (If viewer/upload code changed, also run scoped checks on ONLY the affected `test-fixtures/` subfolder(s) per `AGENTS.md`.)
- Update `docs/audit/DASHBOARD.md` (mark Wave <N> and its Finding IDs `FIXED`, record any design notes) and add an entry to `docs/CHANGELOG.md` if appropriate.
- Stop any dev servers you started, and give me a clear checklist of changed behaviors to verify.
- Once ALL verification gates pass, explicitly remind the user to **commit and push to `origin`** before closing this chat and starting the next Wave.
```

### Your Human Duties (Per Wave)
1. Review the summary & run through the verification checklist the agent provides.
2. Confirm all checks passed (`typecheck`, `lint`, `test`, E2E, `build`) and `DASHBOARD.md` was updated.
3. Commit and push the Wave cleanly on `audit-hardening` (e.g., `git commit -m "fix(security): complete audit wave 1 ..." && git push`).
4. **Close the chat** before starting Wave `<N+1>`.

---

## Step 5 — Final Closeout Wave (Cleanup, Merge & `ui-rebuild` Rebase)

- **Chat Setup:** Open a **brand-new remote chat** on this project.
- **Model Selector:** **Orchestrator (`Neon Medium` + `Hydrogen High`)** or **Gemini 4 Neon (`Medium`)**.

### Copy-Paste Prompt (Final Closeout Wave)
```text
Run the **Final Closeout Wave** for the Trillis Audit on branch `audit-hardening`.

First, run:
`git fetch origin && git checkout audit-hardening && git pull && (test -d node_modules || npm ci)`

1. Inspect `docs/audit/DASHBOARD.md` and confirm every verified finding has a terminal status (`FIXED`, `ROUTED-TO-UI-REBUILD`, `DEFERRED`, or `WONT-FIX`) and every approved Wave is complete.
2. Confirm all authoritative docs (`docs/DATA_MODEL.md`, `docs/COMPONENTS.md`, `docs/CODE_QUALITY.md`, `docs/DESIGN.md`, `docs/CONTRIBUTING_COURSES.md`, `README.md`, `docs/CHANGELOG.md`) accurately reflect the post-audit codebase.
3. Save a clean copy of `docs/audit/UI_REBUILD_FEEDBACK.md` outside `docs/audit/` (or prepare exact patch instructions for `ui-rebuild`) BEFORE cleanup so zero `ui-rebuild` feedback is lost.
4. Remove the temporary `docs/audit/` directory and remove the temporary audit pointers from `AGENTS.md` and `docs/SPEC.md`.
5. Run the full verification suite:
   `npm run typecheck && npm run lint && npm run test && npx vitest run --config tests/e2e/vitest.config.ts && npm run build`
6. Summarize the exact git commands for me to merge `audit-hardening` into `main`, rebase `ui-rebuild` onto `main`, and fold the `ui-rebuild` feedback into `docs/UI-UX rebuild/UI-Component-Checklist.md`.
7. Once ALL verification gates pass, explicitly remind the user to **commit and push to `origin`** before merging/rebasing or closing the chat.
```

### Your Human Duties (Closeout)
1. Verify `docs/audit/` is gone and all checks pass cleanly.
2. Commit and push `audit-hardening` to `origin`, then merge `audit-hardening` into `main` (and delete `audit-hardening` once merged).
3. Rebase `ui-rebuild` onto `main`, push, and apply the `ui-rebuild` checklist updates before building your rebuilt screens!

---

## Troubleshooting, Quota-Wall Survival & Drift Recovery

- **Before starting any step:** Glance at your quota meters in `Settings > Models`. Because every step commits & pushes small checkpoints (`1B-1`, `1B-2`, `2A-1`, `2A-2`, `2B`, Wave 1..N), hitting a 5-hour cap *between* steps loses **zero progress** and avoids cold-cache resume overhead.
- **If a `/swarm` worker hits a 5-hour quota wall mid-run:**
  - Do **NOT** kill and restart it (it keeps its full conversation while paused).
  - First check `git status` and commit+push any *already-finished* track reports.
  - When your 5-hour bar refreshes, tell the coordinator to resume the paused worker—or hot-switch that **single** paused worker to **`Neon High`** / **`Hydrogen High`** (or **`Claude Sonnet 5.5`** strictly for a single worker spillover, keeping in mind Claude's Pro quota drains very fast).
- **If you hit the Weekly Gemini wall (multi-day wait):**
  - Do **NOT** leave a giant half-finished chat sitting cold for 5 days. Commit & push whatever finished cleanly, update `DASHBOARD.md` with which tracks/items are still pending, and **close the chat**.
  - After reset (or immediately for a single small step on Claude), open a **fresh chat** that runs `git fetch origin && git checkout audit-hardening && git pull` and picks up cleanly from the unfinished items in `DASHBOARD.md`.
- **Note on Remote Sessions & BYOK:** Personal `GEMINI_API_KEY` (BYOK) only works in *local* desktop/CLI chats—Remote Sessions always use your Antigravity plan quota.
- **If a Wave discovers a surprise architectural blocker:** Stop that Wave, record the blocker in `docs/audit/DASHBOARD.md`, commit/push any clean progress or stash/discard partial edits, and do a short `Carbon High` architecture check before continuing.
- **If you ever feel lost after a break:** Open ONLY `docs/audit/DASHBOARD.md` (to see where you are) and find the next unchecked box in `docs/audit/PLAYBOOK.md` (this file).
