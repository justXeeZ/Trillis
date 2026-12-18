<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/Trillis-White-Wordmark-ondark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/Trillis-Dark-Wordmark-onlight.svg" />
    <img alt="Trillis" src="./assets/Trillis-Dark-Wordmark-onlight.svg" width="240" />
  </picture>

  <p><strong>Local-first interactive course roadmaps, syllabus tracking, offline file viewers, and KaTeX exam packs. Stored right in your browser.</strong></p>

  <p>
    <a href="https://justXeeZ.github.io/Trillis/"><strong>Live App</strong></a> ·
    <a href="https://justXeeZ.github.io/Trillis/docs/quick-start"><strong>Quick Start</strong></a> ·
    <a href="https://justXeeZ.github.io/Trillis/docs/data-formats"><strong>Data Formats &amp; AI Prompts</strong></a> ·
    <a href="./docs/SPEC.md"><strong>Docs</strong></a>
  </p>
</div>

---

## Inspiration & Purpose

Trillis is **heavily inspired by [roadmap.sh](https://roadmap.sh)**, its visual node-and-branch layout, clear prerequisite flow, and satisfying progress tracking are direct nods to what makes `roadmap.sh` so effective.

Yet Trillis serves a **different, dedicated purpose**:
- **`roadmap.sh`** focuses on broad, community-curated career paths and technology overviews (e.g., *Frontend*, *DevOps*, *System Design*).
- **Trillis** is a **personal, local-first study workspace for individual courses and structured syllabi**. Instead of a single static industry map, every course in Trillis pairs a visual chapter-and-lesson tree with a synchronized checklist, per-lesson study notes, an offline-capable multi-format file viewer, timed/untimed KaTeX assessments, and a visual editor for building and exporting your own course packs.

Everything runs **100% client-side** in your browser (`localStorage` + `IndexedDB`) — no account, backend, or tracking required.

---

## Key Features

- **Visual Course Tree & Synchronized Checklist** — Chapters run along a central spine with auto-balanced left/right sub-lessons and optional supplements. Pan, zoom (`50%–250%`), filter by status (`Todo`, `Learning`, `Done`, `Skipped`), or switch seamlessly to a collapsible syllabus checklist.
- **Built-In Multi-Format File Viewer (Offline Ready)** — Open attached or uploaded course materials without leaving the app:
  - **Documents & Books:** PDF (outline, search, `Original | Cream | Dark` reading tints), Word (`.docx`), EPUB, and Markdown with KaTeX.
  - **Slides & Data:** PowerPoint (`.pptx` with speaker notes & thumbnails), Spreadsheets (`.xlsx`, `.ods`, `.csv`, `.tsv`), and Jupyter Notebooks (`.ipynb`).
  - **Code, Web & Media:** Syntax-highlighted code, sandboxed HTML/SVG/XML, zoomable images, and audio/video players (`0.5x–2x` speed).
- **Interactive Assessments** — Author and take **Exams** (timed, graded at submission, hints hidden) and **Assignments** (untimed practice with instant feedback and hints) supporting `mcq`, `multi-select`, `true-false`, and `short-answer` questions with KaTeX LaTeX math and click-to-zoom header images.
- **Visual Course Editor & Assessment Builder** — Create or edit courses with a live tree preview, reorder chapters and lessons, wire prerequisites, upload local files to IndexedDB, and build assessments visually (`Edit | Preview | Settings`).
- **Portable Backups & AI Authoring** — Export/import complete courses as `.course.zip` (with bundled uploads) or `.course.json`, back up progress as `.json`, or generate courses and exams with an LLM using the built-in schema and prompts at [`/docs/data-formats`](https://justXeeZ.github.io/Trillis/docs/data-formats).
- **Keyboard-First Navigation** — Instant search (`Ctrl+K` / `/`), quick-mark on the tree (`Shift+Click`, `M`), and drawer shortcuts (`L`, `D`, `S`, `←`, `→`).

---

## Screenshots

<details open>
<summary><strong>Course Catalog &amp; Interactive Tree</strong></summary>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/screenshots/quick-start/catalog-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/screenshots/quick-start/catalog-light.png" />
    <img alt="Trillis Course Catalog" src="./public/screenshots/quick-start/catalog-light.png" width="49%" />
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/screenshots/quick-start/tree-view-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/screenshots/quick-start/tree-view-light.png" />
    <img alt="Trillis Course Tree View" src="./public/screenshots/quick-start/tree-view-light.png" width="49%" />
  </picture>
</p>

</details>

<details>
<summary><strong>Item Drawer, Interactive Assessment &amp; Course Editor</strong></summary>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/screenshots/quick-start/drawer-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/screenshots/quick-start/drawer-light.png" />
    <img alt="Slide-over Item Drawer" src="./public/screenshots/quick-start/drawer-light.png" width="32%" />
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/screenshots/quick-start/assessment-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/screenshots/quick-start/assessment-light.png" />
    <img alt="Interactive KaTeX Assessment" src="./public/screenshots/quick-start/assessment-light.png" width="32%" />
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/screenshots/quick-start/editor-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/screenshots/quick-start/editor-light.png" />
    <img alt="Course Editor" src="./public/screenshots/quick-start/editor-light.png" width="32%" />
  </picture>
</p>

</details>

---

## Tech Stack

- **Core:** React 19, TypeScript, Vite 6, React Router 7, Tailwind CSS v4
- **Validation & Security:** `zod`, `dompurify`
- **Viewers & Rendering:** `katex`, `pdfjs-dist`, `docx-preview`, `@zip.js/zip.js`, `marked`, `lucide-react`
- **Testing & Tooling:** Vitest, Testing Library, `fake-indexeddb`, ESLint

---

## Local Development

```bash
npm install
npm run dev        # Start local dev server (http://localhost:5173/Trillis/)
npm run typecheck  # TypeScript check (tsc --noEmit)
npm run test       # Run Vitest unit & component tests
npm run lint       # Run ESLint
npm run build      # Typecheck + production bundle into dist/
```

---

## Authoring & Documentation

You can create courses directly inside the app via **+ New Course** (`/editor/new`), import `.course.json` / `.course.zip` packages, or contribute bundled courses under `src/data/courses/` (see [`docs/CONTRIBUTING_COURSES.md`](./docs/CONTRIBUTING_COURSES.md)).

Project documentation lives in [`docs/`](./docs/):

| Document | Purpose |
| :--- | :--- |
| [`AGENTS.md`](./AGENTS.md) | Repository guardrails, commands, and documentation routing |
| [`docs/SPEC.md`](./docs/SPEC.md) | Architecture, behavior, and feature specification |
| [`docs/DESIGN.md`](./docs/DESIGN.md) | Visual tokens, Light/Dark themes, and layout conventions |
| [`docs/COMPONENTS.md`](./docs/COMPONENTS.md) | UI component inventory and responsibilities |
| [`docs/DATA_MODEL.md`](./docs/DATA_MODEL.md) | Course, assessment, and storage schemas |
| [`docs/CONTRIBUTING_COURSES.md`](./docs/CONTRIBUTING_COURSES.md) | Guide for authoring bundled TypeScript courses |
| [`docs/CODE_QUALITY.md`](./docs/CODE_QUALITY.md) | Engineering standards and testing guardrails |
| [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) | Release history |

---

## Deploy (GitHub Pages)

The production build defaults to base path `/Trillis/` (override with `VITE_BASE_PATH`). `public/404.html` redirects deep links back to the SPA and sets `keep = 1` (`pathSegmentsToKeep = 1` for `/Trillis/`). Update `keep` in `public/404.html` if you deploy at `/` (`keep = 0`) or a deeper subpath, then publish `dist/`.

---

## License

[MIT](./LICENSE)
