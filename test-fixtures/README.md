# Trillis Native File Viewer — Test Fixture Suite

Realistic, lightweight reference fixtures extracted from **CS101: Native Viewer: Full Showcase** (`src/data/courses/cs101-native-viewer-showcase.ts`) across all **12 format categories** (`63` sample files + `26` external embed URLs) for verifying Trillis's native file viewer, file upload/validation rules, security boundaries, and fallback paths.

## Usage Guidelines
- **Viewer-related changes only:** Do not run or inspect these fixtures during unrelated UI, data, or copy edits. Use this suite only when changes directly or indirectly affect the native file viewer, file classification/upload validation, embed resolution, or media/document rendering.
- **Scope checks strictly to affected category subfolder(s):** When testing or debugging a single format family (e.g., video playback fixes), inspect and test only the corresponding subfolder (`01-video/`), rather than loading unrelated categories like `04-pdf/` or `06-slide-deck/`.
- **Keep separate from runtime bundles:** Never import or copy files directly from `test-fixtures/` into `src/` or `public/` (bundled showcase samples live independently under `public/sample-courses/native-viewer-showcase/files/`).
- **Intentional benign security probes:**
  - `03-image/cs101-dag-xss-probe.svg`: verifies `.svg` files render strictly via `<img>` in Preview (blocking inline `<script>` and `onload`) and syntax-highlighted text in Source.
  - `08-markdown-notebook/cs101-study-guide.md`: verifies Markdown HTML sanitization (`DOMPurify`) strips `<script>` payloads.
  - `09-sandboxed-web-markup/cs101-handout.html` & `cs101-handout.htm`: verify HTML/HTM renders inside `<iframe sandbox="">` with a strict CSP `<meta>` tag, neutralizing `<script>`, `<form>`, and `target="_top"` navigation.

---

## 12-Category Fixture Inventory

| Category Folder | Items | Contents | Viewer Behaviors & Edge Cases Covered |
| :--- | :---: | :--- | :--- |
| `01-video/` | 6 | `cs101-lecture-clip.mp4`, `.webm`, `.mov`, `.m4v`, `.ogv`, `cs101-audio-only.mp4` | Video playback, seek/speed/fullscreen controls, container routing, and audio-only `.mp4` handoff to the audio player. |
| `02-audio/` | 9 | `cs101-sorting-melody.mp3`, `.wav`, `.m4a`, `.ogg`, `.oga`, `.opus`, `.aac`, `.flac`, `.weba` | Dynamic amplitude melody (~5s) for visualizer animation, seeking, duration metadata, and cross-format audio playback. |
| `03-image/` | 8 | `cs101-hash-table.{png,jpg,jpeg,webp,bmp,avif}`, `cs101-bubble-sort-anim.gif`, `cs101-dag-xss-probe.svg` | Raster zoom/pan/rotate, animated GIF playback, and safe `<img>` SVG rendering + syntax-highlighted Source tab. |
| `04-pdf/` | 1 | `cs101-algorithms-guide.pdf` | 5-page PDF with selectable text, embedded diagrams, table, 5 outline bookmarks, and clickable links. |
| `05-rich-document/` | 2 | `cs101-syllabus.docx`, `cs101-mini-textbook.epub` | DOCX headings, styled tables, images, footnotes, and sanitization; EPUB 3+2 hybrid chapters, TOC, and embedded images. |
| `06-slide-deck/` | 1 | `cs101-lecture04-trees.pptx` | 5-slide widescreen deck with dark theme slides, tables, callout shapes, embedded diagrams, and speaker notes. |
| `07-spreadsheet-table/` | 4 | `cs101-gradebook-schedule.{xlsx,ods}`, `cs101-student-submissions.{csv,tsv}` | Multi-sheet workbooks (`Grades`, `Schedule`) with formulas, dates, and percentages; CSV/TSV with quoted delimiters, embedded newlines, and Unicode. |
| `08-markdown-notebook/` | 3 | `cs101-study-guide.md`, `cs101-sorting-benchmark.ipynb`, `README.md` | GFM tables, task lists, KaTeX math, `<script>` sanitization probe, and nbformat 4.5 notebook with plots and ANSI tracebacks. |
| `09-sandboxed-web-markup/` | 2 | `cs101-handout.html`, `cs101-handout.htm` | Styled CSS Grid handouts containing benign `<script>`, `<form>`, and `target="_top"` probes neutralized by `<iframe sandbox="">`. |
| `10-code-plain-text/` | 20 | `dijkstra.py`, `bfs.js`, `min_heap.ts`, `ComplexityBadge.tsx`, `TreeNodeView.jsx`, `UnionFind.java`, `ring_buffer.{c,h}`, `merge_sort.cpp`, `bst.hpp`, `TopologicalSort.cs`, `quicksort.go`, `binary_search.rs`, `cs101-gradebook.sql`, `cs101-course-catalog.json`, `cs101-syllabus-feed.xml`, `autograder-config.yaml`, `cs101-bench.toml`, `autograder-run.log`, `lecture03-amortized-notes.txt` | Language detection, syntax highlighting, line numbers, word wrapping, and non-executing XML display. |
| `11-graceful-fallback/` | 7 | `cs101-legacy-syllabus.doc`, `cs101-legacy-slides.ppt`, `cs101-notes.odt`, `cs101-slides.odp`, `cs101-policy.rtf`, `cs101-lab04-starter.zip`, `cs101-lectures.m3u` | Clean fallback cards and download actions for unsupported legacy Office, OpenDocument, RTF, archive, and playlist formats. |
| `12-cloud-external-embeds/` | 26 | `urls.md` | Embeddable and non-embeddable external URLs across Google Drive/Docs/Sheets/Slides, OneDrive/SharePoint, and YouTube. |
