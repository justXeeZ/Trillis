# Trillis Sync, User Drive, Dual-Hosting & Clean-Break v3 Schema RFC

> **Phase:** 2B Master Architecture Specification (Pre-`ui-rebuild`)
> **Status:** PROPOSED (Awaiting Human Approval Gate)
> **Branch:** `audit-hardening`
> **Primary Findings Addressed:** `T1-02`, `T1-04`, `T1-05` (`T2-10`), `T1-06`, `T1-07`, `T1-08`, `T1-09`, `T1-10`, `T1-11`, `T1-12`, `T2-04`, `T2-09`, `T2-11`, `T2-12`, `T2-15`, `T3A-07`, `T3A-08`, `T3A-09`, `T3A-10`, `T4A-16`, `T4B-17`, `T5-15`
> **Locked Owner Constraints:**
> 1. **\$0 Recurring Infrastructure Cost:** Cloudflare Pages (Production `/` + Pages Functions stateless OAuth refresh) + GitHub Pages (Active Dev `/Trillis/`) + User's own Google Drive (`drive.appdata` & `drive.file`) behind transport-agnostic `SyncProvider` & `RemoteFileProvider` interfaces.
> 2. **Clean-Break v3 Schema:** Trillis is pre-production; no legacy v1/v2 runtime migration shims or backwards-compatibility baggage.
> 3. **Premade Course Model:** **Personal Overlay by default** (notes, custom links, personal files survive upstream syllabus updates) + **explicit `"Fork a Copy"`** for structural edits.
> 4. **Academic Term Nomenclature (LOCKED):** **`"Term"`** (`term`) wins over both `"Semester"` (`semester`) and seasonal (`Fall / Spring / Summer / Winter`) naming.
> 5. **PWA Compatibility (Post-Phase 3 Implementation):** CSP (`worker-src 'self'`), OAuth (redirect-safe in standalone PWA mode; never cache auth endpoints in a Service Worker), and storage durability (`navigator.storage.persist()` alongside Drive backups) remain ready for future `vite-plugin-pwa` adoption without rework.

---

## 1. Zero-Cost Dual-Hosting & Stateless OAuth Architecture (Goals 5 & 6)

### 1.1 Dual-Environment Deployment Matrix

| Capability | Production (`Cloudflare Pages`) | Active Dev / Staging (`GitHub Pages`) | Local Dev (`vite` / `wrangler pages dev`) |
|---|---|---|---|
| **Base Path (`VITE_BASE_PATH`)** | `/` | `/Trillis/` | `/Trillis/` (default) or `/` |
| **SPA Routing** | `public/_redirects` (excludes `/api/*` & static asset dirs) | Build-time `public/404.html` (`keep` derived from `VITE_BASE_PATH`) + `index.html` decoder | Vite dev server / `wrangler` |
| **Security Headers & CSP** | Real HTTP headers via `public/_headers` | `<meta name="referrer">` in `index.html` + viewer-level iframe CSP/sandbox | Same as target build |
| **Google OAuth Mode** | **Authorization Code + PKCE** via stateless Cloudflare Pages Functions (`functions/api/auth/google/*`) + encrypted `HttpOnly` refresh cookie | **Graceful GIS Token Fallback** (`google.accounts.oauth2.initTokenClient` in-memory 1h access token; zero server required) | GIS fallback (`npm run dev`) or full PKCE (`npx wrangler pages dev dist`) |
| **Recurring Host Cost** | **\$0 / month** (Cloudflare Pages Free tier; 0 KV/D1/Workers state) | **\$0 / month** (GitHub Pages Free) | **\$0** |

### 1.2 Production HTTP Security Headers & Strict CSP (`public/_headers`)

Cloudflare Pages serves `public/_headers` natively at the edge (`T3A-08`). Before activating strict CSP:
1. Pass `isEvalSupported: false` to `pdfjs.getDocument(...)` (`src/components/viewer/pdf/usePdfDocument.ts:L245-L256`) so `pdfjs-dist` never invokes `new Function(...)` (eliminating `'unsafe-eval'`).
2. Move the SPA 404 redirect decoder out of an inline `<script>` into an external module entry (or pre-bundle script), leaving **at most one** tiny deterministic pre-paint inline `<script>` in `index.html` (syncing `.dark` class plus `<html lang dir>` from `localStorage` inside `try/catch`) pinned by its exact `'sha256-...'` hash.
3. Include `<meta name="referrer" content="strict-origin-when-cross-origin" />` in `index.html` so GitHub Pages deployments (which ignore `_headers`) still protect `<video>`, `<audio>`, and `pdfjs` external fetches from leaking full course/query URLs.

```text
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-<PREPAINT_THEME_DIR_HASH>' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; font-src 'self' data:; connect-src 'self' https://www.googleapis.com https://oauth2.googleapis.com https://accounts.google.com https:; worker-src 'self'; manifest-src 'self'; frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com https://drive.google.com https://docs.google.com https://onedrive.live.com https://*.sharepoint.com https://accounts.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'

/sample-courses/*
  Cache-Control: public, max-age=86400

/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

*(Note on `Cross-Origin-Opener-Policy: same-origin-allow-popups`: keeps cross-origin isolation strong while permitting GIS fallback popups on desktop when needed. `'unsafe-inline'` on `style-src` is required for dynamic runtime pan/zoom CSS transforms, KaTeX inline metrics, and spreadsheet cell styles, mitigated by Wave 2's escape-normalized inline CSS sanitizer blocking `url()`, `image-set()`, and `position: fixed`.)*

### 1.3 Safe SPA Routing (`public/_redirects` & Base-Path-Aware `404.html`)

To prevent missing binary sample files, stale lazy JS chunks, future PWA Service Worker scripts, or API calls from returning `index.html` with `200 OK` (`T2-15`, `T3A-08`, `T4A-03`), `public/_redirects` explicitly passes static/API prefixes through to real `404` responses before the SPA fallback:

```text
/api/*                /api/:splat                  404
/assets/*             /assets/:splat               404
/sample-courses/*     /sample-courses/:splat       404
/screenshots/*        /screenshots/:splat          404
/sw.js                /sw.js                       404
/workbox-*            /workbox-:splat              404
/manifest.webmanifest /manifest.webmanifest        404
/*                    /index.html                  200
```

For GitHub Pages (`/Trillis/`) and local `vite preview`, a tiny Vite build plugin injects `keep = baseSegments.length` (`0` for `/`, `1` for `/Trillis/`) into `dist/404.html`, and the redirect decoder replaces only the first encoded `&` delimiter and normalizes leading `[\\/]+` (`T3A-09`).

### 1.4 Stateless Cloudflare Pages Functions OAuth Adapter (`functions/api/auth/google/*`)

To avoid hourly Google Identity Services re-prompts in production while keeping backend database costs at **\$0**, Cloudflare Pages Functions handle OAuth 2.0 Authorization Code + PKCE statelessly using Web Crypto (`AES-GCM` 256-bit authenticated encryption with secret `AUTH_COOKIE_SECRET`):

1. **Google OAuth Scopes Requested (Minimal Least-Privilege):**
   - `openid email profile` — display signed-in account badge/email locally.
   - `https://www.googleapis.com/auth/drive.appdata` — private application-only JSON sync store (invisible in the user's main Drive file list; cannot read any user Drive files).
   - `https://www.googleapis.com/auth/drive.file` — read/write **only** files explicitly created or picked by the user through Trillis (cannot read or list any other files in the user's Google Drive).
2. **Endpoints (`functions/api/auth/google/`):**
   - `GET /api/auth/google/login?code_challenge=...&state=...`: Redirects to `https://accounts.google.com/o/oauth2/v2/auth` with `access_type=offline`, `include_granted_scopes=true`, `prompt=consent` (only when no refresh cookie exists), PKCE `code_challenge_method=S256`, and a short-lived `HttpOnly; Secure; SameSite=Lax; Path=/api/auth/google` state nonce cookie.
   - `POST /api/auth/google/callback`: Verifies `state` cookie, exchanges `{ code, code_verifier }` against `https://oauth2.googleapis.com/token` using `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`, seals the returned `refresh_token` with `AES-GCM` (`AUTH_COOKIE_SECRET`) into `__Host-trillis_rt` (`HttpOnly; Secure; SameSite=Lax; Path=/api/auth/google; Max-Age=15552000`), and returns `{ accessToken, expiresIn, scope, user }` in the JSON response body (never stored in `localStorage`!).
   - `POST /api/auth/google/refresh`: Verifies `Origin` header matches the Pages deployment origin (CSRF defense alongside `SameSite=Lax` + custom `X-Trillis-Auth: 1` header), unseals `__Host-trillis_rt`, exchanges for a fresh 1-hour `access_token`, rotates the cookie if Google emits a new `refresh_token`, and returns `{ accessToken, expiresIn }` (`401` clears cookie cleanly if revoked).
   - `POST /api/auth/google/logout`: Best-effort revokes the unsealed token via `https://oauth2.googleapis.com/revoke` and clears `__Host-trillis_rt` (`Max-Age=0`).

### 1.5 PWA Compatibility Contract (Post-Phase 3 Implementation Readiness)

Although `vite-plugin-pwa` and offline app-shell caching will land during/after `ui-rebuild`, Phase 3 MUST obey three forward-compatibility invariants:
1. **CSP Worker & Manifest Allowances:** `worker-src 'self'` and `manifest-src 'self'` are active in `public/_headers` from Wave 1, and `/sw.js` + `/manifest.webmanifest` are excluded from SPA `index.html` rewrites in `public/_redirects`.
2. **Standalone-PWA Redirect-Safe OAuth & Zero Auth Caching:**
   - Installed mobile/desktop PWAs (`window.matchMedia('(display-mode: standalone)').matches`) break `window.open` OAuth popups on iOS Safari and Android WebAPKs. The primary Cloudflare OAuth flow uses **same-tab top-level navigation** (`/auth/callback` route inside the SPA scope), persisting `{ codeVerifier, state, returnTo }` in `sessionStorage` (with short-TTL IndexedDB fallback in `sync_meta` for iOS standalone context switches) before redirecting.
   - Future Workbox / Service Worker configurations **MUST register `NetworkOnly` routes** for `/api/auth/*`, `/auth/callback`, `https://accounts.google.com/*`, and `https://oauth2.googleapis.com/*`—never caching auth responses or intercepting OAuth navigations with cached app shells when query parameters carry error/auth codes.
3. **Layered Storage Durability (`navigator.storage.persist()` + Google Drive):**
   - Browser IndexedDB remains the instant offline primary store; `requestPersist()` (`navigator.storage.persist()`) is invoked upon first user file upload, course creation, or Google Sync opt-in (retryable if initially denied, unlike today's one-shot `fileStore.ts` latch — `T2-09`) and surfaced via `getStorageHealth()` alongside Drive backup status so Safari ITP 7-day eviction cannot silently destroy un-synced local study files.

---

## 2. Clean-Break v3 Canonical Schema (`Zod v4`)

All v3 schemas use **`zod@^4.6.7`** (`T1-12`, `T3A-07`) with explicit `.max(...)` bounds on every string, array, and record, zero `isReservedPrototypeKey` bypasses, and zero legacy v1/v2 fields (`semester` removed; position-derived ID rekeying removed).

### 2.1 Opaque Stable Identifiers & Display Tags (`T1-04`, `T1-08`)

Every entity receives an immutable opaque ID minted once at creation (or deterministic canonical IDs on bundled premade seed courses). Renaming a course code, retitling a lesson/resource, or reordering chapters **never mutates any ID**:

| Entity | Prefix & Format | Regex | Notes |
|---|---|---|---|
| **Course** | `crs_<id>` | `/^crs_[a-z0-9_]{8,40}$/` | Premade seeds use stable readable keys (`crs_premade_guide101`, `crs_premade_demo201`, `crs_premade_cs101`); user/forked courses mint `crs_<16-char-ulid-lower>`. URLs continue using human-friendly `/course/:slug` (or `/course/:courseId` fallback if a slug changes!). |
| **Chapter** | `ch_<id>` | `/^ch_[a-z0-9_]{8,40}$/` | Display tag `Ch1`, `Ch2` derived purely from sorted `chapters[]` index. |
| **Sub-Lesson** | `lsn_<id>` | `/^lsn_[a-z0-9_]{8,40}$/` | Display tag `Ch1 / L3` derived purely from `(chapterIndex, lessonIndex)`. |
| **Supplement** | `sup_<id>` | `/^sup_[a-z0-9_]{8,40}$/` | Display tag `S1`, `Ch1 / S1`, `Ch1 / L1 / S1` derived from placement & index. |
| **Resource (Material)** | `res_<id>` | `/^res_[a-z0-9_]{8,40}$/` | **New in v3 (`T1-08`):** Key used by `assessmentScores` and overlay ordering; renaming an exam never orphans student scores. |
| **Assessment Question** | `q_<id>` | `/^q_[a-z0-9_]{4,40}$/` | Validated against `isReservedPrototypeKey` (`T1-16`). |
| **File Reference** | `fil_<id>` | `/^fil_[a-z0-9_]{8,48}$/` | Immutable across renames; paired with `sha256` content digest for deduplication (`T1-09`). |

### 2.2 Hybrid Logical Clock (`HlcString`) & Tombstones (`T1-10`)

To merge offline edits deterministically across devices on Google Drive `drive.appdata` without a central coordinating database:

- **Format:** `HlcString = "${wallTimeMsHex12}-${logicalCounterHex4}-${nodeId8}"` (e.g., `"019483a2f1c0-0000-a9f31c2b"`).
  - Fixed-width zero-padded lowercase hex timestamps (`48-bit` ms epoch → valid past year 10,000) + `16-bit` logical counter + `32-bit` random per-browser-profile `nodeId` stored in `trillis_v3.sync_meta`.
  - **Comparison:** Standard ASCII/UTF-16 lexicographical string comparison (`a > b`) gives a strict total order across all devices with zero tie ambiguity.
  - **Clock-Drift Guard:** `hlcReceive(local, remote, nowMs)` clamps incoming wall clocks exceeding `nowMs + MAX_CLOCK_DRIFT_MS` (`5 minutes` soft warning, `24 hours` hard clamp to `Math.max(local.wallMs, nowMs)` + incremented counter) so one device with a misconfigured system year cannot permanently freeze future LWW writes.
- **Tombstones:** Deletions are represented as explicit records carrying `{ deletedAt: ISODateString, hlc: HlcString }` (or `{ status: 'todo', hlc }` for progress resets and `{ active: false, hlc }` for unbookmarks). Tombstones older than `TOMBSTONE_TTL_DAYS = 90` are compacted only after all known synced client sessions in `SyncManifest.clients` have observed a snapshot newer than the tombstone's `hlc`.

### 2.3 Unicode, Arabic/RTL & Locked `"Term"` Field Specifications (`T1-06`, `T1-11`, `T1-15`)

- **Unicode-Safe Course `slug` (`T1-06`):**
  1. Normalize input with `.trim().normalize('NFC').toLowerCase()`.
  2. Transliterate Eastern Arabic-Indic (`٠`–`٩`, U+0660..U+0669) and Extended Arabic-Indic (`۰`–`۹`, U+06F0..U+06F9) digits to ASCII `0`–`9`.
  3. Collapse whitespace/punctuation runs to single `-`, strip leading/trailing `-`, and validate against:
     ```ts
     export const UNICODE_SLUG_RE = /^(?!-)(?!.*--)[\p{L}\p{N}-]{1,120}(?<!-)$/u;
     ```
  4. Reject `isReservedPrototypeKey(slug)` and empty/hyphen-only strings (`"---"`). Fallback slug generation when a title contains only symbols uses `course-${shortOpaqueSuffix}` so multiple symbol/untitled drafts never collide.
- **Per-Course Content Direction & Locale (`T1-06`, `T4A-16`, `T5-15`):**
  - `dir: z.enum(['ltr', 'rtl', 'auto']).default('auto')`
  - `locale: z.string().trim().min(2).max(16).optional()` (BCP-47 tag, e.g., `'en'`, `'ar'`, `'ar-EG'`)
  - `resolveCourseContentDir(course)`: if `course.dir !== 'auto'`, returns `course.dir`; if `course.locale` starts with an RTL primary subtag (`ar`, `he`, `fa`, `ur`), returns `'rtl'`; otherwise inspects the first strong directional character of `course.title` (Unicode BiDi class `AL`/`R` → `'rtl'`, else `'ltr'`).
  - `CoursePage` and `useCourseEditorDraft` pass `{ rtl: resolveCourseContentDir(course) === 'rtl' }` into `layoutCourseTree(course, { rtl })` **independently of the app's UI chrome language**!
- **Locked `"Term"` Nomenclature (`T1-11`, `T5-18`):**
  - Replaces `semester: 1 | 2` everywhere with:
    ```ts
    export const CourseYearSchema = z.int().min(1).max(10);
    export const CourseTermSchema = z.int().min(1).max(4); // Term 1 .. Term 4
    ```
  - Optional `year?: number` (`1..10`) and optional `term?: 1 | 2 | 3 | 4`.
  - Display formatting moves to `src/i18n/` (`formatCourseTerm(course, locale)` → `"Year 2 · Term 1"` in `en`, `"السنة ٢ · الفصل ١"` in `ar`, `"Term 2"`, `"Year 1"`, or `null`).
  - Sorting (`compareCoursesByTermAndCode`): sorts deterministically by `(a.year ?? 999) - (b.year ?? 999)`, then `(a.term ?? 999) - (b.term ?? 999)`, then `localeCompare` on `code`.
- **Locale-Neutral `weekRange` (`T1-15`):**
  - Stored structurally as `WeekRangeSchema = z.object({ startWeek: z.int().min(1).max(52), endWeek: z.int().min(1).max(52).optional() }).refine((w) => w.endWeek === undefined || w.endWeek >= w.startWeek)` so English (`"Week 3"`, `"Weeks 1–3"`) and Arabic (`"الأسبوع ٣"`, `"الأسابيع ١–٣"`) render natively from `src/i18n/` without regex-parsing English `"Week"` prefixes.

### 2.4 Discriminated `FileRefSchema` (`T1-09`)

```ts
export const Sha256HexSchema = z.string().regex(/^[0-9a-f]{64}$/);

export const LocalFileRefSchema = z.object({
  kind: z.literal('local'),
  id: FileIdSchema,               // fil_*
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(127),
  sizeBytes: z.int().positive(),
  sha256: Sha256HexSchema,
});

export const BundledFileRefSchema = z.object({
  kind: z.literal('bundled'),
  id: FileIdSchema,               // e.g. fil_cs101_d88ed604
  assetPath: z.string().regex(/^sample-courses\/[a-z0-9/_.-]+$/i).max(255),
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(127),
  sizeBytes: z.int().positive(),
  sha256: Sha256HexSchema.optional(),
});

export const RemoteFileRefSchema = z.object({
  kind: z.literal('remote'),
  id: FileIdSchema,               // stable local logical ID (also cache key in files_blobs)
  provider: z.literal('google-drive'),
  remoteId: z.string().trim().min(1).max(128), // Google Drive fileId in drive.file
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(127),
  sizeBytes: z.int().positive(),
  sha256: Sha256HexSchema,
  revision: z.string().trim().max(128).optional(), // Drive headRevisionId / md5Checksum
});

export const FileRefSchema = z.discriminatedUnion('kind', [
  LocalFileRefSchema,
  BundledFileRefSchema,
  RemoteFileRefSchema,
]);
export type FileRef = z.infer<typeof FileRefSchema>;
```

### 2.5 Separated v3 Domain Entities: `CourseDefinition`, `UserCourseOverlay`, `ProgressStateV3` (`T1-05`, `T1-10`, `T1-12`)

```ts
// 1. Course Origin Metadata (Premade vs. User-Created vs. Forked Copy)
export const CourseOriginSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('premade'),
    premadeVersion: z.int().positive(), // incremented when bundled seed syllabus updates
  }),
  z.object({
    kind: z.literal('user'),
  }),
  z.object({
    kind: z.literal('forked'),
    sourceCourseId: CourseIdSchema,
    sourceTitle: z.string().trim().min(1).max(200),
    forkedAt: z.iso.datetime(),
    sourcePremadeVersion: z.int().positive().optional(),
  }),
]);

// 2. Canonical Course Definition (v3)
export const CourseDefinitionSchema = z.object({
  schemaVersion: z.literal(3),
  id: CourseIdSchema,                       // immutable crs_*
  slug: UnicodeSlugSchema,                  // NFC Unicode-safe URL slug
  code: z.string().trim().min(2).max(24),
  title: z.string().trim().min(2).max(200),
  department: z.string().trim().min(2).max(100),
  year: CourseYearSchema.optional(),
  term: CourseTermSchema.optional(),        // LOCKED: "Term" nomenclature (1..4)
  credits: z.int().min(1).max(12).optional(),
  dir: z.enum(['ltr', 'rtl', 'auto']).default('auto'),
  locale: z.string().trim().min(2).max(16).optional(),
  description: z.string().trim().min(1).max(4000),
  origin: CourseOriginSchema,
  hlc: HlcStringSchema,                     // LWW revision stamp for user/forked courses
  chapters: z.array(ChapterV3Schema).min(1).max(100),
  supplements: z.array(SpineSupplementV3Schema).max(100).optional(),
});
// + superRefine enforcing:
//   - chapters[i].order === i + 1 (contiguous 1..N — T1-14)
//   - spine supplements afterChapterOrder <= chapters.length (T1-14)
//   - unique entity IDs across all chapters, lessons, supplements, resources, questions
//   - O(V + E) DFS prerequisite DAG check rejecting all 1-hop and multi-hop cycles (T1-14)

// 3. Personal Course Overlay (applies cleanly on top of Premade AND User courses!)
export const ItemPersonalOverlaySchema = z.object({
  itemId: ItemIdSchema,                     // ch_* | lsn_* | sup_*
  personalNotes: z.object({
    text: z.string().max(50_000),           // empty string + deletedAt = cleared tombstone
    hlc: HlcStringSchema,
    deletedAt: z.iso.datetime().optional(),
  }).optional(),
  addedResources: z.array(
    z.object({
      resource: LessonResourceV3Schema,     // carries res_* ID + FileRef ('local' | 'remote') or url
      hlc: HlcStringSchema,
      deletedAt: z.iso.datetime().optional(),
    })
  ).max(100).default([]),
  addedCustomFields: z.array(
    z.object({
      id: z.string().regex(/^cf_[a-z0-9_]{8,40}$/),
      field: CustomFieldSchema,
      hlc: HlcStringSchema,
      deletedAt: z.iso.datetime().optional(),
    })
  ).max(50).default([]),
});

export const UserCourseOverlaySchema = z.object({
  schemaVersion: z.literal(3),
  courseId: CourseIdSchema,
  hiddenFromCatalog: z.object({             // lets users hide a premade course without deleting it
    hidden: z.boolean(),
    hlc: HlcStringSchema,
  }).optional(),
  lastSeenPremadeVersion: z.int().positive().optional(),
  items: z.record(ItemIdSchema, ItemPersonalOverlaySchema),
  hlc: HlcStringSchema,
});

// 4. Per-Course & Global Progress State (v3 CRDT-mergeable)
export const StampedLessonStatusSchema = z.object({
  status: LessonStatusSchema,               // 'todo' | 'learning' | 'done' | 'skipped' ('todo' kept as tombstone!)
  hlc: HlcStringSchema,
});

export const StampedAssessmentScoreSchema = z.object({
  bestScorePercent: z.number().min(0).max(100),
  latestScorePercent: z.number().min(0).max(100),
  attempts: z.int().min(1).max(100_000),
  passed: z.boolean(),
  updatedAt: z.iso.datetime(),
  hlc: HlcStringSchema,
});

export const CourseProgressRecordSchema = z.object({
  courseId: CourseIdSchema,
  bookmark: z.object({
    active: z.boolean(),
    hlc: HlcStringSchema,
  }).optional(),
  statuses: z.record(ItemIdSchema, StampedLessonStatusSchema),
  assessmentScores: z.record(ResourceIdSchema, StampedAssessmentScoreSchema), // keyed by res_* (T1-08)
  deletedAt: z.iso.datetime().optional(),   // set when forgetCourse() runs
  hlc: HlcStringSchema,
});

export const ProgressStateV3Schema = z.object({
  schemaVersion: z.literal(3),
  courses: z.record(CourseIdSchema, CourseProgressRecordSchema),
});
```

### 2.6 Premade Overlay vs. Explicit `"Fork a Copy"` Mechanics (`CHARTER.md` §1.7, `T1-05`)

1. **Studying & Annotating a Premade Course (Default — Personal Overlay):**
   - Author-provided syllabus notes (`item.notes`) render as read-only `"Instructor / Syllabus Notes"` when present, while the student's inline study notes (`DrawerNotesCard`), personal uploaded/Drive materials, and custom links read/write exclusively to `UserCourseOverlay` (`course_overlays` store).
   - Premade `CourseDefinition` JSON is **never copied** into `user_courses` or synced to `drive.appdata`; only the compact `UserCourseOverlay` delta syncs.
   - When a future Trillis release ships an updated `premadeVersion` for `CS101` or `GUIDE101`, every item matching an existing `itemId` retains its student progress, personal notes, and attached personal files automatically. Any overlay entry whose `itemId` was removed upstream is preserved inside an accessible `unlinkedOverlayItems` selector (`Object.keys(overlay.items)` minus active `courseItemIds`) so zero student notes or files are ever orphaned or garbage-collected!
2. **Structural Editing (`forkCourseDefinition` — Explicit `"Fork a Copy"`):**
   - Clicking `Fork a Copy` (or attempting to edit chapters/lessons on a premade course) invokes `forkCourseDefinition(premadeCourse, options: { copyPersonalOverlayAndProgress?: boolean })`:
     - Mints a new `id: crs_<ulid>` with `origin: { kind: 'forked', sourceCourseId: premadeCourse.id, sourceTitle: premadeCourse.title, forkedAt, sourcePremadeVersion }`.
     - Assigns a non-colliding slug (`${premadeCourse.slug}-copy`, `-copy-2`, …).
     - Optionally copies current progress statuses and folds/clones overlay notes into the new user-owned `CourseDefinition` so the student can restructure chapters/lessons freely without losing prior study progress.

---

## 3. Local IndexedDB Storage Engine & Transport-Agnostic Sync / Drive Adapters (`T2-11`)

### 3.1 Local IndexedDB Layout (`trillis_v3`, Version 1)

`localStorage` is restricted strictly to tiny synchronous pre-paint UI preferences (`trillis_theme`, `trillis_locale`, and fallback multi-tab lease heartbeats when `navigator.locks` is unavailable). All domain data moves out of 5 MB `localStorage` into one shared, connection-cached (`T2-09`), transaction-safe (`T2-03`) IndexedDB database **`trillis_v3`**:

| Object Store | Key (`keyPath`) | Contents | Sync Scope |
|---|---|---|---|
| `user_courses` | `id` (`crs_*`) | `{ course?: CourseDefinition, deletedAt?: string, hlc: HlcString }` | Synced via `SyncProvider` (`course_<id>.json`) |
| `course_overlays` | `courseId` (`crs_*`) | `UserCourseOverlay` | Synced via `SyncProvider` (`overlay_<courseId>.json`) |
| `progress` | `courseId` (`crs_*`) | `CourseProgressRecord` | Synced via `SyncProvider` (`progress.json`) |
| `files_meta` | `id` (`fil_*`) | `{ id, name, mimeType, sizeBytes, sha256, source: 'local' \| 'remote-cache', remoteId?, createdAt, lastAccessedAt }` | Metadata referenced inside `CourseDefinition` / `UserCourseOverlay` |
| `files_blobs` | `id` (`fil_*`) | `{ id, blob?: Blob, data?: Uint8Array }` (using 1-byte `structuredClone` probe — `T2-09`) | Synced on opt-in via `RemoteFileProvider` (`drive.file`) |
| `corrupt_backups` | `id` | Raw unparseable JSON/payload snapshots preserved without overwrite (`T2-14`); presence blocks `garbageCollectFiles` (`T2-01`, `SEAM-A1`) | Local diagnostic safety net |
| `sync_meta` | `key` | `nodeId`, last `hlc`, per-document remote `etag` & `remoteFileId` map, dirty outbox set, unresolved `SyncConflictRecord[]` | Local sync cursor state |

**Cross-Tab Coherence (`T2-04`, `T2-05`):**
- Mutations perform atomic IndexedDB read-merge-write transactions using the same HLC merge functions used for cloud sync, then post lightweight `{ store, ids, hlc }` invalidation messages over `BroadcastChannel('trillis_v3_bus')` so sibling tabs update without whole-blob clobbering.
- Active editor/builder tabs hold a non-expiring Web Lock (`navigator.locks.request('trillis_editor_active_<tabId>', ...)` — auto-released by the browser on tab crash/close without timer throttling! — `T2-05`), and `garbageCollectFiles` additionally skips any `files_meta` record with `Date.now() - createdAt < 10 * 60_000` (10-minute upload grace window) or while `corrupt_backups.count() > 0` (`SEAM-A1`).

### 3.2 Transport-Agnostic Provider Interfaces (`src/lib/sync/types.ts`)

```ts
export interface AuthSession {
  status: 'signed-out' | 'signed-in' | 'expired';
  mode: 'cloudflare-pkce' | 'gis-token' | null;
  user?: { email: string; displayName?: string; avatarUrl?: string };
  grantedScopes: ReadonlySet<string>;
}

export interface AuthTokenProvider {
  getSession(): AuthSession;
  getAccessToken(options?: { interactive?: boolean; signal?: AbortSignal }): Promise<string>;
  signIn(options?: { returnTo?: string; uploadFilesScope?: boolean }): Promise<AuthSession>;
  signOut(): Promise<void>;
  subscribe(listener: (session: AuthSession) => void): () => void;
}

export interface RemoteDocMeta {
  key: string;                  // e.g. 'manifest.json', 'progress.json', 'course_crs_xxx.json', 'overlay_crs_xxx.json'
  remoteId: string;
  etag: string;
  hlc?: HlcString;
  sizeBytes: number;
  updatedAt: string;
}

export interface SyncProvider {
  readonly providerId: string;  // 'google-drive-appdata' | 'memory-test' | future 'trillis-cloud'
  listDocuments(signal?: AbortSignal): Promise<readonly RemoteDocMeta[]>;
  getDocument<T>(key: string, signal?: AbortSignal): Promise<{ data: T; etag: string; remoteId: string } | null>;
  putDocument<T>(
    key: string,
    data: T,
    options?: { ifMatchEtag?: string; appProperties?: Record<string, string>; signal?: AbortSignal }
  ): Promise<{ etag: string; remoteId: string }>; // throws PreconditionFailedError on HTTP 412
  deleteDocument(key: string, options?: { ifMatchEtag?: string; signal?: AbortSignal }): Promise<void>;
}

export interface RemoteFileQuota {
  limitBytes: number | null;    // null = unlimited Drive account
  usageBytes: number;
  usageInDriveBytes: number;
}

export interface RemoteFileProvider {
  readonly providerId: string;  // 'google-drive-file' | 'memory-test'
  findBySha256(sha256: string, signal?: AbortSignal): Promise<RemoteFileRef | null>;
  uploadFile(
    blob: Blob,
    meta: { id: string; name: string; mimeType: string; sha256: string },
    options?: { onProgress?: (loaded: number, total: number) => void; signal?: AbortSignal }
  ): Promise<RemoteFileRef>;
  downloadFile(
    remoteId: string,
    options?: { onProgress?: (loaded: number, total: number) => void; signal?: AbortSignal }
  ): Promise<Blob>;
  deleteFile(remoteId: string, signal?: AbortSignal): Promise<void>;
  getQuota(signal?: AbortSignal): Promise<RemoteFileQuota>;
}
```

### 3.3 Google Drive `drive.appdata` Layout & Deterministic Conflict Resolution

Inside `appDataFolder`, files are granular rather than a single giant JSON blob so updating one checkbox never re-uploads 40 user courses:
- `manifest_v3.json`: `{ schemaVersion: 3, clients: Record<nodeId, { lastSyncHlc, updatedAt }>, docs: Record<docKey, { hlc, sha256, deletedAt? }> }`
- `progress_v3.json`: `ProgressStateV3`
- `overlay_<courseId>.json`: `UserCourseOverlay` (only for courses where the user has non-empty notes/personal files/hidden flag)
- `course_<courseId>.json`: `{ schemaVersion: 3, course?: CourseDefinition, deletedAt?: string, hlc }` (only for user-created or forked courses)

**Sync & Conflict Algorithm (`SyncEngine`):**
1. **Trigger Cadence (Quota-Friendly, Zero Polling Spam):** Debounced `2.5s` after local mutation, on `window` `focus` / `online` events (throttled to `>= 30s` minimum interval), and manual `"Sync Now"`. Zero high-frequency polling loops; `SyncStatusContext` stays decoupled from `CourseContext`/`ProgressContext` (`T2-12`) so status indicator transitions never re-render study/editor views.
2. **Pull & Compare:** Fetch `manifest_v3.json` (plus `files.list` in `appDataFolder` recording `appProperties.hlc` so stale manifests self-heal). Download only `docKey`s whose remote `hlc` differs from `sync_meta.lastSyncedHlc[docKey]`.
3. **Merge Rules by Entity Class:**
   - **`ProgressStateV3` (100% Automatic CRDT Merge):**
     - `statuses[itemId]`: pick record with higher `hlc` (`'todo'` tombstone beats older `'done'`, newer `'done'` beats older `'todo'`).
     - `bookmark`: pick higher `hlc`.
     - `assessmentScores[resourceId]`: `bestScorePercent = Math.max(local.best, remote.best)`, `passed = local.passed || remote.passed`, `latestScorePercent` & `updatedAt` from higher `hlc`, `attempts = Math.max(local.attempts, remote.attempts)` (or additive delta if tracked per attempt).
   - **`UserCourseOverlay` (100% Automatic Per-Field CRDT Merge):**
     - `personalNotes`: if `local.text === remote.text`, keep newer `hlc`; if only one side changed since `baseHlc`, take the changed side; if *both* devices concurrently edited the *same* item's `personalNotes` to different non-empty strings since last sync, preserve **both** seamlessly inside the note (`localText + "\n\n---\n*(Synced note from other device)*\n\n" + remoteText`) with a non-blocking undo/review flag—zero lost paragraphs and zero modal interruption!
     - `addedResources` / `addedCustomFields`: set-union by immutable `resource.id` / `field.id` using per-entry `hlc` + `deletedAt` tombstones.
   - **`CourseDefinition` (Optimistic `If-Match` + Three-Way Check):**
     - If only local changed (`remote.hlc === lastSyncedHlc`), upload with `If-Match: <etag>`.
     - If only remote changed (`local.hlc === lastSyncedHlc`), adopt remote.
     - If **both** devices concurrently modified the same `CourseDefinition` (`local.hlc !== lastSyncedHlc && remote.hlc !== lastSyncedHlc`) and HTTP `412` / diff detects overlapping structural edits, store a `SyncConflictRecord` (`{ courseId, localCourse, remoteCourse, detectedAt }`) in `sync_meta` without overwriting local work, exposing `resolveConflict(courseId, 'keep-local' | 'keep-remote' | 'fork-both')` for `ui-rebuild` (`T5-17`).
4. **`drive.file` Binary Attachment Sync & Local LRU Cache:**
   - When the user enables `"Back up uploaded course files to Google Drive"`, `GoogleDriveFileProvider` lazily creates/reuses one root folder named **`Trillis Study Files`** (`appProperties: { trillisRoot: 'v3' }`), checks `findBySha256(sha256)` via `appProperties.sha256` to avoid duplicate uploads, and uploads >5 MB files via **Google Drive Resumable Upload** (`uploadType=resumable` in 4 MB chunks with progress & abort support).
   - Once uploaded, the resource's `FileRef` upgrades from `kind: 'local'` to `kind: 'remote'` while keeping the local binary cached in `files_blobs` (`source: 'remote-cache'`) so offline viewing remains instant. On another device, clicking a `remote` material streams/downloads it from Drive into `files_blobs` (evicting least-recently-used `'remote-cache'` blobs only when local `QuotaExceededError` or cache ceiling is reached, while **never** evicting un-uploaded `'local'` blobs!).

---

## 4. Export & Import Rules: Local vs. Drive-Backed vs. Bundled Files (`T1-02`, `T1-07`, `T1-09`)

### 4.1 `.course.zip` & `.course.json` Export Rules (`trillis-course-package`, `schemaVersion: 3`)

| `FileRef.kind` in Course / Overlay | Export Mode A: **Portable Package (`.course.zip`, `includeFiles: true`)** | Export Mode B: **Definition Only (`.course.json`, `includeFiles: false`)** |
|---|---|---|
| **`local`** (IndexedDB only) | Read from `files_blobs`; pack at deterministic ASCII path `files/<fil_id>.<asciiExt>` (`T1-07`). If missing/evicted in IDB, record in `result.missingFiles` and **warn user explicitly in `ExportCourseDialog`** (`T1-02`)—never silently downgrade to `.course.json`! | Excluded from JSON payload by default (stripped or replaced with explicit placeholder warning banner before export so recipient never receives dangling broken `LocalFileRef`s — `T1-02`). |
| **`remote`** (`drive.file`) | Check `files_blobs` cache first; if not cached locally, download via `RemoteFileProvider.downloadFile(remoteId)` with progress bar & cancel support, pack into `files/<fil_id>.<asciiExt>`, and rewrite the exported `FileRef` inside `course.json` to `kind: 'local'` + manifest `attachments[]` so any classmate can import the `.course.zip` offline **without needing access to the author's private Google Drive**! If offline & uncached, surface in `result.missingFiles` before export. | By default (for sharing), strip private `remoteId` (same warning as `local`). Optional checkbox `"Keep my Google Drive file links (personal backup only)"` preserves `RemoteFileRef` verbatim for same-account backup. |
| **`bundled`** (`public/sample-courses/*`) | Kept as lightweight `BundledFileRef` (`0` bytes added to ZIP; never re-fetched over HTTP just to count bytes — `T4A-10`). Optional toggle `"Include bundled sample files for offline sharing"` fetches & packs them only when explicitly requested. | Kept as `BundledFileRef` verbatim. |
| **Personal Overlay (`UserCourseOverlay`)** | `ExportCourseDialog` offers an explicit opt-in toggle `"Include my personal notes & added materials"` (default `false` when sharing a syllabus, `true` when creating a personal backup). | Same explicit opt-in toggle. |

### 4.2 Import Validation & Archive Hardening Rules (`.course.zip`, `.course.json`, `.assessment.json`, Progress Backup)

1. **Clean-Break v3 Schema Gate:** All importers enforce `schemaVersion: 3` via Zod v4 (`CoursePackageEnvelopeV3Schema`, `AssessmentEnvelopeV3Schema`, `ProgressBackupV3Schema`). Loading a legacy v1/v2 file fails cleanly with a clear user-facing diagnostic (`"This file uses a pre-v3 format (v2) and is not compatible with Trillis v3."`) rather than carrying fragile coercion paths (`CHARTER.md` §1.4).
2. **Bounded Streaming Decompression (`T1-01`, `T3B-01`, `T3B-13`):** `.course.zip` rejects archives exceeding `MAX_COURSE_ZIP_ENTRIES = 2_000` and streams `course.json` through the shared byte-counting writer enforcing `MAX_IMPORT_FILE_BYTES = 50 MB` on **actual decompressed UTF-8 bytes** (never trusting ZIP central-directory `uncompressedSize`).
3. **Cross-OS UTF-8 NFC & Magic-Byte Safety (`T1-07`, `T1-13`, `T3A-06`):**
   - ZIP entry keys and `attachments[].path` / `attachments[].name` are `.normalize('NFC')`-normalized before lookup.
   - Every extracted attachment runs through hardened `validateMaterialFile` (bidirectional `ACTIVE_MARKUP_EXTENSIONS`↔MIME check, trailing-dot stripping, `.xht` blocklist), and assessment question `imageFile` attachments verify raster magic bytes (`PNG`, `JPEG`, `GIF`, `WebP`, `BMP`, `AVIF`) + `MAX_QUESTION_IMAGE_BYTES = 10 MB`.
   - Imported attachments compute `sha256` via Web Crypto `crypto.subtle.digest('SHA-256', ...)`; if `files_meta` already holds an identical `sha256` local blob, storage deduplicates cleanly (or mints a fresh `fil_*` handle referencing valid bytes) and rolls back newly written blobs on abort/quota failure.
   - `BundledFileRef` entries in an imported course verify against the static `BUNDLED_SAMPLE_FILES` allowlist and **never** write duplicate blobs into user IndexedDB (`T1-09`).
