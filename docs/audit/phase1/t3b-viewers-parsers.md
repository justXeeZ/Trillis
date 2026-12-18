# Phase 1B — Track T3B Audit Report: Binary & Media Viewers and Archive Parsers

> **Track:** T3B (`@t3b-viewers`) · **Branch:** `audit-hardening` (from `main` @ `0cee11b`, `v2.12.0.a`)
> **Scope:** 36 owned runtime files (~11.9k LOC) across `src/components/viewer/{pdf,document,slides,spreadsheet,player,image}/*`
> **Summary:** **19 findings** — **2 `S0` Critical**, **9 `S1` High**, **7 `S2` Medium**, **1 `S3` Low** (`18 FIX-NOW`, `1 LEAVE-ALONE`).

---

## Executive Summary & Severity Rollup

| Severity | Count | Finding IDs |
|---|---:|---|
| **S0 Critical** | 2 | `T3B-01`, `T3B-02` |
| **S1 High** | 9 | `T3B-03`, `T3B-04`, `T3B-05`, `T3B-06`, `T3B-07`, `T3B-08`, `T3B-09`, `T3B-10`, `T3B-11` |
| **S2 Medium** | 7 | `T3B-12`, `T3B-13`, `T3B-14`, `T3B-15`, `T3B-16`, `T3B-17`, `T3B-18` |
| **S3 Low** | 1 | `T3B-19` (`LEAVE-ALONE`) |

**Top Risk Clusters:**
1. **Archive & XML Security (`T3B-01`, `T3B-03`, `T3B-10`, `T3B-13`):** `workbookParser.ts` still trusts attacker-controlled ZIP `uncompressedSize` headers before allocating full decompressed strings in memory (spoofed-header zip-bomb OOM), while `epubParser.ts`, `pptxParser.ts`, and `spreadsheet/xmlHelpers.ts` pass XML straight to `DOMParser` with no `<!ENTITY` / DTD amplification guard, and `pptxParser.ts` recurses `<p:grpSp>` unboundedly.
2. **DOCX & EPUB Sanitization (`T3B-02`, `T3B-04`):** `docxSanitize.ts` and `epubParser.ts` duplicate naive regex CSS sanitizers bypassable via CSS hex escapes (`\75 rl(...)`), inline comments, and `image-set("...")`; `docxSanitize.ts` uses a hand-rolled denylist missing SVG `<animate>`/`<set>`/`<use>`, `srcset`, and Shadow DOM `<style>` isolation; `epubParser.ts` leaves `<img srcset>` / `<picture><source srcset>` and external `http(s)://` image beacons unstripped.
3. **PDF, Audio & Spreadsheet Stability/Performance (`T3B-05`–`T3B-09`, `T3B-11`, `T3B-12`):** `useAudioAnalyser.ts` leaks `AudioContext` on throw and permanently mutes `<audio>` on effect re-runs; `SpreadsheetViewerView.tsx` re-serializes the entire sheet to CSV on every scroll/pinch frame and breaks table alignment when row windowing slices a `rowSpan` merge; `PdfViewerView.tsx` / `PdfPageCanvas.tsx` have a concurrent `page.cleanup()` race, stale off-screen `measuredSize` on zoom/rotate, permanently blank visible pages after LRU eviction, and a 522.32 kB monolithic chunk that triggers the `MaterialViewerModal.test.tsx` baseline timeout failure.

---

## Findings

### [T3B-01] Spoofed-header ZIP-bomb bypasses 100 MB cap in `.xlsx` and `.ods` parser
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/viewer/spreadsheet/workbookParser.ts:L60-L109`, `src/components/viewer/spreadsheet/workbookParser.ts:L487-L558`
- **Category:** Security
- **Evidence & Failure Mode:** Unlike `docxSanitize.ts:L123-L136`, `epubParser.ts:L356-L370`, and `pptxParser.ts:L573-L587`—which stream-verify actual decompressed bytes via `WritableStream` before parsing—`parseWorkbookBlob` only sums the untrusted ZIP central-directory header `entry.uncompressedSize` (`L527-L537`). Inside `readZipEntryText`, `entry.getData(new zip.TextWriter())` (`L88`) decompresses the entire entry into an unbounded V8 string in memory *before* `budget.actualBytesRead` is checked at `L100-L106`. Worse, `measureUtf8Bytes` (`L60-L65`) calls `new TextEncoder().encode(text).byteLength`, allocating a second full-size buffer solely to measure byte length. A tiny (<50 KB) crafted `.xlsx` or `.ods` archive whose header claims `uncompressedSize = 100` while inflating `xl/worksheets/sheet1.xml` or `content.xml` to gigabytes causes immediate tab OOM crash. In addition, `parseWorkbookBlob(blob)` accepts no `AbortSignal`, so closing the modal or switching files mid-parse cannot cancel decompression.
- **Why Worth Fixing (or Leaving Alone):** Directly violates the `docs/CODE_QUALITY.md` §6 zip-bomb contract (`100 MB` uncompressed via streaming byte verification) and enables trivial single-file DoS/OOM via any untrusted `.xlsx`/`.ods` course upload. Replacing `TextWriter` with a shared streaming byte-capped UTF-8 reader + `AbortSignal` is small, isolated, and brings spreadsheets into parity with DOCX/EPUB/PPTX.
- **Cross-Track Pings:** None

### [T3B-02] DOCX sanitization bypasses (CSS escapes/`image-set`, SVG `<animate>`/`<set>`/`<use>`, unscoped `<style>`, live-document pre-sanitization)
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Location:** `src/components/viewer/document/docxSanitize.ts:L9-L65`, `src/components/viewer/document/docxSanitize.ts:L162-L246`, `src/components/viewer/document/DocxViewerView.tsx:L119-L128`, `src/components/viewer/document/DocxViewerView.tsx:L171`
- **Category:** Security
- **Evidence & Failure Mode:** `DocxViewerView` renders untrusted `.docx` content via `docx-preview` into `document.createElement('div')` and relies on a hand-rolled post-sanitizer (`sanitizeDocxContainer`) instead of `DOMPurify` + Shadow DOM isolation, exposing four concrete vectors:
  1. **CSS sanitizer regex bypasses (`docxSanitize.ts:L15-L51`):** `UNSAFE_CSS_AT_IMPORT_RE` (`/@import\b[^;]*(?:;|$)/gi`) and `CSS_URL_RE` (`/url\(\s*(['"]?)([\s\S]*?)\1\s*\)/gi`) are trivially bypassed by CSS backslash hex escapes (`\75 rl("https://evil.test")`, `@\69 mport "..."`), inline CSS comments (`url/*x*/("https://evil.test")`), semicolons inside quoted `@import` URLs, and modern CSS `image-set("https://evil.test/beacon.png" 1x)` (bare string URLs without `url()`).
  2. **Incomplete DOM denylist (`docxSanitize.ts:L9-L10, L162-L246`):** `FORBIDDEN_DOCX_SELECTOR` omits SVG animation/reference elements (`animate`, `set`, `animateTransform`, `use`, `feImage`) and `template`/`math`/`input`/`button`. For example, `<svg><a><animate attributeName="href" to="javascript:alert(1)" /></a></svg>` carries no `on*` or `href` attribute and passes untouched; `<use href="...">` bypasses `L237-L243` (which checks only `xlink:href`, not SVG2 `href`); `IMG` (`L216-L223`) never strips or validates `srcset`; and `isAllowedDocxImageSrc` (`L64`) allows arbitrary external `http(s)://` tracking beacons even though `DocxViewerView.tsx:L124` already passes `useBase64URL: true`.
  3. **Unscoped `<style>` leakage into app DOM (`DocxViewerView.tsx:L171`, `docxSanitize.ts:L187-L188`):** `hostEl.replaceChildren(renderedEl)` injects `docx-preview`'s `<style>` blocks directly into the main document light DOM (not a Shadow Root), allowing unscoped selectors or CSS variable overrides to corrupt or obscure Trillis's viewer/modal UI.
  4. **Pre-sanitization live-document execution window (`DocxViewerView.tsx:L119-L128`):** `detached` is created via `document.createElement('div')` in the active `window.document`; browsers initiate `<img src>` fetches and can fire `onerror` handlers on live-document detached nodes during `docxPreview.renderAsync` *before* `sanitizeDocxContainer(detached)` executes at `L128`.
- **Why Worth Fixing (or Leaving Alone):** Untrusted `.docx` files from shared `.course.zip` packages can trigger external data exfiltration/beacons, UI-redressing CSS leakage, or SVG-assisted XSS. Hardening CSS normalization (stripping comments/decoding escapes/blocking `image-set` & non-data `url()`), switching DOM sanitization to `DOMPurify` (or allowlist + stripping SVG animation/`use`/`srcset`/external images), and mounting inside a Shadow Root (or inert HTMLDocument before sanitization) closes the entire attack surface.
- **Cross-Track Pings:** `@t3a-security` (align shared CSS sanitization helper with `src/lib/htmlSanitize.ts` and enforce strict Cloudflare Pages `_headers` CSP `img-src`/`style-src`).

### [T3B-03] Unbounded XML DTD / `<!ENTITY` expansion ("Billion Laughs") across EPUB, PPTX, and XLSX/ODS parsers
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/viewer/document/epubParser.ts:L131-L141`, `src/components/viewer/slides/pptxParser.ts:L151-L157`, `src/components/viewer/spreadsheet/xmlHelpers.ts:L8-L20`
- **Category:** Security
- **Evidence & Failure Mode:** All three archive-backed XML parsers feed raw decompressed strings directly to `new DOMParser().parseFromString(xmlText, ...)` without rejecting internal DTD entity declarations (`<!ENTITY`) or bounding individual XML part sizes. While browsers block external XXE network fetches, internal DTD entity expansion ("Billion Laughs" / quadratic blowup) is still expanded by libxml2/Expat up to multi-megabyte amplification per XML document. Because OOXML (`.pptx`, `.xlsx`), ODF (`.ods`), and EPUB archives allow up to 2,000 entries within the 100 MB ZIP cap, an attacker can pack hundreds of small XML parts—each containing internal `<!ENTITY` definitions—amplifying DOM memory far past the 100 MB cap and crashing the renderer. Note that ECMA-376 explicitly forbids `<!DOCTYPE` in OOXML parts, and legitimate EPUB 2 XHTML/NCX files only use public `<!DOCTYPE>` declarations without internal `<!ENTITY` subsets.
- **Why Worth Fixing (or Leaving Alone):** A 10-line shared XML pre-check rejecting `/<!ENTITY\b/i` (and `/<!DOCTYPE\b/i` for OOXML/ODS) before `DOMParser` costs essentially zero runtime and zero false positives on valid Office/EPUB documents while eliminating XML entity-expansion DoS across all three parsers.
- **Cross-Track Pings:** None

### [T3B-04] EPUB inline CSS regex bypass, unrewritten `<img srcset>` / `<picture><source srcset>`, and external image tracking beacons
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/components/viewer/document/epubParser.ts:L60-L64`, `src/components/viewer/document/epubParser.ts:L118-L129`, `src/components/viewer/document/epubParser.ts:L532-L572`
- **Category:** Security
- **Evidence & Failure Mode:** `epubParser.ts` has two sanitization gaps:
  1. `sanitizeInlineStyleText` (`L118-L129`) duplicates `docxSanitize.ts`'s regexes verbatim, inheriting the exact same CSS escape (`\75 rl(...)`), inline comment (`url/*x*/(...)`), and `image-set("https://...")` bypasses on inline `[style]` attributes.
  2. Step 2 (`L532-L560`) rewrites only `<img src>` and `<svg><image>`—it never inspects `<img srcset>` or `<picture><source srcset>`. Because `src/lib/htmlSanitize.ts:L38, L53-L65` permits both `https:` and `blob:` inside `srcset`, an untrusted EPUB chapter can bypass `epubParser.ts:L542-L548`'s `blob:` block via `<img srcset="blob:...">` or trigger silent external network beacons via `<img srcset="https://evil.test/track.png 1x">`. Additionally, `L543` explicitly preserves external `http(s)://` `<img src>` URLs inside local offline EPUB files, leaking the reader's IP/open event on chapter view.
- **Why Worth Fixing (or Leaving Alone):** Local EPUBs are self-contained offline packages; allowing external image requests or arbitrary same-origin `blob:` references via `srcset` undermines local-first privacy and archive isolation. Removing `srcset` / rewriting `<source>` (or stripping non-archive image URIs) and sharing one hardened CSS sanitizer with `docxSanitize.ts` eliminates duplication and closes the bypass.
- **Cross-Track Pings:** `@t3a-security` (`src/lib/htmlSanitize.ts:L38, L53-L65` allows arbitrary `blob:` and `https:` in `srcset` for sanitized viewer HTML).

### [T3B-05] `AudioContext` leak on error and permanent audio silence on effect re-run in `useAudioAnalyser`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/viewer/player/useAudioAnalyser.ts:L35-L89`
- **Category:** Performance
- **Evidence & Failure Mode:** Two Web Audio lifecycle defects exist in `useAudioAnalyser`:
  1. **Hardware `AudioContext` leak on throw (`L46-L59`):** `const ctx = new AudioContext()` is instantiated at `L46` before `ctx.createMediaElementSource(mediaEl)` at `L47`. If `createMediaElementSource` (or `createAnalyser`) throws, `catch` returns early without calling `ctx.close()` and without assigning `ctxRef.current`, leaking a live hardware `AudioContext` (browsers hard-cap concurrent `AudioContext` instances at 6–32, after which audio fails tab-wide).
  2. **Permanent audio mute on effect re-run (`L69-L89`):** Per the Web Audio specification, `createMediaElementSource(mediaEl)` may be called *at most once* for the lifetime of an `HTMLMediaElement`. Whenever the effect cleans up and re-runs while `mediaEl` stays mounted (e.g., React 19 StrictMode dev double-effect, or `srcUrl` toggling `isCorsRestricted` on a reused `<audio>` element), cleanup closes `ctxRef.current` and nulls `sourceRef.current` (`L81-L86`). On the next `play` event, `createMediaElementSource(mediaEl)` throws `InvalidStateError` (leaking a brand-new `AudioContext` on every play click) while the `<audio>` element's output remains permanently routed into the closed `AudioContext`, producing total silence.
- **Why Worth Fixing (or Leaving Alone):** Silent audio playback and `AudioContext` exhaustion directly break core media study functionality. Closing `ctx` in the `catch` block and tracking element-to-context binding in a `WeakMap<HTMLMediaElement, { ctx, source, analyser }>` (suspending rather than permanently severing on effect re-run, or closing only when the element is removed) is clean, low-risk, and fixes both bugs.
- **Cross-Track Pings:** None

### [T3B-06] Overlapping merge-range DoS amplification (`buildMergeMaps`) and broken `rowSpan` table alignment under row windowing
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Location:** `src/components/viewer/spreadsheet/spreadsheetViewHelpers.ts:L72-L102`, `src/components/viewer/spreadsheet/workbookParser.ts:L359-L376`, `src/components/viewer/spreadsheet/odsParser.ts:L402-L422`, `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L242`, `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L384-L399`, `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L621-L652`
- **Category:** Performance
- **Evidence & Failure Mode:** Merged-cell handling fails in two severe ways:
  1. **Quadratic merge amplification DoS:** Neither `workbookParser.ts:L359-L376` nor `odsParser.ts:L402-L422` caps `merges.length` or rejects overlapping ranges. In `buildMergeMaps` (`spreadsheetViewHelpers.ts:L85-L99`), each merge runs a nested `r × c` loop populating `mergeAnchorMap` and `coveredSet`. A 15 KB `.xlsx` or `.ods` containing 500 overlapping `<mergeCell ref="A1:CV10000"/>` entries executes **500,000,000** synchronous Map/Set insertions inside `useMemo` (`SpreadsheetViewerView.tsx:L230`), freezing or OOM-crashing the browser tab.
  2. **Corrupted column alignment under row windowing:** When `processedRows.length > 200` and `!wrapCells` (`L242`), rows are sliced to `[startRowIdx, endRowIdx)` (`L384-L401`). If a vertical merge (`rowSpan > 1`) begins before `startRowIdx` and extends into `visibleRows`, its anchor `<td>` is not mounted, yet `coveredSet.has(sheetCellKey)` (`L622`) still returns `null` for the covered cells inside `visibleRows`—dropping columns and shifting every cell to the right out of its column header! Conversely, an anchor near `endRowIdx` with `rowSpan` extending past `endRowIdx` spans into the `bottomSpacerPx` `<tr aria-hidden="true">` (`L674`).
- **Why Worth Fixing (or Leaving Alone):** Both a trivially triggerable 15 KB DoS vector and a visual data-corruption bug on any real-world >200-row workbook with vertical merges (e.g., course schedules/gradebooks). Capping total covered cells/merge entries in the parsers, ignoring overlapping merges in `buildMergeMaps`, and clamping/projecting `rowSpan` anchors to `[startRowIdx, endRowIdx)` (or disabling windowing only around crossing merges) resolves both cleanly.
- **Cross-Track Pings:** None

### [T3B-07] Unmemoized full-sheet `serializeRowsToCsv` executes on every scroll, arrow-key, and 60 fps pinch-zoom frame
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L402`, `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L476-L482`
- **Category:** Performance
- **Evidence & Failure Mode:** `SpreadsheetViewerView.tsx:L402` computes `const csvExportText = serializeRowsToCsv(processedRows.map((row) => row.cells));` directly inside the render body on every render, even though `csvExportText` is only read inside the `Copy CSV` click handler (`L479`). Because scrolling updates `scrollTop` (`L490`), arrow keys update `focusedCell` (`L267`), and `useTouchPinchZoom({ liveZoom: true })` updates `zoom` on every `requestAnimationFrame` (`L76`), every single frame on a large sheet (up to `10,000 × 100` = 1,000,000 cells) allocates and joins a multi-megabyte CSV string synchronously on the main thread, causing severe scroll/pinch jank and GC pauses.
- **Why Worth Fixing (or Leaving Alone):** Trivial 3-line fix (compute `serializeRowsToCsv(...)` lazily inside `onCopy`) with zero regression risk and dramatic performance improvement on large spreadsheets.
- **Cross-Track Pings:** None

### [T3B-08] PDF `page.cleanup()` race corrupts active page renders + un-debounced full-book search & cross-span highlight mismatch
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Location:** `src/components/viewer/pdf/PdfViewerView.tsx:L36-L44`, `src/components/viewer/pdf/PdfViewerView.tsx:L130-L146`, `src/components/viewer/pdf/PdfViewerView.tsx:L254-L310`, `src/components/viewer/pdf/PdfPageCanvas.tsx:L118-L172`
- **Category:** Performance
- **Evidence & Failure Mode:** Three coupled bugs degrade PDF rendering and search correctness:
  1. **Concurrent `page.cleanup()` race (`PdfViewerView.tsx:L142, L279` vs `PdfPageCanvas.tsx:L334-L398`):** In `pdfjs-dist`, `pdfDoc.getPage(pageNum)` returns the cached singleton `PDFPageProxy` for that page. Both `measureFirstPage` (`L142`, page 1) and the search loop (`L279`, every page) call `page.cleanup()` on that shared proxy while `PdfPageCanvas` is concurrently running `page.render()` / `getTextContent()` / `getAnnotations()`, destroying operator lists and font/image caches mid-render.
  2. **Cross-span search vs. highlight mismatch (`PdfViewerView.tsx:L36-L44, L288-L295` vs `PdfPageCanvas.tsx:L127-L167`):** `PdfViewerView` concatenates all page items with spaces (`parts.join(' ')`) and indexes `matchIndexOnPage` over the whole page string, whereas `PdfPageCanvas.highlightTextLayerMatches` only searches inside individual leaf `<span>` nodes. Any multi-word query spanning two PDF text runs reports matches in the toolbar (e.g., `1/5`) with *zero* visual highlights on the page, and desynchronizes `matchCounter` so subsequent `activeMatchOnPageIndex` values highlight the wrong occurrence.
  3. **Un-debounced sequential full-PDF scan (`PdfViewerView.tsx:L254-L310`):** Every keystroke triggers an immediate sequential `getPage` + `getTextContent` walk over all `1..pdfDoc.numPages` with no debounce and caches every page's full text in `textCache` unboundedly.
- **Why Worth Fixing (or Leaving Alone):** Textbooks are the primary PDF workload in Trillis; tearing down shared `PDFPageProxy` state causes intermittent blank/corrupt pages during initial load and search, while broken multi-word highlighting undermines study usability. Removing `page.cleanup()` from `PdfViewerView` (letting `PdfPageCanvas` / `doc.cleanup()` own lifecycle), debouncing search (e.g., 180–250 ms), and unifying per-span or range-based match indexing fixes all three cleanly.
- **Cross-Track Pings:** None

### [T3B-09] `PdfPageCanvas` stale `measuredSize` on zoom/rotate, permanently blank visible pages after LRU eviction, and per-page `IntersectionObserver` proliferation
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Location:** `src/components/viewer/pdf/PdfPageCanvas.tsx:L220-L272`, `src/components/viewer/pdf/PdfPageCanvas.tsx:L326-L330`, `src/components/viewer/pdf/PdfPageCanvas.tsx:L419-L420`, `src/components/viewer/pdf/PdfViewerView.tsx:L228-L251`, `src/components/viewer/pdf/PdfViewerView.tsx:L583-L605`
- **Category:** Performance
- **Evidence & Failure Mode:** Three virtualization defects break multi-page PDF viewing:
  1. **Stale `measuredSize` after zoom/rotation (`PdfPageCanvas.tsx:L220, L419-L420`):** `measuredSize` is stored in state and only overwritten when `shouldRender` is true. Changing `scale`, `rotation`, or `pdfDoc` never clears `measuredSize`, so previously visited off-screen pages keep their old pixel dimensions (e.g., 200%-zoom unrotated boxes while the user is at 50% zoom or 90° rotation), corrupting `scrollHeight`, breaking `scrollToPage`, and causing severe scroll jumps when scrolling back.
  2. **Permanent blank visible pages after LRU eviction (`PdfPageCanvas.tsx:L237-L272, L326-L330`):** When zoomed out (25%–50%) so >7 pages intersect the viewport + `300px` `rootMargin`, the 8th page evicts page 1 (`setIsEvicted(true)`). Only `pageNumber === currentPage` recovers (`L263`), leaving other evicted-but-visible pages permanently stuck on the `"Page N"` placeholder because `IntersectionObserver` does not re-emit until the node exits and re-enters the viewport (and if `currentPage` itself is evicted, `L263` triggers an eviction ping-pong).
  3. **Per-page `IntersectionObserver` & unthrottled O(N) scroll reads (`PdfPageCanvas.tsx:L237`, `PdfViewerView.tsx:L231-L245, L583`):** Every page mounts its own `new IntersectionObserver(...)` (e.g., 400 observers + 400 `<canvas>` elements for a 400-page PDF), and `PdfViewerView`'s unthrottled `scroll` listener reads `el.offsetTop` on every page in `pageElements` on every scroll event.
- **Why Worth Fixing (or Leaving Alone):** Directly breaks zoom-out reading, rotation, and scroll stability on long course textbooks. Storing unscaled intrinsic page dimensions (multiplying by `scale` at render time), consolidating to a single shared `IntersectionObserver` in `PdfViewerView` with priority around `currentPage` (instead of blindly evicting currently visible pages), and rAF-throttling scroll tracking resolves all three with contained blast radius.
- **Cross-Track Pings:** None

### [T3B-10] PPTX unbounded `<p:grpSp>` recursion DoS, duplicate React keys across groups, and eager rendering of all slide thumbnails
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Location:** `src/components/viewer/slides/pptxParser.ts:L978-L1034`, `src/components/viewer/slides/pptxParser.ts:L1085-L1123`, `src/components/viewer/slides/pptxParser.ts:L1217-L1224`, `src/components/viewer/slides/SlideCanvas.tsx:L166-L168`, `src/components/viewer/slides/SlideDeckViewerView.tsx:L541-L580`
- **Category:** Security
- **Evidence & Failure Mode:** Three issues affect `.pptx` stability and performance:
  1. **Unbounded recursion DoS (`pptxParser.ts:L997-L1034`):** `parseSpTree` recursively awaits itself on `<p:grpSp>` with no depth limit. A crafted <100 KB `.pptx` containing thousands of nested `<p:grpSp>` tags triggers stack overflow / async microtask exhaustion. (The same unbounded tree recursion exists in `epubParser.ts:L196, L244` TOC traversal and `usePdfDocument.ts:L83` `normalizeOutlineTree`.)
  2. **Duplicate React `key` collisions (`pptxParser.ts:L1087, L1119, L1219` & `SlideCanvas.tsx:L421`):** Fallback IDs (`sp-${elements.length}`, `pic-${elements.length}`, `tbl-${elements.length}`) are generated against the *local* `elements` array of each recursive `parseSpTree` call, and `cNvPr id` values are not guaranteed unique across groups. Flattening nested groups (`L1032`) produces duplicate `el.id` keys, triggering React reconciliation bugs and missing/swapped shapes.
  3. **Eager rendering of every slide thumbnail (`SlideDeckViewerView.tsx:L541-L580`):** The thumbnail strip is always mounted in the DOM (merely collapsed via `max-h-0 opacity-0` when closed), mounting a full `<SlideCanvas>` subtree for *every* slide on initial deck load. Opening an 80-slide lecture deck renders 81 full SVG/table/image slide DOM trees (thousands of DOM nodes + eager image decode) even if the user never opens Thumbnails.
- **Why Worth Fixing (or Leaving Alone):** Guarding recursion depth (e.g., max depth 32 across PPTX/EPUB/PDF trees), using a slide-scoped monotonic element key counter, and mounting thumbnail `<SlideCanvas>` items only when `thumbnailsOpen` is true are low-risk, isolated fixes with immediate security and memory/FPS payoff.
- **Cross-Track Pings:** None

### [T3B-11] Mobile pinch-zoom focal drift & flexbox `overflow-auto` top/left clipping across `SlideDeckViewerView`, `PdfViewerView`, and `DocxViewerView`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/components/viewer/slides/SlideDeckViewerView.tsx:L408-L438`, `src/components/viewer/pdf/PdfViewerView.tsx:L360-L373`, `src/components/viewer/document/DocxViewerView.tsx:L417-L430`, `src/components/viewer/document/DocxViewerView.tsx:L615-L634`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** Two mobile zoom/pan defects break zoomed viewing:
  1. **Unreachable top/left slide edges when zoomed (`SlideDeckViewerView.tsx:L411-L413`):** The slide viewport container applies `flex items-center justify-center` even in manual zoom mode (`overflow-auto`). In CSS Flexbox, `items-center justify-center` on a scroll container overflows symmetrically into negative scroll coordinates when the child exceeds the container, clipping the top and left edges of a zoomed slide (150%–250%) so users cannot scroll to them (the inner `m-auto` at `L427` only safely centers when `items-center justify-center` are omitted in `manual` mode).
  2. **Pinch-commit scroll jump & uncancelled rAF (`PdfViewerView.tsx:L365-L373`, `DocxViewerView.tsx:L422-L430` via `src/hooks/useTouchPinchZoom.ts:L179, L234`):** On pinch end, `useTouchPinchZoom` schedules untracked `requestAnimationFrame` scroll-recentering callbacks that are never cancelled on unmount/disable. In `PdfViewerView`, `pagesWrapperEl` (`L582`) recalculates page dimensions asynchronously via `PdfPageCanvas` after `setCustomScale`, so the single-rAF scroll adjustment runs before pages finish resizing, jumping the viewport away from the pinched region.
- **Why Worth Fixing (or Leaving Alone):** Directly impacts mobile/tablet study workflows (375px–768px) where zooming into lecture slides and PDFs is essential. Removing `items-center justify-center` in manual zoom mode (keeping `m-auto`) is a 1-line CSS fix; coordinating with T4A to cancel `useTouchPinchZoom`'s rAFs on cleanup and fixing `PdfPageCanvas` synchronous scaled sizing (`T3B-09`) eliminates focal-point jumps.
- **Cross-Track Pings:** `@t4a-study` (`src/hooks/useTouchPinchZoom.ts:L179, L234` schedules untracked `requestAnimationFrame` callbacks without cleanup cancellation).

### [T3B-12] `PdfViewerView.js` 522.32 kB monolithic chunk, full-PDF RAM duplication, and `MaterialViewerModal.test.tsx` baseline timeout failure
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Location:** `src/components/viewer/pdf/pdfWorkerSetup.ts:L1-L14`, `src/components/viewer/pdf/usePdfDocument.ts:L2-L8`, `src/components/viewer/pdf/usePdfDocument.ts:L242-L256`, `src/components/viewer/pdf/PdfPageCanvas.tsx:L2-L10`, `src/components/__tests__/MaterialViewerModal.test.tsx:L197-L235`
- **Category:** Performance
- **Evidence & Failure Mode:**
  1. **522.32 kB chunk warning (`00-baseline-metrics.md` §5):** `pdfjs-dist` (~490 kB minified) is statically imported at the top of `pdfWorkerSetup.ts:L1`, `usePdfDocument.ts:L2`, and `PdfPageCanvas.tsx:L2`, fusing the entire PDF runtime into `PdfViewerView.js` (`522.32 kB` / `157.56 kB` gzip) and delaying initial render of `PdfViewerView`'s loading shell until the entire chunk downloads and evaluates.
  2. **Peak RAM duplication on stored PDFs (`usePdfDocument.ts:L242-L249`):** Even though `useStoredFileLoader.ts:L117` already allocates `source.blobUrl` for stored PDFs, `usePdfDocument.ts:L243` reads the entire `source.blob` into a contiguous `Uint8Array` via `blobToUint8Array` and hands `data: bytes` to `pdfjs-dist` (which transfers/clones it to the worker), spiking memory 2–3× for large textbook PDFs.
  3. **Root cause of `MaterialViewerModal.test.tsx` baseline failure (`00-baseline-metrics.md` §3):** Test #2 (`renders uploaded PDF via PdfViewerView...`, `L197-L235`) is the first test to resolve `React.lazy(() => import('@/components/viewer/pdf/PdfViewerView'))` (`viewerRegistry.ts:L31`) and asserts `await screen.findByTestId('pdf-page-1')` (`L221`) with Testing Library's default 1,000 ms timeout. Under 81-file parallel Vitest execution (`117.96s` suite), cold module-graph transformation of the monolithic `PdfViewerView` tree + `fake-indexeddb` + async `usePdfDocument` exceeds 1,000 ms (whereas `PdfViewerView.test.tsx`, which imports `PdfViewerView` statically, passes).
- **Why Worth Fixing (or Leaving Alone):** Lazily loading `pdfjs-dist` behind a dynamic `loadPdfJs()` helper (keeping it out of `vite.config.ts` `manualChunks` per `docs/CODE_QUALITY.md` §2) splits `PdfViewerView.js` down to ~30 kB so the modal shell renders immediately, eliminates the Vite >500 kB chunk warning, and pairing it with an explicit timeout (or lazy preload) in `MaterialViewerModal.test.tsx` restores green CI on `main`.
- **Cross-Track Pings:** `@t3a-security` (`src/components/viewer/useStoredFileLoader.ts:L106-L117` PDF `blobUrl` reuse), `@t4a-study` (overall bundle chunking alongside `index.js`), `@t6-hygiene` (`src/components/__tests__/MaterialViewerModal.test.tsx:L221` baseline test failure).

### [T3B-13] Main-thread double-decompression of full ZIP archives (up to 200 MB) and missing mid-stream `AbortSignal` checks
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Location:** `src/components/viewer/document/docxSanitize.ts:L72-L136`, `src/components/viewer/document/epubParser.ts:L295-L370`, `src/components/viewer/slides/pptxParser.ts:L519-L587`
- **Category:** Performance
- **Evidence & Failure Mode:** `docxSanitize.ts`, `epubParser.ts`, and `pptxParser.ts` all disable `@zip.js/zip.js` Web Workers (`zip.configure({ useWebWorkers: false })`), stream-decompress every single archive entry on the main UI thread solely to verify the 100 MB cap, and then decompress entries a *second* time to read XML/media (for DOCX, `docx-preview` runs JSZip over the full archive again). On a 20 MB image-heavy `.pptx` or `.epub` (80 MB uncompressed), this performs ~160 MB of main-thread JS decompression. Furthermore, `epubParser.ts:L358-L369` and `pptxParser.ts:L575-L586` only call `assertNotAborted()` *after* each entry finishes streaming (not inside `WritableStream.write(chunk)`), and `validateDocxArchive` (`docxSanitize.ts:L72`) accepts no `AbortSignal` at all—so closing the viewer mid-load cannot cancel an active large-entry decompression.
- **Why Worth Fixing (or Leaving Alone):** Checking `signal?.aborted` inside `write(chunk)` (and threading `AbortSignal` into `validateDocxArchive`) is trivial and immediately fixes UI hangs on modal close; for EPUB/PPTX, replacing the two-pass decompression with a single bounded-stream reader helper (shared with `workbookParser.ts` per `T3B-01`) halves CPU time and eliminates redundant decompression.
- **Cross-Track Pings:** None

### [T3B-14] LibreOffice `.ods` styled trailing empty cells/rows bypass trimming, inflating small sheets to 10,000 × 100 and 1M style entries
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/viewer/spreadsheet/odsParser.ts:L402-L465`, `src/components/viewer/spreadsheet/odsParser.ts:L475-L498`
- **Category:** Performance
- **Evidence & Failure Mode:** LibreOffice Calc routinely saves trailing empty columns (`table:number-columns-repeated="1024"`) and trailing empty rows (`table:number-rows-repeated="1048576"`) with a default `table:style-name` (e.g., `ce1` / `Default`). Because `odsParser.ts:L429-L435` stops trimming trailing empty `colRuns` whenever `colRuns[last].style` is truthy, styled blank columns expand `cells` to `MAX_SPREADSHEET_COLS` (100), which makes `isEmpty` (`L457`) `false`, which in turn prevents `L463-L465` from trimming trailing blank rows. A small 15-row Calc sheet silently inflates to `10,000 × 100` blank cells, allocates 1,000,000 keys in `cellStyles` (`L490-L495`), and displays a misleading `"Capped at 10,000 × 100"` warning. Additionally, `L402-L422` records only one merge at `currentRowCursor` when a merged cell occurs inside a `rowRepeat > 1` row.
- **Why Worth Fixing (or Leaving Alone):** Affects everyday `.ods` files exported from LibreOffice Calc, causing multi-second parse delays and 100+ MB heap spikes on tiny spreadsheets. Trimming trailing empty `colRuns` with large `repeat` counts (or empty values carrying no visible fill/border) and bounding repeated styled-blank expansion fixes real-world `.ods` previews cleanly.
- **Cross-Track Pings:** None

### [T3B-15] `pptxParser` skips URI-decoding on `.rels` targets (breaking Arabic/Unicode & spaced filenames) and drops `headArrow` / polygon gradients
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/viewer/slides/pptxParser.ts:L126-L143`, `src/components/viewer/slides/pptxParser.ts:L781`, `src/components/viewer/slides/pptxParser.ts:L828-L836`, `src/components/viewer/slides/pptxParser.ts:L1013-L1022`, `src/components/viewer/slides/SlideCanvas.tsx:L193-L212`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. **Broken Unicode/Arabic & percent-encoded media/slide targets (`pptxParser.ts:L126-L143`):** Unlike `epubParser.ts:L91`, `resolveArchivePath` never calls `decodeURIComponent` on relationship `Target` paths. PowerPoint/Keynote decks with spaces or Arabic/Unicode characters in media or part paths (e.g., `../media/Slide%201.png` or `../media/%D8%B5%D9%88%D8%B1%D8%A9.png`) fail `entriesByPath.get(rel.target)` and silently drop slide images and layouts.
  2. **Rendering/geometry edge cases:** `pptxParser.ts:L1013-L1019` divides by `Math.max(1, cwExt)` when `chExt` `cx="0"` while preserving `offsetScale.sx`, distorting grouped child offsets; `L781` computes `(angRaw / 60_000 + 90) % 360` without normalizing negative angles; `SlideCanvas.tsx:L193-L198` never renders `headArrow` (even though `pptxParser.ts:L834` parses it); and `L206-L211` collapses gradient fills on polygons (`triangle`, `diamond`, arrows) to `stops[0].color`.
- **Why Worth Fixing (or Leaving Alone):** Percent-encoded UTF-8 paths are a direct Goal 11 (Arabic/Unicode) readiness defect for `.pptx` lecture slides; adding safe `decodeURIComponent` fallback + angle normalization + `headArrow` rendering is small and isolated.
- **Cross-Track Pings:** None

### [T3B-16] `VideoPlayerView` & `MediaControlBar` mobile/codec defects (touch-stuck scrim, silent video-codec drop to Audio UI, stale `audioOnly`, `mousedown`-only menus)
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/viewer/player/VideoPlayerView.tsx:L130-L141`, `src/components/viewer/player/VideoPlayerView.tsx:L238-L280`, `src/components/viewer/player/VideoPlayerView.tsx:L319-L328`, `src/components/viewer/player/MediaControlBar.tsx:L85`, `src/components/viewer/player/MediaControlBar.tsx:L309`, `src/components/viewer/player/PlaybackSpeedMenu.tsx:L44`, `src/components/viewer/player/useMediaPlayback.ts:L157-L174`
- **Category:** UX-A11y
- **Evidence & Failure Mode:** Four concrete media player defects:
  1. **Touch-stuck overlay scrim (`VideoPlayerView.tsx:L270-L280`):** On mobile/tablet touchscreens, tapping a control inside `video-controls-scrim` fires synthetic `onMouseEnter` (`scrimHovered = true`) with no subsequent `onMouseLeave`, permanently pinning `showOverlay = true` so the dark gradient scrim never auto-hides during playback.
  2. **Silent video-codec failure misclassified as audio-only (`VideoPlayerView.tsx:L130-L141`):** `inspectVideoTracks` checks only `videoWidth === 0 && videoHeight === 0` for non-`.ogv` files. When a browser plays an `.mp4`/`.mov` with an unsupported video codec (e.g., HEVC/H.265 on Chromium Linux) that still has a playable audio track, `VideoPlayerView` silently hands off to `AudioPlayerView` (`"Audio Material"`) with zero notice that the video track failed to decode.
  3. **Stale `audioOnly` state (`VideoPlayerView.tsx:L319`):** `audioOnly` is never reset when `srcUrl` changes if a caller reuses `VideoPlayerView` without changing `key`.
  4. **Outside-click & hidden shortcut popover (`MediaControlBar.tsx:L85, L309`, `PlaybackSpeedMenu.tsx:L44`, `useMediaPlayback.ts:L160, L169`):** Dismiss listeners attach to `mousedown` instead of `pointerdown` (unreliable on mobile touch); pressing `?` at `< lg` viewports sets `shortcutsOpen = true` while the popover is `hidden lg:block`, silently pinning video controls open; and `seek`/`seekBy` use `max = Infinity` when `duration` is `0` or `NaN`.
- **Why Worth Fixing (or Leaving Alone):** Directly fixes mobile video usability and prevents confusing silent video-track drops. Guarding hover with `e.pointerType !== 'touch'` (via `onPointerEnter`/`onPointerLeave`), switching outside-click to `pointerdown`, resetting `audioOnly` on `srcUrl`, and showing a subtle non-blocking banner on `.mp4`/`.mov` video-track handoff are low-risk targeted fixes.
- **Cross-Track Pings:** None

### [T3B-17] EPUB & DOCX search and Arabic/RTL defects (EPUB regex search with no highlight, DOCX double-counted matches, single-container `dir="auto"`)
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Location:** `src/components/viewer/document/EpubViewerView.tsx:L277-L288`, `src/components/viewer/document/EpubViewerView.tsx:L371-L379`, `src/components/viewer/document/EpubViewerView.tsx:L433-L440`, `src/components/viewer/document/DocxViewerView.tsx:L307-L323`, `src/components/viewer/document/DocxViewerView.tsx:L625`
- **Category:** i18n-RTL
- **Evidence & Failure Mode:**
  1. **EPUB search inaccuracies & missing highlights (`EpubViewerView.tsx:L282, L374`):** Strips HTML via `html.replace(/<[^>]+>/g, ' ')` *twice* per keystroke (in `onQueryChange` and in `chapterSearchMatches` `useMemo`). This fails on HTML entities (`&amp;`, `&nbsp;`, `&rsquo;`), caps matches at 1 per chapter, and renders zero in-chapter highlight or scroll-to-match—leaving students at the top of a long chapter with no visible match.
  2. **DOCX nested-element double-counting (`DocxViewerView.tsx:L307-L323`):** `hostEl.querySelectorAll('p, h1, h2, h3, h4, li, td, th')` selects *both* `<td>`/`<li>` and their inner `<p>` children, double-counting every table/list match in `searchMatchCount` and outlining whole blocks instead of matched substrings.
  3. **Arabic/RTL document directionality (`DocxViewerView.tsx:L625`, `EpubViewerView.tsx:L434`):** Placing `dir="auto"` only on the outer container determines direction solely from the *first strong directional character of the entire document/chapter*. An Arabic syllabus beginning with an English course code (e.g., `"CS101 — مقدمة في البرمجة"`) renders LTR across every Arabic paragraph instead of per-paragraph bidi (`dir="auto"` on block children or respecting EPUB `metadata.language` / `xml:lang`).
- **Why Worth Fixing (or Leaving Alone):** Directly advances Goal 11 (Arabic/RTL content support) and fixes user-visible search defects in long EPUB/DOCX readings. Precomputing decoded plain text per EPUB chapter (with DOM text-node highlighting), deduplicating nested DOCX block matches, and applying `dir="auto"` per block element (or respecting OPF `language`) is isolated and high-value.
- **Cross-Track Pings:** None

### [T3B-18] `ImageViewerView` cached-image `onLoad` race (broken Fit/pan bounds), unwindowed 10k-line SVG source, and dead `imageTransform.ts` exports
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Location:** `src/components/viewer/image/ImageViewerView.tsx:L138-L152`, `src/components/viewer/image/ImageViewerView.tsx:L312-L315`, `src/components/viewer/image/ImageViewerView.tsx:L380-L406`, `src/components/viewer/image/ImageViewerView.tsx:L431-L443`, `src/components/viewer/image/imageTransform.ts:L49-L90`
- **Category:** Performance
- **Evidence & Failure Mode:**
  1. **Cached-image `onLoad` race (`ImageViewerView.tsx:L431-L443`):** `naturalSize` is populated solely inside `onLoad`. When an `<img>` mounts with an already-cached resource (`el.complete && el.naturalWidth > 0`, e.g., toggling an `.svg` from `Preview` → `Source` → `Preview`, which unmounts and remounts `<img>` with the same `blobUrl`, or reopening a cached external image), browsers may not dispatch a fresh `load` event, leaving `naturalSize === null`, `contentSize = { width: 0, height: 0 }` (`L109`), `fitScale = 1` (`L124`), and broken Fit scaling and pan clamping.
  2. **Unwindowed SVG source rendering (`L312-L315, L380-L406`):** Switching an SVG near the 2 MB / 10,000-line cap to `Source` renders up to 10,000 syntax-highlighted `<div>` rows synchronously with no windowing.
  3. **Dead exports (`imageTransform.ts:L49-L53, L68-L89`):** `nextBackdrop`, `clampPan`, and `buildImageTransform` (and `ImageBackdrop` type) are unused at runtime since the `.viewer-dotted-canvas` redesign (confirmed in `00-baseline-metrics.md` §6).
- **Why Worth Fixing (or Leaving Alone):** Checking `imgRef.current?.complete && imgRef.current.naturalWidth > 0` in a layout effect on mount/tab-switch is a 6-line fix that eliminates the broken SVG tab-switch zoom state; pruning dead `imageTransform.ts` exports keeps the module aligned with `docs/CODE_QUALITY.md` §4.
- **Cross-Track Pings:** `@t6-hygiene` (dead exports `nextBackdrop`, `clampPan`, `buildImageTransform` in `src/components/viewer/image/imageTransform.ts`).

### [T3B-19] Retain zero-dependency custom OOXML/ODF/EPUB parsers and local Vite PDF worker (Stability-vs-ROI boundary)
- **Severity:** S3
- **Disposition:** LEAVE-ALONE
- **Effort / Radius:** L — Cross-Cutting
- **Location:** `src/components/viewer/slides/pptxParser.ts:L1-L1409`, `src/components/viewer/spreadsheet/workbookParser.ts:L1-L567`, `src/components/viewer/spreadsheet/odsParser.ts:L1-L536`, `src/components/viewer/document/epubParser.ts:L1-L689`, `src/components/viewer/pdf/pdfWorkerSetup.ts:L1-L14`
- **Category:** Technique-ROI
- **Evidence & Failure Mode:** Four parser modules exceed `docs/CODE_QUALITY.md`'s 450-line soft limit (`pptxParser.ts` at 1,409 lines, `epubParser.ts` at 689 lines, `workbookParser.ts` at 567 lines, `odsParser.ts` at 536 lines), and `pdf.worker.min.mjs` emits a 1.27 MB static asset alongside `PdfViewerView.js`. A superficial audit might recommend replacing the custom parsers with SheetJS (`xlsx`, ~450 kB) / third-party PPTX/EPUB SDKs or offloading `pdf.worker.min.mjs` to a CDN.
- **Why Worth Fixing (or Leaving Alone):** **Leave alone** (do not replace with third-party parser suites or CDN workers). The existing custom parsers are already tested, lightweight, lazy-loaded behind `@zip.js/zip.js`, and avoid SheetJS's historical prototype-pollution/ReDoS CVE surface and bundle bloat; keeping `pdf.worker.min.mjs` local via Vite `?url` preserves offline local-first reliability and strict `worker-src 'self'` CSP on Cloudflare Pages. Apply only the targeted security/bounds/perf fixes in `T3B-01`–`T3B-18` (and optionally split pure helper modules out of `pptxParser.ts` only while touching it for `T3B-10`/`T3B-15`).
- **Cross-Track Pings:** None
