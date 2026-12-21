import { useCallback, useEffect, useRef, useState } from "react"
import { Direction } from "radix-ui"
import {
  Command as CommandIcon,
  Languages,
  Moon,
  Plus,
  Search,
  Sun,
} from "lucide-react"
import {
  TrillisLogoDarkTile,
  TrillisLogoLightTile,
} from "@/components/BrandMarks"
import {
  GlobalSearchDialog,
  type SearchSectionTarget,
} from "@/components/GlobalSearchDialog"
import { InfoPopover } from "@/components/InfoPopover"
import { TocRail, type TocItem } from "@/components/TocRail"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Section1Identity } from "@/sections/Section1Identity"
import { Section2TokensAndType } from "@/sections/Section2TokensAndType"
import { Section3Atoms } from "@/sections/Section3Atoms"
import { Section4And5Preview } from "@/sections/Section4And5Preview"
import type { SectionId } from "@/sections/SectionHeader"

const SECTION_IDS: SectionId[] = [
  "section-1",
  "section-2",
  "section-3",
  "section-4",
  "section-5",
]

export default function App() {
  const [dark, setDark] = useState<boolean>(() =>
    document.documentElement.classList.contains("dark")
  )
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr")
  const [activeSection, setActiveSection] = useState<SectionId>("section-1")
  const [searchOpen, setSearchOpen] = useState(false)

  const scrollLockUntilRef = useRef<number>(0)

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle("dark", dark)
    try {
      localStorage.setItem("trillis-kit-theme", dark ? "dark" : "light")
    } catch {
      // ignore storage errors in private contexts
    }
  }, [dark])

  useEffect(() => {
    const root = document.documentElement
    root.dir = dir
    root.lang = dir === "rtl" ? "ar" : "en"
  }, [dir])

  // Global Cmd/Ctrl + K shortcut for GlobalSearchDialog
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearchOpen((open) => !open)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Track active full <section id="section-*"> reliably across scroll positions
  useEffect(() => {
    const updateActiveSection = () => {
      if (Date.now() < scrollLockUntilRef.current) return
      const threshold = 140
      let current: SectionId = SECTION_IDS[0]
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= threshold) {
          current = id
        }
      }
      setActiveSection(current)
    }

    updateActiveSection()
    window.addEventListener("scroll", updateActiveSection, { passive: true })
    window.addEventListener("resize", updateActiveSection, { passive: true })
    return () => {
      window.removeEventListener("scroll", updateActiveSection)
      window.removeEventListener("resize", updateActiveSection)
    }
  }, [])

  const jumpToSection = useCallback((id: SectionId) => {
    setActiveSection(id)
    scrollLockUntilRef.current = Date.now() + 700
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }, [])

  const isAr = dir === "rtl"

  const tocItems: TocItem<SectionId>[] = isAr
    ? [
        { id: "section-1", label: "1. الهوية والبنية" },
        { id: "section-2", label: "2. الرموز والطباعة" },
        { id: "section-3", label: "3. العناصر الأولية" },
        { id: "section-4", label: "4. المكونات المركبة" },
        { id: "section-5", label: "5. النوافذ والأسطح" },
      ]
    : [
        { id: "section-1", label: "1. Architecture & Brand" },
        { id: "section-2", label: "2. Tokens & Type" },
        { id: "section-3", label: "3. Atomic Blocks" },
        { id: "section-4", label: "4. Composites" },
        { id: "section-5", label: "5. Overlays & Menus" },
      ]

  const searchSections: SearchSectionTarget<SectionId>[] = [
    {
      id: "section-1",
      label: isAr ? "1. الهوية والبنية الأساسية" : "1. Architecture & Brand Identity",
      keywords: "logo wordmark svg backbone cadence",
    },
    {
      id: "section-2",
      label: isAr ? "2. الرموز اللونية والطباعة" : "2. Tokens, Typography & Directionality",
      keywords: "palette colors fonts cascadia fredoka dm sans alan rubik rtl radii progress",
    },
    {
      id: "section-3",
      label: isAr ? "3. العناصر الأولية" : "3. Atomic Building Blocks",
      keywords: "buttons links breadcrumb forms select slider badges chips kbd calendar",
    },
    {
      id: "section-4",
      label: isAr ? "4. المكونات المركبة" : "4. Composite Controls & Filter Trays",
      keywords: "tabs filter tray vertical rail segmented",
    },
    {
      id: "section-5",
      label: isAr ? "5. النوافذ والقوائم" : "5. Surfaces, Overlays & Menus",
      keywords: "dialog alertdialog sheet dropdown collapsible",
    },
  ]

  return (
    <Direction.DirectionProvider dir={dir}>
      <div className="min-h-screen bg-background text-foreground">
        {/* Solid theme-adaptive sticky top bar on --card (no backdrop blur) */}
        <header className="sticky top-0 z-40 border-b border-border bg-card">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault()
                window.scrollTo({ top: 0, behavior: "smooth" })
              }}
              className="flex items-center gap-2.5 rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {dark ? (
                <TrillisLogoLightTile className="size-7 shrink-0" />
              ) : (
                <TrillisLogoDarkTile className="size-7 shrink-0" />
              )}
              <span className="font-display text-lg font-bold tracking-tight text-foreground">
                Trillis
              </span>
              <Badge variant="secondary" className="hidden font-mono sm:inline-flex" dir="ltr">
                UI Kit
              </Badge>
            </a>

            {/* Wired Global Command Palette search trigger */}
            <div className="hidden max-w-sm flex-1 items-center md:flex">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSearchOpen(true)}
                className="w-full justify-between text-muted-foreground"
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  <Search className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {isAr
                      ? "ابحث في الأقسام والمساقات..."
                      : "Search sections, courses, materials..."}
                  </span>
                </span>
                <Kbd dir="ltr">
                  <CommandIcon className="size-3" aria-hidden="true" />
                  <span>k</span>
                </Kbd>
              </Button>
            </div>

            {/* Theme + Direction toggles + CTA */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => setSearchOpen(true)}
                aria-label="Open global search"
                className="md:hidden"
              >
                <Search className="size-3.5" aria-hidden="true" />
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDir((d) => (d === "ltr" ? "rtl" : "ltr"))}
                aria-label="Toggle language direction"
              >
                <Languages className="size-3.5" aria-hidden="true" />
                <span dir="auto">{isAr ? "EN (LTR)" : "العربية (RTL)"}</span>
              </Button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => setDark((d) => !d)}
                    aria-label={dark ? "Switch to Light mode" : "Switch to Dark mode"}
                  >
                    {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{dark ? "Light mode" : "Dark mode"}</TooltipContent>
              </Tooltip>

              <Button size="sm" className="hidden sm:inline-flex">
                <Plus className="size-3.5" aria-hidden="true" />
                <span>{isAr ? "إنشاء مساق" : "Create Course"}</span>
              </Button>
            </div>
          </div>
        </header>

        <GlobalSearchDialog
          open={searchOpen}
          onOpenChange={setSearchOpen}
          isAr={isAr}
          dark={dark}
          sections={searchSections}
          onJumpToSection={jumpToSection}
          onToggleTheme={() => setDark((d) => !d)}
          onToggleDirection={() => setDir((d) => (d === "ltr" ? "rtl" : "ltr"))}
        />

        <div
          id="top"
          className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start lg:gap-8"
        >
          {/* Sticky Semantic <nav> Vertical TOC Rail */}
          <aside className="hidden lg:sticky lg:top-20 lg:block">
            <div className="space-y-3 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between px-1">
                <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  {isAr ? "قائمة التحقق" : "Checklist TOC"}
                </p>
                <InfoPopover label="About TOC">
                  <span dir="ltr" className="block">
                    Semantic <code>&lt;nav&gt;</code> + <code>&lt;a href=&quot;#...&quot;&gt;</code>{" "}
                    rail mirroring <strong>UI-Component-Checklist.md</strong>.
                  </span>
                </InfoPopover>
              </div>
              <TocRail
                ariaLabel={isAr ? "فهرس أقسام قائمة التحقق" : "Checklist table of contents"}
                items={tocItems}
                activeId={activeSection}
                onSelect={jumpToSection}
              />
            </div>
          </aside>

          <main className="min-w-0 space-y-12">
            {/* Hero Banner */}
            <section className="rounded-xl border border-border bg-[var(--hero)] p-6 sm:p-8">
              <div className="max-w-2xl space-y-2.5">
                <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  {isAr ? "مكتبة واجهة تريليس التفاعلية" : "Trillis Live UI Kit"}
                </h1>
                <p dir="auto" className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {isAr
                    ? "ترجمة بصرية مطابقة لقائمة التحقق UI-Component-Checklist.md — مبنية على مكونات shadcn/ui الأصلية مع امتدادات تريليس الدلالية للتحقق المباشر في الوضع الفاتح والداكن واتجاه RTL."
                    : "A 1:1 visual translation of UI-Component-Checklist.md — built on stock shadcn/ui (radix-nova) primitives plus Trillis semantic extensions for live Light, Dark, and Arabic/RTL verification."}
                </p>
              </div>
            </section>

            <Section1Identity isAr={isAr} />
            <Separator />
            <Section2TokensAndType isAr={isAr} />
            <Separator />
            <Section3Atoms isAr={isAr} />
            <Section4And5Preview isAr={isAr} dir={dir} />
          </main>
        </div>

        <footer className="mt-8 border-t border-border bg-card py-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:px-6">
            <span dir="ltr">
              Trillis Live UI Kit · 1:1 Visual Mirror of{" "}
              <code className="font-mono">UI-Component-Checklist.md</code>
            </span>
            <div className="flex items-center gap-4" dir="ltr">
              <a
                href="#section-1"
                onClick={(e) => {
                  e.preventDefault()
                  jumpToSection("section-1")
                }}
                className="trillis-link text-muted-foreground hover:text-foreground"
              >
                Quick Start
              </a>
              <a
                href="#section-2"
                onClick={(e) => {
                  e.preventDefault()
                  jumpToSection("section-2")
                }}
                className="trillis-link text-muted-foreground hover:text-foreground"
              >
                Data Formats
              </a>
              <span className="font-mono">docs/UI-UX rebuild/kit/</span>
            </div>
          </div>
        </footer>
      </div>
    </Direction.DirectionProvider>
  )
}
