# Trillis UI/UX Rebuild Checklist

> **Single Source of Truth**
> `docs/UI-UX rebuild/UI-Component-Checklist.md` is the primary anchor for the **Trillis UI/UX rebuild**. Read [`REBUILD_GUIDE.md`](./REBUILD_GUIDE.md) alongside it for core design principles and guardrails.
>
> **Preview home:** Self-contained live Vite + React + `shadcn/ui` app at `docs/UI-UX rebuild/kit/` (no static HTML mockups).
>
> **Verification key:** Track each item across **L** (Light) · **D** (Dark) · **R** (RTL/Arabic) in `kit/`. Classification tags: `[shadcn/ui: <Component>]`, `[shadcn/ui Extended: <Component>]`, `[Custom Trillis]`.

---

## 1. Locked Architecture & Identity Backbone

### 1.1 Architectural & Identity Backbone

| Scope | Decision |
| :--- | :--- |
| UI foundation | `shadcn/ui` (**Radix** base, **`radix-nova`** preset), **Tailwind CSS v4** (`shadcn/tailwind.css` + `tw-animate-css`), `lucide-react` icons, **`rtl: true`**, `<Direction.DirectionProvider>` from `radix-ui` |
| Preview home | Live Vite + React + `shadcn/ui` app at `docs/UI-UX rebuild/kit/` (visual mirror of this checklist, tested with Playwright + `@axe-core/playwright`) |
| Language & direction | English default (`lang="en"`, `dir="ltr"`), Arabic/RTL ready (`Rubik` display + `Alan Sans` body, `dir="auto"` user prose, `dir="ltr"` isolated literals, logical Tailwind utilities) |
| Typography | `DM Sans` + `Alan Sans` (UI/reading), `Fredoka` + `Rubik` (display/roadmap), `Cascadia Mono` (tabular/code), `KaTeX` (math); **`12px` legibility floor** |
| Color contract | Standard `shadcn/ui` CSS variables filled with Trillis hex values + Trillis-specific extensions only (Section 2) |
| Border radii | Stock `radix-nova` default scale (`--radius: 0.625rem` / `10px`, no custom pixel scales); squircley `rounded-sm` (`6px`) on `Badge` (`h-5` / `20px` height, replacing `rounded-4xl` full pills); `rounded-full` reserved strictly for circular/linear tracks |
| Brand marks | 4 canonical contrast-matched SVGs (Section 1.2); Navbar uses contrast-matched Logo tile + `Trillis` in `Fredoka` (wordmark reserved for hero/brand surfaces) |
| Academic cadence | Independent optional `Year` (`1–6`) and `Term` (`1–4`) `Select`s — no Cartesian dropdowns or seasonal Fall/Spring labels |
| Signature patterns | Solid theme-adaptive sticky top bar on `--card` (`border-b border-border`, no backdrop blur), `--scrim` modal overlays (no backdrop blur), dashed creation triggers, `underline dashed 1px` on all text links, static filter trays & vertical rails sharing stock `Tabs` (`variant="solid"`, uniform `px-3`, no count clutter), unified `h-1.5` `--primary` progress bars, standard `--ring` focus everywhere |

### 1.2 Brand Logo & Wordmark SVGs (Canonical — Preserved Verbatim)

Contrast-matched by target surface:
- **Light surfaces (`--background` / `--card`):** Dark-Tile Logo + Dark Wordmark.
- **Dark surfaces (`--background` / `--card` in `.dark`):** White-Tile Logo + Light Wordmark.

**1. Dark-Tile Logo for Light Surfaces —** `trillis-logo-dark-tile-for-light-surfaces.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" role="img" aria-label="Trillis logo">
  <defs>
    <radialGradient id="bg-dark" cx="50" cy="50" r="65" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1b2538" />
      <stop offset="55%" stop-color="#121926" />
      <stop offset="100%" stop-color="#0b0f17" />
    </radialGradient>

    <linearGradient id="slate-dark" x1="34" y1="20" x2="34" y2="85" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fdfcfa" />
      <stop offset="55%" stop-color="#e2e8f0" />
      <stop offset="100%" stop-color="#cbd5e1" />
    </linearGradient>

    <linearGradient id="violet-dark" x1="17" y1="45" x2="80" y2="20" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#c4b5fd" />
      <stop offset="50%" stop-color="#a78bfa" />
      <stop offset="100%" stop-color="#7c3aed" />
    </linearGradient>

    <linearGradient id="amber-dark" x1="69" y1="13" x2="85" y2="31" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fde68a" />
      <stop offset="50%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="100" height="100" rx="22" fill="url(#bg-dark)" />
  <path d="M 61 65 Q 63 53 80 50" stroke="url(#violet-dark)" stroke-width="11" stroke-linecap="round" />
  <line x1="34" y1="82" x2="34" y2="23" stroke="url(#slate-dark)" stroke-width="12" stroke-linecap="round" />
  <line x1="61" y1="82" x2="61" y2="54" stroke="url(#slate-dark)" stroke-width="12" stroke-linecap="round" />
  <line x1="17" y1="37" x2="77" y2="22" stroke="url(#violet-dark)" stroke-width="12" stroke-linecap="round" />
  <circle cx="34" cy="32.75" r="9.5" fill="url(#violet-dark)" />
  <circle cx="80" cy="50" r="8" fill="url(#violet-dark)" />
  <circle cx="77" cy="22" r="10.5" fill="url(#amber-dark)" />
</svg>
```

**2. Dark Wordmark for Light Surfaces —** `trillis-wordmark-dark-for-light-surfaces.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 8 224 86" fill="none" role="img" aria-label="Trillis">
  <defs>
    <linearGradient id="slate-grad" x1="0" y1="22" x2="0" y2="88" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#243044" />
      <stop offset="45%" stop-color="#121926" />
      <stop offset="100%" stop-color="#0b0f17" />
    </linearGradient>

    <linearGradient id="violet-t" x1="12" y1="39" x2="77" y2="22" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#c4b5fd" />
      <stop offset="48%" stop-color="#8b5cf6" />
      <stop offset="100%" stop-color="#6d28d9" />
    </linearGradient>

    <linearGradient id="violet-r" x1="59" y1="66" x2="87" y2="46" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#c4b5fd" />
      <stop offset="45%" stop-color="#8b5cf6" />
      <stop offset="100%" stop-color="#5b21b6" />
    </linearGradient>

    <linearGradient id="violet-s-top" x1="186" y1="51" x2="223" y2="55" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#c4b5fd" />
      <stop offset="45%" stop-color="#8b5cf6" />
      <stop offset="100%" stop-color="#5b21b6" />
    </linearGradient>
    <linearGradient id="violet-s-bot" x1="183" y1="80" x2="219" y2="82" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#c4b5fd" />
      <stop offset="45%" stop-color="#8b5cf6" />
      <stop offset="100%" stop-color="#5b21b6" />
    </linearGradient>

    <linearGradient id="amber-grad" x1="69" y1="13" x2="85" y2="31" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fde047" />
      <stop offset="48%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#d97706" />
    </linearGradient>

    <linearGradient id="peach-grad" x1="97" y1="29" x2="109" y2="43" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#f6a68d" />
      <stop offset="48%" stop-color="#e97451" />
      <stop offset="100%" stop-color="#ad3c1a" />
    </linearGradient>

    <linearGradient id="teal-grad" x1="160" y1="29" x2="172" y2="43" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#5eead4" />
      <stop offset="48%" stop-color="#14b8a6" />
      <stop offset="100%" stop-color="#0d9488" />
    </linearGradient>
  </defs>

  <path d="M 61 65 Q 63 53 80 50" stroke="url(#violet-r)" stroke-width="11" stroke-linecap="round" />
  <line x1="34" y1="82" x2="34" y2="23" stroke="url(#slate-grad)" stroke-width="12" stroke-linecap="round" />
  <line x1="61" y1="82" x2="61" y2="54" stroke="url(#slate-grad)" stroke-width="12" stroke-linecap="round" />
  <line x1="17" y1="37" x2="77" y2="22" stroke="url(#violet-t)" stroke-width="12" stroke-linecap="round" />
  <circle cx="34" cy="32.75" r="9.5" fill="url(#violet-t)" />
  <circle cx="80" cy="50" r="8" fill="url(#violet-r)" />
  <circle cx="77" cy="22" r="10.5" fill="url(#amber-grad)" />
  <line x1="103" y1="82" x2="103" y2="54" stroke="url(#slate-grad)" stroke-width="12" stroke-linecap="round" />
  <circle cx="103" cy="36" r="7.5" fill="url(#peach-grad)" />
  <line x1="124" y1="82" x2="124" y2="34.5" stroke="url(#slate-grad)" stroke-width="12" stroke-linecap="round" />
  <line x1="145" y1="82" x2="145" y2="34.5" stroke="url(#slate-grad)" stroke-width="12" stroke-linecap="round" />
  <line x1="166" y1="82" x2="166" y2="54" stroke="url(#slate-grad)" stroke-width="12" stroke-linecap="round" />
  <circle cx="166" cy="36" r="7.5" fill="url(#teal-grad)" />
  <path d="M 189 55 Q 202 47 215 53.5" stroke="url(#violet-s-top)" stroke-width="11" stroke-linecap="round" />
  <circle cx="215" cy="53.5" r="7.5" fill="url(#violet-s-top)" />
  <path d="M 215 80 Q 203 87.5 191 80.5" stroke="url(#violet-s-bot)" stroke-width="11" stroke-linecap="round" />
  <circle cx="191" cy="80.5" r="7.5" fill="url(#violet-s-bot)" />
  <line x1="188" y1="54" x2="217" y2="81" stroke="url(#slate-grad)" stroke-width="12" stroke-linecap="round" />
</svg>
```

**3. White-Tile Logo for Dark Surfaces —** `trillis-logo-light-tile-for-dark-surfaces.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" role="img" aria-label="Trillis logo">
  <defs>
    <radialGradient id="bg-light" cx="50" cy="50" r="62" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="42%" stop-color="#faf8f4" />
      <stop offset="100%" stop-color="#d9d4c9" />
    </radialGradient>

    <linearGradient id="slate-light" x1="34" y1="20" x2="34" y2="85" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="50%" stop-color="#121926" />
      <stop offset="100%" stop-color="#0b0f17" />
    </linearGradient>

    <linearGradient id="violet-light" x1="17" y1="45" x2="80" y2="20" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#a78bfa" />
      <stop offset="55%" stop-color="#7c3aed" />
      <stop offset="100%" stop-color="#6d28d9" />
    </linearGradient>

    <linearGradient id="amber-light" x1="69" y1="13" x2="85" y2="31" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fbbf24" />
      <stop offset="55%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#d97706" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="100" height="100" rx="22" fill="url(#bg-light)" />
  <path d="M 61 65 Q 63 53 80 50" stroke="url(#violet-light)" stroke-width="11" stroke-linecap="round" />
  <line x1="34" y1="82" x2="34" y2="23" stroke="url(#slate-light)" stroke-width="12" stroke-linecap="round" />
  <line x1="61" y1="82" x2="61" y2="54" stroke="url(#slate-light)" stroke-width="12" stroke-linecap="round" />
  <line x1="17" y1="37" x2="77" y2="22" stroke="url(#violet-light)" stroke-width="12" stroke-linecap="round" />
  <circle cx="34" cy="32.75" r="9.5" fill="url(#violet-light)" />
  <circle cx="80" cy="50" r="8" fill="url(#violet-light)" />
  <circle cx="77" cy="22" r="10.5" fill="url(#amber-light)" />
</svg>
```

**4. Light Wordmark for Dark Surfaces —** `trillis-wordmark-light-for-dark-surfaces.svg`

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 8 224 86" fill="none" role="img" aria-label="Trillis">
  <defs>
    <linearGradient id="slate-grad-dark" x1="0" y1="22" x2="0" y2="88" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fdfcfa" />
      <stop offset="50%" stop-color="#e2e8f0" />
      <stop offset="100%" stop-color="#cbd5e1" />
    </linearGradient>

    <linearGradient id="violet-t-dark" x1="12" y1="39" x2="77" y2="22" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ddd6fe" />
      <stop offset="48%" stop-color="#a78bfa" />
      <stop offset="100%" stop-color="#7c3aed" />
    </linearGradient>

    <linearGradient id="violet-r-dark" x1="59" y1="66" x2="87" y2="46" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ddd6fe" />
      <stop offset="45%" stop-color="#a78bfa" />
      <stop offset="100%" stop-color="#7c3aed" />
    </linearGradient>

    <linearGradient id="violet-s-top-dark" x1="186" y1="51" x2="223" y2="55" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ddd6fe" />
      <stop offset="45%" stop-color="#a78bfa" />
      <stop offset="100%" stop-color="#7c3aed" />
    </linearGradient>
    <linearGradient id="violet-s-bot-dark" x1="183" y1="80" x2="219" y2="82" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ddd6fe" />
      <stop offset="45%" stop-color="#a78bfa" />
      <stop offset="100%" stop-color="#7c3aed" />
    </linearGradient>

    <linearGradient id="amber-grad-dark" x1="69" y1="13" x2="85" y2="31" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fde68a" />
      <stop offset="50%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>

    <linearGradient id="peach-grad-dark" x1="97" y1="29" x2="109" y2="43" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fad2c6" />
      <stop offset="48%" stop-color="#f39a7d" />
      <stop offset="100%" stop-color="#e97451" />
    </linearGradient>

    <linearGradient id="teal-grad-dark" x1="160" y1="29" x2="172" y2="43" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ccfbf1" />
      <stop offset="48%" stop-color="#2dd4bf" />
      <stop offset="100%" stop-color="#14b8a6" />
    </linearGradient>
  </defs>

  <path d="M 61 65 Q 63 53 80 50" stroke="url(#violet-r-dark)" stroke-width="11" stroke-linecap="round" />
  <line x1="34" y1="82" x2="34" y2="23" stroke="url(#slate-grad-dark)" stroke-width="12" stroke-linecap="round" />
  <line x1="61" y1="82" x2="61" y2="54" stroke="url(#slate-grad-dark)" stroke-width="12" stroke-linecap="round" />
  <line x1="17" y1="37" x2="77" y2="22" stroke="url(#violet-t-dark)" stroke-width="12" stroke-linecap="round" />
  <circle cx="34" cy="32.75" r="9.5" fill="url(#violet-t-dark)" />
  <circle cx="80" cy="50" r="8" fill="url(#violet-r-dark)" />
  <circle cx="77" cy="22" r="10.5" fill="url(#amber-grad-dark)" />
  <line x1="103" y1="82" x2="103" y2="54" stroke="url(#slate-grad-dark)" stroke-width="12" stroke-linecap="round" />
  <circle cx="103" cy="36" r="7.5" fill="url(#peach-grad-dark)" />
  <line x1="124" y1="82" x2="124" y2="34.5" stroke="url(#slate-grad-dark)" stroke-width="12" stroke-linecap="round" />
  <line x1="145" y1="82" x2="145" y2="34.5" stroke="url(#slate-grad-dark)" stroke-width="12" stroke-linecap="round" />
  <line x1="166" y1="82" x2="166" y2="54" stroke="url(#slate-grad-dark)" stroke-width="12" stroke-linecap="round" />
  <circle cx="166" cy="36" r="7.5" fill="url(#teal-grad-dark)" />
  <path d="M 189 55 Q 202 47 215 53.5" stroke="url(#violet-s-top-dark)" stroke-width="11" stroke-linecap="round" />
  <circle cx="215" cy="53.5" r="7.5" fill="url(#violet-s-top-dark)" />
  <path d="M 215 80 Q 203 87.5 191 80.5" stroke="url(#violet-s-bot-dark)" stroke-width="11" stroke-linecap="round" />
  <circle cx="191" cy="80.5" r="7.5" fill="url(#violet-s-bot-dark)" />
  <line x1="188" y1="54" x2="217" y2="81" stroke="url(#slate-grad-dark)" stroke-width="12" stroke-linecap="round" />
</svg>
```

---

## 2. Token Contract, Typography & Directionality

All tokens are scoped to `:root` (Light) and `.dark` (Dark). Use `shadcn/ui`'s exact CSS variable names for everything it covers; define Trillis extension tokens only where `shadcn/ui` has no equivalent.

### 2.1 Core `shadcn/ui` CSS Variables (`:root` / `.dark`)

| Token | Role | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- | :--- |
| `--background` | App background | `#eeedf3` | `#11111a` |
| `--foreground` | Primary ink | `#18171f` | `#f5f3fa` |
| `--card` | Cards, sticky top bar, rails, checklist items | `#fbfbfd` | `#191924` |
| `--card-foreground` | Ink on `--card` | `#18171f` | `#f5f3fa` |
| `--popover` | Floating popovers, menus, dialogs | `#ffffff` | `#20202e` |
| `--popover-foreground` | Ink on `--popover` | `#18171f` | `#f5f3fa` |
| `--primary` | Signature purple CTA, checks, sliders & progress | `#7c3aed` | `#7c3aed` |
| `--primary-foreground` | Ink on `--primary` | `#ffffff` | `#ffffff` |
| `--secondary` | Secondary / inset control fill | `#e2e0eb` | `#2d2c3f` |
| `--secondary-foreground` | Ink on `--secondary` | `#18171f` | `#f5f3fa` |
| `--muted` | Muted / inset surface (filter trays, code) | `#e2e0eb` | `#2d2c3f` |
| `--muted-foreground` | Secondary helper/meta ink | `#545063` | `#c4bfd3` |
| `--accent` | Soft violet wash (active toggles, menu hover) | `#f5f3ff` | `#302448` |
| `--accent-foreground` | Ink on `--accent` | `#5b21b6` | `#c4b5fd` |
| `--destructive` | Solid destructive CTA | `#dc2626` | `#dc2626` |
| `--destructive-foreground` | Ink on `--destructive` | `#ffffff` | `#ffffff` |
| `--border` | Structural hairline border | `#d2cfe0` | `#3a374b` |
| `--input` | Form control border (`>= 3:1` WCAG 1.4.11) | `#8f89a1` | `#6e6985` |
| `--ring` | Standard keyboard focus ring | `#7c3aed` | `#a78bfa` |

### 2.2 Trillis Extension Tokens (Non-Overlapping)

#### Inverted Solid Ink, Brand, Stage & Interactive Accents

| Token | Role | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- | :--- |
| `--solid-bg` | High-contrast inverted pill / sliding indicator / code badge | `#18171f` | `#f5f3fa` |
| `--on-ink` | Ink on `--solid-bg` | `#ffffff` | `#191923` |
| `--brand` | Theme-adaptive purple emphasis (completed progress segment, links) | `#7c3aed` | `#a78bfa` |
| `--on-brand` | Ink on `--brand` | `#ffffff` | `#191923` |
| `--line-strong` | Accented / dashed creation borders | `#7c7689` | `#58546b` |
| `--hero` | Subtle violet hero / onboarding wash | `#f5f3ff` | `#251d36` |
| `--stage` | Neutral viewer canvas (video, PDF, slides, images) | `#e4e3ec` | `#0c0c13` |
| `--scrim` | Modal backdrop overlay | `rgba(0, 0, 0, 0.50)` | `rgba(0, 0, 0, 0.72)` |
| `--shadow-elevated` | Ambient floating layer shadow | `0 12px 32px rgba(24, 23, 31, 0.10), 0 2px 6px rgba(24, 23, 31, 0.06)` | `0 16px 40px rgba(0, 0, 0, 0.50)` |
| `--ease-trillis` | Easing curve for sliding indicators & custom drawers | `cubic-bezier(0.22, 1, 0.36, 1)` | `cubic-bezier(0.22, 1, 0.36, 1)` |

#### Dark-Stage Media Overlay Tokens (`--overlay-*`)

Elevated high-legibility HUD controls floating over `--stage` media, tuned so controls lift cleanly off `#0c0c13` in Dark mode and stay crisp over `#e4e3ec` in Light mode:

| Token | Role | Light (`:root`) | Dark (`.dark`) |
| :--- | :--- | :--- | :--- |
| `--overlay-bg` | Control bar / pill surface | `rgba(18, 17, 26, 0.88)` | `rgba(26, 25, 38, 0.88)` |
| `--overlay-bg-hover` | Tonal hover lift on controls | `rgba(42, 40, 58, 0.96)` | `rgba(52, 50, 72, 0.96)` |
| `--overlay-fg` | Control foreground ink | `#f5f3fa` | `#f5f3fa` |
| `--overlay-bd` | Crisp hairline separator | `rgba(245, 243, 250, 0.16)` | `rgba(245, 243, 250, 0.18)` |
| `--overlay-bd-hover` | Hovered hairline border | `rgba(245, 243, 250, 0.36)` | `rgba(245, 243, 250, 0.40)` |
| `--overlay-ring` | Keyboard focus ring | `#a78bfa` | `#c4b5fd` |
| `--overlay-shadow` | Floating separation shadow | `0 8px 24px rgba(12, 12, 19, 0.28)` | `0 10px 28px rgba(0, 0, 0, 0.62)` |

#### 3-Tier Syllabus Accents

| Tier | Icon | Light (`bg` / `fg` / `bd`) | Dark (`bg` / `fg` / `bd`) |
| :--- | :--- | :--- | :--- |
| `chapter` (Amber) | `Library` | `#fde68a` / `#451a03` / `#b45309` | `#3b2d1b` / `#ffd78b` / `#6b512c` |
| `lesson` (Burnt Peach) | `NotebookText` | `#fad2c6` / `#6b240f` / `#ad3c1a` | `#3d2729` / `#ffb299` / `#734448` |
| `supplement` (Teal) | `Paperclip` | `#ccfbf1` / `#134e4a` / `#0f766e` | `#173632` / `#81e1d2` / `#286159` |

Tokens: `--tier-{chapter,lesson,supplement}-{bg,fg,bd}`. All interactive controls and cards use standard purple `--ring` for keyboard focus (no tier-colored focus rings on cards).

#### Study Status Semantics (`--status-{todo,learning,done,skipped}-{bg,fg,bd}`)

| Status | Icon | Light (`bg` / `fg` / `bd`) | Dark (`bg` / `fg` / `bd`) |
| :--- | :--- | :--- | :--- |
| `todo` | `Square` | `#fbfbfd` / `#484556` / `#dadae3` | `#242431` / `#bdb8ca` / `#3a3748` |
| `learning` | `BookOpen` | `#f5f3ff` / `#5b21b6` / `#7c3aed` | `#302448` / `#c4b5fd` / `#7c5fd6` |
| `done` | `SquareCheck` | `#dcfce7` / `#14532d` / `#15803d` | `#22382c` / `#a5ddb4` / `#39664d` |
| `skipped` | `SquareSlash` | `#e6e6ee` / `#3f3c4a` / `#7c7689` | `#242431` / `#9e99ad` / `#58546b` |

#### Chapter Progress Bar & Non-Overlapping Feedback Tokens

| Token | Role | Light | Dark |
| :--- | :--- | :--- | :--- |
| `--progress-learning` | Active learning chapter segment | `#eab308` | `#fef08a` |
| `--progress-done` | 100% course completion bar | `#16a34a` | `#22c55e` |
| `--feedback-warning-{bg,fg,bd}` | Warning / Flagged (`AlertTriangle`) | `#fff7ed` / `#9a3412` / `#c2410c` | `#3b2d1b` / `#ffd78b` / `#7c5726` |
| `--feedback-danger-{bg,fg,bd}` | Soft Danger banner/outline (`OctagonAlert`) | `#fef2f2` / `#b91c1c` / `#dc2626` | `#3f1f24` / `#fca5a5` / `#8f3a44` |

*(Both continuous `Progress` and segmented chapter progress bars share `h-1.5`, `bg-muted` track, `rounded-full` caps, and stock `--primary` completed fill so every purple bar/checkbox/radio/slider matches in Light & Dark. Info banners reuse `--status-learning-*`; Success banners reuse `--status-done-*`; solid destructive CTAs reuse `--destructive` / `--destructive-foreground`; inline error text & invalid field labels use `--feedback-danger-fg` for WCAG AA contrast in Dark mode.)*

#### 12-Kind Resource Taxonomy (`--res-{kind}-{bg,fg}`)

| Kind | Label | Lucide Icon | Light (`bg` / `fg`) | Dark (`bg` / `fg`) |
| :--- | :--- | :--- | :--- | :--- |
| `slides` | Slides | `Presentation` | `#fcd34d` / `#0f172a` | `#3b2d1b` / `#ffd78b` |
| `video` | Video | `Video` | `#fda4af` / `#0f172a` | `#3e212b` / `#fda4af` |
| `audio` | Audio | `Headphones` | `#d8b4fe` / `#0f172a` | `#302448` / `#d8b4fe` |
| `image` | Image | `Image` | `#a5f3fc` / `#0f172a` | `#16353d` / `#8be9fd` |
| `playlist` | Playlist | `ListVideo` | `#dc2626` / `#ffffff` | `#471e24` / `#fca5a5` |
| `lab` | Lab | `FlaskConical` | `#34d399` / `#0f172a` | `#1c382c` / `#86efac` |
| `document` | Document | `FileText` | `#bae6fd` / `#0f172a` | `#1d3247` / `#93c5fd` |
| `textbook` | Textbook | `BookMarked` | `#0f766e` / `#ffffff` | `#173632` / `#81e1d2` |
| `course` | Course | `GraduationCap` | `#f97316` / `#0f172a` | `#3d271c` / `#fdba74` |
| `official` | Official | `ShieldCheck` | `#2563eb` / `#ffffff` | `#252f4b` / `#aebfff` |
| `exam` | Exam | `ClipboardCheck` | `#f5d0fe` / `#701a75` | `#3b1f3d` / `#f0abfc` |
| `assignment` | Assignment | `ClipboardList` | `#4f46e5` / `#ffffff` | `#29274c` / `#c7d2fe` |

### 2.3 Typography, Directionality, Border Radii & Iconography

#### Font Families, Goals & Selection Criteria

| Family Pair | Token | Goal & Selection Criteria |
| :--- | :--- | :--- |
| **`DM Sans` + `Alan Sans`** | `--font-sans` | **Calm academic reading & UI clarity.** Geometric-humanist proportions with open counters for multi-hour reading; `Alan Sans` matches `DM Sans`'s x-height and stroke weight so English/Arabic paragraphs share visual density without weight jumps. |
| **`Fredoka` + `Rubik`** | `--font-display` | **Warm, approachable roadmap & section hierarchy.** Softly rounded terminals echo Trillis's squircley `radix-nova` aesthetic without feeling juvenile; `Rubik` delivers matching rounded-geometric Arabic display strokes. |
| **`Cascadia Mono`** | `--font-mono` | **Crisp tabular metadata & code legibility.** Clear `0`/`O` and `1`/`l`/`I` distinction, clean `12px` legibility, native `tabular-nums`, and built-in Arabic glyph support for mixed-script code/notes. |
| **`KaTeX`** | *(math)* | **Publication-grade equations** always isolated with `dir="ltr"`. |

#### Locked Weight & Size Role Matrix (English ↔ Arabic Parity)

| Role | Font Pair | Weight | Size & Rhythm |
| :--- | :--- | :--- | :--- |
| Page / Hero Display | `Fredoka` / `Rubik` | `700` (Bold) | `text-3xl` / `text-4xl`, `tracking-tight` |
| Section & Card Titles | `Fredoka` / `Rubik` | `600` (Semibold) | `text-lg` / `text-2xl`, `tracking-tight` |
| Body & Reading Prose | `DM Sans` / `Alan Sans` | `400` (Regular) | `text-sm` / `text-base`, `[dir="rtl"]` `line-height: 1.6` |
| Controls, Tabs, Labels & Badges | `DM Sans` / `Alan Sans` | `500` (Medium) | `text-sm` (controls/tabs) / `text-xs` (`12px` floor for labels/badges) |
| Metadata, Codes, Timers & `<kbd>` | `Cascadia Mono` | `500` (Medium) | `text-xs` (`12px` floor), `tabular-nums`, `dir="ltr"` |
| Code Blocks & JSON Source | `Cascadia Mono` | `400` (Regular) | `text-xs` / `text-sm`, `dir="ltr"` |

#### Border-Radius Contract (`shadcn/ui` `radix-nova` Defaults — No Custom Scales)

| Token | Source | Assigned Components |
| :--- | :--- | :--- |
| `rounded-sm` | Stock `shadcn/ui` default (`--radius - 4px`) + **Trillis `Badge` override** | **All `Badge` / tags** (squircley `6px` at `h-5` / `20px` height, replacing `rounded-4xl` full pills), stock `<Kbd>` keycaps, inline code & prerequisite chips |
| `rounded-md` | Stock `shadcn/ui` default (`--radius - 2px`) | `TabsTrigger` (`default` & `solid`), `FilterTray`/`TocRail` items, `SelectItem`, `DropdownMenuItem`, `Tooltip`, `sm`/`xs` Buttons |
| `rounded-lg` | Stock `shadcn/ui` default (`--radius: 0.625rem`) | `Button`, `Input`, `InputGroup`, `ButtonGroup`, `Textarea`, `Select`, `TabsList`, `FilterTray`, `Item` rows, `Field` choice cards, `Alert`, `Popover` |
| `rounded-xl` | Stock `shadcn/ui` default (`--radius + 4px`) | `Card`, `Dialog`, `AlertDialog`, `CommandDialog`, `Collapsible` shells |
| `rounded-full` | Stock `shadcn/ui` default (circular/track only) | Inherently circular/linear primitives only: `RadioGroup` circle, `Slider` track & thumb, `Progress` bar, circular Audio Play/Pause button |

- [x] **L / D / R** — **Fonts (`@theme inline`)**: `DM Sans` + `Alan Sans` (`--font-sans`), `Fredoka` + `Rubik` (`--font-display`), `Cascadia Mono` (`tabular-nums`, `--font-mono`), `KaTeX` (math, always `dir="ltr"`). Enforce **`12px`** minimum legibility floor across UI copy.
  - ↳ *Locked: Self-hosted `@fontsource` weights `400/500/600/700` for `dm-sans`, `alan-sans`, `fredoka`, `rubik`, and `cascadia-mono`; verified in Light/Dark/RTL.*
- [x] **L / D / R** — **Arabic/RTL Prose Rhythm**: Set `line-height: 1.6` on `[dir="rtl"]` and `:lang(ar)` prose containers.
  - ↳ *Locked: Applied globally in `index.css` `@layer base`.*
- [x] **L / D / R** — **Direction Provider & Root Defaults**: English default (`<html lang="en" dir="ltr">`), `rtl: true` in `components.json`, `<Direction.DirectionProvider dir={dir}>` from `radix-ui` wrapping the app root.
  - ↳ *Locked: Stock `radix-ui` `DirectionProvider` + live EN/AR toggle verified.*
- [x] **L / D / R** — **Logical Utilities**: Use `ms-`/`me-`/`ps-`/`pe-`/`start-`/`end-`/`border-s`/`border-e`/`text-start`/`text-end` and `rtl:rotate-180` on directional icons (back links, breadcrumbs, `From → To`, page/slide/match navigation).
  - ↳ *Locked: Verified with zero horizontal overflow in RTL.*
- [x] **L / D / R** — **Mixed-Direction Isolation**: `dir="auto"` on user-authored content (titles, descriptions, notes, assessment text, custom fields); `dir="ltr"` on media sliders, `DD / MM / YYYY` dates, course codes (`CS 204`), URLs, code blocks, KaTeX, and `<kbd>` keycaps (Lucide `Command` + lowercase `k`).
  - ↳ *Locked: Verified across Sections 2 & 3 in `kit/`.*
- [x] **L / D / R** — **SVG Tree Mirroring**: Mirror chapter branch sides (`start`/`end`) symmetrically around the central spine in RTL.
  - ↳ *Locked: Rule locked for Section 5 SVG roadmap implementation (N/A in Sections 1–3).*
- [x] **L / D / R** — **Component-Role Consistency**: Use official stock `shadcn/ui` v4 primitives (`Badge`, `Kbd`, `ButtonGroup`, `InputGroup`, `Field`, `Item`, `Calendar`, `ScrollArea`, `Table`, `Empty`, `Spinner`, `Skeleton`, `Accordion`) for their intended roles without hand-rolled `<div>`/`<span>` substitutes.
  - ↳ *Locked: Stock `radix-nova` defaults preserved; `Badge` uses `rounded-sm`, `SelectContent` defaults to `position="popper"` matching trigger width, `DropdownMenuContent` uses `w-auto min-w-40` + `whitespace-nowrap`, `Toggle` uses `--accent` + `--brand` border when pressed, and overlays use `--scrim` without blur.*
- [x] **L / D / R** — **Signature Affordances & Icons**: Unified `lucide-react` stroke iconography; `underline dashed 1px` on **all** text navigation links (prose, back links, `BreadcrumbLink`, `Button variant="link"`, footer links); dashed creation triggers (`--line-strong`); native numeric spin arrows hidden globally; `prefers-reduced-motion: reduce` honored.
  - ↳ *Locked: Done (`.trillis-link` / `BreadcrumbLink` / `Button link`, `border-dashed`, global number-spinner reset & reduced-motion rule).*

---

## 3. Atomic Building Blocks

Every primitive needed across Trillis, verified across **L** (Light) · **D** (Dark) · **R** (RTL) in `kit/`.

### 3.1 Buttons & Interactive Triggers

- [x] **L / D / R** — **Primary CTA Button** `[shadcn/ui: Button]` (`variant="default"`, `--primary` / `--primary-foreground`) — Save, Start Assessment, Create Course.
  - ↳ *Done (stock `shadcn/ui` default).*
- [x] **L / D / R** — **High-Contrast Solid Button** `[shadcn/ui Extended: Button]` (`--solid-bg` / `--on-ink`) — Export, Download, Backup All, primary utility actions.
  - ↳ *Locked: Stock `Button` with `bg-[var(--solid-bg)] text-[var(--on-ink)]`.*
- [x] **L / D / R** — **Secondary / Outline Button** `[shadcn/ui: Button]` (`variant="outline"` / `variant="secondary"`) — Cancel, Back, Import, secondary tools.
  - ↳ *Done (stock `shadcn/ui` default).*
- [x] **L / D / R** — **Danger Solid Button** `[shadcn/ui: Button]` (`variant="destructive"`) — Delete Course, Reset Progress confirmation.
  - ↳ *Done (stock `shadcn/ui` default).*
- [x] **L / D / R** — **Danger Outline / Subtle Button** `[shadcn/ui Extended: Button]` (`--feedback-danger-*`) — Remove Item, Delete Question, Clear All.
  - ↳ *Locked: `Button variant="outline"` tinted with `--feedback-danger-{bg,fg,bd}`.*
- [x] **L / D / R** — **Inline Creation / Add Trigger** `[shadcn/ui Extended: Button]` (dashed `--line-strong`, neutral or `--tier-*` scoped) — Add Chapter / Lesson / Supplement.
  - ↳ *Locked: `Button variant="outline"` + `border-dashed` (neutral `--line-strong` or `--tier-*`).*
- [x] **L / D / R** — **Ghost Icon Button Family** `[shadcn/ui: Button]` (`variant="ghost"` `size="icon-sm"`) — Edit, Delete, Bookmark, Duplicate, Revert, Save, Close, Shortcuts.
  - ↳ *Done (stock `shadcn/ui` default).*
- [x] **L / D / R** — **Item Reorder Controls** `[shadcn/ui: ButtonGroup + Button]` — Directional steppers and drag handle for chapters, lessons, supplements, materials, questions.
  - ↳ *Locked: Stock `ButtonGroup` containing `GripVertical` + `ArrowUp` + `ArrowDown` `Button variant="outline" size="icon-sm"`.*
- [x] **L / D / R** — **Disclosure / Collapse Toggle** `[shadcn/ui: Collapsible]` (`CollapsibleTrigger` chevron).
  - ↳ *Locked: Stock `Collapsible` + `ChevronDown` (`rotate-180` when open) with inner padding wrapper so closing never snaps.*
- [x] **L / D / R** — **File Picker Trigger** `[shadcn/ui: Button]` (`variant="outline"`) opening native file chooser.
  - ↳ *Done (stock `shadcn/ui` `Button variant="outline"` + `Upload` icon).*
- [x] **L / D / R** — **Viewer Shell & Toolbar Action Buttons** `[shadcn/ui: ButtonGroup + Button / Toggle]` — Download, Open in new tab, Expand/Restore, Close, Outline/TOC, Speaker Notes, Thumbnails, Search/Find, Word Wrap, Copy, Rotate 90°, Fullscreen, Zoom/Fit, Font Size (`A-`/`A+`), Reading Tint, Preview/Source.
  - ↳ *Locked: Stock `ButtonGroup` with `Button variant="outline" size="icon-sm"`.*
- [x] **L / D / R** — **Media Overlay Controls** `[shadcn/ui Extended: Button + Slider]` (`--overlay-*` tokens over `--stage`) — Play/Pause, Seek ±10s, Mute, Fullscreen, Prev/Next (`rtl:rotate-180`), Close.
  - ↳ *Locked: Floating `data-overlay-hud` `--overlay-bg` bar over `--stage` (`bg-white/25` slider track in both Light & Dark, isolated zero-lag state).*
- [x] **L / D / R** — **Primary Audio Play / Pause Trigger** `[shadcn/ui Extended: Button]` — Main transport button for Audio Studio Deck.
  - ↳ *Locked: Circular `Button size="icon" className="rounded-full"` using `--primary`.*
- [x] **L / D / R** — **Responsive Course Action Group** `[shadcn/ui: DropdownMenu + Button]` — Bookmark, Edit, Export, View Switch collapsing cleanly to overflow menu on narrow screens.
  - ↳ *Locked: Stock `DropdownMenu` (`w-auto min-w-40`, single-line `whitespace-nowrap` items) + `MoreHorizontal` icon button.*
- [x] **L / D / R** — **Toggle Action Chips & Micro-Triggers** `[shadcn/ui: Toggle / Badge + Popover / Button]` — Pin as Recommended, Flag Question, Answer Key (`EyeOff` off → `Eye` on), Elapsed/Remaining Timer toggle, `+N more` supported-formats `Badge` + `Popover`, Spreadsheet sort header.
  - ↳ *Locked: Stock `Toggle` (`--accent` + `--brand` border when pressed), `EyeOff`→`Eye` Answer Key swap, and interactive `Badge` + `Popover` for `+N more` formats.*
- [x] **L / D / R** — **`<InfoPopover>` Trigger** `[shadcn/ui: Popover + Button]` — Tiny stock wrapper: `Popover` + `PopoverTrigger asChild` + `PopoverContent` wrapping a stock `Button variant="ghost" size="icon-xs"` with `lucide-react` `Info`.
  - ↳ *Done (stock `shadcn/ui` `Popover` + `Button` composition).*

### 3.2 Links & Navigation Items

- [x] **L / D / R** — **Primary Top-Nav Link** `[shadcn/ui Extended: Button]` — `Courses`, `Bookmarked` (with count `Badge`).
  - ↳ *Locked: `Button variant="secondary"` (active) / `variant="ghost"` (inactive) with `Badge` count.*
- [x] **L / D / R** — **Back Navigation Link** `[Custom Trillis Link]` — Semantic `<a>` with `rtl:rotate-180` arrow and `underline dashed 1px` on label hover.
  - ↳ *Locked: Semantic `<a>` + `ArrowLeft` (`rtl:rotate-180`) + dashed hover underline on label text.*
- [x] **L / D / R** — **Breadcrumb Trail** `[shadcn/ui: Breadcrumb]` — `Course / Chapter / Lesson / Supplement` (`dir="auto"` on user titles, stock `rtl:rotate-180` separator, `underline dashed 1px` on `BreadcrumbLink` hover).
  - ↳ *Locked: Stock `Breadcrumb` with dashed hover underline and verified single `180deg` RTL chevron rotation.*
- [x] **L / D / R** — **Resource / Material Row Link** `[shadcn/ui: Item]` — 4 target types: Interactive Assessment (score badge), Stored Local File (size/type), Embeddable External URL, External Web URL (external icon + confirm flow); `dir="auto"` on titles.
  - ↳ *Locked: Stock `Item variant="outline" size="xs" asChild` wrapping `<a>` with `ItemMedia`, `ItemContent`, and `ItemActions`.*
- [x] **L / D / R** — **Full-Card Clickable Link** `[shadcn/ui Extended: Card]` — Clickable `Card` anatomy preserving nested action buttons and standard `--ring` focus.
  - ↳ *Locked: Stretched `after:inset-0` anchor with `z-10` nested action buttons and standard `--ring` focus only when the card anchor itself is `:focus-visible`.*
- [x] **L / D / R** — **Inline Prose Link** `[Custom Trillis Link]` — `underline dashed 1px` on hover; Lucide arrow/external icons only when directional (`rtl:rotate-180`) or external.
  - ↳ *Locked: `.trillis-prose-link` in `--brand` (`#7c3aed` Light / `#a78bfa` Dark).*
- [x] **L / D / R** — **External "Open in New Tab" Link** `[shadcn/ui: Button]` (`variant="link"` / `<a>`).
  - ↳ *Locked: Stock `Button variant="link"` in `--brand` with `underline dashed 1px` on hover.*
- [x] **L / D / R** — **Footer Utility & Docs Link** `[shadcn/ui: Button]` (`variant="link"` / `<a>`) — `Quick Start`, `Data Formats`, GitHub/project links.
  - ↳ *Locked: Muted link with `underline dashed 1px` on hover.*

### 3.3 Form Fields & Selection Controls

- [x] **L / D / R** — **Labeled Form Field Wrapper** `[shadcn/ui: Field]` — `Field`, `FieldLabel`, optional `ms-auto` helper/action slot, control, `FieldDescription`, `FieldError`.
  - ↳ *Locked: Stock `@shadcn/field` with `--feedback-danger-fg` invalid label & error contrast.*
- [x] **L / D / R** — **Text, URL, Number & Password Inputs** `[shadcn/ui: Input]` — `dir="auto"` prose, `dir="ltr"` URLs/numbers (`--input` border `>= 3:1` WCAG 1.4.11, native number spinners hidden).
  - ↳ *Done (stock `shadcn/ui` default).*
- [x] **L / D / R** — **Multi-Line Textarea** `[shadcn/ui: Textarea]` — `dir="auto"` for descriptions, notes, Markdown, explanations.
  - ↳ *Done (stock `shadcn/ui` default).*
- [x] **L / D / R** — **Inline & Global Search Inputs** `[shadcn/ui: InputGroup / Command]` — Stock `InputGroup` inline search (single-line `whitespace-nowrap` match counter + clear button) and `CommandDialog` (`Cmd/Ctrl+K` with `FilterTray` scopes, auto-hidden `Recent` while typing, clear button, and `<Kbd>` legend).
  - ↳ *Locked: Stock `InputGroup` + `CommandDialog` verified in Light, Dark, and RTL.*
- [x] **L / D / R** — **Standard Select & Independent Academic Cadence** `[shadcn/ui: Select]` — Independent optional `Year` (`1–6`) and `Term` (`1–4`) `Select`s side-by-side (no Cartesian dropdowns), plus department/sort/format `Select`s.
  - ↳ *Locked: Stock `Select` with `position="popper"` and `min-w-(--radix-select-trigger-width)` matching compact trigger widths pixel-for-pixel.*
- [x] **L / D / R** — **12-Kind Resource Selector (3×4 Grid)** `[shadcn/ui: Popover + Button]` — `SelectTrigger`-styled trigger opening a 3×4 visual tile grid of all 12 `--res-*` kinds with zero scrolling.
  - ↳ *Locked: Stock `Popover` + `role="listbox"` 3×4 grid with `--accent` + `--brand` selected tile.*
- [x] **L / D / R** — **Date Picker (`DD / MM / YYYY`)** `[shadcn/ui: Calendar + Popover]` — Single clean trigger button (`dir="ltr"` `DD / MM / YYYY` + `Calendar` icon) opening stock `Calendar` popover.
  - ↳ *Locked: Replaced chunky 3-box segmented date input with stock `@shadcn/calendar` + `Popover`.*
- [x] **L / D / R** — **Dual Week Range Pair (`From → To`)** `[shadcn/ui: InputGroup]` — Paired `InputGroup` numeric steppers (`-` / value / `+`, native spin buttons hidden) with directional `ArrowRight` (`rtl:rotate-180`).
  - ↳ *Locked: Stock `InputGroup` + `InputGroupButton` steppers.*
- [x] **L / D / R** — **Single-Choice Selector (Required & Optional)** `[shadcn/ui: RadioGroup / ToggleGroup]` — `RadioGroup` for mandatory choices; `ToggleGroup` (`type="single"`, `--accent` active fill) for clearable choices.
  - ↳ *Done (stock `shadcn/ui` primitives).*
- [x] **L / D / R** — **Checkboxes** `[shadcn/ui: Checkbox]` — Trackable item, Include uploaded files, Shuffle, Case-sensitive, Multi-select, Markdown tasks.
  - ↳ *Done (stock `shadcn/ui` default).*
- [x] **L / D / R** — **Choice / Option Card (`A` / `B` / `C` Keycap)** `[shadcn/ui: Field + RadioGroup + Kbd]` — Accessible selectable answer card (`FieldLabel` + `Field orientation="horizontal"` + `RadioGroupItem` + `<Kbd>`, `dir="auto"` copy).
  - ↳ *Locked: Stock `@shadcn/field` choice-card pattern with full `role="radio"` / `aria-checked` & arrow-key navigation.*
- [x] **L / D / R** — **Range Sliders (Media Seek & Volume)** `[shadcn/ui Extended: Slider]` — Isolated `dir="ltr"` with buffered track + played fill.
  - ↳ *Locked: Stock `shadcn/ui` `Slider` in isolated component state (zero-lag drag) with buffered track underlay.*

### 3.4 Badges, Tags, Pills & Indicators

- [x] **L / D / R** — **12 Resource Kind Badges** `[shadcn/ui Extended: Badge]` — `--res-{kind}-{bg,fg}` + Lucide icon (Section 2.2).
  - ↳ *Locked: Squircley `rounded-sm` (`6px`) `Badge` with `--res-*` tokens.*
- [x] **L / D / R** — **Study Status Icons & Badges** `[shadcn/ui Extended: Badge]` — `Todo` / `Learning` / `Done` / `Skipped` using `--status-*` tokens.
  - ↳ *Locked: Squircley `rounded-sm` `Badge variant="outline"` with `--status-*` tokens.*
- [x] **L / D / R** — **Syllabus Position & Tier Tags** `[shadcn/ui Extended: Badge]` — `--tier-*` tags (`Ch1`, `Ch1 / L1`, `S1`, `S1.1`, `W1–W3`, `Informational`).
  - ↳ *Locked: Squircley `rounded-sm` `Badge` (`font-mono` for codes/ranges).*
- [x] **L / D / R** — **Metadata Badges & `<Kbd>`** `[shadcn/ui: Badge + Kbd]` — Course code (`--solid-bg`/`--on-ink`, `dir="ltr"`), Editor Mode (`EDIT`/`NEW`), Term, Department, File Size, Viewer Meta Tags (`Sandboxed`, `[In n]`), stock `<Kbd>` (`dir="ltr"`, Lucide `Command` + `k`).
  - ↳ *Locked: Squircley `rounded-sm` `Badge` + stock `@shadcn/kbd`.*
- [x] **L / D / R** — **Progress, Score & Timer Badges** `[shadcn/ui Extended: Badge]` — `tabular-nums`: `% Done`, `Best: XX%`, Countdown Timer (normal / urgent), Outcome.
  - ↳ *Locked: Squircley `rounded-sm` `Badge` with `font-mono tabular-nums`.*
- [x] **L / D / R** — **Question Navigator Tiles** `[Custom Trillis]` — Interactive `<button>` tiles (`size-8 rounded-md font-mono tabular-nums`) with non-color status markers (`⚑`, `✓`, `!`) + `aria-label` across Unanswered, Answered, Flagged, Correct, Incorrect, and Current Step.
  - ↳ *Locked: Accessible `<button>` tiles meeting WCAG 1.4.1 (non-color markers) and keyboard focus.*
- [x] **L / D / R** — **Prerequisite Chips** `[Custom Trillis]` — Editor removable chip (`--tier-*`, `24×24px` `size-6` remove button meeting WCAG 2.5.8) and Study jump chip (`--status-*`).
  - ↳ *Locked: `rounded-sm border` chips with accessible `size-6` remove trigger.*
- [x] **L / D / R** — **Dialog & Fallback Icon Badge** `[Custom Trillis]` — Semantic icon container (`Info`, `Warning`, `Danger`, `Brand`, `Neutral`).
  - ↳ *Locked: `size-9 rounded-lg` semantic icon tiles (`role="img"` + `aria-label`).*

---

## 4. Composite Controls (Molecules)

### 4.1 Navigation, Tabs & Segmented Controls

- [ ] **L / D / R** — **Underline Tab Bar** `[shadcn/ui Extended: Tabs]` — Course (`Tree`/`Checklist`), Editor (`Content`/`Preview`), Assessment Builder (`Edit`/`Preview`/`Settings` with count & math-error badge).
- [ ] **L / D / R** — **Contained Tab Strip** `[shadcn/ui: Tabs]` — Detail Surface (`Materials`/`Overview`/`Notes` + `Add Notes`), Backup Scope (`This Course`/`All Courses`), Viewer (`Preview`/`Source`), Spreadsheet Sheet Tabs.
- [ ] **L / D / R** — **Segmented Filter Tray** `[shadcn/ui Extended: Tabs + RadioGroup]` — Static `FilterTray` sharing `tabsListVariants({ variant: "solid" })` & `tabsTriggerVariants()` (`px-3` uniform padding, `--solid-bg` / `--on-ink` active fill, **no count numbers**) over Radix `RadioGroup` semantics.
- [ ] **L / D / R** — **Sticky Vertical Filter / TOC Rail** `[shadcn/ui Extended: Tabs + RadioGroup / Nav]` — Sticky `start`-side `--card` rail sharing vertical `Tabs` (`variant="solid"`) geometry with `--solid-bg` / `--on-ink` active fill, **no count numbers**, optional `<InfoPopover>`, and mobile collapsible variant. Uses `FilterTray` (`orientation="vertical"`) for filter rails and `<TocRail>` (`<nav>` + `<a href="#...">`, `aria-current="location"`) for Documentation TOCs.
- [ ] **L / D / R** — **3-State Study Status Control** `[shadcn/ui Extended: ToggleGroup]` — `Learning` / `Done` / `Skip` (+ Reset) using `--status-*` tokens in Standard & Compact Mobile densities.

### 4.2 Viewer & Media Control Clusters

- [ ] **L / D / R** — **Zoom Control Cluster** `[shadcn/ui: ButtonGroup + Button]` — Fit, Zoom Out (`-`), clickable `%` reset, Zoom In (`+`).
- [ ] **L / D / R** — **Sequential Page / Slide / Chapter Navigator** `[shadcn/ui: ButtonGroup + InputGroup]` — Prev/Next (`rtl:rotate-180`) + click-to-edit jump input (`3 / 24`) for PDF, Slides, EPUB.
- [ ] **L / D / R** — **Reading Tint Toggle** `[shadcn/ui Extended: ToggleGroup]` — `Original` / `Cream` / `Dark`.
- [ ] **L / D / R** — **Font Size Stepper** `[shadcn/ui: ButtonGroup + Button]` — `A-` / current size / `A+` for EPUB / reader views.
- [ ] **L / D / R** — **Playback Speed Menu** `[shadcn/ui: DropdownMenu]` — `0.5x`–`2x` radio group.
- [ ] **L / D / R** — **Floating Viewer Search / Filter Pill** `[shadcn/ui: InputGroup]` — Search input, `whitespace-nowrap` match count (`2 / 14`), Prev/Next (`rtl:rotate-180`), Close (`X`); peeled on `Esc` before closing `ViewerShell`.
- [ ] **L / D / R** — **Audio / Video Transport Bar** `[Custom Trillis]` — Play/Pause, Seek ±10s, `dir="ltr"` Seek & Volume `Slider`s, Elapsed/Remaining toggle, Mute, Speed `DropdownMenu`, Shortcuts `Popover`, Fullscreen.

### 4.3 Rich Form & Feedback Molecules

- [ ] **L / D / R** — **File Dropzone & Staged File Bar** `[Custom Trillis]` — Empty (dashed `--line-strong`), Drag-Over, Staged/Loaded bar, Validation Error.
- [ ] **L / D / R** — **Interactive Assessment Material Card (Editor)** `[shadcn/ui Extended: Item]` — Unconfigured prompt vs. Configured summary (count, timer, pass score) + Edit/Remove.
- [ ] **L / D / R** — **Question Header Image Control** `[Custom Trillis]` — Empty (Link/Upload switcher) vs. Active preview + alt text + Remove.
- [ ] **L / D / R** — **On-Blur LaTeX Math Feedback Module** `[Custom Trillis]` — Live KaTeX preview (`dir="ltr"`) or clickable error card.
- [ ] **L / D / R** — **Inline Alert / Status Banner** `[shadcn/ui Extended: Alert]` — 4 severities (`Info` → `--status-learning-*`, `Warning` → `--feedback-warning-*`, `Danger` → `--feedback-danger-*`, `Success` → `--status-done-*`), optional action & dismiss.
- [ ] **L / D / R** — **Empty State Block** `[shadcn/ui: Empty]` — `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, `EmptyContent` CTA.
- [ ] **L / D / R** — **Loading & Progress Indicators** `[shadcn/ui: Spinner / Skeleton / Progress]` — Stock `Spinner`, `Skeleton`, `Progress` bar (`h-1.5` ZIP/backup), and **slim segmented chapter progress bar (`h-1.5`)** (`--primary` done, `--progress-learning` active, `--progress-done` 100% course, `--muted` untouched).

---

## 5. Complete Container & Surface Inventory (56 Surfaces)

Every page, chrome bar, inspection panel, dialog, workspace modal, viewer stage, overlay, and visual container across **8 groups**.

### Group 1: Pages & Full Views (9)

- [ ] **L / D / R** — **1. Course Catalog Page** `[Custom Trillis]` — Hero wordmark banner, sticky `start`-side department rail, search + segmented status filter tray, department-grouped 2-column course grids, bottom dashed backup/import/create dropzone, footer.
- [ ] **L / D / R** — **2. Course Study Page — Tree View** `[Custom Trillis]` — Course Header, Progress Strip, interactive SVG Roadmap Tree (mirrored in RTL).
- [ ] **L / D / R** — **3. Course Study Page — Checklist View** `[Custom Trillis]` — Linear chapter cards, nested lessons, supplements, inline status controls.
- [ ] **L / D / R** — **4. Course Editor Page — Content Form View** `[Custom Trillis]` — Sticky action bar, course metadata card, collapsible Chapter / Lesson / Supplement editors.
- [ ] **L / D / R** — **5. Course Editor Page — Live Tree Preview View** `[Custom Trillis]` — Live interactive tree preview sharing editor action bar.
- [ ] **L / D / R** — **6. Quick Start Guide Page** `[Custom Trillis]` — Docs layout with sticky rail / mobile collapsible TOC, walkthrough sections, themed screenshots.
- [ ] **L / D / R** — **7. Data Formats Guide Page** `[Custom Trillis]` — Schema tables, copyable code/JSON blocks (`dir="ltr"`), section navigation.
- [ ] **L / D / R** — **8. 404 / Course Not Found View** `[Custom Trillis]` — Recovery screen with return-to-catalog CTA.
- [ ] **L / D / R** — **9. App Crash / Error Boundary View** `[Custom Trillis]` — Error details, safe recovery, reload/export guidance.

### Group 2: Global & Sticky Chrome (4)

- [ ] **L / D / R** — **10. Top Navigation Bar** `[Custom Trillis]` — Solid theme-adaptive sticky bar on `--card` (`border-b border-border`, no backdrop blur) in both Light & Dark modes: contrast-matched logo tile + `Trillis` title in `Fredoka` (wordmark reserved for hero/brand surfaces), `Courses`/`Bookmarked` (count badge), global search trigger (`dir="ltr"` `<kbd>` `Command` + `k`), Light/Dark toggle, EN/AR direction toggle, `+ New Course` CTA (`--primary`).
- [ ] **L / D / R** — **11. Global Storage Recovery / Error Banner** `[shadcn/ui Extended: Alert]` — Top banner for IndexedDB/storage warnings, quota, and recovery actions.
- [ ] **L / D / R** — **12. Course Editor Sticky Context & Action Bar** `[Custom Trillis]` — Mode badge (`NEW`/`EDIT`), course title (`dir="auto"`), `Content`/`Preview` tabs, dirty state, Discard/Cancel, Save CTA.
- [ ] **L / D / R** — **13. Mobile Scroll-Revealed Section Jumper Bar** `[Custom Trillis]` — Compact sticky mobile bar showing current section and quick-jump controls.

### Group 3: Inspection & Secondary Navigation Surfaces (7)

- [ ] **L / D / R** — **14. Course Item Detail Surface** `[Custom Trillis]` — Tier-accented header, `Breadcrumb`, 3-state status control, `Materials`/`Overview`/`Notes` (+ `Add Notes`) tabs, prerequisite chips, materials list, custom fields, inline study notes (`dir="auto"`).
- [ ] **L / D / R** — **15. Scoped In-Modal Navigation & Outline Surfaces (`ModalSideDrawer`)** `[Custom Trillis]` — Container-scoped `position: absolute` drawer (`start-0`/`end-0`, `border-s`/`border-e`, logical `inline-end` slide) inside full-height workspaces and `ViewerShell` (kept scoped rather than using full-viewport `Sheet` portals):
  - [ ] **15a.** Assessment Builder Question List (reorder, add, math-error markers)
  - [ ] **15b.** Assessment Runner / Preview Question Navigator (numbered grid, legend, submit)
  - [ ] **15c.** PDF Outline / Bookmarks
  - [ ] **15d.** Word (`.docx`) Heading Outline
  - [ ] **15e.** EPUB Table of Contents
  - [ ] **15f.** Slide Deck Speaker Notes

### Group 4: Compact Utility & Confirmation Dialogs (6)

- [ ] **L / D / R** — **16. Destructive Confirm Dialog** `[shadcn/ui: AlertDialog]` — Semantic icon badge, consequence copy, Cancel + `--destructive` confirm.
- [ ] **L / D / R** — **17. External Link Confirm Dialog** `[shadcn/ui: AlertDialog]` — Safety prompt showing target domain/URL (`dir="ltr"`).
- [ ] **L / D / R** — **18. Unsaved Changes Guard Dialog** `[shadcn/ui: AlertDialog]` — `Stay & Keep Editing` vs `Discard Changes`.
- [ ] **L / D / R** — **19. Export Course Dialog** `[shadcn/ui Extended: Dialog]` — `RadioGroup` (JSON/ZIP), include-files `Checkbox`, summary, Export CTA.
- [ ] **L / D / R** — **20. Import Course Dialog** `[shadcn/ui Extended: Dialog]` — Dropzone, validation `Alert`, duplicate handling, `Progress` extraction bar.
- [ ] **L / D / R** — **21. Backup & Restore Progress Dialog** `[shadcn/ui Extended: Dialog]` — Scope `Tabs` (`This Course`/`All Courses`), include-files `Checkbox`, `Progress` bar, summary.

### Group 5: Full-Height Workspaces & Overlay Modals (5)

- [ ] **L / D / R** — **22. Global Search / Command Palette** `[shadcn/ui: Command]` — `CommandDialog` (`Cmd/Ctrl+K`), borderless `CommandInput`, grouped results, `dir="ltr"` `<kbd>` hints.
- [ ] **L / D / R** — **23. Image Lightbox Overlay** `[shadcn/ui Extended: Dialog]` — Fullscreen pan/zoom stage, caption (`dir="auto"`), `--overlay-*` controls.
- [ ] **L / D / R** — **24. Assessment Builder Modal** `[shadcn/ui Extended: Dialog]` — `Edit`/`Preview`/`Settings` underline `Tabs`, scoped `ModalSideDrawer` list, editor fields, LaTeX feedback, live preview.
- [ ] **L / D / R** — **25. Assessment Runner Modal** `[shadcn/ui Extended: Dialog]` — Scoped `ModalSideDrawer` navigator across 4 views: `Overview`, `Active`, `Review`, `Results`.
- [ ] **L / D / R** — **26. Native Material Viewer Shell (`ViewerShell`)** `[shadcn/ui Extended: Dialog]` — Default / Compact / Expanded-Fullscreen layouts, header meta, kind `Badge`, `Preview`/`Source` tabs, download/external actions, **multi-layer `onEscapeKeyDown` peeling** (internal drawer/search/popover/fullscreen peeled before closing outer `Dialog`).

### Group 6: Native File Viewer & Media Stages (14)

- [ ] **L / D / R** — **27. Video Player Stage** `[Custom Trillis]` — `--stage` canvas, `--overlay-*` feedback, custom transport bar.
- [ ] **L / D / R** — **28. Audio Studio Deck Stage** `[Custom Trillis]` — 32-bar visualizer, primary Play/Pause, `dir="ltr"` seek bar, speed menu, track meta.
- [ ] **L / D / R** — **29. Image Viewer Stage** `[Custom Trillis]` — Pan/zoom stage, floating control pill, dimensions pill, rotate/fullscreen, SVG `Source` tab.
- [ ] **L / D / R** — **30. PDF Reader Stage** `[Custom Trillis]` — Paginated/scrolled canvas, zoom & page-jump toolbar, outline drawer, search pill, encrypted-PDF **Password Unlock Card**.
- [ ] **L / D / R** — **31. Word (`.docx`) Reader Stage** `[Custom Trillis]` — Document prose, reading tint toggle, heading outline drawer, search pill.
- [ ] **L / D / R** — **32. EPUB Reader Stage** `[Custom Trillis]` — Paginated reader, TOC drawer, font stepper (`A-`/`A+`), reading tint toggle, chapter nav.
- [ ] **L / D / R** — **33. Slide Deck (`.pptx`) Stage** `[Custom Trillis]` — Sequential nav, zoom/fit pill, Thumbnail Strip, Speaker Notes drawer.
- [ ] **L / D / R** — **34. Spreadsheet (`.xlsx`/`.ods`/`.csv`/`.tsv`) Stage** `[Custom Trillis]` — Sortable grid, search/filter pill, row-cap pill, Sheet Tabs.
- [ ] **L / D / R** — **35. Code & Plain Text Stage** `[Custom Trillis]` — Syntax-highlighted `dir="ltr"` monospace viewer, line numbers, language pill, word-wrap, copy, search pill.
- [ ] **L / D / R** — **36. Web Markup (Sandboxed HTML) Stage** `[Custom Trillis]` — Sandboxed iframe, `Sandboxed` pill, `dir="ltr"` `Source` tab.
- [ ] **L / D / R** — **37. Markdown Stage** `[Custom Trillis]` — GFM + KaTeX + task lists (`dir="auto"` prose, `dir="ltr"` code/KaTeX), `Preview`/`Source` tabs, search pill.
- [ ] **L / D / R** — **38. Jupyter Notebook (`.ipynb`) Stage** `[Custom Trillis]` — Markdown/Raw/Code cells (`dir="ltr"` code/outputs), `[In n]`/`[Out n]` pills, copy-cell, ANSI output, plots, `JSON Source` tab.
- [ ] **L / D / R** — **39. External Embed Stage** `[Custom Trillis]` — Iframe stage, loader, timeout/blocked bar, open-externally fallback.
- [ ] **L / D / R** — **40. Unsupported File Fallback Stage** `[Custom Trillis]` — Semantic icon badge, file metadata, explanation, Download / Open Externally CTA.

### Group 7: Floating Popovers & Menus (7)

- [ ] **L / D / R** — **41. Quick Status Popover (SVG Nodes)** `[shadcn/ui: Popover]` — Rapid `Todo`/`Learning`/`Done`/`Skip` picker on roadmap tree nodes.
- [ ] **L / D / R** — **42. `<InfoPopover>` Contextual Help** `[shadcn/ui: Popover + Button]` — Stock `Popover` + `Button variant="ghost" size="icon-xs"` + `lucide-react` `Info` (click/Enter open, `Esc`/outside dismiss; distinct from `Info` banners).
- [ ] **L / D / R** — **43. Floating Viewer Search / Filter Pill** `[Custom Trillis]` — Anchored search over docs/code/spreadsheets/PDFs; peeled first by `ViewerShell` `Esc`.
- [ ] **L / D / R** — **44. Floating Viewer Control Pill** `[Custom Trillis]` — Zoom/fit/nav bar for Image Viewer and Fullscreen Slide Deck.
- [ ] **L / D / R** — **45. Dropdown Menus** `[shadcn/ui: DropdownMenu]` — Navbar `+ Add`, Playback Speed, Course Action overflow, Mobile Docs TOC.
- [ ] **L / D / R** — **46. Media Keyboard Shortcuts Popover** `[shadcn/ui: Popover]` — `dir="ltr"` `<kbd>` shortcut reference table.
- [ ] **L / D / R** — **47. Lazy-Modal Loading Overlay** `[Custom Trillis]` — Centered spinner scrim while heavy viewer chunks load.

### Group 8: Major In-Page Visual Containers (9)

- [ ] **L / D / R** — **48. Catalog Header & Department Course Grid** `[Custom Trillis]` — Hero banner, sticky `start`-side rail, search + status filter bar, 2-column course cards (code `dir="ltr"`, term, bookmark, `dir="auto"` copy, counts, sectioned chapter progress bar).
- [ ] **L / D / R** — **49. Course Header & Progress Strip** `[Custom Trillis]` — Back link (`rtl:rotate-180`), `dir="ltr"` code/term, `dir="auto"` title/description, action group, overall bar + segmented status tray.
- [ ] **L / D / R** — **50. Interactive SVG Course Tree Frame** `[Custom Trillis]` — Pan/zoom/scroll frame, RTL-mirrored branch sides (`start`/`end`), zoom controls, legend, tier-aware `--focus-{chapter,lesson,supplement}` rings.
- [ ] **L / D / R** — **51. Checklist Spine Cards & Nested Lists** `[Custom Trillis]` — Tier-coded Chapter cards with collapsible Lessons & Supplements, inline status, material counts, tier-aware focus rings.
- [ ] **L / D / R** — **52. Course Metadata & Collapsible Editor Cards** `[Custom Trillis]` — Course Metadata, Chapters (Amber), Lessons (Burnt Peach), Supplements (Teal) with reorder & collapse.
- [ ] **L / D / R** — **53. Materials List & Recommended Group Box** `[Custom Trillis]` — Pinned/recommended materials grouped above standard rows.
- [ ] **L / D / R** — **54. Prerequisites & Custom Fields Blocks** `[Custom Trillis]` — Prerequisite chips + key-value metadata (`dir="auto"` text / `dir="ltr"` URL).
- [ ] **L / D / R** — **55. Study Notes Card (View & Inline Edit)** `[Custom Trillis]` — Markdown + KaTeX (`dir="auto"` prose, `dir="ltr"` math/code) with View/Edit toggle, Save/Cancel.
- [ ] **L / D / R** — **56. Docs Content Sections, Schema Tables, Code Blocks & Themed Screenshots** `[Custom Trillis]` — Quick Start & Data Formats primitives (`dir="ltr"` code/JSON), theme-aware screenshot frames.

### Overlay Plumbing Migration Cross-Reference (`src/`)

- **Replaced natively by Radix primitives (`Dialog` / `AlertDialog` / `Popover` / `DropdownMenu`):** `dialogStack.ts`, `scrollLock.ts`, `useBodyScrollLock.ts`, `useDialogFocus.ts`.
- **Kept / adapted:** `ViewerShell` multi-layer `onEscapeKeyDown` peeling, container-scoped `ModalSideDrawer` (`position: absolute`, `start-0`/`end-0`, `border-s`/`border-e`, logical `inline-end` slide), and domain-specific keyboard/viewer handlers.
