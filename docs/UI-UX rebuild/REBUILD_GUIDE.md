# Trillis UI/UX Rebuild Guide

A compact companion to [`UI-Component-Checklist.md`](./UI-Component-Checklist.md) (the single source of truth) and the live preview app at [`kit/`](./kit/).

---

## 1. Core Design Principles

1. **Anti-AI-slop academic clarity.** Trillis is a calm, local-first study workspace — let typography, negative space, and Trillis's 3-tier Amber / Burnt Peach / Teal color coding carry hierarchy. Zero gratuitous gradients, glowing borders, nested card soup, or ornamental chrome. Keep the persistent sticky top bar theme-adaptive on `--card` (`border-b border-border`) in both Light and Dark modes.
2. **Purposeful, restrained motion.** Animations are intentionally deferred until after Phases 1–3 are complete; keep filter trays and vertical rails clean and static for now, honor `prefers-reduced-motion: reduce`, and leave generic overlay transitions to `radix-nova`. Zero flashy show-off effects.
3. **Real-browser verification across Light, Dark, and RTL.** Never assume CSS works from reading source. Open every rebuilt atom, composite, and surface in the live `kit/` app and visually verify **Light**, **Dark**, and **Arabic/RTL** (`dir="rtl"`, `lang="ar"`) side by side — checking contrast, focus rings, clipping, icon mirroring, and aligned `Select` poppers.

---

## 2. Non-Negotiable Guardrails

### Foundation & Component Defaults
- Use **`shadcn/ui`** with the **Radix** base, **`radix-nova`** preset, **Tailwind CSS v4**, `lucide-react` icons, and **`rtl: true`** in `components.json`.
- **Stock-Registry Gate:** Always check official `@shadcn/*` v4 primitives (`kbd`, `button-group`, `input-group`, `field`, `item`, `calendar`, `scroll-area`, `table`, `empty`, `spinner`, `skeleton`, `accordion`) before introducing any `[Custom Trillis]` atom or molecule. Use `ScrollArea` for bounded internal scroll panes while keeping `<body>` scrolling native.
- Wrap the app root in `<Direction.DirectionProvider dir={dir}>` from `radix-ui`.
- Fix `radix-nova` preset papercuts **once in `components/ui/`** (never via call-site `!important` workarounds): squircley `rounded-sm` (`6px`) on `Badge`, `position="popper"` + `min-w-(--radix-select-trigger-width)` on `SelectContent`, `w-auto min-w-40` + `whitespace-nowrap` on `DropdownMenuContent`, `--accent` + `--brand` border on active `Toggle`, and `--scrim` (no `backdrop-blur-xs`) on `Dialog` / `AlertDialog` / `Sheet` overlays. Do not introduce custom `--radius` overrides or pixel radius scales.
- Tag every rebuilt block cleanly: `[shadcn/ui: <Component>]`, `[shadcn/ui Extended: <Component>]`, or `[Custom Trillis]`.
- Keep **`ModalSideDrawer`** scoped (`position: absolute` inside workspaces and `ViewerShell`) and preserve `ViewerShell` multi-layer `onEscapeKeyDown` peeling before closing the outer `Dialog`.

### `<InfoPopover>` Pattern
- Implement `<InfoPopover>` strictly as a tiny stock wrapper:
  - `Popover` → `PopoverTrigger asChild` → `Button variant="ghost" size="icon-xs"` with `lucide-react` `Info` → `PopoverContent`.
- **Forbidden:** custom `14×14px` circles, `9px` monospace `i` glyphs, `+1px` baseline hacks, or sub-`12px` popover copy.

### Token Contract (Zero Legacy Names)
- Use `shadcn/ui`'s exact CSS variable names (`--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--destructive-foreground`, `--border`, `--input`, `--ring`) populated with Trillis's Light (`:root`) and Dark (`.dark`) hex values.
- Use Trillis extension tokens only where `shadcn/ui` lacks an equivalent: `--solid-bg`/`--on-ink`, `--brand`/`--on-brand`, `--line-strong`, `--hero`, `--stage`, `--scrim`, `--shadow-elevated`, `--ease-trillis`, `--overlay-*`, `--tier-{chapter,lesson,supplement}-{bg,fg,bd}`, `--status-{todo,learning,done,skipped}-{bg,fg,bd}`, `--progress-{learning,done}`, `--feedback-warning-*`, soft `--feedback-danger-*`, and `--res-{kind}-{bg,fg}`. Maintain automated luminance separation invariants between `--background`, `--card`, `--popover`, and `--muted` plus `>= 3:1` WCAG 1.4.11 `--input` contrast, and use standard `--ring` for keyboard focus across all controls and cards.
- Reuse `--status-learning-*` for Info banners, `--status-done-*` for Success banners, and `--destructive` / `--destructive-foreground` for solid danger CTAs. Never invent duplicate aliases.

### Typography & Legibility
- **Primary UI & reading:** `DM Sans` paired with `Alan Sans` (Arabic).
- **Display & roadmap:** `Fredoka` paired with `Rubik` (Arabic).
- **Tabular & code:** `Cascadia Mono` (`tabular-nums`).
- **Math:** `KaTeX` (always `dir="ltr"`).
- Maintain a **`12px` legibility floor** across all UI copy. Set `line-height: 1.6` on `[dir="rtl"]` and `:lang(ar)` prose containers.

### Directionality & Isolation (`LTR` Default + `RTL` Ready)
- Default `<html lang="en" dir="ltr">` with live toggle support for Arabic/RTL.
- Use logical Tailwind utilities everywhere: `ms-` / `me-` / `ps-` / `pe-` / `start-` / `end-` / `border-s` / `border-e` / `text-start` / `text-end`.
- Apply `rtl:rotate-180` to directional icons (back links, breadcrumbs, `From → To`, page/slide/match navigation).
- Mirror SVG roadmap tree branch sides (`start` / `end`) symmetrically around the central spine in RTL.
- Put **`dir="auto"`** on user-authored content (titles, descriptions, notes, assessment text, custom fields).
- Put **`dir="ltr"`** on media sliders (seek/volume), `DD / MM / YYYY` dates, course codes (`CS 204`), URLs, code blocks, KaTeX math, and `<kbd>` shortcuts (Lucide `Command` + lowercase `k`).
- Keep segmented filter trays and vertical rails visually identical to stock `shadcn/ui` `Tabs` (`rounded-lg bg-muted p-[3px]`, `rounded-md` items), using `--solid-bg` / `--on-ink` for the active item.

### Signature Trillis Patterns
- Contrast-matched canonical brand SVGs (Dark assets on Light surfaces; Light assets on Dark surfaces).
- Dashed `--line-strong` creation triggers and `underline dashed 1px` hover rule across all text navigation links (prose, back links, `BreadcrumbLink`, `Button variant="link"`, footer links).
- Filter trays & vertical rails sharing stock `Tabs` (`variant="solid"`, uniform `px-3`, no count clutter) and unified `h-1.5` `--primary` progress bars.

---

## 3. Working & Verifying in `kit/`

1. **Develop inside `docs/UI-UX rebuild/kit/`** — run `npm run dev` (stop it when done), `npx tsc --noEmit`, and `npm run build` strictly from inside `kit/`.
2. **Real-browser Light / Dark / RTL pass before checking off `[ ]` items** in `UI-Component-Checklist.md`:
   - **Theme parity:** Toggle Light and Dark — confirm the sticky `--card` top bar, contrast-matched brand SVG swap, `--overlay-*` dark-stage controls, and 3-tier Amber / Burnt Peach / Teal badges stay crisp.
   - **Directionality & mixed scripts:** Toggle `EN (LTR)` ↔ `العربية (RTL)` — confirm `DirectionProvider` updates portals/menus, directional arrows rotate (`rtl:rotate-180`), `From → To` and SVG tree branch sides mirror, Arabic prose uses `Alan Sans` / `Rubik` with `line-height: 1.6`, user prose uses `dir="auto"`, and sliders, `DD / MM / YYYY` dates, course codes, `<kbd>` (`Command` + `k`), code, and KaTeX stay `dir="ltr"`.
   - **Filter trays, rails & aligned poppers:** Switch segments in the static filter tray and vertical rail in both LTR and RTL, verify `Tabs` height matches `SegmentedTray` (`h-8`), and verify `Select` popper dropdowns match their trigger width.
   - **Stock `<InfoPopover>`:** Click/Enter and `Esc`/outside-dismiss the stock `Popover` + ghost `icon-xs` `Info` button; confirm viewport-edge flipping works in both directions.
   - **Keyboard, invariants & Playwright suite (`npm run test:e2e`):** Run the 4-part Playwright suite verifying token luminance & `>= 3:1` border invariants, `axe-core` WCAG 2.1 AA across L/D/R and open overlays, single-line geometry/wrapping & popper alignment, and RTL chevron orientation.
3. **Update checklist status only after verifying L / D / R** — never mark a block complete from code inspection alone.

---

## 4. Strict Workspace Isolation Boundary

- Everything in this rebuild lives strictly inside `docs/UI-UX rebuild/` (with the live preview app inside `docs/UI-UX rebuild/kit/`).
- Never modify, create, delete, or touch any file outside `docs/UI-UX rebuild/` (including root `src/`, `package.json`, `docs/CHANGELOG.md`, `AGENTS.md`, or configs) unless the user explicitly asks.

