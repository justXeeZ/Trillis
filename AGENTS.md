# Agent Instructions — Trillis

**Trillis** is a local-first React + TypeScript web app for building and studying college course syllabi as interactive roadmap.sh-style chapter, sub-lesson, and supplement prerequisite trees.

## 1. Repository Commands
Run from the repository root:
- `npm run dev` — start local Vite dev server (stop any dev server you started before finishing)
- `npm run typecheck` — run `tsc --noEmit`
- `npm run lint` — run ESLint (`eslint .`)
- `npm run test` — run Vitest test suite (`vitest run`)
- `npm run build` — run `tsc -b && vite build`

## 2. Core Guardrails
- **Clarification-First Gate (Strict):** Never guess or silently make behavioral, UX, or design decisions when requirements are ambiguous or underspecified. Stop, ask the user clear clarifying questions first, and **wait until those questions are answered before making any code, config, or documentation edits concerning them**.
- **Tailwind CSS v4 dark mode:** Keep `@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css` (no `tailwind.config.*`) and the pre-paint `.dark` FOUC script in `index.html`.
- **Persistent sticky dark `Navbar`:** Keep `src/components/Navbar.tsx` sticky and dark in both Light and Dark modes; all other views must support both themes.
- **Reuse-First Gate:** Before creating any new UI component, hook, helper, or style pattern, check [`docs/COMPONENTS.md`](./docs/COMPONENTS.md), [`docs/DESIGN.md`](./docs/DESIGN.md), `src/lib/`, and `src/hooks/`, and follow the checklist in [`docs/CHANGE_PROTOCOL.md`](./docs/CHANGE_PROTOCOL.md).
- **Strict clean schema & decoupled brand:** Keep schemas strict in `src/types/course.ts` (see [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md)) and keep `BRAND` (`src/config/brand.ts`) decoupled from persistence/export identifiers.
- **Clean React Refresh & modular boundaries:** Keep `.tsx` component/provider files (`CourseProvider.tsx`, `ProgressProvider.tsx`, `ThemeProvider.tsx`, `NavigationGuardProvider.tsx`) separated from `.ts` hook/store/helper exports (`useCourseStore.ts`, `useProgressStore.ts`, `useThemeStore.ts`, `navigationGuardContext.ts`) and keep `src/types/` free of `courseIds.ts` circular imports (`coursePrefix.ts`).
- **Workspace hygiene & changelog:** Never create `.agents/teamwork/` folders inside the repository (use external scratch directories only). `docs/TODO.md` is a frequently changing PM scratchpad—do not rely on it as an authoritative spec or requirement source. Update [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) under a numeric/lettered version heading before finishing behavior or doc changes, and ask the user to verify changed features organized in a list when appropriate.
- **Viewer test fixtures (`test-fixtures/`):** A committed 12-category reference suite (see [`test-fixtures/README.md`](./test-fixtures/README.md)) holding sample media, documents, fallback files, external embed URLs, and intentional benign XSS probes (`.svg`, `.md`, `.html`/`.htm`). **Only** touch or run fixture checks when changes directly or indirectly affect the native file viewer, file upload/validation, or media/document rendering—and even then, **scope checks strictly to the affected subfolder(s)** (e.g., a video-playback fix tests `01-video/` only, never `04-pdf/` or `06-slide-deck/`). Never import or copy files from `test-fixtures/` into `src/` or `public/`.
- **Strict isolation of `docs/UI-UX rebuild/`:** The directory [`docs/UI-UX rebuild/`](./docs/UI-UX%20rebuild/) is a completely separate UI/UX rebuild workspace (kept tracked in Git—do **not** add it to `.gitignore`). Two-way hard boundary:
  1. When working on the main Trillis project (`src/`, `public/`, `tests/`, `docs/*.md`, config, etc.), **never read, reference, import, modify, or touch** anything inside `docs/UI-UX rebuild/`.
  2. When working on tasks inside `docs/UI-UX rebuild/`, **never modify, create, delete, or touch** any file outside `docs/UI-UX rebuild/` (including `src/`, `docs/CHANGELOG.md`, `AGENTS.md`, or configs), unless the user explicitly asks to change something outside it. Inside that workspace, `UI-Component-Checklist.md` is the primary anchor and highest source of truth.

## 3. Documentation Routing Table
Read only the document(s) that match your task:

| Task Area | Document to Read |
|---|---|
| UI, theming, layout scales, accessibility, or new pages | [`docs/DESIGN.md`](./docs/DESIGN.md) |
| Shared components, hooks, providers, utilities, or CSS/theme tokens | [`docs/COMPONENTS.md`](./docs/COMPONENTS.md) |
| Data schemas, IDs, progress math, file validation/GC, storage keys, or non-goals | [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md) |
| Code size limits, hooks, TypeScript strictness, security, testing, or Definition of Done | [`docs/CODE_QUALITY.md`](./docs/CODE_QUALITY.md) |
| Reuse-First Gate, verification scope, or handoff decision-record format | [`docs/CHANGE_PROTOCOL.md`](./docs/CHANGE_PROTOCOL.md) |
| Bundled course authoring examples or seed-course registration | [`docs/CONTRIBUTING_COURSES.md`](./docs/CONTRIBUTING_COURSES.md) |
| Repository setup, deploy base path, or quick command overview | [`README.md`](./README.md) |
| Reviewing completed behavior history | [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) |
| Full documentation map | [`docs/SPEC.md`](./docs/SPEC.md) |

**Do not read the other docs unless the task needs them.**
**Exception:** Full-repository audits or cross-cutting refactors must read all docs before judging or editing.
