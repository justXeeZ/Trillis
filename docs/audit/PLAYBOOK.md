# Trillis Audit Playbook — Your Human Runbook

> **Who this is for:** YOU (the project owner).
> You only ever need **two files** to run this entire audit from start to finish without getting lost:
> 1. **`docs/audit/PLAYBOOK.md`** (this file) — tells you *which chat to open*, *which model to pick*, *what prompt to paste*, and *what your duties are*.
> 2. **`docs/audit/DASHBOARD.md`** — one single status table showing everything done, open, approved, deferred, and committed.

---

## Quick Roadmap (Check Off As You Go)

- [x] **Phase 0:** Charter, Playbook, Dashboard locked on branch `audit-hardening`
- [x] **Phase 1A:** Automated baseline reconnaissance (`docs/audit/phase1/00-baseline-metrics.md`)
- [ ] **Phase 1B:** 8-Track Parallel Read-Only Discovery Audit (`/swarm` — every track <12k LOC)
- [ ] **Phase 2A:** 4-Cluster Adversarial Verification & Compression (`/swarm` — Carbon `High`)
- [ ] **Phase 2B:** Master Consolidation, Wave Plan & Sync/Drive RFC (Single Carbon `High`)
- [ ] **HUMAN APPROVAL GATE:** You review, edit, and approve/veto Waves & RFC
- [ ] **Phase 3 (Waves 1..N):** Execute approved Waves (one fresh chat per Wave)
- [ ] **Final Closeout Wave:** Merge to `main`, rebase `ui-rebuild`, fold in `UI_REBUILD_FEEDBACK.md`, delete `docs/audit/`

---

## Step 1 — Run Phase 1B: Parallel 8-Track Discovery Audit

- **Chat Setup:** Open a **brand-new chat** on branch `audit-hardening`.
- **Model Selector:** **Gemini 4 Carbon (`High`)** *(for the coordinator, Tracks 1–3B, and `@verifier`; the prompt pins Tracks 4A–6 to **Gemini 4 Neon (`High`)**)*.
- **Command:** Start your message with `/swarm`.

### Copy-Paste Prompt (Phase 1B)
```text
/swarm Run Phase 1B of the Trillis Full-Repository Audit on branch `audit-hardening`.

Read `docs/audit/CHARTER.md` and `docs/audit/phase1/00-baseline-metrics.md` first. Strictly obey every rule in `CHARTER.md` (read-only on `src/`, `tests/`, and config; max 25 findings per track; mandatory `file:line` proof; exact finding template; no legacy CSS polish).

Spawn 8 read-only audit workers with disjoint primary file ownership per Section 4 of `docs/audit/CHARTER.md` (every track is sized <12k LOC to keep context windows clean):
- `@t1-domain` (model: Gemini 4 Carbon High) -> writes `docs/audit/phase1/t1-domain-sync.md`
- `@t2-persistence` (model: Gemini 4 Carbon High) -> writes `docs/audit/phase1/t2-persistence-resilience.md`
- `@t3a-security` (model: Gemini 4 Carbon High) -> writes `docs/audit/phase1/t3a-security-hosting.md`
- `@t3b-viewers` (model: Gemini 4 Carbon High) -> writes `docs/audit/phase1/t3b-viewers-parsers.md`
- `@t4a-study` (model: Gemini 4 Neon High) -> writes `docs/audit/phase1/t4a-study-canvas.md`
- `@t4b-authoring` (model: Gemini 4 Neon High) -> writes `docs/audit/phase1/t4b-editor-assessments.md`
- `@t5-ux` (model: Gemini 4 Neon High) -> writes `docs/audit/phase1/t5-ux-a11y-rebuild.md` (also read `origin/ui-rebuild`'s `docs/UI-UX rebuild/UI-Component-Checklist.md` via `git show origin/ui-rebuild:"docs/UI-UX rebuild/UI-Component-Checklist.md"`)
- `@t6-hygiene` (model: Gemini 4 Neon High) -> writes `docs/audit/phase1/t6-hygiene-tests.md` (use targeted test forensics on `tests/e2e/*` + failing/high-risk unit tests; do NOT brute-force read all 35.9k lines of tests)

Every worker MUST read `AGENTS.md` and the authoritative `docs/*.md` files relevant to its track before judging code. Workers should cross-tag each other on the Swarm Board (`@t1-domain`, `@t2-persistence`, etc.) whenever they spot a cross-boundary seam bug.

Spawn `@verifier` (model: Gemini 4 Carbon High) to verify before sign-off that:
1. All 8 report files exist and follow the exact `CHARTER.md` template.
2. No track exceeded 25 findings, and every finding cites real `file:line` evidence.
3. Zero files outside `docs/audit/` were modified (`git status`).
4. `docs/audit/DASHBOARD.md` is updated to mark Phase 1B `DONE` with finding counts per track.

Once all verification gates pass, explicitly remind the user to **commit and push to `origin`** before closing this chat.
```

### Your Human Duties (Step 1)
1. Watch the Swarm Board if you like (you can steer or answer if any worker asks a question; if a worker pauses on quota, switch its model or resume it).
2. When done, glance at `docs/audit/DASHBOARD.md` to confirm all 8 tracks completed and `git status` shows changes ONLY under `docs/audit/`.
3. Commit and push the Phase 1 reports on `audit-hardening` (`git commit -m "docs(audit): complete phase 1B 8-track discovery reports" && git push`).
4. **Close this chat.**

---

## Step 2 — Run Phase 2A: Adversarial Verification & Compression

> **Why this step exists:** Instead of dumping 150+ raw findings into one overloaded agent, 4 **Carbon `High`** verifiers (2 tracks each) independently verify every cited line in real code, kill false positives/nitpicks, deduplicate overlaps, and compress valid catches into tight structured cards.

- **Chat Setup:** Open a **brand-new chat** on branch `audit-hardening`.
- **Model Selector:** **Gemini 4 Carbon (`High`)**.
- **Command:** Start your message with `/swarm`.

### Copy-Paste Prompt (Phase 2A)
```text
/swarm Run Phase 2A (Adversarial Verification & Compression) of the Trillis Audit.

Read `docs/audit/CHARTER.md` and `docs/audit/DASHBOARD.md`. Do NOT modify any runtime `src/` or test files.

Spawn 4 independent verification workers, ALL pinned to Gemini 4 Carbon (High):
- `@verify-cluster-a` -> audits `t1-domain-sync.md` + `t2-persistence-resilience.md` -> writes `docs/audit/phase2/cluster-a-domain-storage.md`
- `@verify-cluster-b` -> audits `t3a-security-hosting.md` + `t3b-viewers-parsers.md` -> writes `docs/audit/phase2/cluster-b-security-viewers.md`
- `@verify-cluster-c` -> audits `t4a-study-canvas.md` + `t4b-editor-assessments.md` -> writes `docs/audit/phase2/cluster-c-workflows-perf.md`
- `@verify-cluster-d` -> audits `t5-ux-a11y-rebuild.md` + `t6-hygiene-tests.md` -> writes `docs/audit/phase2/cluster-d-ux-hygiene.md`

Each verifier MUST:
1. Open the actual cited `file:line` in code for EVERY finding in its pair of Phase 1B reports.
2. Mark each original ID as `CONFIRMED`, `MERGED-INTO-<ID>`, `DOWNGRADED`, or `REJECTED` (false positive / speculative / low-ROI churn violating "old resolved bugs > new uncaught ones"). Include a concise "Rejected / Merged Log" table at the bottom so nothing disappears silently.
3. Check cross-track seams between its two tracks and add any genuine missed seam bug (`SEAM-A1`, etc.).
4. Compress every `CONFIRMED` catch into a crisp 10–15 line card containing: Canonical ID, Severity (`S0`–`S3`), Disposition (`FIX-NOW` | `RFC-SYNC` | `ROUTE-UI-REBUILD` | `LEAVE-ALONE`), Effort/Radius, verified `file:line`, 2-sentence root cause, and 2-sentence recommended direction.

When all 4 verifiers finish, update `docs/audit/DASHBOARD.md` (Phase 2A = `DONE`, confirmed vs. rejected counts) and confirm zero files outside `docs/audit/` changed.
Once all verification gates pass, explicitly remind the user to **commit and push to `origin`** before closing this chat.
```

### Your Human Duties (Step 2)
1. Skim the "Rejected / Merged Log" tables at the bottom of the 4 `docs/audit/phase2/cluster-*.md` files—if you disagree with a rejection, note its ID for Step 3.
2. Commit and push (`git commit -m "docs(audit): complete phase 2A verified finding clusters" && git push`).
3. **Close this chat.**

---

## Step 3 — Run Phase 2B: Consolidated Architecture, Wave Plan & Sync/Drive RFC

> **Why a single agent here:** The 4 compressed Phase 2A files are now compact and pre-verified. One **Carbon `High`** lead architect synthesizes everything into a single conflict-free plan with zero contradictions across waves.

- **Chat Setup:** Open a **brand-new chat** on branch `audit-hardening`.
- **Model Selector:** **Full Gemini 4 Carbon (`High`)** *(standalone—not Orchestrator, not `/swarm`)*.

### Copy-Paste Prompt (Phase 2B)
```text
Run Phase 2B (Consolidated Architecture, Remediation Wave Planning & Sync/Drive RFC) of the Trillis Audit.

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
   - Complete clean-break **v3 canonical schema** (opaque stable IDs for courses/chapters/lessons/supplements/resources/questions; separated Course Definition + User Personal Overlay + Fork-a-Copy + Progress; tombstones + HLC/ETag conflict resolution; Arabic/Unicode safety + per-course `dir`/`locale`; resolving the Semester `1|2` vs `Fall/Spring/Summer/Winter` mismatch).
   - Export/import rules for Drive-backed vs. local-backed files.
2. `docs/audit/UI_REBUILD_FEEDBACK.md`:
   - Structural UX fixes, bad UX to delete/change, missing UX to add, and keyboard/a11y contracts.
   - Explicit additions/updates for `origin/ui-rebuild`'s `UI-Component-Checklist.md`: (a) Sync/Login/Drive/Overlay-vs-Fork surfaces, (b) Arabic/RTL logical-property rules, drawer slide direction fix, Arabic font pairing, and language switcher, (c) non-forcing onboarding ("New to Trillis?"), contextual empty states, and outlines for About Us & FAQ (Goal 12), (d) reconciling the theme-adaptive Navbar with `AGENTS.md`.
3. `docs/audit/REMEDIATION_PLAN.md`:
   - Ordered, dependency-safe **Phase 3 Fix Waves** (aim for 4–6 cohesive Waves + Final Closeout Wave), explicitly respecting `CHARTER.md`'s Goal 5/6/11/12 boundaries and Stability-vs-ROI gate.
   - For EVERY Wave, specify: exact Finding IDs included, exact files touched, recommended Antigravity execution mode (`Carbon High` / `/boost` / `/swarm` / `Orchestrator`), exact verification commands, and clear Done criteria.
   - Include a dedicated section listing every `LEAVE-ALONE` / `DEFERRED` catch and why.
4. Populate the master Findings & Waves tables in `docs/audit/DASHBOARD.md` and mark Phase 2B = `DONE` (awaiting Human Approval Gate).
5. Once all deliverables are verified and the user signs off on the Human Approval Gate, explicitly remind the user to **commit and push to `origin`** before closing this chat.
```

### Your Human Duties (Step 3 — THE MOST IMPORTANT GATE!)
1. Read `docs/audit/REMEDIATION_PLAN.md`, `docs/audit/SYNC_DRIVE_ARCHITECTURE_RFC.md`, and `docs/audit/UI_REBUILD_FEEDBACK.md`.
2. **Exercise your veto power:**
   - Move any risky or low-value catch to `LEAVE-ALONE` or `DEFERRED`.
   - Confirm the v3 schema decisions (e.g., Semester options, premade overlay UX, Drive folder layout).
   - Confirm the Wave list & order.
3. Ask the Phase 2B agent to apply any edits you want, then mark the **Human Approval Gate** as `APPROVED` in `docs/audit/DASHBOARD.md`, and commit & push (`git commit -m "docs(audit): finalize phase 2B remediation plan, sync RFC, and ui-rebuild feedback" && git push`).
4. **Close this chat.**

---

## Step 4 — Run Phase 3: Approved Fix Rounds (One Fresh Chat Per Wave)

Repeat this exact pattern for **Wave 1, Wave 2, …, Wave N** (from your approved `REMEDIATION_PLAN.md`):

- **Chat Setup:** Open a **brand-new chat** on branch `audit-hardening` for **each Wave**.
- **Model & Mode Selection:** Use the exact mode listed in `REMEDIATION_PLAN.md` for that Wave:
  - **Security / Core v3 Schema / Tricky Storage Races:** Full **Gemini 4 Carbon (`High`)** (or prefix with `/boost` if debugging a gnarly race/edge case).
  - **Disjoint Multi-File Fixes / Edge-Case Tests:** **`/swarm`** (workers on **Neon `High`**, `@verifier` on **Carbon `High`**) OR **Orchestrator (`Carbon High` planner + `Hydrogen High` executor)**.
  - **Mechanical Cleanup / Docs / Simple Tests:** **Orchestrator (`Neon Medium` + `Hydrogen High`)** or **Hydrogen `High`**.
  - **Optional `/teamwork`:** Only if a single Wave is a massive multi-milestone implementation (e.g. >25 files across several hours).

### Copy-Paste Prompt Template (Phase 3 — Replace `<N>`)
```text
Execute **Wave <N>** of the approved Trillis Audit Remediation Plan on branch `audit-hardening`.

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

- **Chat Setup:** Open a **brand-new chat** on branch `audit-hardening`.
- **Model Selector:** **Gemini 4 Neon (`High`)** or **Orchestrator (`Carbon High` + `Hydrogen High`)**.

### Copy-Paste Prompt (Final Closeout Wave)
```text
Run the **Final Closeout Wave** for the Trillis Audit on branch `audit-hardening`.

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

## Troubleshooting & Drift Recovery

- **If a `/swarm` worker hits quota mid-run:** Do NOT kill & restart it. Ask the coordinator to switch that waiting worker's model (e.g., Carbon -> Neon High) or resume it once quota refreshes—it keeps its full conversation.
- **If a Wave discovers a surprise architectural blocker:** Stop that Wave, record the blocker in `docs/audit/DASHBOARD.md`, and bring it back to a short Carbon `High` architecture check before editing further.
- **If you ever feel lost after a break:** Open ONLY `docs/audit/DASHBOARD.md` (to see where you are) and find the next unchecked box in `docs/audit/PLAYBOOK.md` (this file).
