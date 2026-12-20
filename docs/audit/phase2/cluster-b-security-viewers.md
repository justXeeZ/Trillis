# Phase 2A-1 Verified Audit Report — Cluster B: Security, Hosting & Native Viewers (`T3A` + `T3B`)

> **Verifier:** `@verify-cluster-b` (Independent Adversarial Verification — Phase 2A-1)
> **Branch:** `audit-hardening` (from `main` @ `0cee11b`, `v2.12.0.a`)
> **Audited Phase 1B Inputs:** `docs/audit/phase1/t3a-security-hosting.md` (`17` raw) + `docs/audit/phase1/t3b-viewers-parsers.md` (`19` raw) = **`36` raw findings**
> **Verified Output:** **`39` kept cards** (`33` `CONFIRMED` + `3` `DOWNGRADED` + `3` new `SEAM-B*` cross-track catches; `0` `MERGED`, `0` `REJECTED`) — **`2` `S0` · `20` `S1` · `14` `S2` · `3` `S3`** (`37` `FIX-NOW`, `2` `LEAVE-ALONE`)

---

## Executive Summary

Every cited `file:line` across all 36 raw findings in `T3A` and `T3B`—plus shared cross-track viewer/sanitizer boundaries—was opened and verified directly against runtime source, `package.json`, `.github/workflows/deploy.yml`, `index.html`, `public/404.html`, and `docs/{CODE_QUALITY,DATA_MODEL,COMPONENTS}.md`. Both Phase 1B tracks showed high factual accuracy with zero fabricated citations, while adversarial verification recalibrated three inflated severities, corrected two subtle root-cause details, and uncovered **3 missed `T3A <-> T3B` cross-track seam defects (`SEAM-B1`..`SEAM-B3`)**:

1. **Severity Recalibrations (`3` `DOWNGRADED`):**
   - **`T3A-02` (`S0` → `S1`):** `<iframe sandbox="" srcDoc>` still enforces an opaque `null` origin and blocks JavaScript execution when `SANDBOX_CSP_META` is bypassed via `<html a="<head>">`; the concrete impact is outbound beacon/stylesheet exfiltration, in-frame phishing links, and Quirks Mode (`S1 High`, not `S0` XSS).
   - **`T3A-11` (`S1` → `S2`):** `NotebookViewerView` already enforces a 25 MB cap (`NotebookViewerView.tsx:L294`); unwindowed cell/output rendering on large log-heavy notebooks and missing `display_data` search indexing match `S2 Medium` (consistent with `T3B-13` and `T3B-14`).
   - **`T3B-02` (`S0` → `S1`):** `docx-preview@0.4.1` constructs OOXML DOM nodes programmatically rather than passing raw `<svg><animate>` HTML from `.docx` XML, making end-to-end `.docx` impact light-DOM CSS injection/UI-redressing (`word/styles.xml` → `<style>`) and external image beacons (`S1 High`, aligned with `T3A-03` and `T3B-04`), while the SVG/DOM denylist gaps remain valid defense-in-depth sanitizer flaws.
2. **Adversarial Corrections Inside Confirmed Cards:**
   - **`T3B-12`:** `MaterialViewerModal.test.tsx:L18-L68` *already* mocks `pdfjs-dist`, so dynamic `pdfjs-dist` loading fixes the 522.32 kB production chunk warning, whereas fixing the baseline Vitest failure specifically requires raising the 1,000 ms `findByTestId('pdf-page-1')` timeout under 81-file parallel contention.
   - **`T3A-08` / `T3A-12` / `T3B-15` / `T3B-18`:** Added `<meta name="referrer">` in `index.html` so GitHub Pages (`/Trillis/`, which ignores `public/_headers`) also protects `<video>`/`<audio>`/`pdfjs` `fetch()`; scoped `T3A-12` to exclude HTML wrapper hosts without breaking documented direct-media previews; extended `T3B-15` OPC `.rels` `decodeURIComponent` to `workbookParser.ts:L111-L132`; and pruned speculative 10k-line SVG source virtualization churn from `T3B-18`.
3. **New `T3A <-> T3B` Seam Bugs (`SEAM-B1`..`SEAM-B3`):** Unreachable `magicWarning` banners on real binary parse errors + omitted `SpreadsheetViewerView` wiring + 0-offset-only `%PDF-` sniffing (`SEAM-B1`, `S2`); global `blob:` allowlisting in `htmlSanitize.ts` leaking `<a href="blob:...">` into Markdown/Notebook alongside unused `text/html` `blob:` URLs in `useStoredFileLoader` and un-rewrapped blobs in `QuestionHeaderImage` (`SEAM-B2`, `S1`); and asymmetric CSS overlay, `mailto:`, and nested-block search bugs across Markdown, Notebook, EPUB, and DOCX (`SEAM-B3`, `S2`).

---

## Track Reconciliation Table

| Track | Raw | Confirmed | Downgraded (Kept) | Merged | Rejected | Verified Total (`Confirmed + Downgraded`) | Rejected/Merged Total (`Merged + Rejected`) | New Seam Bugs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **T3A** Core Security, Embeds, Math & Hosting/CI | `17` | `15` | `2` | `0` | `0` | **`17`** | **`0`** | — |
| **T3B** Binary/Media Viewer Engines & Parsers | `19` | `18` | `1` | `0` | `0` | **`19`** | **`0`** | — |
| **Cross-Track Seams (`T3A <-> T3B`)** | — | — | — | — | — | — | — | **`3`** (`SEAM-B1`..`SEAM-B3`) |
| **Cluster B Total** | **`36`** | **`33`** | **`3`** | **`0`** | **`0`** | **`36`** (`39` w/ Seams) | **`0`** | **`3`** |

*(Check: `T3A` `17 + 0 == 17`; `T3B` `19 + 0 == 19`. Combined kept cards = `39`: `2` `S0` [`T3A-01`, `T3B-01`], `20` `S1`, `14` `S2`, `3` `S3` [`1` `FIX-NOW`, `2` `LEAVE-ALONE`].)*

---

## Verified Findings — Track T3A (`T3A-01`..`T3A-17`)

### [T3A-01] Stored SVG previews and un-rewrapped `Blob.type` values expose same-origin `blob:` XSS on new-tab open
- **Status:** `CONFIRMED`
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/useStoredFileLoader.ts:L69-L72, L106-L139`, `src/components/viewer/image/ImageViewerView.tsx:L49-L50, L431-L436`
- **Root Cause:** `useStoredFileLoader.ts:L113-L117` mints a same-origin `blob:` URL (`image/svg+xml`) for stored `.svg` files and feeds `<img src={srcUrl}>` in `ImageViewerView.tsx:L433`, so opening the image in a new tab via context menu or middle-click/drag executes `<svg onload>`/`<script>` in the Trillis origin with full `localStorage` and `IndexedDB` access. Simultaneously, `L70` classifies using `record.mimeType || fileMime` while `L113-L115` preserves any non-empty, non-`octet-stream` `record.blob.type` un-rewrapped, allowing mismatched `record.blob.type` values (such as `text/html` on a raster record) to mint executable same-origin `blob:` URLs.
- **Recommended Direction:** Always re-wrap object-URL blobs with `new Blob([record.blob], { type: classified.effectiveMime })` so `record.blob.type` can never diverge from the validated viewer category. Render stored `.svg` `<img>` previews from a base64 `data:image/svg+xml;base64,...` URI (which browsers isolate inside an opaque `null` origin on new-tab navigation) instead of a same-origin `blob:` URL.

### [T3A-02] `buildSandboxedHtmlSrcDoc` regex `<head>` injection bypass disables HTML viewer sandbox CSP *(DOWNGRADED: S0 → S1)*
- **Status:** `DOWNGRADED` (`S0` → `S1`; `<iframe sandbox="">` still blocks JS execution and same-origin storage access)
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/lib/htmlSanitize.ts:L103-L119`, `src/components/viewer/web/WebMarkupViewerView.tsx:L58-L61, L180-L186`
- **Root Cause:** `buildSandboxedHtmlSrcDoc` locates `<head>` using `/<!--[\s\S]*?-->|<head(?:\s[^>]*)?>/gi`, ignoring HTML tag attributes and raw-text elements (`<title>`, `<style>`), so payloads like `<html data-x='<head>'>` splice `SANDBOX_CSP_META` inside an attribute literal and produce zero CSP `<meta>` element in the parsed DOM. Without that CSP active, `<iframe sandbox="" srcDoc>` still blocks scripts, but permits arbitrary outbound `<img src>`/CSS tracking beacons, external stylesheets, and in-frame `<a href>` phishing navigation, while prepending `<meta>` before `<!DOCTYPE html>` on `<head>`-less HTML5 documents (`L118`) forces Quirks Mode.
- **Recommended Direction:** Parse `rawHtml` via inert `new DOMParser().parseFromString(rawHtml, 'text/html')`, strip `<base>` tags, and prepend a DOM-created `<meta http-equiv="Content-Security-Policy">` element (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none';`) as `doc.head.firstChild`. Serialize as `'<!DOCTYPE html>\n' + doc.documentElement.outerHTML` to eliminate regex/HTML5 parser differentials and preserve Standards Mode.

### [T3A-03] `sanitizeViewerHtml` allows full-viewport inline `style` overlays/beacons and DOM clobbering, and `markdownRenderer` mutates HTML post-DOMPurify
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/lib/htmlSanitize.ts:L8-L39, L42-L101`, `src/components/viewer/markdown/markdownRenderer.ts:L153-L196, L319-L336`
- **Root Cause:** `sanitizeViewerHtml` leaves inline `style` attributes untouched (`position:fixed;inset:0;z-index:999999;background:url(...)`), omits `SANITIZE_NAMED_PROPS: true` (allowing `id`/`name` DOM clobbering), and leaves `<area href>` and `<video poster>` unguarded when `.md` and `.ipynb` HTML mounts in the host DOM. Furthermore, `markdownRenderer.ts:L153-L196, L331-L334` extracts `$...$` placeholders before `marked` parses URLs/attributes and string-replaces raw KaTeX HTML *after* `DOMPurify.sanitize()`, injecting unescaped quotes and `>` inside attributes whenever `$...$` occurs inside a URL query, link title, or HTML attribute.
- **Recommended Direction:** Tokenize math via a `marked` inline/block tokenizer extension (or substitute math placeholders strictly inside parsed DOM `Text` nodes before/within `DOMPurify`) so zero string mutation occurs post-`DOMPurify`. Enable `SANITIZE_NAMED_PROPS: true`, forbid `<area>`/`<video>`/`<audio>`/`<track>`, and run all `[style]` attributes through a shared CSS property allowlist/scrubber (`SEAM-B3`) blocking `position: fixed`/`sticky`, `url()`, and `image-set()`.

### [T3A-04] External embed `<iframe>` in `ViewerEmbedContent` lacks `sandbox`, exposing top-navigation hijack, modals, and drive-by downloads
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/components/viewer/ViewerEmbedContent.tsx:L227-L245`, `src/lib/embedResolver.ts:L237-L321`
- **Root Cause:** `ViewerEmbedContent.tsx:L227-L245` mounts `<iframe src={embedUrl}>` with no `sandbox` attribute (contradicting `docs/CODE_QUALITY.md:L52`), while `embedResolver.ts:L282-L321` permits arbitrary third-party `*.sharepoint.com/.../_layouts/15/{embed,doc}.aspx` URLs verbatim. Any embedded tenant or compromised provider page can navigate `window.top.location`, spawn blocking `alert()`/`prompt()` dialogs, or trigger automatic drive-by downloads.
- **Recommended Direction:** Add `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"` to `<iframe ...>` in `ViewerEmbedContent.tsx:L227`, denying `allow-top-navigation*`, `allow-modals`, `allow-downloads`, and `allow-popups-to-escape-sandbox` while keeping YouTube, Vimeo, Google Drive/Docs, and OneDrive functional. Update `docs/CODE_QUALITY.md:L52` concurrently so documentation reflects the exact provider sandbox token set.

### [T3A-05] `ImageLightboxModal` and `ViewerErrorCard` expose raw `blob:` `"Open in new tab"` links and unvalidated `externalUrl` anchors
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/components/viewer/ImageLightboxModal.tsx:L66-L80`, `src/components/viewer/shared/ViewerErrorCard.tsx:L45-L59`, `src/components/viewer/image/ImageViewerView.tsx:L414-L419`
- **Root Cause:** `ImageLightboxModal.tsx:L66-L80` wraps stored assessment `blob:` URLs from `QuestionHeaderImage` as `ExternalDirectViewerSource` (`{ kind: 'external-direct', url: 'blob:...' }`), which `ImageViewerView.tsx:L418` forwards as `externalUrl` to `ViewerErrorCard` whenever image decoding fails (`onError`). `ViewerErrorCard.tsx:L45-L59` renders `<a href={externalUrl} target="_blank">` without `normalizeSafeHttpUrl(externalUrl)`, exposing a raw `blob:` `"Open in new tab"` link on stored files and leaving `ViewerErrorCard` unguarded against non-HTTP(S) schemes.
- **Recommended Direction:** Guard `ViewerErrorCard.tsx:L45` with `const safeExternalUrl = normalizeSafeHttpUrl(externalUrl)` so non-HTTP(S) and `blob:` URLs never render an external anchor. In `ImageLightboxModal.tsx` (or `ImageViewerView.tsx:L418`), suppress `externalUrl` whenever `srcUrl.startsWith('blob:')` so broken stored assessment images never masquerade as external web links.

### [T3A-06] One-way active-markup MIME check, Windows trailing-dot/`.xht` bypass, and `user@host` URL spoofing in `materialValidation.ts`
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/lib/materialValidation.ts:L5-L30, L50-L83, L255-L259, L292-L316, L355-L369`
- **Root Cause:** `validateMaterialFile` (`L308-L316`) checks `ACTIVE_MARKUP_MIME_TYPES` against allowed extensions but never checks `ACTIVE_MARKUP_EXTENSIONS` in reverse (accepting `probe.svg` or `payload.html` with `type: "image/png"`), while `extractExtension` (`L255-L259`) returns `"."` on `"malware.exe."` (bypassing `DANGEROUS_EXTENSIONS_SET`, which also omits `.xht`). In addition, `isSafeHttpUrl` (`L355-L365`) accepts credentialed URLs like `https://ocw.mit.edu@attacker.example/file.pdf`, enabling hostname spoofing in truncated link previews.
- **Recommended Direction:** Strip trailing dots and spaces before extracting extensions, add `.xht` to `DANGEROUS_EXTENSIONS` and `BLOCKED_INLINE_EXTENSIONS`, and enforce bidirectional extension↔MIME matching when `ACTIVE_MARKUP_EXTENSIONS.has(ext)` and `normalizedMime` is non-empty/non-`octet-stream`. Reject URLs with `parsed.username || parsed.password` inside `isSafeHttpUrl` (and reuse `isSafeHttpUrl` in `src/types/course.ts` URL schemas).

### [T3A-07] Supply-chain CVEs: production `zod <4.6.6` memory-exhaustion DoS (`GHSA-mrhx-c7xc-m3w5`) and critical `vitest`/`tinypool` advisories
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Verified Location:** `package.json:L27, L51`, `src/components/viewer/markdown/notebookTypes.ts:L44-L94`
- **Root Cause:** `npm audit` confirms 6 vulnerabilities (1 High in production, 3 Critical + 1 Moderate + 1 Low in dev/CI): production `zod@^3.25.0` (`<4.6.6`, `GHSA-mrhx-c7xc-m3w5`) can exhaust memory validating oversized collections on untrusted 25–50 MB user imports (`.course.json`, `.course.zip`, `.assessment.json`, backups, and unbounded `cells`/`outputs` arrays in `notebookTypes.ts:L49, L93`). Meanwhile, `vitest@^3.1.4` pulls in vulnerable `tinypool <=2.1.1` / `@vitest/mocker <4.1.12`, alongside vulnerable `cross-spawn` and `minimatch` transitive ranges.
- **Recommended Direction:** Upgrade `zod` to `^4.6.7` in lockstep with the clean-break v3 schema wave (`CHARTER.md` §1.4) and add explicit `.max()` collection caps to `NotebookDocumentSchema` (`cells`, `outputs`, `traceback`). Upgrade `vitest` (and transitive `cross-spawn`/`minimatch` via `npm audit fix` / lockfile refresh) and add `npm audit --omit=dev --audit-level=high` to CI.

### [T3A-08] Missing `public/_headers` (CSP & security headers), missing `public/_redirects`, and `pdfjs-dist` `isEvalSupported` gap block Goal 6
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Cross-Cutting
- **Verified Location:** `index.html:L8-L40`, `vite.config.ts:L6-L28`, `src/components/viewer/pdf/usePdfDocument.ts:L245-L256`
- **Root Cause:** `public/` lacks Cloudflare Pages `_headers` and `_redirects`, shipping zero HTTP `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options`, or `Permissions-Policy` (and `index.html` lacks `<meta name="referrer">`, leaving GitHub Pages `/Trillis/` `<video>`, `<audio>`, and `pdfjs` `fetch()` requests unprotected). Two runtime blockers would also break strict CSP today: two unhashed inline `<script>` blocks in `index.html:L8-L39` and `usePdfDocument.ts:L245-L256` omitting `isEvalSupported: false` (`pdfjs-dist` defaults to `new Function(...)`).
- **Recommended Direction:** Author `public/_headers` (strict CSP without `'unsafe-eval'`, SHA-256 hash for the pre-paint theme script, `worker-src 'self'`, allowlisted `frame-src` providers, `nosniff`, `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`), add `<meta name="referrer" content="strict-origin-when-cross-origin" />` to `index.html` for GitHub Pages parity, and pass `isEvalSupported: false` in `usePdfDocument.ts:L245-L256`. Add `public/_redirects` routing SPA paths to `/index.html 200` while excluding `/api/*` and static asset prefixes (`/assets/*`, `/sample-courses/*`, `/screenshots/*`).

### [T3A-09] `public/404.html` hardcodes `keep = 1` and `index.html` SPA redirect decoder corrupts multi-param queries and slashless base paths
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Verified Location:** `public/404.html:L3-L10`, `index.html:L8-L24`, `vite.config.ts:L7`
- **Root Cause:** `public/404.html:L5` hardcodes `keep = 1` (assuming `/Trillis/`) even when `VITE_BASE_PATH=/`, breaking static 404 deep-link redirects on root-path builds or `vite preview`. In `index.html:L9-L23`, `.split('&').map(...).join('?')` converts every raw `&` into `?`, `l.pathname.slice(0, -1)` truncates the last character of slashless pathnames (`/Trillis?/course/cs101` → `/Trilli/course/cs101`), and `.replace(/^\/+/, '/')` misses leading backslashes.
- **Recommended Direction:** Derive `keep` dynamically from `VITE_BASE_PATH` during build (or move the decoder into an external module/Vite-transformed HTML script) so both `/` (`keep = 0`) and `/Trillis/` (`keep = 1`) work identically. Fix `index.html:L11-L20` to replace only the first `&` with `?`, strip trailing slashes via `l.pathname.replace(/\/$/, '')`, and normalize leading `[\\/]+` to `'/'`.

### [T3A-10] `deploy.yml` publishes to production without `lint`, `test`, E2E, or dual-base-path checks, and no `pull_request` CI workflow exists
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Verified Location:** `.github/workflows/deploy.yml:L1-L56`, `package.json:L6-L14`, `vite.config.ts:L29-L35`
- **Root Cause:** `.github/workflows/deploy.yml` triggers only on `push` to `main` and runs only `npm ci` + `npm run build` (`tsc -b && vite build`), with zero `pull_request` workflow and zero execution of `npm run lint`, `npm run test`, `tests/e2e`, `npm audit`, or dual `VITE_BASE_PATH` (`/` and `/Trillis/`) builds. Consequently, `main` currently deploys cleanly while 7 unit tests and 26 E2E tests (including `materialsAndSecurity.e2e.tsx`) fail (`00-baseline-metrics.md` §2–§3).
- **Recommended Direction:** Add `.github/workflows/ci.yml` on `pull_request` and gate `deploy.yml` on `npm run typecheck` (including `tests/e2e`), `npm run lint`, `npm run test`, E2E Vitest, `npm audit --omit=dev --audit-level=high`, and dual `VITE_BASE_PATH=/` + `VITE_BASE_PATH=/Trillis/` builds once baseline test failures are repaired. Wire `"test:e2e"` into `package.json` scripts so local and CI verification commands match.

### [T3A-11] `NotebookViewerView` bypasses `useStoredFileLoader`'s 2 MB guard up to 25 MB and mounts unbounded cells/outputs *(DOWNGRADED: S1 → S2)*
- **Status:** `DOWNGRADED` (`S1` → `S2`; `.ipynb` files are already capped at 25 MB, making unpaginated log-heavy notebooks and `display_data` search omissions a moderate `S2` perf/consistency issue)
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/useStoredFileLoader.ts:L19-L24, L91-L104`, `src/components/viewer/markdown/NotebookViewerView.tsx:L289-L309, L332-L356, L567-L625`
- **Root Cause:** `useStoredFileLoader.ts:L22, L98` sets `textTooLarge = true` for `'notebook'` above `2 MB`, but `NotebookViewerView.tsx:L289-L304` ignores `textTooLarge`, re-reads up to `25 MB`, parses JSON/Zod synchronously, and mounts every cell, output, and syntax-highlighted line into the DOM at once without cell/output/line caps in `Preview` mode. Additionally, `matchingCellIndices` (`L332-L356`) searches `cell.source`, `stream`, and `error` outputs while ignoring `display_data` and `execute_result` (`text/plain` / `text/html`).
- **Recommended Direction:** Remove `'notebook'` from `TEXT_READ_CATEGORIES` in `useStoredFileLoader.ts` so `NotebookViewerView` owns its single `25 MB` byte limit cleanly, and enforce progressive cell rendering ("Show remaining cells") plus per-cell code/output line truncation in `Preview` mode. Include `display_data` and `execute_result` text in `matchingCellIndices` so notebook search finds all visible outputs.

### [T3A-12] Suffix-based `direct-*` URL classification in `embedResolver` misclassifies GitHub/GitLab/Dropbox HTML wrapper URLs as raw binaries
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/lib/embedResolver.ts:L496-L536`, `src/components/viewer/ViewerEmbedContent.tsx:L270-L331`
- **Root Cause:** `resolveEmbedUrl` (`embedResolver.ts:L496-L536`) classifies any `https://` URL whose pathname ends in `.pdf`, `.mp4`/`.webm`/`.mov`/`.m4v`, `.mp3`/`.wav`/`.m4a`/`.ogg`, or `.png`/`.jpg`/`.jpeg`/`.webp`/`.gif` as `embeddable: true`. Common course links pointing to HTML viewer wrapper pages—such as `https://github.com/<org>/<repo>/blob/<branch>/notes.pdf`, `https://gitlab.com/.../-/blob/.../diagram.png`, and `https://www.dropbox.com/s/<id>/slides.pdf?dl=0`—are misrouted into `PdfViewerView` or `ImageViewerView` and fail on CORS/HTML payloads instead of opening cleanly as external links.
- **Recommended Direction:** Preserve documented in-app direct media/PDF previews (`docs/DATA_MODEL.md:L48-L49`), but exclude known HTML wrapper hosts/paths (`github.com/*/*/blob/*`, `gitlab.com/*/-/blob/*`, `dropbox.com/*` unless `dl=1` or `raw=1`) before suffix matching in `embedResolver.ts` (or rewrite Dropbox `?dl=0`/GitHub `/blob/` only if explicitly desired, defaulting safely to `embeddable: false`). Pair with document-level `Referrer-Policy: strict-origin-when-cross-origin` (`T3A-08`) so direct media fetches never leak full app route/query paths.

### [T3A-13] `ViewerEmbedContent` 10s timeout drifts from documented 5s behavior and is suppressed when blocked frames fire `onLoad`
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/components/viewer/ViewerEmbedContent.tsx:L14, L80-L99, L121-L124, L227-L234`
- **Root Cause:** `DEFAULT_EMBED_LOAD_TIMEOUT_MS` is `10000` (`L14`), drifting from the `5s` timeout documented in `docs/DATA_MODEL.md:L49` and `docs/COMPONENTS.md:L87`. More importantly, cross-origin iframes blocked by `X-Frame-Options`, `CSP: frame-ancestors`, or SSO walls (`accounts.google.com`, `login.microsoftonline.com`) never fire `error` and fire `onLoad` immediately on the browser's internal error frame—setting `loaded = true` (`L233`) and permanently suppressing `showTimeoutBanner` on restricted Google Drive/Docs and authkey-bearing OneDrive embeds.
- **Recommended Direction:** Set `DEFAULT_EMBED_LOAD_TIMEOUT_MS = 5000` to match the spec, and render a subtle persistent `"Trouble viewing? Open in new tab"` helper bar on all cloud-document iframes (`google-drive` and `onedrive`) rather than only `sharepoint.com` / authkey-less OneDrive links. Keep YouTube/Vimeo video stages uncluttered unless a timeout or error actually occurs.

### [T3A-14] Missing `dir="ltr"` bidi isolation on KaTeX math (`RichMathText`, `markdownRenderer`) and code views breaks RTL/Arabic rendering
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/components/RichMathText.tsx:L22-L38`, `src/components/RichMathText.css:L13-L31`, `src/components/viewer/markdown/markdownRenderer.ts:L287-L307, L331-L334`, `src/components/viewer/code/CodeTextViewerView.tsx:L233-L240`
- **Root Cause:** `RichMathText.tsx:L24-L37` and `markdownRenderer.ts:L306, L331-L334` emit `.math-inline`, `.math-display`, `.katex`, and `<pre><code>` without `dir="ltr"` or `unicode-bidi: isolate`, while `CodeTextViewerView.tsx:L234` leaves `dir={undefined}` on all programming-language code lines. Inside current `<article dir="auto">` Arabic Markdown/Notebook paragraphs—and upcoming Goal 11 `dir="rtl"` screens—inherited RTL directionality reverses operators, minus signs, fractions, and brackets in math formulas and source code.
- **Recommended Direction:** Add `dir="ltr"` on `.math-inline` and `.math-display` wrappers (`RichMathText.tsx` and `markdownRenderer.ts`), `<pre>`/`<code>` code blocks, and non-`.txt` code containers in `CodeTextViewerView.tsx` (plus `MarkdownViewerView`/`NotebookViewerView`/`WebMarkupViewerView` Source views). Enforce `direction: ltr; unicode-bidi: isolate;` on `.math-inline`, `.math-display`, and `.katex` in `RichMathText.css`.

### [T3A-15] `MaterialViewerModal` bypasses `downloadBlob` with MIME-overridden `blobUrl`, and Markdown/Notebook drop `mailto:` links
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/components/viewer/MaterialViewerModal.tsx:L41-L51`, `src/components/viewer/useStoredFileLoader.ts:L106-L116`, `src/components/viewer/markdown/MarkdownViewerView.tsx:L257-L291`, `src/components/viewer/markdown/NotebookViewerView.tsx:L479-L513`
- **Root Cause:** `MaterialViewerModal.tsx:L41-L51` manually synthesizes `<a href={blobUrl} download={readyName}>` instead of calling shared `downloadBlob(source.blob, readyName)` (`src/lib/browserDownload.ts`), downloading from the `text/plain`-rewrapped preview `blobUrl` (`useStoredFileLoader.ts:L110`) which can cause mobile browsers to append `.txt` to `.xml`/`.json`/code filenames. Separately, `htmlSanitize.ts:L38` explicitly allowlists `mailto:`, yet `MarkdownViewerView.tsx:L262-L291` and `NotebookViewerView.tsx:L484-L513` call `event.preventDefault()` on all `<a>` clicks and ignore `mailto:` hrefs.
- **Recommended Direction:** Replace `triggerDownload` in `MaterialViewerModal.tsx` with `downloadBlob(fileLoadState.source.blob, fileLoadState.source.fileName)` and key `<ActiveViewer>` by `storedSource.fileId` instead of `storedSource.blobUrl`. Route validated `mailto:` links through a shared viewer link handler (`SEAM-B3`) backed by `ConfirmDialog` (`variant="external"`).

### [T3A-16] Orphaned 219-line `xmlFormat.ts` module and unused exports across viewer/validation modules
- **Status:** `CONFIRMED`
- **Severity:** S3
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/components/viewer/code/xmlFormat.ts:L1-L219`, `src/components/viewer/viewerRegistry.ts:L91`, `src/lib/materialValidation.ts:L96`, `src/components/viewer/markdown/notebookTypes.ts:L29, L60, L185`
- **Root Cause:** `src/components/viewer/code/xmlFormat.ts` (`formatJsonPretty`, `formatXmlPretty`, 219 lines) has zero runtime callers in `src/` and is imported solely by an orphaned test block in `CodeTextViewerView.test.tsx:L4, L35-L56`. Likewise, `getNotebookKernelLabel` (`notebookTypes.ts:L185`), `VIEWER_REGISTRY` (`viewerRegistry.ts:L91`), `RASTER_IMAGE_EXTENSIONS` (`materialValidation.ts:L96`), `NotebookOutputSchema` (`notebookTypes.ts:L29`), and `NotebookCellSchema` (`notebookTypes.ts:L60`) have zero external callers across `src/` and `tests/`.
- **Recommended Direction:** Delete `src/components/viewer/code/xmlFormat.ts`, its orphaned `describe('xmlFormat')` block in `CodeTextViewerView.test.tsx`, and `getNotebookKernelLabel` per `docs/CODE_QUALITY.md` §4. Remove the `export` modifier from internal-only constants/schemas (`VIEWER_REGISTRY`, `RASTER_IMAGE_EXTENSIONS`, `NotebookOutputSchema`, `NotebookCellSchema`).

### [T3A-17] Retain zero-dependency `syntaxHighlight.ts` (932 LOC) and `mathRender.ts` tokenizers without third-party replacement
- **Status:** `CONFIRMED`
- **Severity:** S3
- **Disposition:** LEAVE-ALONE
- **Effort / Radius:** M — Isolated
- **Verified Location:** `src/lib/syntaxHighlight.ts:L1-L932`, `src/lib/mathRender.ts:L18-L185`
- **Root Cause:** `syntaxHighlight.ts` (932 lines) exceeds `docs/CODE_QUALITY.md` §1's 450-line soft target, tempting refactor churn or third-party highlighter replacement. Direct code review confirms sticky `/y` linear-time regexes, `O(N)` negative-lookahead delimiter flags (`mathRender.ts:L31-L33`), KaTeX `trust: false` + `maxSize: 20` + `maxExpand: 1000` (`L176-L185`), and escaped React text-node rendering with zero `innerHTML` surface.
- **Recommended Direction:** Keep `syntaxHighlight.ts` and `mathRender.ts` as-is (`LEAVE-ALONE` in Phase 2B's Macro Techniques ROI table). Splitting 6 pure line-tokenizer functions adds indirection without runtime benefit, while Prism/Highlight.js/Shiki would add 60–300 kB to viewer bundles and reintroduce HTML-string injection risk (`CHARTER.md` §1.3).

---

## Verified Findings — Track T3B (`T3B-01`..`T3B-19`)

### [T3B-01] Spoofed-header ZIP-bomb bypasses 100 MB cap in `.xlsx` and `.ods` parser
- **Status:** `CONFIRMED`
- **Severity:** S0
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/spreadsheet/workbookParser.ts:L60-L109, L487-L558`
- **Root Cause:** Unlike `docxSanitize.ts`, `epubParser.ts`, and `pptxParser.ts`, `parseWorkbookBlob` validates only untrusted ZIP header `entry.uncompressedSize` (`L527-L537`) before `readZipEntryText` (`L88`) calls `entry.getData(new zip.TextWriter())`, inflating an entire spoofed entry into V8 memory before checking `budget.actualBytesRead` (`L100-L106`) and allocating a second full buffer in `measureUtf8Bytes` (`L62`). A <50 KB `.xlsx`/`.ods` archive with `uncompressedSize = 100` inflating `sheet1.xml` or `content.xml` to gigabytes crashes the tab immediately, and `parseWorkbookBlob` accepts no `AbortSignal` to cancel decompression on modal close.
- **Recommended Direction:** Replace `zip.TextWriter()` and `measureUtf8Bytes` with a shared streaming byte-capped `WritableStream<Uint8Array>` + incremental `TextDecoder` helper that aborts the instant cumulative decompressed bytes exceed `MAX_ARCHIVE_UNCOMPRESSED_BYTES` (`100 MB`) or an individual XML entry exceeds a safe ceiling. Thread an `AbortSignal` from `SpreadsheetViewerView` into `parseWorkbookBlob` and check `signal?.aborted` inside every streamed chunk (`T3B-13`).

### [T3B-02] DOCX CSS/DOM sanitization bypasses, unscoped light-DOM `<style>` injection, and live-document pre-sanitization window *(DOWNGRADED: S0 → S1)*
- **Status:** `DOWNGRADED` (`S0` → `S1`; `docx-preview@0.4.1` builds OOXML nodes programmatically without raw HTML `<svg><animate>` pass-through, making live impact light-DOM CSS injection/UI-redressing and external beacons)
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Verified Location:** `src/components/viewer/document/docxSanitize.ts:L9-L65, L162-L246`, `src/components/viewer/document/DocxViewerView.tsx:L119-L128, L171`
- **Root Cause:** `docx-preview` interpolates `word/styles.xml` identifiers/fonts into `<style>` blocks inside a live `window.document.createElement('div')` (`DocxViewerView.tsx:L119`) and mounts them directly into the app's light DOM (`L171`), while `sanitizeDocxCssText` (`docxSanitize.ts:L15-L51`) is bypassable via CSS hex escapes (`\75 rl(...)`), inline comments (`url/**/(...)`), and `image-set("...")` and does not scope selectors. Additionally, `sanitizeDocxContainer` (`L9-L10, L53-L65, L162-L245`) permits external `http(s)://` `<img>` beacons (even before post-sanitization runs on the live document) and uses a partial denylist missing `<animate>`, `<set>`, `<use href>`, and `srcset`.
- **Recommended Direction:** Render `docx-preview` against an isolated container and mount the sanitized output inside an open `ShadowRoot` (scoping `<style>` blocks away from Trillis UI while forwarding link clicks and CSS tint/theme variables cleanly), and forbid external `http(s)://` image `src`/`srcset` in offline `.docx` files (`useBase64URL: true` already inlines embedded images). Replace the regex CSS scrubber with a comment/escape-normalized CSS sanitizer blocking `@import`, `url()` (except safe raster `data:`), `image-set()`, and `position: fixed`, and strip SVG animation/`use` elements or pass markup through `DOMPurify`.

### [T3B-03] Unbounded XML DTD / `<!ENTITY` expansion ("Billion Laughs") across EPUB, PPTX, and XLSX/ODS parsers
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/document/epubParser.ts:L131-L141`, `src/components/viewer/slides/pptxParser.ts:L151-L157`, `src/components/viewer/spreadsheet/xmlHelpers.ts:L8-L20`
- **Root Cause:** All three archive XML parsers pass decompressed XML text straight to `new DOMParser().parseFromString(...)` without rejecting internal DTD entity definitions (`<!ENTITY`) or capping individual XML part sizes. Across up to 2,000 entries inside the 100 MB archive budget, internal entity expansion ("Billion Laughs" / quadratic entity blowup) in libxml2/browser XML parsers can amplify memory far past 100 MB and crash the tab.
- **Recommended Direction:** Extract a tiny shared XML pre-flight guard called before `DOMParser.parseFromString` across `epubParser.ts`, `pptxParser.ts`, and `spreadsheet/xmlHelpers.ts` that rejects `/<!ENTITY\b/i` everywhere and `/<!DOCTYPE\b/i` in OOXML/ODF parts (per ECMA-376) while keeping entity-free public `<!DOCTYPE>` declarations valid for EPUB 2 XHTML/NCX. Pair with a per-XML-part uncompressed byte cap (e.g., `25 MB`) inside the shared archive reader.

### [T3B-04] EPUB inline CSS regex bypass, unrewritten `<img srcset>` / `<picture><source srcset>`, and external image beacons
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Verified Location:** `src/components/viewer/document/epubParser.ts:L60-L64, L118-L129, L532-L572`
- **Root Cause:** `epubParser.ts:L118-L129` duplicates `docxSanitize.ts`'s bypassable CSS regexes verbatim (`\75 rl(...)`, `url/**/(...)`, `image-set("...")`), and `L532-L560` rewrites only `<img src>` and `<svg><image>` while leaving `<img srcset>` and `<picture><source srcset>` untouched. Because `htmlSanitize.ts:L38, L53-L65` permits `https:` and `blob:` in `srcset` and `epubParser.ts:L543` preserves external `http(s)://` `<img src>`, an offline EPUB can fire external tracking requests or inject arbitrary `blob:` references (`SEAM-B2`).
- **Recommended Direction:** Strip `srcset` and `<picture><source>` (or rewrite archive-relative `srcset` candidates exclusively to tracked archive `blobUrls`) and drop external `http(s)://` image URLs in `epubParser.ts:L543` so offline EPUBs make zero network requests. Replace `sanitizeInlineStyleText` with the shared comment/escape-normalized CSS sanitizer across `htmlSanitize.ts`, `docxSanitize.ts`, and `epubParser.ts` (`T3A-03`, `T3B-02`, `SEAM-B3`).

### [T3B-05] `AudioContext` hardware leak on error and permanent audio silence on effect re-run in `useAudioAnalyser`
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/player/useAudioAnalyser.ts:L35-L89`
- **Root Cause:** `useAudioAnalyser` instantiates `const ctx = new AudioContext()` (`L46`) before `ctx.createMediaElementSource(mediaEl)` (`L47`), returning from `catch` (`L57-L59`) without calling `ctx.close()` if node creation throws—leaking scarce browser hardware `AudioContext` slots. Furthermore, because `createMediaElementSource(mediaEl)` permanently binds an `HTMLMediaElement` once for its lifetime, closing `ctxRef.current` and nulling `sourceRef.current` in effect cleanup (`L81-L86`) permanently mutes `mediaEl` and leaks a new `AudioContext` on every subsequent `play` if the effect ever re-runs on a mounted `<audio>` element.
- **Recommended Direction:** Cache `{ ctx, source, analyser }` per `HTMLMediaElement` in a module-scoped `WeakMap<HTMLMediaElement, ...>` so effect re-runs reuse and `resume()`/`suspend()` the existing graph instead of calling `createMediaElementSource` twice or severing audio into a closed `AudioContext`. If initial setup throws after `new AudioContext()`, immediately call `void ctx.close().catch(() => {})` in the `catch` block.

### [T3B-06] Overlapping merge-range DoS amplification (`buildMergeMaps`) and corrupted `rowSpan` column alignment under windowing
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Verified Location:** `src/components/viewer/spreadsheet/spreadsheetViewHelpers.ts:L72-L102`, `src/components/viewer/spreadsheet/workbookParser.ts:L359-L376`, `src/components/viewer/spreadsheet/odsParser.ts:L402-L422`, `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L242, L384-L399, L621-L652`
- **Root Cause:** Neither `workbookParser.ts` nor `odsParser.ts` caps `merges.length` or filters overlapping merge ranges, allowing a 15 KB workbook with 500 overlapping `A1:CV10000` `<mergeCell>` tags to trigger 500,000,000 synchronous Map/Set writes inside `buildMergeMaps` (`spreadsheetViewHelpers.ts:L85-L99`). Separately, when row windowing activates (`processedRows.length > 200 && !wrapCells`, `SpreadsheetViewerView.tsx:L242`), any vertical `rowSpan` merge starting before `startRowIdx` and extending into `visibleRows` has its anchor `<td>` unmounted while `coveredSet.has(sheetCellKey)` (`L622`) still returns `null`, dropping columns and shifting cells out of alignment with their column headers.
- **Recommended Direction:** Cap merge count / total covered cell budget in the parsers and skip any merge in `buildMergeMaps` that overlaps an already-covered cell. During windowed rendering (`[startRowIdx, endRowIdx)`), project any crossing vertical merge onto `(Math.max(merge.startRow, startRowIdx), merge.startCol)` with `rowSpan = Math.min(merge.endRow, endRowIdx - 1) - effectiveStartRow + 1` so every visible row renders an exact `colCount` column grid without overflowing into `bottomSpacerPx`.

### [T3B-07] Unmemoized full-sheet `serializeRowsToCsv` runs on every scroll, arrow-key, and 60 fps pinch-zoom frame
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L402, L476-L482`
- **Root Cause:** `SpreadsheetViewerView.tsx:L402` executes `serializeRowsToCsv(processedRows.map((row) => row.cells))` unconditionally in the component render body even though `csvExportText` is only consumed when the user clicks `Copy CSV` (`L479`). Every `scrollTop` update (`L490`), arrow-key `focusedCell` move (`L267`), and `liveZoom` rAF pinch-zoom frame (`L76`) re-allocates and joins up to `10,000 × 100` cells into a multi-megabyte CSV string on the main thread.
- **Recommended Direction:** Delete the eager `csvExportText` computation at `L402` and call `serializeRowsToCsv(processedRows.map((row) => row.cells))` lazily inside the `copy.onCopy` click handler at `L478-L480`. Zero behavioral change with immediate O(1) per-frame scroll/pinch overhead.

### [T3B-08] PDF `page.cleanup()` race corrupts active renders, full-PDF search lacks debounce, and multi-span matches fail to highlight
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Verified Location:** `src/components/viewer/pdf/PdfViewerView.tsx:L36-L44, L130-L146, L254-L310`, `src/components/viewer/pdf/PdfPageCanvas.tsx:L118-L172`
- **Root Cause:** `pdfDoc.getPage(n)` returns a shared singleton `PDFPageProxy`, so calling `page.cleanup()` inside `PdfViewerView.measureFirstPage` (`L142`) and `runSearch` (`L279`) tears down operator lists and font/image caches while `PdfPageCanvas` is concurrently rendering those pages. Meanwhile, `runSearch` walks all `1..numPages` sequentially on every keystroke without debounce and indexes matches across space-joined page strings (`parts.join(' ')`, `L43`), whereas `PdfPageCanvas.highlightTextLayerMatches` (`L127-L167`) searches only individual leaf `<span>` nodes—leaving multi-span queries unhighlighted and desynchronizing `activeMatchOnPageIndex`.
- **Recommended Direction:** Remove `page.cleanup()` calls from `PdfViewerView.tsx` (leaving page/document cleanup to `PdfPageCanvas` eviction and `destroyPdfResources` on close), and debounce `searchQuery` (~200 ms) before running `runSearch`. Unify search counting and highlighting on the same normalized cross-span character offset map (or per-item span boundary map) so toolbar counts and `<mark>` highlights match 1:1.

### [T3B-09] `PdfPageCanvas` stale off-screen `measuredSize` on zoom/rotate, permanently blank visible pages after LRU eviction, and per-page `IntersectionObserver`s
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Verified Location:** `src/components/viewer/pdf/PdfPageCanvas.tsx:L220-L272, L326-L330, L419-L420`, `src/components/viewer/pdf/PdfViewerView.tsx:L228-L251, L583-L605`
- **Root Cause:** `PdfPageCanvas` stores pixel `measuredSize` at the last-rendered `scale`/`rotation` (`L220, L346`) and never invalidates or rescales it when `scale` or `rotation` changes while off-screen (`L419-L420`), corrupting scroll geometry and `scrollToPage`. Additionally, when zoomed out so >7 pages intersect viewport + `300px` `rootMargin`, the 7-page `canvasPool` (`L326-L330`) evicts still-visible pages that never re-render because `IntersectionObserver` will not re-fire while intersecting (and mounts `N` separate `IntersectionObserver`s plus unthrottled O(N) `offsetTop` scroll loops).
- **Recommended Direction:** Store intrinsic unscaled/unrotated page dimensions (`scale: 1`) per page and multiply by active `scale`/`rotation` synchronously at render time so off-screen placeholders always resize accurately. Consolidate visibility tracking into a single shared `IntersectionObserver` + rAF-throttled scroll handler in `PdfViewerView`, and expand or dynamically size the active canvas budget to `Math.max(7, visibleIntersectingPages.size)` so currently visible pages are never evicted into blank placeholders.

### [T3B-10] PPTX unbounded `<p:grpSp>` recursion DoS, duplicate React keys across nested groups, and eager mounting of all slide thumbnails
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Verified Location:** `src/components/viewer/slides/pptxParser.ts:L978-L1034, L1085-L1123, L1217-L1224`, `src/components/viewer/slides/SlideCanvas.tsx:L166-L168, L421`, `src/components/viewer/slides/SlideDeckViewerView.tsx:L541-L580`
- **Root Cause:** `parseSpTree` (`pptxParser.ts:L1024`) recurses into `<p:grpSp>` with no depth limit (a <50 KB deeply nested `.pptx` causes stack/microtask exhaustion, mirrored in `epubParser.ts:L196, L244` and `usePdfDocument.ts:L83`), and generates fallback `sp-${elements.length}` / `cNvPr id` keys per local group (`L1087, L1119, L1219`) that collide when flattened (`L1032`). On render, `SlideDeckViewerView.tsx:L541-L580` mounts a full `<SlideCanvas>` DOM subtree for *every* slide in the deck even when the thumbnail drawer is closed (`max-h-0 opacity-0`).
- **Recommended Direction:** Enforce a `MAX_TREE_DEPTH = 32` guard on `parseSpTree` (and EPUB/PDF TOC recursion) and assign every slide element a monotonically incrementing slide-scoped unique `id` (`el-${++slideElementSeq}`). Render `<SlideCanvas>` children inside the thumbnail strip only when `thumbnailsOpen` is `true` (or after first open) so opening an 80-slide deck renders 1 slide instead of 81.

### [T3B-11] Zoomed slide top/left Flexbox clipping (`SlideDeckViewerView`) and pinch-zoom focal jump / uncancelled rAF (`useTouchPinchZoom`)
- **Status:** `CONFIRMED`
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Verified Location:** `src/components/viewer/slides/SlideDeckViewerView.tsx:L408-L438`, `src/components/viewer/pdf/PdfViewerView.tsx:L360-L373`, `src/components/viewer/document/DocxViewerView.tsx:L417-L430`, `src/hooks/useTouchPinchZoom.ts:L179, L234`
- **Root Cause:** `SlideDeckViewerView.tsx:L411-L413` keeps `items-center justify-center` on the `overflow-auto` slide viewport in manual zoom mode, causing overflowing zoomed slides (150%–250%) to overflow into unreachable negative top/left scroll coordinates. Separately, `useTouchPinchZoom.ts:L179, L234` schedules untracked post-commit `requestAnimationFrame` scroll adjustments without cleanup cancellation, and in `PdfViewerView` executes before `PdfPageCanvas` finishes resizing (`T3B-09`), jumping away from the pinched focal region.
- **Recommended Direction:** Apply `items-center justify-center` on `pptx-slide-viewport` (`SlideDeckViewerView.tsx:L411`) only when `zoomMode === 'fit'`, relying on the child's `m-auto` (`L427`) to center safely without negative scroll clipping in manual zoom mode. Track and cancel post-commit `requestAnimationFrame` IDs in `useTouchPinchZoom.ts` cleanup (coordinating with T4A) alongside synchronous intrinsic PDF page scaling (`T3B-09`).

### [T3B-12] `PdfViewerView.js` 522.32 kB monolithic chunk, uncapped `blobToUint8Array` RAM duplication, and `MaterialViewerModal.test.tsx` timeout
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Verified Location:** `src/components/viewer/pdf/pdfWorkerSetup.ts:L1-L14`, `src/components/viewer/pdf/usePdfDocument.ts:L2-L8, L242-L256`, `src/components/viewer/pdf/PdfPageCanvas.tsx:L2-L10`, `src/components/__tests__/MaterialViewerModal.test.tsx:L18-L68, L197-L235`
- **Root Cause:** Top-level static imports of `pdfjs-dist` across `pdfWorkerSetup.ts`, `usePdfDocument.ts`, and `PdfPageCanvas.tsx` fuse the entire PDF engine into `PdfViewerView.js` (`522.32 kB`, triggering Vite's `>500 kB` warning and delaying the loading shell), while `usePdfDocument.ts:L243` copies uncapped stored PDFs (e.g., 200+ MB textbooks) into a contiguous `Uint8Array` via `blobToUint8Array` despite `source.blobUrl` already existing. *(Adversarial note: `MaterialViewerModal.test.tsx:L18-L68` already mocks `pdfjs-dist`, so its baseline failure at `L221` is caused by Testing Library's default 1,000 ms `findByTestId` timeout expiring while Vitest cold-transforms the lazy `PdfViewerView` + `ViewerToolbar` module tree under 81-file parallel CPU contention.)*
- **Recommended Direction:** Load `pdfjs-dist` and configure `pdf.worker.min.mjs?url` via a cached dynamic `import('pdfjs-dist')` helper so `PdfViewerView`'s shell chunk drops to ~30 kB, and pass `url: source.blobUrl` (instead of `data: await blobToUint8Array(source.blob)`) to `getDocument` so large stored PDFs stream without main-thread buffer duplication. Pass `{ timeout: 5000 }` to `findByTestId('pdf-page-1')` in `MaterialViewerModal.test.tsx:L221, L232` (or configure `asyncUtilTimeout` in `src/test/setup.ts`) to eliminate parallel CI flakiness.

### [T3B-13] Main-thread double-decompression of full ZIP archives (up to 200 MB) and missing mid-stream `AbortSignal` checks
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** M — Isolated
- **Verified Location:** `src/components/viewer/document/docxSanitize.ts:L72-L136`, `src/components/viewer/document/epubParser.ts:L295-L370`, `src/components/viewer/slides/pptxParser.ts:L519-L587`
- **Root Cause:** `docxSanitize.ts`, `epubParser.ts`, and `pptxParser.ts` stream-decompress every archive entry on the main thread (`useWebWorkers: false`) solely to count uncompressed bytes against the 100 MB cap, discard the chunks, and then decompress entries a second time to read XML and media (~160–200 MB of main-thread inflate work on an 80 MB deck/book). Moreover, `epubParser.ts:L358-L369` and `pptxParser.ts:L575-L586` only check `assertNotAborted()` between entries (never inside `WritableStream.write`), and `validateDocxArchive` (`docxSanitize.ts:L72`) accepts no `AbortSignal` at all.
- **Recommended Direction:** Build one shared bounded archive reader helper (shared with `workbookParser.ts` for `T3B-01`) that tracks cumulative actual decompressed bytes *while* reading needed entries once on demand and checks `signal?.aborted` on every chunk write (retaining an up-front streaming byte-count pass only for unreferenced archive entries or before handing `.docx` blobs to `docx-preview`). Thread an `AbortController` signal from `DocxViewerView` into `validateDocxArchive` so closing any binary document modal aborts active decompression immediately.

### [T3B-14] LibreOffice `.ods` styled trailing empty cells/rows bypass trimming, inflating small sheets to 10,000 × 100 and 1M style keys
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/spreadsheet/odsParser.ts:L402-L465, L475-L498`
- **Root Cause:** LibreOffice Calc attaches default `table:style-name` attributes to trailing filler columns (`number-columns-repeated="1024"`) and filler rows (`number-rows-repeated="1048576"`). Because `odsParser.ts:L429-L435` stops trimming trailing empty `colRuns` whenever `style` is defined, blank styled columns expand `cells` to `100`, forcing `isEmpty = false` (`L457`), preventing trailing blank row trimming (`L463-L465`), inflating a 15-row sheet to `10,000 × 100` (`1,000,000` `cellStyles` entries), and showing a false `"Capped at 10,000 × 100"` badge (while `L411-L422` also drops repeated row merges when `rowRepeat > 1`).
- **Recommended Direction:** Trim trailing blank `colRuns` (`value === ''`) whose resolved style carries no visible background fill or border (or whose `repeat` spans to the ODS sheet boundary `>= 64` trailing empty columns with no non-empty cells after them), and trim trailing rows where every cell has `value === ''` and no visible fill/border. Expand or guard `<table-cell>` spans across `rowRepeat` sensibly when `rowRepeat > 1` is non-filler.

### [T3B-15] OOXML `.rels` path resolvers skip `decodeURIComponent` (breaking Arabic/Unicode & spaced filenames) and PPTX drops `headArrow` / polygon gradients
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/slides/pptxParser.ts:L126-L143, L781, L828-L836, L1013-L1022`, `src/components/viewer/slides/SlideCanvas.tsx:L193-L212`, `src/components/viewer/spreadsheet/workbookParser.ts:L111-L132`
- **Root Cause:** Unlike `epubParser.ts:L91`, neither `pptxParser.ts:L126-L143` (`resolveArchivePath`) nor `workbookParser.ts:L111-L132` (`normalizeArchiveTargetPath`) URI-decodes percent-encoded OPC `.rels` `Target` attributes (ECMA-376 Part 2), silently dropping slide images, layouts, or worksheets whose archive paths contain spaces (`%20`) or Arabic/UTF-8 percent-encoding. In addition, `pptxParser.ts:L781` fails to normalize negative modulo angles, `L1018-L1019` mismatches `cwExt <= 0` scaling, and `SlideCanvas.tsx:L193-L212` omits parsed `headArrow` markers and collapses polygon gradients to `stops[0].color`.
- **Recommended Direction:** Share one `resolveSafeOpcTargetPath` helper (with `safeDecodeUriComponent` fallback before `/` splitting and `isSafeArchiveEntryPath` validation) across `epubParser.ts`, `pptxParser.ts`, and `workbookParser.ts` for Goal 11 Unicode/Arabic archive compatibility. Normalize gradient angles with `(((angRaw / 60_000 + 90) % 360) + 360) % 360`, guard `cwExt <= 0` consistently, and render SVG `<polygon>` `headArrow` markers and `<linearGradient>` defs in `SlideCanvas.tsx`.

### [T3B-16] `VideoPlayerView` & `MediaControlBar` mobile/codec defects (touch-stuck scrim, silent H.265 video drop to Audio UI, `mousedown` menus)
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/player/VideoPlayerView.tsx:L130-L141, L207, L270-L280, L319-L328`, `src/components/viewer/player/MediaControlBar.tsx:L85, L309`, `src/components/viewer/player/PlaybackSpeedMenu.tsx:L44`, `src/components/viewer/player/useMediaPlayback.ts:L157-L174, L268`
- **Root Cause:** Tapping video controls on mobile touchscreens fires synthetic `onMouseEnter` on `video-controls-scrim` (`VideoPlayerView.tsx:L270`, `scrimHovered = true`) without `onMouseLeave`, permanently pinning `showOverlay = true`; pressing `?` below `lg` viewports similarly sets `shortcutsOpen = true` while the popover is `hidden lg:block` (`MediaControlBar.tsx:L309`), and menu outside-click listeners use `mousedown` instead of `pointerdown` (`L85`, `PlaybackSpeedMenu.tsx:L44`). Meanwhile, `inspectVideoTracks` (`VideoPlayerView.tsx:L130-L141`) silently routes undecodable non-`.ogv` video codecs (e.g., HEVC `.mp4`/`.mov` with playable audio) into `AudioPlayerView` (`"Audio Material"`) with no notice, never resets `audioOnly` on `srcUrl` change (`L319`), and `useMediaPlayback.ts:L160, L169` clamps seeks to `Infinity` before metadata loads.
- **Recommended Direction:** Replace `onMouseEnter`/`onMouseLeave` on `video-controls-scrim` with `onPointerEnter`/`onPointerLeave` guarded by `e.pointerType !== 'touch'`, switch outside-click listeners to `pointerdown`, ignore `?` when the shortcuts trigger isn't visible (or show the popover across `sm:+`), clamp seeks to `0` when `!Number.isFinite(el.duration)`, and reset `audioOnly` on `srcUrl`. When a `.mp4`/`.mov`/`.webm` video container falls back to audio-only (`videoWidth === 0`), surface a non-blocking notice banner explaining that no supported video track was found (or only audio is present) alongside a Download option.

### [T3B-17] EPUB & DOCX search and Arabic/RTL defects (EPUB entity-blind unhighlighted search, DOCX double-counted matches, outer-only `dir="auto"`)
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Isolated
- **Verified Location:** `src/components/viewer/document/EpubViewerView.tsx:L277-L288, L371-L379, L433-L440`, `src/components/viewer/document/DocxViewerView.tsx:L307-L323, L625`
- **Root Cause:** `EpubViewerView.tsx:L282, L374` strips HTML tags via regex twice per keystroke (leaving HTML entities un-decoded), counts at most 1 match per chapter, and renders zero in-chapter highlight or scroll-to-match, while `DocxViewerView.tsx:L308` queries `p, h1..h4, li, td, th` and double-counts every nested `<li><p>` or `<td><p>` match. For Arabic/RTL documents, placing `dir="auto"` only on the root `<article>`/`<div>` (`EpubViewerView.tsx:L434`, `DocxViewerView.tsx:L625`) locks the entire document to LTR whenever it opens with a Latin course code like `"CS101 — مقدمة"`.
- **Recommended Direction:** Precompute entity-decoded plain text per EPUB chapter during parse and highlight/scroll active text-node matches inside the active chapter, while filtering DOCX (and Markdown, per `SEAM-B3`) block matches to leaf-most matching elements (or shared DOM text-node `<mark>` ranges). Apply `dir="auto"` to block-level paragraphs/headings/list items (`p, h1..h6, li, blockquote, td, th`)—and honor EPUB `metadata.language` (`ar`, `he`, `fa`, `ur`) as default container direction—so mixed English/Arabic syllabi align naturally per paragraph.

### [T3B-18] `ImageViewerView` cached-image `onLoad` race breaks Fit/pan bounds, and `imageTransform.ts` retains dead exports
- **Status:** `CONFIRMED`
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Isolated
- **Verified Location:** `src/components/viewer/image/ImageViewerView.tsx:L138-L152, L431-L443`, `src/components/viewer/image/imageTransform.ts:L19, L49-L53, L68-L90`
- **Root Cause:** `ImageViewerView` populates `naturalSize` solely inside `<img onLoad>` (`L437-L442`), so mounting an already-decoded browser-cached image (`el.complete && el.naturalWidth > 0` synchronously on mount) can skip `onLoad`, leaving `naturalSize === null`, `fitScale = 1`, and `contentSize = 0 × 0` (breaking Fit scaling and pan bounds). Additionally, `ImageBackdrop`, `nextBackdrop`, `clampPan`, and `buildImageTransform` (`imageTransform.ts:L19, L49-L53, L68-L89`, plus external `export` on `IMAGE_ZOOM_STEP` / `IMAGE_FIT_PADDING`) have zero callers in `src/` or `tests/`.
- **Recommended Direction:** Add a `useLayoutEffect` on `[srcUrl, svgTab]` in `ImageViewerView.tsx` that checks `imgRef.current?.complete && imgRef.current.naturalWidth > 0` and seeds `naturalSize` immediately if `naturalSize === null` *(skipping speculative virtualization churn on the 10k-line SVG Source view per `CHARTER.md` §1.3)*. Remove dead `ImageBackdrop`, `nextBackdrop`, `clampPan`, and `buildImageTransform` exports (and un-export internal constants) in `imageTransform.ts`.

### [T3B-19] Retain zero-dependency custom OOXML/ODF/EPUB parsers and local Vite PDF worker (Stability-vs-ROI ruling)
- **Status:** `CONFIRMED`
- **Severity:** S3
- **Disposition:** LEAVE-ALONE
- **Effort / Radius:** L — Cross-Cutting
- **Verified Location:** `src/components/viewer/slides/pptxParser.ts:L1-L1409`, `src/components/viewer/spreadsheet/workbookParser.ts:L1-L567`, `src/components/viewer/spreadsheet/odsParser.ts:L1-L536`, `src/components/viewer/document/epubParser.ts:L1-L689`, `src/components/viewer/pdf/pdfWorkerSetup.ts:L1-L14`
- **Root Cause:** Four custom archive parsers exceed the 450-line soft file-size guideline (`pptxParser.ts` 1,409 LOC, `epubParser.ts` 689 LOC, `workbookParser.ts` 567 LOC, `odsParser.ts` 536 LOC) and `pdf.worker.min.mjs` emits a 1.27 MB static asset. Replacing them with third-party suites (e.g., SheetJS `xlsx` or heavy PPTX/EPUB SDKs) or a CDN-hosted PDF worker would bloat lazy chunks, expand prototype-pollution/ReDoS supply-chain risk, and break offline/strict-CSP (`worker-src 'self'`) guarantees.
- **Recommended Direction:** Record `LEAVE-ALONE` in Phase 2B's Macro Techniques ROI table for both the custom OOXML/ODF/EPUB parser architecture and the local Vite `?url` PDF worker. Apply only the surgical security/bounds/perf fixes in `T3B-01`..`T3B-17` (optionally extracting pure color/geometry helpers from `pptxParser.ts` only where touched).

---

## New Cross-Track Seam Findings (`T3A <-> T3B`)

### [SEAM-B1] `sniffFileMagic` / `magicWarning` pipeline is unreachable on real format mismatches, omitted in `SpreadsheetViewerView`, and 0-offset-only on PDFs
- **Status:** `NEW SEAM` (`T3A` `viewerMagicBytes.ts` + `useStoredFileLoader.ts` + `ViewerErrorCard.tsx` ↔ `T3B` `PdfViewerView`, `DocxViewerView`, `EpubViewerView`, `SlideDeckViewerView`, `SpreadsheetViewerView`)
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** XS — Cross-Cutting
- **Verified Location:** `src/lib/viewerMagicBytes.ts:L11-L24`, `src/components/viewer/useStoredFileLoader.ts:L73-L90`, `src/components/viewer/pdf/PdfViewerView.tsx:L477-L486, L554-L562`, `src/components/viewer/document/DocxViewerView.tsx:L480-L488, L560-L568`, `src/components/viewer/document/EpubViewerView.tsx:L319-L327, L390-L398`, `src/components/viewer/slides/SlideDeckViewerView.tsx:L292-L300, L396-L404`, `src/components/viewer/spreadsheet/SpreadsheetViewerView.tsx:L89, L342-L350`
- **Root Cause:** `useStoredFileLoader.ts:L74-L89` computes `source.magicWarning` for `pdf`, `docx`, `epub`, `pptx`, and binary `spreadsheet` files when `%PDF-` or `PK` ZIP headers are missing, yet `SpreadsheetViewerView.tsx` never reads `source.magicWarning` at all and the other four binary viewers all return `<ViewerErrorCard>` early on `status === 'error'` *before* `{magicWarning && ...}` renders—discarding the magic-byte mismatch hint on every real misnamed/HTML-error-page file where parsing fails. Conversely, `viewerMagicBytes.ts:L14-L24` checks `%PDF-` strictly at byte `0` (`blob.slice(0, 8)`), falsely warning on valid PDFs whose `%PDF-` header appears later within ISO 32000-1's 1,024-byte header window.
- **Recommended Direction:** Scan the first `1024` bytes (`blob.slice(0, 1024)`) for `%PDF-` in `sniffFileMagic` so valid offset-header PDFs never trigger false warnings. Surface `source.magicWarning` inside `ViewerErrorCard` (e.g., via an optional `hint` / secondary notice prop) across `PdfViewerView`, `DocxViewerView`, `EpubViewerView`, `SlideDeckViewerView`, and `SpreadsheetViewerView` so students and authors see *why* a misnamed file (like a `.doc` renamed `.docx` or HTML login page saved as `.pdf`) failed to open.

### [SEAM-B2] Global `blob:` allowlist in `htmlSanitize.ts`, unused `text/html` `blob:` URLs in `useStoredFileLoader`, and un-rewrapped blobs in `QuestionHeaderImage`
- **Status:** `NEW SEAM` (`T3A` `htmlSanitize.ts` + `useStoredFileLoader.ts` ↔ `T3B` `epubParser.ts` + `ImageViewerView.tsx` + `QuestionHeaderImage.tsx`)
- **Severity:** S1
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Verified Location:** `src/lib/htmlSanitize.ts:L37-L39, L47-L65, L95-L100`, `src/components/viewer/document/epubParser.ts:L458-L477, L614-L618`, `src/components/viewer/useStoredFileLoader.ts:L106-L122`, `src/components/assessment/QuestionHeaderImage.tsx:L45-L59`
- **Root Cause:** Solely so `epubParser.ts:L615` can pass rewritten archive image `blob:` URLs through `sanitizeViewerHtml`, `htmlSanitize.ts:L38, L99` allowlists `^blob:` globally in `SAFE_URI_REGEX` (`ALLOWED_URI_REGEXP`), preserving arbitrary `<a href="blob:...">` and `<img src/srcset="blob:...">` across Markdown and Notebook host-DOM previews (navigable via middle-click or right-click "Open link in new tab"). At the same time, `useStoredFileLoader.ts:L106-L117` unconditionally mints live `URL.createObjectURL` handles for all 13 viewer categories—including unused same-origin `text/html;charset=utf-8` `blob:` URLs while `WebMarkupViewerView` is open—and `QuestionHeaderImage.tsx:L52` mints `URL.createObjectURL(record.blob)` without checking `isAllowedRasterImage` or re-wrapping `application/octet-stream`/mismatched `record.blob.type` to a canonical raster MIME before feeding `ImageLightboxModal` / `ImageViewerView`.
- **Recommended Direction:** Remove `blob:` from global `SAFE_URI_REGEX` in `htmlSanitize.ts` and accept an explicit `allowedBlobUrls?: ReadonlySet<string>` option in `HtmlSanitizeOptions` permitted strictly on `<img src>` when called by `epubParser.ts`. Mint `source.blobUrl` in `useStoredFileLoader.ts` only for categories that actually consume an object URL (`video`, `audio`, raster `image`, `pdf`), and enforce `isAllowedRasterImage` + explicit raster `new Blob([record.blob], { type: canonicalRasterMime })` re-wrapping in `QuestionHeaderImage.tsx`.

### [SEAM-B3] Fragmented host-DOM prose contracts across Markdown, Notebook, EPUB, and DOCX (`position:fixed` overlays, dropped `mailto:`, and nested search counts)
- **Status:** `NEW SEAM` (`T3A` `htmlSanitize.ts` + `MarkdownViewerView.tsx` + `NotebookViewerView.tsx` ↔ `T3B` `epubParser.ts` + `EpubViewerView.tsx` + `docxSanitize.ts` + `DocxViewerView.tsx`)
- **Severity:** S2
- **Disposition:** FIX-NOW
- **Effort / Radius:** S — Cross-Cutting
- **Verified Location:** `src/components/viewer/document/epubParser.ts:L118-L129, L566-L585`, `src/components/viewer/document/EpubViewerView.tsx:L219-L275, L433-L440`, `src/components/viewer/document/docxSanitize.ts:L44-L51, L177-L202`, `src/components/viewer/markdown/MarkdownViewerView.tsx:L180-L196`
- **Root Cause:** Because host-DOM prose viewers were split across `T3A` and `T3B`, three identical bugs were caught on only one side of the boundary: (1) `epubParser.ts:L118-L129` and `docxSanitize.ts:L44-L51` scrub CSS `@import`/`url()` but allow `style="position:fixed;inset:0;z-index:999999"` full-viewport UI redressing (`T3A-03` caught this only in `htmlSanitize.ts`); (2) `epubParser.ts:L584` preserves `mailto:` links while `EpubViewerView.tsx:L223, L269-L272` calls `e.preventDefault()` and drops them (`T3A-15` caught this only in Markdown/Notebook); and (3) `MarkdownViewerView.tsx:L181` (`querySelectorAll('p, h1..h4, li, td, th, blockquote, pre')`) double-counts nested `<blockquote><p>` / `<li><p>` matches (`T3B-17` caught this only in `DocxViewerView.tsx:L308`).
- **Recommended Direction:** Consolidate host-DOM prose safety and interaction into shared `src/components/viewer/shared/` / `src/lib/htmlSanitize.ts` utilities consumed uniformly by Markdown, Notebook, EPUB, and DOCX: one escape-normalized inline CSS sanitizer blocking `position: fixed`/`sticky`, viewport-escaping `z-index`, `url()`, and `image-set()`, plus one shared external/`mailto:` link click handler (`ConfirmDialog` `variant="external"`). Share one DOM search helper that highlights text nodes (or filters block matches to leaf-most matching elements) so match counts never double-count nested blocks.

---

## Rejected / Merged Log

**Zero (`0`) raw findings were `REJECTED` or `MERGED-INTO-<ID>`** across `T3A` (`17` raw) and `T3B` (`19` raw): every cited `file:line` in both Phase 1B reports corresponded to a verified, distinct code behavior or explicit `CHARTER.md`-mandated `LEAVE-ALONE` ruling (`T3A-17`, `T3B-19`). For full audit transparency, the table below records both the empty Rejected/Merged ledger and the **3 `DOWNGRADED` severity recalibrations** applied above so no change in status goes unlogged:

| Original ID | Phase 2A Status | Cited `file:line` | Evidence-Backed Reason |
|---|---|---|---|
| *(None)* | `MERGED-INTO-<ID>` (`0`) | — | All 36 raw findings across `T3A` and `T3B` target distinct code paths/files without duplicate cards. |
| *(None)* | `REJECTED` (`0`) | — | Zero false positives; one low-ROI sub-recommendation (10k-line SVG Source virtualization inside `T3B-18`) was pruned in-place while keeping `T3B-18`'s real cached-image `onLoad` bug and dead-export cleanup. |
| `T3A-02` | `DOWNGRADED` (`S0` → `S1`, Kept) | `src/lib/htmlSanitize.ts:L110-L119`, `WebMarkupViewerView.tsx:L180-L186` | `<iframe sandbox="">` still blocks script execution and same-origin storage access when `<html a="<head>">` bypasses `SANDBOX_CSP_META`, making impact outbound beacons/phishing/Quirks Mode (`S1`), not XSS (`S0`). |
| `T3A-11` | `DOWNGRADED` (`S1` → `S2`, Kept) | `src/components/viewer/useStoredFileLoader.ts:L22, L98`, `NotebookViewerView.tsx:L289-L304, L567-L625` | `NotebookViewerView` already enforces a 25 MB cap (`L294`); unpaginated large-notebook DOM mounting and `display_data` search omission are moderate performance/consistency issues (`S2`). |
| `T3B-02` | `DOWNGRADED` (`S0` → `S1`, Kept) | `src/components/viewer/document/docxSanitize.ts:L9-L65, L162-L246`, `DocxViewerView.tsx:L119-L128, L171` | `docx-preview@0.4.1` constructs OOXML DOM programmatically without raw `<svg><animate>` HTML pass-through, making live `.docx` impact light-DOM CSS injection/UI-redressing and external beacons (`S1`, matching `T3A-03`/`T3B-04`). |
