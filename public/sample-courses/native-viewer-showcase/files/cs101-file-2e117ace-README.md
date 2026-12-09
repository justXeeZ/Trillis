# Trillis Native File Viewer — Local Test Fixture Suite

Realistic, lightweight sample files themed around **CS101: Intro to Algorithms & Data Structures (Fall 2026)** for verifying Trillis's native file viewer across every supported format, security boundary, and fallback path.

## Usage Rules (For Humans & Agents)
- **Viewer-related changes only (and scoped to affected subfolders):** Do **not** spin up fixture tests during unrelated UI, data, or copy edits. Use this suite only when changes directly or indirectly affect the native file viewer, upload/validation, or media/document rendering—and test only the relevant subfolder(s) (e.g., `video/` for video playback changes, not `document/` or `slides/`).
- **Local-only & gitignored:** `test-fixtures/` is listed in `.gitignore`. Never force-add these binaries to Git, and never import or copy them into `src/` or `public/`.
- **Do not hard-depend on these files in `npm run test`:** Fresh clones and CI environments do not have `test-fixtures/`. Use them for local browser verification (e.g., uploading into a course in `npm run dev`) or guard any optional local test with an `fs.existsSync(...)` check.
- **Intentional benign security probes:** `image/cs101-dag-xss-probe.svg`, `markdown-notebook/cs101-study-guide.md`, and `web-markup/cs101-handout.{html,htm}` contain harmless `<script>` / `onload` / `<form>` / `target="_top"` test payloads specifically to verify that safe rendering (`<img>`, `DOMPurify`, `<iframe sandbox="">`) neutralizes them.

---

## Complete Fixture Inventory (60 Files Across 11 Groups)

| Viewer Control Set | Subfolder | Files | Key Features & Edge Cases Tested |
| :--- | :--- | :--- | :--- |
| **1. Video Player** | `video/` | `cs101-lecture-clip.mp4`, `.webm`, `.mov`, `.m4v`, `.ogv`, **`cs101-audio-only.mp4`** | Standard video playback, seek/speed/fullscreen controls, container routing, and **audio-only `.mp4` handoff** to audio playback. |
| **2. Audio Player** | `audio/` | `cs101-sorting-melody.mp3`, `.wav`, `.m4a`, `.ogg`, `.oga`, `.opus`, `.aac`, `.flac`, `.weba` | Dynamic amplitude melody (~5s) for visualizer animation, seeking, duration metadata, and `.m4a`/`.aac`/`.weba` playback reliability. |
| **3. Image Viewer** | `image/` | `cs101-hash-table.png`, `.jpg`, `.jpeg`, `.webp`, `.bmp`, `.avif`, `cs101-bubble-sort-anim.gif`, **`cs101-dag-xss-probe.svg`** | Raster zoom/pan/rotate, animated multi-frame GIF playback, AVIF/WebP decoding, and **safe `<img>` SVG rendering** (blocks inline `<script>` & `onload`). |
| **4. PDF Viewer** | `pdf/` | `cs101-algorithms-guide.pdf` | 5-page PDF with headings, selectable text, 2 embedded PNG diagrams, complexity table, 5 outline bookmarks, and clickable links. *(Drop additional real-world PDFs here for regression checks.)* |
| **5. Rich Document** | `document/` | `cs101-syllabus.docx`, `cs101-mini-textbook.epub` | `.docx`: H1–H3, bold/italic, lists, styled table, embedded image, footnote. `.epub`: EPUB 3+2 hybrid, 3 chapters, `nav.xhtml` + `toc.ncx` TOC, cover & figure images. |
| **6. Slide Deck** | `slides/` | `cs101-lecture04-trees.pptx` | 5-slide widescreen deck: dark title slide, bullets, styled table, rounded callout shapes, embedded BST diagram, and speaker notes. |
| **7. Spreadsheet / Table** | `spreadsheet/` | `cs101-gradebook-schedule.xlsx`, `.ods`, `cs101-student-submissions.csv`, `.tsv` | Multi-sheet workbooks (`Grades` & `Schedule`, 25 rows each) with formulas, dates, percentages; CSV/TSV with quoted commas, embedded newlines, and Unicode (`Müller`, `Sørensen`, `田中 健太`, `O(n²)`, `✓`). |
| **8. Markdown & Notebook** | `markdown-notebook/` | `cs101-study-guide.md`, `cs101-sorting-benchmark.ipynb` | `.md`: GFM tables, fenced code, task lists, inline/block LaTeX (`$...$`, `$$...$$`), `<script>` XSS probe. `.ipynb`: nbformat 4.5 with Markdown/LaTeX, Python code, stdout, base64 PNG plot, and ANSI `RecursionError` traceback. |
| **9. Sandboxed Web Markup** | `web-markup/` | `cs101-handout.html`, `cs101-handout.htm` | Styled HTML5 handout with CSS Grid & table, plus `<script>`, `<form action=...>`, and `<a target="_top">` probes to verify `<iframe sandbox="">` blocks execution and navigation. |
| **10. Code & Plain Text** | `code-text/` | `lecture03-amortized-notes.txt`, `cs101-course-catalog.json`, `cs101-syllabus-feed.xml`, `dijkstra.py`, `bfs.js`, `min_heap.ts`, `ComplexityBadge.tsx`, `TreeNodeView.jsx`, `UnionFind.java`, `ring_buffer.c`, `ring_buffer.h`, `merge_sort.cpp`, `bst.hpp`, `TopologicalSort.cs`, `quicksort.go`, `binary_search.rs`, `cs101-gradebook.sql`, `autograder-config.yaml`, `cs101-bench.toml`, `autograder-run.log` | 20 realistic text, JSON, XML, source, config, SQL, and log files for syntax highlighting, line numbers, wrapping, and safe non-executing XML display. |
| **11. Graceful Fallback** | `fallback-samples/` | `cs101-legacy-syllabus.doc`, `cs101-legacy-slides.ppt`, `cs101-notes.odt`, `cs101-slides.odp`, `cs101-policy.rtf`, `cs101-lab04-starter.zip`, `cs101-lectures.m3u` | Minimal valid legacy Office (OLE2), OpenDocument, RTF, archive, and playlist files to verify clean fallback card rendering and download actions without crashes. |
