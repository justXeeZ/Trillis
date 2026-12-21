# Trillis UI/UX Rebuild Guide

A compact companion to [`UI-Component-Checklist.md`](./UI-Component-Checklist.md) (the single source of truth) and the live preview app at [`kit/`](./kit/).

---

## 1. Core Design Principles

1. **Anti-AI-slop academic clarity.** Trillis is a calm, local-first study workspace — let typography, negative space, and Trillis's 3-tier Amber / Burnt Peach / Teal color coding carry hierarchy. Zero gratuitous gradients, glowing borders, nested card soup, or ornamental chrome. Keep the persistent sticky top bar theme-adaptive on `--card` (`border-b border-border`) in both Light and Dark modes.
2. **Purposeful, restrained motion.** Animate only to clarify spatial state — such as the sliding `--solid-bg` active indicator on segmented filter trays and sticky vertical rails, collapsible syllabus sections, and container-scoped `ModalSideDrawer` slides. Honor `prefers-reduced-motion: reduce`, use `--ease-trillis` (`cubic-bezier(0.22, 1, 0.36, 1)`) for Trillis motion, and leave generic overlay animations to `radix-nova`. Zero flashy show-off effects.
3. **Real-browser verification across Light, Dark, and RTL.** Never assume CSS works from reading source. Open every rebuilt atom, composite, and surface in the live `kit/` app and visually verify **Light**, **Dark**, and **Arabic/RTL** (`dir="rtl"`, `lang="ar"`) side by side — checking contrast, focus rings, clipping, icon mirroring, and sliding indicator geometry.

---

## 2. Non-Negotiable Guardrails

### Foundation & Component Defaults
- Use **`shadcn/ui`** with the **Radix** base, **`radix-nova`** preset, **Tailwind CSS v4**, `lucide-react` icons, and **`rtl: true`** in `components.json`.
- Wrap the app root in `<Direction.DirectionProvider dir={dir}>` from `radix-ui`.
- Leave **border radius**, **internal component spacing/padding/heights**, and **generic overlay animations** at `radix-nova` defaults. Do not introduce custom `--radius` overrides or pixel radius scales.
- Tag every rebuilt block cleanly: `[shadcn/ui: <Component>]`, `[shadcn/ui Extended: <Component>]`, or `[Custom Trillis]`.
- Keep **`ModalSideDrawer`** scoped (`position: absolute` inside workspaces and `ViewerShell`) and preserve `ViewerShell` multi-layer `onEscapeKeyDown` peeling before closing the outer `Dialog`.

### `<InfoPopover>` Pattern
- Implement `<InfoPopover>` strictly as a tiny stock wrapper:
  - `Popover` → `PopoverTrigger asChild` → `Button variant="ghost" size="icon-xs"` with `lucide-react` `Info` → `PopoverContent`.
- **Forbidden:** custom `14×14px` circles, `9px` monospace `i` glyphs, `+1px` baseline hacks, or sub-`12px` popover copy.

### Token Contract (Zero Legacy Names)
- Use `shadcn/ui`'s exact CSS variable names (`--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--destructive-foreground`, `--border`, `--input`, `--ring`) populated with Trillis's Light (`:root`) and Dark (`.dark`) hex values.
- Use Trillis extension tokens only where `shadcn/ui` lacks an equivalent: `--solid-bg`/`--on-ink`, `--brand`/`--on-brand`, `--line-strong`, `--hero`, `--stage`, `--scrim`, `--shadow-elevated`, `--ease-trillis`, `--overlay-*`, `--tier-{chapter,lesson,supplement}-{bg,fg,bd}`, `--focus-{chapter,lesson,supplement}`, `--status-{todo,learning,done,skipped}-{bg,fg,bd}`, `--progress-{learning,done}`, `--feedback-warning-*`, soft `--feedback-danger-*`, and `--res-{kind}-{bg,fg}`.
- Reuse `--status-learning-*` for Info banners, `--status-done-*` for Success banners, and `--destructive` / `--destructive-foreground` for solid danger CTAs. Never invent duplicate aliases.

### Typography & Legibility
- **Primary UI & reading:** `DM Sans` paired with `IBM Plex Sans Arabic`.
- **Display & roadmap:** `Fredoka` paired with `IBM Plex Sans Arabic`.
- **Tabular & code:** `JetBrains Mono` (`tabular-nums`).
- **Math:** `KaTeX` (always `dir="ltr"`).
- Maintain a **`12px` legibility floor** across all UI copy. Set `line-height: 1.6` on `[dir="rtl"]` and `:lang(ar)` prose containers.

### Directionality & Isolation (`LTR` Default + `RTL` Ready)
- Default `<html lang="en" dir="ltr">` with live toggle support for Arabic/RTL.
- Use logical Tailwind utilities everywhere: `ms-` / `me-` / `ps-` / `pe-` / `start-` / `end-` / `border-s` / `border-e` / `text-start` / `text-end`.
- Apply `rtl:rotate-180` to directional icons (back links, breadcrumbs, `From → To`, page/slide/match navigation).
- Mirror SVG roadmap tree branch sides (`start` / `end`) symmetrically around the central spine in RTL.
- Put **`dir="auto"`** on user-authored content (titles, descriptions, notes, assessment text, custom fields).
- Put **`dir="ltr"`** on media sliders (seek/volume), `DD / MM / YYYY` dates, course codes (`CS 204`), URLs, code blocks, KaTeX math, and `<kbd>` shortcuts (Lucide `Command` + lowercase `k`).
- Measure sliding `--solid-bg` indicators via an RTL-safe `ResizeObserver` + `getBoundingClientRect()` hook so active fills never invert or drift in RTL.

### Signature Trillis Patterns
- Contrast-matched canonical brand SVGs (Dark assets on Light surfaces; Light assets on Dark surfaces).
- Dashed `--line-strong` creation triggers and `underline dashed 1px` hover rule on inline prose links.
- Sectioned chapter progress bar (one segment per chapter: `--brand`, `--progress-learning`, `--progress-done`, `--muted`).

---

## 3. Working & Verifying in `kit/`

1. **Develop inside `docs/UI-UX rebuild/kit/`** — run `npm run dev` (stop it when done), `npx tsc --noEmit`, and `npm run build` strictly from inside `kit/`.
2. **Real-browser Light / Dark / RTL pass before checking off `[ ]` items** in `UI-Component-Checklist.md`:
   - **Theme parity:** Toggle Light and Dark — confirm the sticky `--card` top bar, contrast-matched brand SVG swap, `--overlay-*` dark-stage controls, and 3-tier Amber / Burnt Peach / Teal badges stay crisp.
   - **Directionality & mixed scripts:** Toggle `EN (LTR)` ↔ `العربية (RTL)` — confirm `DirectionProvider` updates portals/menus, directional arrows rotate (`rtl:rotate-180`), `From → To` and SVG tree branch sides mirror, Arabic prose uses `IBM Plex Sans Arabic` with `line-height: 1.6`, user prose uses `dir="auto"`, and sliders, `DD / MM / YYYY` dates, course codes, `<kbd>` (`Command` + `k`), code, and KaTeX stay `dir="ltr"`.
   - **Sliding indicator & motion:** Switch segments in the filter tray and sticky rail in both LTR and RTL to confirm the `--solid-bg` indicator tracks the active item accurately on resize and respects `prefers-reduced-motion: reduce`.
   - **Stock `<InfoPopover>`:** Click/Enter and `Esc`/outside-dismiss the stock `Popover` + ghost `icon-xs` `Info` button; confirm viewport-edge flipping works in both directions.
   - **Keyboard & focus rings:** Tab through standard controls (`--ring`), syllabus cards/tree nodes (`--focus-{chapter,lesson,supplement}`), and media overlays (`--overlay-ring`).
3. **Update checklist status only after verifying L / D / R** — never mark a block complete from code inspection alone.

---

## 4. Strict Workspace Isolation Boundary

- Everything in this rebuild lives strictly inside `docs/UI-UX rebuild/` (with the live preview app inside `docs/UI-UX rebuild/kit/`).
- Never modify, create, delete, or touch any file outside `docs/UI-UX rebuild/` (including root `src/`, `package.json`, `docs/CHANGELOG.md`, `AGENTS.md`, or configs) unless the user explicitly asks.

