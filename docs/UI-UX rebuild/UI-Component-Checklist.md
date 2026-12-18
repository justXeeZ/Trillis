# Trillis UI/UX Re-Imagination Checklist & Building-Block Kit

> **Authoritative Anchor — Highest Source of Truth**
> This document (`docs/UI-UX rebuild/UI-Component-Checklist.md`) is the **primary anchor and highest source of truth** for the entire **Trillis UI/UX rebuild**. All visual identity artifacts, building-block kits, and rebuilt screens derive strictly from the tokens, rules, and component inventories defined here.
>
> **How to use this document**
> Every item is described by its **purpose, visual role, exact design tokens, and interactive states** (Light & Dark)—free of legacy codebase CSS classes or old component implementation names—so we can generate clean building blocks and assemble every screen intentionally.
>
> Check off each block as its visual design and interactive states are finalized in both **Light** and **Dark** themes.

---

## 1. Identity Backbone (Keep & Evolve)

These are the non-negotiable visual and functional anchors that define **Trillis**. Everything else around them can be boldly re-imagined.

### 1.1 Brand Logo & Wordmark SVGs (Arranged by Target Surface)

The Trillis mark and wordmark encode the product's core visual language—the vertical roadmap spine, violet branch curves, and the three syllabus tier dots (**Amber** for Chapters, **Burnt Peach** for Lessons, **Teal** for Supplements).

- **For Light Surfaces (Dark Assets):** Dark-colored tile logo + dark-ink wordmark for crisp contrast on light backgrounds (`#eeedf3` / `#fbfbfd`).
- **For Dark Surfaces (Light Assets):** White/light-colored tile logo + light-ink wordmark for crisp contrast on dark backgrounds (`#11111a` / `#1b1b26`).

#### Visual Previews

> *Note:* The copy-ready SVGs below are the canonical brand sources. (If referencing repository files in `../../assets/`, verify wordmark stem contrast: dark-stem wordmark goes on Light surfaces and light-stem wordmark goes on Dark surfaces.)

| For Light Surfaces *(Dark Tile Logo + Dark Wordmark)* | For Dark Surfaces *(White Tile Logo + Light Wordmark)* |
| :---: | :---: |
| `trillis-logo-dark-tile-for-light-surfaces.svg` | `trillis-logo-light-tile-for-dark-surfaces.svg` |
| `trillis-wordmark-dark-for-light-surfaces.svg` | `trillis-wordmark-light-for-dark-surfaces.svg` |

#### Standalone SVG Source (Copy-Ready)

##### For Light Surfaces (Dark Assets)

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

##### For Dark Surfaces (Light Assets)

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

### 1.2 Core Visual & Functional Backbone Checklist

- [x] **Logo & Wordmark Lockups** — Standalone tile logo and full wordmark paired cleanly on Light surfaces (dark-tile logo + dark-ink wordmark) and Dark surfaces (white-tile logo + light-ink wordmark).
  - *Choice:* Contrast-matched standalone tile logos + wordmarks: Dark-Tile Logo + Dark Wordmark on Light surfaces; White-Tile Logo + Light Wordmark on Dark surfaces.
- [x] **Signature Accent Purple** — Primary brand accent used for primary CTAs, active brand emphasis, focus highlights, recommended pins, and active viewer toggles.
  - *Choice:* `--cta` `#7c3aed` (`--on-cta` `#ffffff`) for primary CTAs in both themes; `--brand` `#7c3aed` (`--on-brand` `#ffffff`) in Light and `#a78bfa` (`--on-brand` `#191923`) in Dark; soft wash `--brand-soft` `#f5f3ff` (`--on-brand-soft` `#5b21b6`) in Light and `#302448` (`--on-brand-soft` `#c4b5fd`) in Dark.
- [x] **3-Tier Syllabus Accents** — Unmistakable color coding across the tree, checklist, inspection views, and course editor:
  - **Amber** → Chapters (spine milestones) — *Choice:* `#fde68a` bg / `#451a03` fg / `#b45309` bd (Light) · `#3b2d1b` bg / `#ffd78b` fg / `#6b512c` bd (Dark)
  - **Burnt Peach** → Lessons (chapter branches) — *Choice:* `#fad2c6` bg / `#6b240f` fg / `#ad3c1a` bd (Light) · `#3d2729` bg / `#ffb299` fg / `#734448` bd (Dark)
  - **Teal** → Supplements (standalone / auxiliary milestones) — *Choice:* `#ccfbf1` bg / `#134e4a` fg / `#0f766e` bd (Light) · `#173632` bg / `#81e1d2` fg / `#286159` bd (Dark)
- [x] **High-Contrast Solid Black / Ink Filled Controls** — Bold, crisp solid-ink buttons, active segmented pills, sliding rail indicators, and high-contrast metadata badges (inverted cleanly in Dark mode so the punchy contrast survives).
  - *Choice:* `--solid-bg` `#18171f` with `--on-ink` `#ffffff` in Light mode; `--solid-bg` `#f5f3fa` with `--on-ink` `#191923` in Dark mode.
- [x] **Tabs & Segmented Filter Trays** — Tactile segmented controls, vertical sliding filter rails, and clear tab strips for switching views, filtering progress, and toggling modes.
- [ ] **Core Interactive SVG Roadmap Tree** — Central vertical spine with left/right branching lessons and supplements, status fills & corner completion badges, container progress pills, and fast status toggling.
- [x] **Core Product Pillars** — Full Light & Dark theme parity (including a theme-adaptive sticky Top Navigation Bar on `--paper`), clear top-level hierarchy in both themes, crisp KaTeX math rendering, 12-kind color-coded resource taxonomy, and a focused, local-first study experience.
  - *Choice:* Unified `lucide-react` stroke iconography (`stroke-width: 2`) across all UI and viewers, using rounded-square (`rx="3"`) stroke icons for status and feedback badges to match the squircle border convention. All directional arrows use `lucide-react` icons (never ASCII arrows), and keyboard command shortcuts pair the Lucide `Command` icon with lowercase `k` (never ASCII `⌘` or uppercase `K`).

---

## 2. Foundations, Surface Tiers & Typography Criteria

Define these tokens first so every building block in Sections 3–5 inherits a coherent visual language. All CSS variables are canonical across Light and Dark themes.

### 2.1 Surface, Ink, Border & Brand Tiers (Light & Dark)

- [x] **Canvas / App Background (`--canvas` / `--on-canvas`)** — Low-fatigue reading surface behind all views.
  - *Choice:* `#eeedf3` / `#18171f` (Light) · `#11111a` / `#f5f3fa` (Dark).
- [x] **Primary Card / Content Surface (`--paper` / `--on-paper`)** — Clean elevated layer for cards, sticky navigation bar, sticky rails, editor sections, and checklist items.
  - *Choice:* `#fbfbfd` / `#18171f` (Light — soft off-white cutting pure-white glare) · `#1b1b26` / `#f5f3fa` (Dark).
- [x] **Sunken / Tray Surface (`--tray` / `--on-tray`)** — Subtle inset fill for segmented filter trays, search triggers, code blocks, and grouped controls.
  - *Choice:* `#ecebf2` / `#18171f` (Light — clearly legible inset depth inside cards) · `#242431` / `#f5f3fa` (Dark).
- [x] **Elevated / Floating Surface (`--elevated` / `--on-elevated`)** — Distinct top layer for modals, popovers, dropdown menus, command palette, and floating viewer pills.
  - *Choice:* `#ffffff` / `#18171f` + crisp ambient shadow `0 12px 32px rgba(24, 23, 31, 0.10), 0 2px 6px rgba(24, 23, 31, 0.06)` (Light — true brightest top layer) · `#282738` / `#f5f3fa` + `#3a3748` border & `0 16px 40px rgba(0, 0, 0, 0.50)` shadow (Dark).
- [x] **Hero / Brand Wash Surface (`--hero` / `--on-hero`)** — Subtle violet-tinted header banner and onboarding wash.
  - *Choice:* `#f5f3ff` / `#18171f` (Light) · `#251d36` / `#f5f3fa` (Dark).
- [x] **Media / Viewer Stage Surface (`--stage` / `--on-stage`)** — Neutral framing surface behind videos, PDFs, slides, images, and spreadsheets so content remains the focus.
  - *Choice:* `#e4e3ec` / `#18171f` (Light) · `#0c0c13` / `#f5f3fa` (Dark).
- [x] **Modal Backdrop / Scrim (`--scrim`)** — Dimmed translucent overlay separating modal workspaces from background views.
  - *Choice:* `rgba(0, 0, 0, 0.50)` (Light) · `rgba(0, 0, 0, 0.72)` (Dark).
- [x] **Primary Ink & Muted Text (`--ink` / `--muted`)** — Core readable copy and secondary metadata/helper labels.
  - *Choice:* `#18171f` ink / `#615d70` muted (Light) · `#f5f3fa` ink / `#bdb8ca` muted (Dark).
- [x] **Structural & Strong Borders (`--line` / `--line-strong`)** — Hairline structural dividers and stronger interactive borders.
  - *Choice:* `#dadae3` hairline / `#7c7689` strong (Light) · `#3a3748` hairline / `#58546b` strong (Dark).
- [x] **Primary CTA, Brand Accent & Soft Wash (`--cta`, `--on-cta`, `--brand`, `--on-brand`, `--brand-soft`, `--on-brand-soft`)** — Signature Purple interactive identity tokens.
  - *Choice:* CTA `#7c3aed` / `#ffffff` (both themes); Brand `#7c3aed` / `#ffffff` (Light) · `#a78bfa` / `#191923` (Dark); Soft Wash `#f5f3ff` / `#5b21b6` (Light) · `#302448` / `#c4b5fd` (Dark).
- [x] **High-Contrast Solid Ink (`--solid-bg` / `--on-ink`)** — Punchy inverted surface for solid utility CTAs, sliding active filter pills, and course code badges.
  - *Choice:* `#18171f` / `#ffffff` (Light) · `#f5f3fa` / `#191923` (Dark).

### 2.2 Semantic Status, Progress & Accent Palette

- [x] **Syllabus 3-Tier Accents (`--tier-{chapter,lesson,supplement}-{bg,fg,bd}`)** — Amber (Chapter), Burnt Peach (Lesson), Teal (Supplement) with soft tint, strong border, and high-contrast label pairs:
  - **Chapter (`Layers`):** `#fde68a` bg / `#451a03` fg / `#b45309` bd (Light) · `#3b2d1b` bg / `#ffd78b` fg / `#6b512c` bd (Dark).
  - **Lesson (`GitBranch`):** `#fad2c6` bg / `#6b240f` fg / `#ad3c1a` bd (Light) · `#3d2729` bg / `#ffb299` fg / `#734448` bd (Dark).
  - **Supplement (`Sparkles`):** `#ccfbf1` bg / `#134e4a` fg / `#0f766e` bd (Light) · `#173632` bg / `#81e1d2` fg / `#286159` bd (Dark).
- [x] **Study Status Semantics (`--status-{todo,learning,done,skipped}-{bg,fg,bd}`)** — Distinct visual treatments for the 4 required statuses paired with rounded-square Lucide-style icons:
  - **`Todo` (`Square`):** `#fbfbfd` bg / `#484556` fg / `#dadae3` bd (Light) · `#242431` bg / `#bdb8ca` fg / `#3a3748` bd (Dark).
  - **`Learning` (`BookOpen`):** `#f5f3ff` bg / `#5b21b6` fg / `#7c3aed` bd (Light) · `#302448` bg / `#c4b5fd` fg / `#7c5fd6` bd (Dark).
  - **`Done` (`SquareCheck`):** `#dcfce7` bg / `#14532d` fg / `#15803d` bd (Light) · `#22382c` bg / `#a5ddb4` fg / `#39664d` bd (Dark).
  - **`Skipped` (`SquareSlash`):** `#e6e6ee` bg / `#3f3c4a` fg / `#7c7689` bd (Light) · `#242431` bg / `#9e99ad` fg / `#58546b` bd (Dark).
- [x] **Chapter Progress Bar Semantics (`--progress-learning`, `--progress-done`)** — Color encoding for sectioned chapter progress bars:
  - **Completed chapter segment:** `--brand` (`#7c3aed` Light · `#a78bfa` Dark).
  - **Active learning chapter segment (`--progress-learning`):** `#fde68a` (Light) · `#ffd78b` (Dark).
  - **100% course completion bar (`--progress-done`):** `#15803d` (Light) · `#a5ddb4` (Dark).
  - **Remaining untouched chapter segment:** `--tray` (`#ecebf2` Light · `#242431` Dark).
- [x] **System Feedback Semantics (`--feedback-{info,warning,danger,success}-{bg,fg,bd}`, `--feedback-danger-solid`)** — Rounded-square Lucide-style icons with Purple Info matching Trillis's brand accent:
  - **`Info` (`SquareInfo`):** `#f5f3ff` bg / `#5b21b6` fg / `#7c3aed` bd (Light) · `#302448` bg / `#c4b5fd` fg / `#7c5fd6` bd (Dark).
  - **`Warning / Flagged` (`AlertTriangle`):** `#fff7ed` bg / `#9a3412` fg / `#c2410c` bd (Light) · `#3b2d1b` bg / `#ffd78b` fg / `#7c5726` bd (Dark).
  - **`Danger / Destructive` (`SquareAlert`):** `#fef2f2` bg / `#b91c1c` fg / `#dc2626` bd (Light) · `#3f1f24` bg / `#fca5a5` fg / `#8f3a44` bd (Dark). Solid destructive CTA (`--feedback-danger-solid`): `#dc2626` with `#ffffff` ink in both themes.
  - **`Success / Passed` (`SquareCheck`):** `#dcfce7` bg / `#14532d` fg / `#15803d` bd (Light) · `#22382c` bg / `#a5ddb4` fg / `#39664d` bd (Dark).
- [x] **12-Kind Resource Palette (`--res-{kind}-{bg,fg}`)** — Distinct, harmonious, readable tint + ink pairs for all 12 material types paired with `lucide-react` icons (Light tints verified on `#eeedf3`, harmonized opaque Dark washes verified on `#11111a`; `exam` uses a non-button-like Fuchsia/Plum wash):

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

### 2.3 Goal-Driven Typography Criteria & Canonical Type Scale

Font families are intentionally evaluated against these four functional & personality criteria. Keep **`12px`** as the minimum body/label legibility floor across UI copy (with micro-exceptions strictly for the `9px` `i` inside the `14×14px` Contextual Info trigger and compact `11px` body copy inside its titleless clarification popover).

- [x] **1. Primary UI & Reading Font**
  - **Goal:** Effortless long-form readability across study notes, course descriptions, syllabus cards, forms, and dense toolbars.
  - **Criteria:** High legibility at small UI sizes (12–14px) and comfortable body sizes (15–16px); unambiguous glyph distinction (`1`/`l`/`I`, `0`/`O`); complete weight ladder (Regular, Medium, Semibold, Bold); calm, modern academic tone that pairs well with math and code.
  - **Choice:** **`DM Sans`** (`400` / `500` / `600` / `700`).
- [x] **2. Roadmap & Display Font**
  - **Goal:** Give the interactive SVG syllabus tree, course headers, and catalog header an inviting, distinctive personality without sacrificing clarity.
  - **Criteria:** Approachable and memorable at medium-to-large sizes; stays crisp inside compact SVG node boxes and multi-line wrapped labels; balances well with the geometric/organic Trillis wordmark and solid-ink controls.
  - **Choice:** **`Fredoka`** (`400` / `500` / `600` / `700`).
- [x] **3. Monospace (Tabular) Font**
  - **Goal:** Precision alignment for code viewers, JSON/Markdown source tabs, course codes, countdown timers, zoom percentages, file sizes, and keyboard shortcuts (`<kbd>`).
  - **Criteria:** Strict tabular numerals (`tabular-nums`) so timers, percentages, and line numbers never jitter; crisp punctuation and brackets for code and LaTeX authoring; high contrast in both Light and Dark themes.
  - **Choice:** **`JetBrains Mono`** (`400` / `500` / `600`, `tabular-nums`).
- [x] **4. Math / Formula Typography (KaTeX)**
  - **Goal:** Publication-grade mathematical notation in study notes, descriptions, Markdown, notebooks, and assessments.
  - **Criteria:** Seamless baseline alignment and optical size match with the Primary UI font; clear superscripts, fractions, and symbols in both Light and Dark themes without stroke thinning or haloing.
  - **Choice:** **`KaTeX_Main` / `KaTeX_Math`** optically sized and baseline-matched to `DM Sans`.
- [x] **5. Canonical 10-Step Type Token Scale**

| Token | Font Family | Size / Line-Height | Weight | Tracking | Primary Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `headline-lg` | Fredoka | `28px` / `34px` | `700` | `-0.25px` | Page hero & major view titles |
| `headline-md` | Fredoka | `20px` / `26px` | `600–700` | `-0.15px` | Brand title, top-level section headers |
| `headline-sm` | Fredoka | `18px` / `24px` | `600` | `0px` | Department group headings, action cards |
| `title-md` | Fredoka | `16px` / `22px` | `600` | `0px` | Course card titles, rail headers, dialog titles |
| `body-md` | DM Sans | `14px` / `21px` | `400` | `0px` | Reading copy, hero descriptions, study notes |
| `body-sm` | DM Sans | `13px` / `19px` | `400` | `0px` | Card summaries, popovers, form helper text |
| `label-md` | DM Sans | `13px` / `18px` | `600` | `0px` | Buttons, nav links, rail items, form labels |
| `label-sm` | DM Sans | `12px` / `16px` | `600` | `0px` | Status tabs, small links, uppercase section labels |
| `mono-md` | JetBrains Mono | `12px` / `16px` | `500` | `0px` | Chapter/lesson counts, code lines, file sizes (`tnum`) |
| `mono-sm` | JetBrains Mono | `12px` / `14px` | `600` | `0px` | Course codes, counters, percentages, `<kbd>` (`tnum`) |

### 2.4 Interaction & Accessibility Principles

- [x] **Spacing Scale (Margins & Padding)** — Consistent `4px` base grid powering concentric nesting (`outerRadius = innerRadius + innerPadding`):
  - `xs: 4px` (tray inner pad) · `sm: 8px` (icon/inline gap) · `md: 12px` (button/input pad) · `lg: 16px` (grid/card gap) · `xl: 20px` (card internal pad) · `2xl: 24px` (section gap) · `3xl: 32px` (block spacing) · `section: 48px` (page vertical rhythm).
- [x] **Border & Elevation Scale** — Hairline structural borders, crisp interactive borders, dashed affordances, and tonal elevation tiers:
  - **Borders:** Hairline (`1px solid --line`: `#dadae3` Light · `#3a3748` Dark), Strong (`1.5px solid --line-strong`: `#7c7689` Light · `#58546b` Dark), Dashed (`1.5px dashed --line-strong` for creation triggers, dropzones, and secondary affordances).
  - **Elevation:** Tonal surface tiers (`--canvas` → `--tray` inset → `--paper` → `--elevated`) paired with subtle ambient shadows in Light mode (`0 12px 32px rgba(24, 23, 31, 0.10), 0 2px 6px rgba(24, 23, 31, 0.06)`) and crisp border luminance + deep ambient lift in Dark mode (`0 16px 40px rgba(0, 0, 0, 0.50)`).
- [x] **Border Radii Scale** — Concentric squircle silhouette aligned with the Trillis tile logo and rounded-square icons:
  - `xs: 3px` (micro icon corners, hatch swatches) · `sm: 6px` (badges, `<kbd>`, micro-tags) · `md: 10px` (buttons, inputs, trays, rail items) · `lg: 14px` (cards, rails, editor blocks, dialogs) · `xl: 18px` (modals, command palette, hero frames).
  - `full: 9999px` is restricted strictly to thin progress/sectioned chapter bar segments, media slider thumbs, and the compact circular Contextual Info (`i`) trigger—never full-pill shapes on buttons, badges, or filter trays.
- [x] **Focus Ring System (`--focus-{default,chapter,lesson,supplement}`)** — Unmistakable `2.5px` high-contrast keyboard focus indicator across all interactive controls (including SVG roadmap nodes and media overlays):
  - **Default (Purple):** `#7c3aed` (Light) · `#a78bfa` (Dark).
  - **Chapter (Amber):** `#f59e0b` (Light) · `#ffd78b` (Dark).
  - **Lesson (Burnt Peach):** `#e97451` (Light) · `#ffb299` (Dark).
  - **Supplement (Teal):** `#14b8a6` (Light) · `#81e1d2` (Dark).
- [x] **Motion & Transitions** — Fluid app-wide transitions using `cubic-bezier(0.22, 1, 0.36, 1)` across interactions, honoring `prefers-reduced-motion: reduce` (`0.01ms` fallback):
  - `state-change` (`140ms`): color/border hovers, dashed prose link underlines, tactile button press (`scale(0.97)` on `:active`), and interactive card hover lift (`-2px`).
  - `popover` (`180ms`): popovers opening above their trigger with bottom-to-top scale+fade (`translateY(6px) scale(0.95) → 0 scale(1)`); modals & command palette (`180–200ms`).
  - `slider` (`220ms`): displaced active solid-ink fills **sliding** smoothly across both horizontal segmented filter trays and vertical sticky navigation/department rails.
  - `collapse` (`240ms`): symmetrical open & close card/section height + opacity transitions (`grid-template-rows: 0fr ↔ 1fr`).
  - `drawer` (`260ms`): slide-over drawers (`translateX(100%) ↔ 0`) paired with a synchronized `220ms` scrim fade.
  - `kinetic-wordmark`: staggered `420ms` hero node entrance (`60ms` delay steps) with a gentle `2.4s` hover float.
- [x] **Responsive & Touch Targets** — Ergonomic hit geometry adapting cleanly between touch and pointer viewports:
  - **Touch / Mobile viewports:** Minimum `40–44px` tap targets (`min-height: 44px`, `min-width: 44px`) with at least `8px` spacing between adjacent interactive controls.
  - **Desktop compact toolbars:** Precision `36×36px` icon triggers and `32px` compact pills/readouts for dense viewer toolbars, editor bars, and headers.

---

## 3. Atomic Building Blocks (Drag-and-Drop Kit)

Every visible primitive needed across the app. Design each with **Light & Dark** variants and the listed states.

### 3.1 Buttons & Interactive Triggers

- [x] **Primary CTA Button** — High-emphasis primary action (e.g., Save, Start Assessment, Create Course).
  - *States:* Default · Hover · Active/Pressed · Focus · Disabled · Loading
- [x] **High-Contrast Solid Button** — Signature punchy action button (e.g., Export, Download, Backup All, Primary Utility CTA).
  - *States:* Default · Hover · Active/Pressed · Focus · Disabled
- [x] **Secondary / Neutral Outline Button** — Standard low-emphasis action (Cancel, Back, Import Course, Secondary Tools).
  - *States:* Default · Hover · Active/Pressed · Focus · Disabled
- [x] **Danger Solid Button** — High-stakes destructive confirmation inside dialogs (Delete Course, Reset Progress), using `--feedback-danger-solid` (`#dc2626`).
  - *States:* Default · Hover · Active/Pressed · Focus · Disabled
- [x] **Danger Outline / Subtle Button** — Inline destructive trigger (Remove Item, Delete Question, Clear All).
  - *States:* Default · Hover · Active/Pressed · Focus · Disabled
- [x] **Inline Creation / Add Trigger** — Inviting inline "add new item" trigger supporting neutral and tier-scoped flavors (Add Chapter, Add Lesson, Add Supplement), using `1.5px dashed` borders.
  - *States:* Default · Hover · Focus · Disabled
- [x] **Ghost Icon Button Family** — Borderless icon-only trigger supporting standard functional tones (`Default`, `Active/Selected`, `Destructive`). Covers Edit, Delete, Bookmark, Duplicate, Revert, Save, Close (`X`), Shortcuts.
  - *States:* Default · Hover · Active/Selected · Focus · Disabled · Compact/Overlay variant
- [x] **Item Reorder Controls** — Reordering triggers for chapters, lessons, supplements, materials, and questions (e.g., directional steppers, drag handles, or both).
  - *States:* Default · Hover · Active/Dragging · Focus · Disabled (at boundary)
- [x] **Disclosure / Collapse Toggle** — Chevron trigger (vertical expand/collapse, or panel toggle) for cards, sections, and outlines.
  - *States:* Collapsed · Expanded · Hover · Focus
- [x] **File Picker Trigger Button** — Styled trigger opening native OS file selection (used standalone or inside dropzones).
  - *States:* Default · Hover · Focus · Disabled
- [x] **Viewer Shell & Toolbar Action Buttons** — Compact icon or icon+label controls covering all existing viewer capabilities:
  - *Shell actions:* Download, Open in new tab, Expand / Restore viewer size, Close viewer
  - *Stage toolbar actions:* Outline / Table of Contents, Speaker Notes, Slide Thumbnails, Search / Find, Word Wrap, Copy (source or code cell), Rotate 90°, Fullscreen, Zoom / Fit, Font Size (`A-` / reset / `A+`), Reading Tint, Preview / Source toggle
  - *States:* Default · Hover · Active · Focus · Disabled
- [x] **Media Overlay Controls** — High-legibility icon controls floating over video, slides, or images (Play/Pause, Seek ±10s, Mute, Fullscreen, Next/Prev, Close).
  - *States:* Default · Hover · Active · Focus · Disabled
- [x] **Primary Audio Play / Pause Trigger** — Prominent primary transport trigger for the Audio Studio Deck.
  - *States:* Paused (Play) · Playing (Pause) · Hover · Focus · Buffering/Loading
- [x] **Responsive Course Action Group** — Course-level action cluster (Bookmark toggle, Edit, Export, View Switch) adapting cleanly between desktop and mobile viewports.
  - *States:* Default · Bookmarked/Active · Compact / Overflow
- [x] **Toggle Action Chips & Micro-Triggers** — Specialized stateful triggers:
  - Pin as Recommended toggle (`Unpinned` / `Pinned`)
  - Flag Question toggle (`Unflagged` / `Flagged`)
  - Show / Hide Answer Key toggle (`Off` / `On`)
  - Elapsed / Remaining Time toggle (clickable timer display)
  - `+N more` expandable extensions chip
  - Image Zoom Trigger (click-to-zoom image preview)
  - Spreadsheet column sort header trigger (`Unsorted` / `Asc` / `Desc`)
  - Clickable LaTeX error jump card & Clickable assessment review row
- [x] **Contextual Info (`i`) Trigger** — Compact inline circular `i` icon button placed beside ambiguous labels or controls to open a clarification popover on click/Enter (distinct from the `Info` system feedback banner/badge).
  - *States:* Default · Hover · Active/Open · Focus
  - *Choice:* Circular `14×14px` (`w-3.5 h-3.5`, `rounded-full`) button with a `1px` neutral border (`--line`) and an optically centered `9px` medium monospace `i` (`JetBrains Mono`), vertically optical-aligned (`+1px` baseline balance) with adjacent label text so it never sits high; stays neutral across states (`opacity: 0.65` default → `opacity: 1` + `--line-strong` & `--ink` on hover → `--solid-bg` / `--on-ink` toggle when expanded), opening a **compact, titleless** popover (`max-w-[200px]`, `px-2.5 py-1.5`, readable `11px` / `15px` body-only copy — no header/title) centered **above** the trigger with a bottom-to-top `180ms` scale+fade (`translateY(6px) → 0`).

### 3.2 Links & Navigation Items

- [x] **Primary Top-Nav Link** — Top-level destination link (`Courses`, `Bookmarked` with optional count pill).
  - *States:* Default · Hover · Active (Current Route) · Focus
- [x] **Back Navigation Link** — Return link above headers (e.g., Back to Catalog, Back to Course).
  - *States:* Default · Hover · Focus
- [x] **Breadcrumb Trail Link** — Hierarchical path links inside detail/inspection views and the Course Editor (`Course / Chapter / Lesson / Supplement`).
  - *States:* Default · Hover · Current/Non-clickable leaf · Focus
- [x] **Resource / Material Row Link** — Rich interactive row representing a study material, with distinct visual affordances for **4 target types**:
  1. Interactive Assessment (opens runner, shows score badge)
  2. Stored Local File (opens native viewer, shows size/type)
  3. Embeddable External URL (opens native embed stage)
  4. External Web URL (shows external-link indicator + confirmation flow)
  - *States:* Default · Hover · Recommended/Pinned highlight · Focus
- [x] **Full-Card Clickable Link** — Entire Course Card acting as a navigable target without breaking nested action buttons (Bookmark, Edit).
  - *States:* Default · Hover · Focus-within
- [x] **Inline Prose Link** — Contextual text link inside descriptions, notes, documentation, TOCs, and PDF annotations.
  - *States:* Default · Hover · Visited (subtle) · Focus
  - *Choice:* Dashed underline (`1px dashed`) on hover to match dashed borders; Lucide arrow/external icons reserved strictly for directional navigation and external links.
- [x] **External "Open in New Tab" Link** — Explicit external-arrow link inside viewer toolbars, fallback cards, and custom metadata fields.
  - *States:* Default · Hover · Focus
- [x] **Footer Utility & Documentation Link** — Subtle secondary navigation links (`Quick Start`, `Data Formats`, GitHub/Project links).
  - *States:* Default · Hover · Focus

### 3.3 Form Fields & Selection Controls

- [x] **Labeled Form Field Wrapper** — Standard vertical field frame: Label, optional right-aligned helper/action slot (e.g., character count, LaTeX hint), input slot, helper hint text, and inline validation error message.
  - *States:* Default · Focused · Error · Disabled
- [x] **Text, URL, Number & Password Inputs** — Single-line input primitives supporting type-aware focus accents per Section 2.4.
  - *States:* Default · Hover · Focused/Active · Error · Disabled · Read-only
- [x] **Multi-Line Textarea** — Comfortably sized text area for course descriptions, item notes, Markdown, and assessment explanations (with optional LaTeX support and type-aware focus per Section 2.4).
  - *States:* Default · Hover · Focused/Active · Error · Disabled
- [x] **Borderless Search Input** — Clean icon-prefixed search field for the Command Palette and Floating Viewer Search/Filter pill (with clear `X` trigger and match counter slot).
  - *States:* Empty · Typing/Active · Has Matches · Zero Matches · Focus
- [x] **Standard Select Dropdown** — Native or custom-styled single-select dropdown (department, question type, sort order, export format).
  - *States:* Default · Hover · Focused/Open · Error · Disabled
- [x] **12-Kind Color-Coded Resource Selector** — Material kind picker showing the matching resource color indicator alongside each kind label.
  - *States:* Default · Hover · Open · Selected · Focus
- [x] **Segmented Date Input (`DD / MM / YYYY`)** — Compact 3-part numeric date field with clear separators for course/term dates.
  - *States:* Default · Segment Focused · Filled · Error · Disabled
- [x] **Dual Week Range Pair (`From → To`)** — Paired compact numeric inputs joined by a directional separator for chapter/lesson week spans.
  - *States:* Default · Focused · Filled · Error · Disabled
- [x] **Single-Choice Selector (Required & Optional)** — Single-choice selection control supporting both mandatory choices and optional/clearable choices (e.g., Semester: Fall / Spring / Summer / Winter, where "unspecified" is valid without forcing a clearable-radio workaround).
  - *States:* Unselected · Hover · Selected · Focus · Disabled
- [x] **Checkboxes** — Standard checkbox + label (Trackable item, Include uploaded files, Shuffle questions, Case-sensitive grading, Multi-select answer, Markdown task list item).
  - *States:* Unchecked · Checked · Indeterminate (if needed) · Hover · Focus · Disabled
- [x] **Choice / Option Card (with `A` / `B` / `C` Keycap)** — Tactile full-width selectable answer card used in Assessment Builder and Assessment Runner.
  - *Editor States:* Unchecked · Checked (marked correct) · Hover · Focus
  - *Student States:* Default · Hover · Selected · Checked-Correct · Checked-Incorrect · Disabled/Locked
- [x] **Range Sliders (Media Seek & Volume)** — Custom scrub bar (showing buffered track + played fill + thumb) and compact volume slider.
  - *States:* Default · Hover · Dragging/Scrubbing · Focus · Muted/Disabled

### 3.4 Badges, Tags, Pills & Indicators

- [x] **12 Resource Kind Badges** — Color-coded compact badges for every material category (`slides`, `video`, `audio`, `image`, `playlist`, `lab`, `document`, `textbook`, `course`, `official`, `exam`, `assignment` — tokens defined in Section 2.2).
- [x] **Study Status Icons & Pills** — Unified visual indicators for `Todo`, `Learning`, `Done`, and `Skipped` (standalone icon, icon+label pill, and SVG tree node corner badge).
- [x] **Syllabus Position & Tier Tags** — Tier-colored micro-badges: Chapter (`Ch1`), Lesson (`Ch1 / L1`), Supplement (`S1`, `S1.1`), Week Range (`W1–W3`), Material Count (`4 items`), `Informational` (non-trackable), and Custom Metadata badges.
- [x] **Metadata Badges & Pills** — Course Code (`CS 204` on `--solid-bg`/`--on-ink`), Editor Mode (`EDIT COURSE` / `NEW COURSE`), Term/Semester, Department, File Size, Question ID / Type / Points, Viewer Meta Pills (file extension, `Sandboxed`, image dimensions, row-cap notice, Jupyter `[In n]` / `[Out n]`), and Keyboard Shortcut (`<kbd>`) Keycaps (command shortcut pairs Lucide `Command` icon with lowercase `k`).
- [x] **Progress, Score & Timer Badges** —
  - Course/Container `% Done` badge (`0%`, `1–99%`, `100%`)
  - Assessment `Best: XX%` pill
  - Countdown Timer pill (`Normal` / `Low-time urgent`)
  - Outcome badges (`Passed` / `Not Passed`, `Correct` / `Incorrect` / `Unanswered` / `Flagged`)
- [x] **Question Navigator Pills** — Compact numbered tiles inside Assessment Builder & Runner showing state at a glance:
  - *States:* Unanswered · Answered · Flagged · Checked-Correct · Checked-Incorrect · LaTeX-Error · Current Step
- [x] **Prerequisite Chips** —
  - *Editor variant:* Selectable/removable chip showing linked chapter/lesson/supplement with tier accent.
  - *Study variant:* Status-aware chip (reflecting whether the prerequisite is `Done`, `Learning`, `Todo`, or `Skipped`) that jumps directly to that node.
- [x] **Dialog & Fallback Icon Badge** — Semantic icon container anchoring confirmation dialogs, empty states, password prompts, and unsupported-file fallback cards (`Info`, `Warning`, `Danger`, `Brand`, `Neutral`).

---

## 4. Composite Controls (Molecules)

Reusable multi-part assemblies built directly from Section 3 atoms.

### 4.1 Navigation, Tabs & Segmented Controls

- [ ] **Underline Tab Bar** — Clean horizontal tab strip with clear active indicator (Course: `Tree` / `Checklist`; Editor: `Content` / `Preview`; Assessment Builder: `Edit` / `Preview` / `Settings` with count pill & math-error indicator).
  - *States:* Default · Hover · Active · With Count/Warning Badge · Focus
- [ ] **Contained Tab Strip** — Contained tab switcher inside panels and viewers (Detail Surface: `Materials` / `Overview` / `Notes` + `Add Notes` action tab; Backup Scope: `This Course` / `All Courses`; Viewer: `Preview` / `Source`; Spreadsheet: Sheet Tabs).
  - *States:* Default · Hover · Active · Focus
- [ ] **Segmented Filter Tray** — Multi-option segmented control with a smooth sliding solid-ink displaced fill (`220ms`) for filtering and mode switching:
  - Catalog Status Filter (`All` / `In Progress` / `Completed` / `Bookmarked` with counts)
  - Progress Strip filter (`All` / `Todo` / `Learning` / `Done` / `Skipped` with counts)
  - Assessment Results filter (`All` / `Incorrect` / `Unanswered` / `Flagged`)
  - Material Source switcher (`Link` / `Upload` / `Interactive`)
  - Question Image source switcher (`Link` / `Upload`)
  - *States:* Default · Hover · Active Segment · Focus · Horizontal scroll / compact mobile
- [ ] **Sticky Vertical Filter / TOC Rail** — Sticky left-column card (`--paper`, `rounded-lg`) containing a vertical list of selectable items with monospace count badges, an optional `(i)` clarification trigger, and a vertical sliding solid-ink displaced fill (`220ms`). Used for Catalog Departments and long-form Documentation / Visual Identity TOCs.
  - *States:* Default · Hover · Active (sliding solid-ink) · Focus · Mobile collapsible variant
- [ ] **3-State Study Status Segmented Control** — Tactile `Learning` / `Done` / `Skip` selector (+ optional `Reset` trigger) in both **Standard** and **Compact Mobile** densities.
  - *States:* Unset (`Todo`) · `Learning` active · `Done` active · `Skipped` active · Hover · Focus

### 4.2 Viewer & Media Control Clusters

- [ ] **Zoom Control Cluster** — Toolbar, floating pill, or SVG canvas variant: Fit control (single cycling Fit or `Fit Width` + `Fit Page`), Zoom Out (`-`), clickable `%` reset control, Zoom In (`+`).
- [ ] **Sequential Page / Slide / Chapter Navigator** — Previous / Next triggers flanking a click-to-edit numeric jump input (`3 / 24`) or chapter title, shared across PDF, Slides, and EPUB viewers.
  - *States:* Viewing · Editing Target Number · At First/Last Boundary (disabled)
- [ ] **Reading Tint Toggle** — 3-way surface comfort switcher (`Original` / `Cream` / `Dark`) for long-form document/EPUB reading.
- [ ] **Font Size Stepper** — Compact `A-` / current size / `A+` typography control with min/max boundary states (used in EPUB / reader views).
- [ ] **Playback Speed Menu Trigger** — Compact speed control (`1x`) opening a selector (`0.5x` – `2x`).
- [ ] **Floating Viewer Search / Filter Pill** — Compact floating bar with borderless search input, match count (`2 / 14`), Prev/Next match triggers, and Close (`X`).
- [ ] **Audio / Video Transport Bar** — Unified media bar combining Play/Pause, Seek ±10s, Seek Slider with buffered track, Elapsed/Remaining time toggle, Volume slider + Mute, Playback Speed, Shortcuts help, and Fullscreen.

### 4.3 Rich Form & Feedback Molecules

- [ ] **File Dropzone & Staged File Bar** —
  - *States:* Empty (dashed drop area + browse button + accepted formats) · Drag-Over (accented feedback) · Staged/Loaded File Bar (file icon, name, size, preview/replace, Remove button) · Validation Error
- [ ] **Interactive Assessment Material Card (Editor)** —
  - *States:* Unconfigured (prompt to open Assessment Builder) · Configured (question count, time limit, passing score summary + Edit/Remove triggers)
- [ ] **Question Header Image Control** —
  - *States:* Empty (Link/Upload switcher + input/dropzone) · Active (thumbnail preview + alt text + Remove)
- [ ] **On-Blur LaTeX Math Feedback Module** —
  - *Valid state:* Live KaTeX rendered preview beneath the input.
  - *Error state:* Error highlight + clickable error card identifying the malformed expression.
- [ ] **Inline Alert / Status Banner** — Unified banner component for **4 severities** (`Info`, `Warning`, `Danger`, `Success`) with optional icon, action button, and dismiss trigger.
- [ ] **Empty State Block** — Structured empty-view layout with optional visual/icon badge, heading, concise guidance, and optional primary action (empty catalog, zero search results, no bookmarks, no materials, no notes).
- [ ] **Loading & Progress Indicators** — Spinner (inline & overlay), determinate progress bar (ZIP import/export, backup/restore, course completion bar), and loading indicator (external embed loading).
  - *Choice:* Course completion uses a sectioned chapter progress bar (one `9999px`-rounded segment per chapter reflecting completed `--brand`, active learning `--progress-learning`, 100% done `--progress-done`, and remaining `--tray` chapters).

---

## 5. Complete Container & Surface Pathway (What We Need to Build)

This is the master assembly map—every page, chrome bar, inspection surface, dialog, workspace modal, native viewer stage, floating overlay, and in-page visual container in **Trillis**, organized into **8 clear groups (56 surfaces)**.

### Group 1: Pages & Full Views (9)

- [x] **1. Course Catalog Page** — Home view with hero wordmark banner, sticky left department rail with sliding fill, inline search + segmented status filter tray (`All` / `In Progress` / `Completed` / `Bookmarked`), department-grouped 2-column course card grids, bottom dashed backup/import/create dropzone, and footer.
- [ ] **2. Course Study Page — Tree View** — Primary study view featuring the Course Header, Progress Strip, and interactive SVG Roadmap Tree.
- [ ] **3. Course Study Page — Checklist View** — Linear, scannable alternative to the SVG tree with chapter cards, nested lessons, supplements, and quick status controls.
- [ ] **4. Course Editor Page — Content Form View** — Full syllabus authoring workspace with sticky context/action bar, course metadata card, and collapsible Chapter / Lesson / Supplement editors.
- [ ] **5. Course Editor Page — Live Tree Preview View** — Live interactive preview of the syllabus tree while authoring, sharing the editor's sticky action bar.
- [ ] **6. Quick Start Guide Page** — Documentation view with section navigation (desktop sticky rail + mobile collapsible TOC), structured walkthrough sections, and themed screenshots.
- [ ] **7. Data Formats Guide Page** — Technical reference documentation with schema tables, copyable code/JSON blocks, and section navigation.
- [ ] **8. 404 / Course Not Found View** — Clean recovery screen when a route or course ID does not exist, with return-to-catalog CTA.
- [ ] **9. App Crash / Error Boundary View** — Resilient fallback screen displaying error details, safe recovery actions, and reload/export guidance.

### Group 2: Global & Sticky Chrome (4)

- [x] **10. Top Navigation Bar** — Theme-adaptive sticky top bar (`--paper` surface with `1px solid --line` bottom border in both Light and Dark modes, replacing the legacy always-dark navbar) featuring contrast-matched tile logo + bold Fredoka `Trillis`, `Courses` and `Bookmarked` (with count badge) links, global `Search anything…` (Lucide `Command` icon + lowercase `k`) trigger, Light/Dark theme toggle, and `+ New Course` Signature Purple CTA.
- [ ] **11. Global Storage Recovery / Error Banner** — High-visibility top banner surfacing IndexedDB/local-storage warnings, quota issues, or recovery actions.
- [ ] **12. Course Editor Sticky Context & Action Bar** — Persistent top workspace bar showing mode pill (`NEW` / `EDIT`), breadcrumb/course title, `Content` / `Preview` tabs, dirty state, Discard/Cancel, and Save CTA.
- [ ] **13. Mobile Scroll-Revealed Section Jumper Bar** — Compact floating/sticky mobile bar revealing the current section and quick-jump controls during long scrolls.

### Group 3: Inspection & Secondary Navigation Surfaces (2 Groups / 7 Surfaces)

- [ ] **14. Course Item Detail Surface** — Dedicated surface for inspecting and studying a selected Chapter, Lesson, or Supplement: tier-accented header, breadcrumbs, 3-state status control, `Materials` / `Overview` / `Notes` (+ `Add Notes`) views, prerequisite chips, materials list, custom fields, and inline study notes.
- [ ] **15. In-Modal Navigation & Outline Surfaces** — Secondary navigation, outline, and companion-notes surfaces paired with full-height workspaces and viewers:
  - [ ] 15a. **Assessment Builder Question List** (reorderable list, add question, math-error indicators)
  - [ ] 15b. **Assessment Runner / Preview Question Navigator** (numbered state grid, legend, submit trigger)
  - [ ] 15c. **PDF Outline / Bookmarks**
  - [ ] 15d. **Word (`.docx`) Heading Outline**
  - [ ] 15e. **EPUB Table of Contents**
  - [ ] 15f. **Slide Deck Speaker Notes**

### Group 4: Compact Utility & Confirmation Dialogs (6)

- [ ] **16. Destructive Confirm Dialog** — Semantic danger/warning icon badge, clear consequence copy, Cancel + Danger Solid confirmation CTA.
- [ ] **17. External Link Confirm Dialog** — Safety/context prompt before opening external URLs in a new tab, displaying target domain/URL.
- [ ] **18. Unsaved Changes Guard Dialog** — Navigation-interception prompt (`Stay & Keep Editing` vs `Discard Changes`).
- [ ] **19. Export Course Dialog** — Format selection (JSON / ZIP bundle with uploaded files toggle), file summary, and Export CTA.
- [ ] **20. Import Course Dialog** — File dropzone for JSON/ZIP course bundles, validation feedback, duplicate-handling feedback, and ZIP extraction progress bar.
- [ ] **21. Backup & Restore Progress Dialog** — Scope switcher (`This Course` / `All Courses`), include-files option, live progress bar, and completion/error summary.

### Group 5: Full-Height Workspaces & Overlay Modals (5)

- [ ] **22. Global Search / Command Palette** — Keyboard-first overlay (`Cmd/Ctrl+K`) with borderless search input, grouped results (courses, chapters, lessons, supplements, materials), and keyboard shortcut hints.
- [ ] **23. Image Lightbox Overlay** — Full-viewport media preview overlay with zoom, pan/fit, caption, and close controls.
- [ ] **24. Assessment Builder Modal** — Full-height authoring workspace with `Edit` / `Preview` / `Settings` underline tabs, question list navigation, question editor (stem, LaTeX feedback, header image, choice cards, explanation, points), and live interactive preview.
- [ ] **25. Assessment Runner Modal** — Full-height study/exam workspace spanning **4 distinct views**:
  - `Overview` (rules, question count, time limit, previous best score, Start CTA)
  - `Active` (live question view, choice cards, flag toggle, timer pill, question navigator)
  - `Review` (pre-submit summary of answered/unanswered/flagged questions)
  - `Results` (score/pass badge, segmented results filter tray, detailed answer-key review)
- [ ] **26. Native Material Viewer Shell** — Unified full-height viewer frame supporting **Default**, **Compact**, and **Expanded/Fullscreen** layouts with header metadata, kind badge, `Preview` / `Source` tabs (where applicable), download/external actions, and stage host for all 14 viewer stages below.

### Group 6: Native File Viewer & Media Stages (14)

- [ ] **27. Video Player Stage** — Video canvas, overlay play/pause feedback, custom transport bar (seek, volume, speed, fullscreen, shortcuts popover).
- [ ] **28. Audio Studio Deck Stage** — Focused audio player with live 32-bar visualizer, primary Play/Pause trigger, seek bar, speed menu, and track metadata.
- [ ] **29. Image Viewer Stage** — Pannable/zoomable image stage with floating control pill, dimensions pill, rotate/fullscreen controls, and optional `Source` tab for SVG files.
- [ ] **30. PDF Reader Stage** — Scrollable/paginated PDF canvas, zoom & page-jump toolbar, outline navigation, search pill, and encrypted-PDF **Password Unlock Card**.
- [ ] **31. Word (`.docx`) Reader Stage** — Clean document prose canvas with reading tint toggle, heading outline navigation, and search pill.
- [ ] **32. EPUB Reader Stage** — Paginated book reader with TOC navigation, font-size stepper (`A-`/`A+`), reading tint toggle, and sequential chapter navigation.
- [ ] **33. Slide Deck (`.pptx`) Stage** — Presentation stage with sequential slide navigation, zoom/fit control pill (in fullscreen), **Thumbnail Strip**, and **Speaker Notes**.
- [ ] **34. Spreadsheet (`.xlsx` / `.ods` / `.csv` / `.tsv`) Stage** — Scrollable data grid with sortable column headers, search/filter pill, row-cap meta pill, and **Sheet Tabs**.
- [ ] **35. Code & Plain Text Stage** — Monospace syntax-highlighted viewer with line numbers, language/extension meta pill, word-wrap toggle, copy button, and search pill.
- [ ] **36. Web Markup (Sandboxed HTML) Stage** — Sandboxed iframe preview with `Sandboxed` security pill + `Source` tab toggle.
- [ ] **37. Markdown Stage** — GFM + KaTeX + task-list rendered prose view with `Preview` / `Source` tabs and search pill.
- [ ] **38. Jupyter Notebook (`.ipynb`) Stage** — Structured notebook renderer supporting Markdown, Raw, and Code cells with `[In n]` / `[Out n]` pills, copy-cell trigger, ANSI terminal output, rendered plots/images, and `JSON Source` tab.
- [ ] **39. External Embed Stage** — Embedded iframe stage with loading indicator, timeout/blocked helper bar, and graceful open-externally fallback card.
- [ ] **40. Unsupported File Graceful Fallback Stage** — Clean centered card with semantic icon badge, file metadata (name, extension, size), explanation, and Download / Open Externally CTA.

### Group 7: Floating Popovers & Menus (7)

- [ ] **41. Quick Status Popover (SVG Roadmap Nodes)** — Compact floating status picker triggered directly from tree nodes for rapid `Todo` / `Learning` / `Done` / `Skip` updates without opening the full detail surface.
- [ ] **42. Contextual Info (`i`) Popover** — Compact, titleless clarification popover (`max-w-[200px]`, `px-2.5 py-1.5`, crisp `11px` / `15px` body-only copy) anchored centered above circular `14×14px` `i` triggers (opens on click/Enter with `180ms` bottom-to-top scale+fade transition; closes on `Esc` or outside click; distinct from `Info` status banners).
- [ ] **43. Floating Viewer Search / Filter Pill** — Compact anchored search bar floating cleanly over documents, code, spreadsheets, and PDFs.
- [ ] **44. Floating Viewer Control Pill** — Compact floating zoom/fit/navigation bar for the Image Viewer and Fullscreen Slide Deck.
- [ ] **45. Dropdown Menus** — Unified popover menu list for Navbar `+ Add` actions, Media Playback Speed (`0.5x–2x`), and Mobile Docs TOC.
- [ ] **46. Media Keyboard Shortcuts Popover** — Compact `<kbd>` shortcut reference table anchored to video/audio player controls.
- [ ] **47. Lazy-Modal Loading Overlay** — Lightweight centered spinner scrim shown briefly while heavy modal/viewer chunks load.

### Group 8: Major In-Page Visual Containers (9)

- [ ] **48. Catalog Header & Department Course Grid** — Top catalog hero banner + sticky department rail + inline search & segmented status filter bar + department section headers with responsive 2-column grids of Course Cards (code pill, term, bookmark toggle, title, description, chapter/lesson counts, sectioned chapter progress bar).
- [ ] **49. Course Header & Progress Strip** — Course identity header (back link, code/term pills, title, description, responsive action group) paired with the Progress Strip (overall completion bar + segmented status filter tray).
- [ ] **50. Interactive SVG Course Tree Frame** — Dedicated pan/zoom/scroll-friendly framed canvas hosting the backbone SVG roadmap tree, zoom controls, legend/hint bar, and node interactions.
- [ ] **51. Checklist Spine Cards & Nested Lists** — Tier-coded Chapter cards containing collapsible nested Lesson lists and Supplement cards with inline status controls and material counts.
- [ ] **52. Course Metadata & Collapsible Editor Cards** — Structured editor cards for Course Metadata, Chapters (Amber accent), Lessons (Burnt Peach accent), and Supplements (Teal accent) with reorder controls and collapse toggles.
- [ ] **53. Materials List & Recommended Group Box** — Highlighted container grouping pinned/recommended materials above standard material rows inside study views and editors.
- [ ] **54. Prerequisites & Custom Fields Blocks** — Structured metadata blocks displaying selectable/status-aware prerequisite chips and key-value custom syllabus fields (text or external link).
- [ ] **55. Study Notes Card (View & Inline Edit)** — Personal Markdown + KaTeX study notes surface switching cleanly between rendered reading mode and focused inline edit mode with Save/Cancel controls.
- [ ] **56. Docs Content Sections, Schema Tables, Code Blocks & Themed Screenshots** — Documentation layout primitives for Quick Start and Data Formats pages, including auto-theme-aware screenshot frames.
