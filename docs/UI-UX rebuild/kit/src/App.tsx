import { useCallback, useEffect, useRef, useState } from "react"
import { Direction } from "radix-ui"
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronDown,
  Command as CommandIcon,
  Download,
  ExternalLink,
  Languages,
  Library,
  Menu,
  Moon,
  Pause,
  Play,
  Plus,
  Search,
  Sun,
  Trash2,
  Volume2,
} from "lucide-react"
import {
  TrillisLogoDarkTile,
  TrillisLogoLightTile,
  TrillisWordmarkDark,
  TrillisWordmarkLight,
} from "@/components/BrandMarks"
import { InfoPopover } from "@/components/InfoPopover"
import {
  SlidingSegmentedTray,
  type SegmentedOption,
} from "@/components/SlidingSegmentedTray"
import {
  CORE_SHADCN_SWATCHES,
  FEEDBACK_TONES,
  RESOURCE_KINDS,
  STUDY_STATUS_TONES,
  TIER_TONES,
} from "@/data/tokens"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

type SectionId =
  | "identity"
  | "tokens"
  | "typography"
  | "atoms"
  | "composites"
  | "overlays"

type StatusFilter = "all" | "todo" | "learning" | "done" | "skipped"
type DeptFilter = "cs" | "math" | "phys" | "eng"

const SECTION_IDS: SectionId[] = [
  "identity",
  "tokens",
  "typography",
  "atoms",
  "composites",
  "overlays",
]

const RADIUS_SAMPLES = [
  {
    token: "rounded-sm",
    cssVar: "--radius-sm",
    usage: "Keycaps (<kbd>), small checkboxes, inline tags",
    className: "rounded-sm",
  },
  {
    token: "rounded-md",
    cssVar: "--radius-md",
    usage: "Sliding tray indicator, menu items, icon tiles",
    className: "rounded-md",
  },
  {
    token: "rounded-lg",
    cssVar: "--radius-lg",
    usage: "Buttons, Inputs, Selects, TabsList, Filter Trays",
    className: "rounded-lg",
  },
  {
    token: "rounded-xl",
    cssVar: "--radius-xl",
    usage: "Cards, Dialogs, CommandDialog, Collapsible shells",
    className: "rounded-xl",
  },
  {
    token: "rounded-4xl",
    cssVar: "--radius-4xl",
    usage: "Stock <Badge> pills (status, codes, dates, counts)",
    className: "rounded-4xl",
  },
] as const

const SPACING_SAMPLES = [
  {
    label: "Tray inset padding",
    classes: "p-[3px]",
    where: "TabsList & SlidingSegmentedTray outer wrapper",
    boxClass: "p-[3px]",
  },
  {
    label: "Compact control padding",
    classes: "px-2.5 py-1",
    where: "Small buttons, segmented options, resource badges",
    boxClass: "px-2.5 py-1",
  },
  {
    label: "Card & dialog padding",
    classes: "p-4 / p-6",
    where: "CardHeader, CardContent, DialogContent, SheetHeader",
    boxClass: "p-4",
  },
  {
    label: "Control group gap",
    classes: "gap-2 (8px)",
    where: "Button rows, badge rows, navbar action clusters",
    boxClass: "gap-2",
  },
  {
    label: "Section stack rhythm",
    classes: "space-y-6 / space-y-12",
    where: "Cards within sections (24px), major page sections (48px)",
    boxClass: "gap-6",
  },
] as const

function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  info,
}: {
  id: SectionId
  eyebrow: string
  title: string
  description: string
  info?: string
}) {
  return (
    <div id={id} data-section-id={id} className="scroll-mt-20 space-y-1.5">
      <p className="font-mono text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <div className="flex items-center gap-1.5">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {info && <InfoPopover label={`${title} details`}>{info}</InfoPopover>}
      </div>
      <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

export default function App() {
  const [dark, setDark] = useState<boolean>(() =>
    document.documentElement.classList.contains("dark")
  )
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr")
  const [activeSection, setActiveSection] = useState<SectionId>("identity")
  const [searchOpen, setSearchOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("learning")
  const [deptFilter, setDeptFilter] = useState<DeptFilter>("cs")
  const [sliderVal, setSliderVal] = useState<number[]>([62])
  const [volumeVal, setVolumeVal] = useState<number[]>([78])
  const [chapterOpen, setChapterOpen] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [checkedA, setCheckedA] = useState(true)
  const [checkedB, setCheckedB] = useState(false)
  const [tierChoice, setTierChoice] = useState("chapter")
  const [coursePlaying, setCoursePlaying] = useState(false)

  // Suppress IntersectionObserver updates briefly while smooth-scrolling to a clicked TOC target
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

  // Global Cmd/Ctrl + K shortcut for Search CommandDialog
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

  // Track visible section for sticky TOC rail
  useEffect(() => {
    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el)
    )
    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < scrollLockUntilRef.current) return
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          )
        if (visible.length > 0) {
          const id = visible[0].target.id as SectionId
          if (SECTION_IDS.includes(id)) {
            setActiveSection(id)
          }
        }
      },
      {
        rootMargin: "-80px 0px -65% 0px",
        threshold: 0,
      }
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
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

  const tocOptions: SegmentedOption<SectionId>[] = isAr
    ? [
        { value: "identity", label: "1. الهوية والشعار" },
        { value: "tokens", label: "2. الألوان والرموز" },
        { value: "typography", label: "3. الخطوط والهندسة" },
        { value: "atoms", label: "4. العناصر الأولية" },
        { value: "composites", label: "5. المكونات المركبة" },
        { value: "overlays", label: "6. النوافذ والقوائم" },
      ]
    : [
        { value: "identity", label: "1. Identity & Brand" },
        { value: "tokens", label: "2. Tokens & Palette" },
        { value: "typography", label: "3. Type, RTL & Scale" },
        { value: "atoms", label: "4. Atomic Blocks" },
        { value: "composites", label: "5. Composites" },
        { value: "overlays", label: "6. Overlays & Menus" },
      ]

  const statusOptions: SegmentedOption<StatusFilter>[] = isAr
    ? [
        { value: "all", label: "الكل", count: 24 },
        { value: "todo", label: "قيد الانتظار", count: 8 },
        { value: "learning", label: "قيد الدراسة", count: 4 },
        { value: "done", label: "مكتمل", count: 10 },
        { value: "skipped", label: "متجاوز", count: 2 },
      ]
    : [
        { value: "all", label: "All", count: 24 },
        { value: "todo", label: "Todo", count: 8 },
        { value: "learning", label: "Learning", count: 4 },
        { value: "done", label: "Done", count: 10 },
        { value: "skipped", label: "Skipped", count: 2 },
      ]

  const deptOptions: SegmentedOption<DeptFilter>[] = isAr
    ? [
        { value: "cs", label: "علوم الحاسوب", count: 6 },
        { value: "math", label: "الرياضيات", count: 4 },
        { value: "phys", label: "الفيزياء", count: 3 },
        { value: "eng", label: "الهندسة", count: 2 },
      ]
    : [
        { value: "cs", label: "Computer Science", count: 6 },
        { value: "math", label: "Mathematics", count: 4 },
        { value: "phys", label: "Physics", count: 3 },
        { value: "eng", label: "Engineering", count: 2 },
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
              <Badge variant="secondary" className="hidden font-mono sm:inline-flex">
                UI Kit
              </Badge>
            </a>

            {/* Wired Command Palette search trigger */}
            <div className="hidden max-w-xs flex-1 items-center md:flex">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSearchOpen(true)}
                className="w-full justify-between text-muted-foreground"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="size-3.5" aria-hidden="true" />
                  <span>{isAr ? "ابحث في المكونات..." : "Search kit sections..."}</span>
                </span>
                <kbd
                  dir="ltr"
                  className="inline-flex items-center gap-0.5 rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-[12px] leading-none font-medium text-foreground"
                >
                  <CommandIcon className="size-3" aria-hidden="true" />
                  <span>k</span>
                </kbd>
              </Button>
            </div>

            {/* Theme + Direction toggles + CTA */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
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
                <span>{isAr ? "EN (LTR)" : "العربية (RTL)"}</span>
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
                <TooltipContent>
                  {dark ? "Light mode" : "Dark mode"}
                </TooltipContent>
              </Tooltip>

              <Button size="sm" className="hidden sm:inline-flex">
                <Plus className="size-3.5" aria-hidden="true" />
                <span>{isAr ? "إنشاء مساق" : "Create Course"}</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Wired CommandDialog for quick jump & theme/direction toggles */}
        <CommandDialog
          open={searchOpen}
          onOpenChange={setSearchOpen}
          title={isAr ? "البحث السريع في المكتبة" : "Search UI Kit"}
          description="Jump to any checklist section or toggle theme and direction."
        >
          <Command>
            <CommandInput
              placeholder={
                isAr
                  ? "اكتب اسم القسم أو العنصر..."
                  : "Jump to section, token, or component..."
              }
            />
            <CommandList>
              <CommandEmpty>
                {isAr ? "لا توجد نتائج مطابقة." : "No matching sections found."}
              </CommandEmpty>
              <CommandGroup heading={isAr ? "أقسام قائمة التحقق" : "Checklist Sections"}>
                {tocOptions.map((item) => (
                  <CommandItem
                    key={item.value}
                    value={`${item.value} ${item.label}`}
                    onSelect={() => {
                      setSearchOpen(false)
                      jumpToSection(item.value)
                    }}
                  >
                    <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                    <span>{item.label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading={isAr ? "إجراءات سريعة" : "Quick Actions"}>
                <CommandItem
                  value="toggle theme light dark"
                  onSelect={() => {
                    setDark((d) => !d)
                    setSearchOpen(false)
                  }}
                >
                  {dark ? (
                    <Sun className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Moon className="size-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {dark
                      ? isAr
                        ? "التبديل إلى الوضع الفاتح"
                        : "Switch to Light Mode"
                      : isAr
                        ? "التبديل إلى الوضع الداكن"
                        : "Switch to Dark Mode"}
                  </span>
                </CommandItem>
                <CommandItem
                  value="toggle language arabic english rtl ltr"
                  onSelect={() => {
                    setDir((d) => (d === "ltr" ? "rtl" : "ltr"))
                    setSearchOpen(false)
                  }}
                >
                  <Languages className="size-3.5" aria-hidden="true" />
                  <span>
                    {isAr
                      ? "التبديل إلى الإنجليزية (LTR)"
                      : "Switch to Arabic (RTL)"}
                  </span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </CommandDialog>

        <div
          id="top"
          className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:grid lg:grid-cols-[224px_minmax(0,1fr)] lg:items-start lg:gap-8"
        >
          {/* Sticky Vertical TOC powered by our SlidingSegmentedTray */}
          <aside
            aria-label={isAr ? "فهرس الأقسام" : "Table of contents"}
            className="hidden lg:sticky lg:top-20 lg:block"
          >
            <div className="space-y-3 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center justify-between px-1">
                <p className="font-mono text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  {isAr ? "قائمة التحقق" : "Checklist TOC"}
                </p>
                <InfoPopover label="About TOC">
                  Mirrors UI-Component-Checklist.md section-for-section using our custom RTL-safe sliding vertical rail.
                </InfoPopover>
              </div>
              <SlidingSegmentedTray
                ariaLabel={isAr ? "التنقل بين أقسام المكتبة" : "Kit section navigation"}
                orientation="vertical"
                options={tocOptions}
                value={activeSection}
                onValueChange={jumpToSection}
              />
            </div>
          </aside>

          <main className="min-w-0 space-y-12">
            {/* Clean Hero Banner (no eyebrow pills) */}
            <section className="rounded-xl border border-border bg-[var(--hero)] p-6 sm:p-8">
              <div className="max-w-2xl space-y-2.5">
                <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  {isAr
                    ? "مكتبة واجهة تريليس التفاعلية"
                    : "Trillis Live UI Kit"}
                </h1>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {isAr
                    ? "مرآة بصرية مباشرة لقائمة التحقق UI-Component-Checklist.md — مبنية على مكونات shadcn/ui الأصلية مع امتدادات تريليس الدلالية للتحقق الفوري في الوضع الفاتح والداكن واتجاه RTL."
                    : "A live visual mirror of UI-Component-Checklist.md—built on stock shadcn/ui primitives plus Trillis semantic extensions for Light, Dark, and Arabic/RTL verification."}
                </p>
              </div>
            </section>

            {/* 1. Identity & Brand Lockups */}
            <section className="space-y-5">
              <SectionHeading
                id="identity"
                eyebrow="Section 1 / Identity & Brand"
                title={isAr ? "شعارات وهوية تريليس" : "Brand Lockups"}
                description={
                  isAr
                    ? "الأصول الأربعة المعتمدة المطابقة للتباين. يستخدم شريط التنقل أيقونة الشعار مع نص Fredoka، ويُحفظ الشعار النصي للبانر الرئيسي."
                    : "Canonical surface-matched tile logo and wordmark SVGs. The navbar uses Logo Tile + Fredoka title; full wordmarks are reserved for hero and brand displays."
                }
                info="Always pair Dark-Tile Logo + Dark Wordmark on Light surfaces, and White-Tile Logo + Light Wordmark on Dark surfaces."
              />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#dadae3] bg-[#fbfbfd] p-6 text-[#18171f]">
                  <div className="flex flex-wrap items-center gap-4">
                    <TrillisLogoDarkTile className="size-14" />
                    <TrillisWordmarkDark className="h-11 w-auto" />
                  </div>
                  <div className="flex items-center justify-between border-t border-[#dadae3] pt-3 text-xs text-[#615d70]">
                    <span className="font-semibold">For Light Surfaces</span>
                    <span className="font-mono" dir="ltr">
                      #fbfbfd · dark assets
                    </span>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#3a3748] bg-[#1b1b26] p-6 text-[#f5f3fa]">
                  <div className="flex flex-wrap items-center gap-4">
                    <TrillisLogoLightTile className="size-14" />
                    <TrillisWordmarkLight className="h-11 w-auto" />
                  </div>
                  <div className="flex items-center justify-between border-t border-[#3a3748] pt-3 text-xs text-[#bdb8ca]">
                    <span className="font-semibold">For Dark Surfaces</span>
                    <span className="font-mono" dir="ltr">
                      #1b1b26 · light assets
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <Separator />

            {/* 2. Tokens & Palette (Light & Dark side-by-side against real backgrounds) */}
            <section className="space-y-6">
              <SectionHeading
                id="tokens"
                eyebrow="Section 2 / Token Contract"
                title={isAr ? "الألوان والرموز الدلالية" : "Tokens & Palette"}
                description={
                  isAr
                    ? "مقارنة مباشرة بين رموز الوضع الفاتح على خلفية فاتحة ورموز الوضع الداكن على خلفية داكنة، متبوعة بالامتدادات الدلالية التفاعلية."
                    : "Side-by-side Light tokens on real Light canvas (#eeedf3) and Dark tokens on real Dark canvas (#11111a), followed by live Trillis semantic extensions."
                }
                info="The Light & Dark token boards below are pinned to their native backgrounds so contrast is always accurate regardless of the page theme toggle."
              />

              {/* Side-by-side Light vs Dark core token boards */}
              <div className="grid gap-4 xl:grid-cols-2">
                {/* Forced Light Surface Board */}
                <div className="space-y-3 rounded-xl border border-[#dadae3] bg-[#eeedf3] p-4 text-[#18171f]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-semibold">
                      Light Palette (<code className="font-mono text-xs">:root</code>)
                    </span>
                    <span className="font-mono text-xs text-[#615d70]" dir="ltr">
                      canvas #eeedf3
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {CORE_SHADCN_SWATCHES.map((swatch) => (
                      <div
                        key={`light-${swatch.name}`}
                        className="overflow-hidden rounded-lg border border-[#dadae3] bg-[#fbfbfd]"
                      >
                        <div
                          className="flex h-11 items-end justify-between border-b border-[#dadae3] px-2 py-1.5"
                          style={{
                            backgroundColor: swatch.lightHex,
                            color: swatch.lightFg,
                          }}
                        >
                          {swatch.lightFg && (
                            <span className="font-mono text-xs font-semibold">Aa</span>
                          )}
                        </div>
                        <div className="space-y-0.5 p-2">
                          <p className="truncate font-mono text-xs font-semibold text-[#18171f]" dir="ltr">
                            {swatch.name}
                          </p>
                          <p className="font-mono text-xs text-[#615d70]" dir="ltr">
                            {swatch.lightHex}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Forced Dark Surface Board */}
                <div className="space-y-3 rounded-xl border border-[#3a3748] bg-[#11111a] p-4 text-[#f5f3fa]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-semibold">
                      Dark Palette (<code className="font-mono text-xs">.dark</code>)
                    </span>
                    <span className="font-mono text-xs text-[#bdb8ca]" dir="ltr">
                      canvas #11111a
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {CORE_SHADCN_SWATCHES.map((swatch) => (
                      <div
                        key={`dark-${swatch.name}`}
                        className="overflow-hidden rounded-lg border border-[#3a3748] bg-[#1b1b26]"
                      >
                        <div
                          className="flex h-11 items-end justify-between border-b border-[#3a3748] px-2 py-1.5"
                          style={{
                            backgroundColor: swatch.darkHex,
                            color: swatch.darkFg,
                          }}
                        >
                          {swatch.darkFg && (
                            <span className="font-mono text-xs font-semibold">Aa</span>
                          )}
                        </div>
                        <div className="space-y-0.5 p-2">
                          <p className="truncate font-mono text-xs font-semibold text-[#f5f3fa]" dir="ltr">
                            {swatch.name}
                          </p>
                          <p className="font-mono text-xs text-[#bdb8ca]" dir="ltr">
                            {swatch.darkHex}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3-tier syllabus accents */}
              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-foreground">
                  {isAr
                    ? "مستويات المنهج الثلاثة (الفصل / الدرس / الملحق)"
                    : "3-Tier Syllabus Accents & Focus Rings"}
                </h3>
                <div className="grid gap-3 md:grid-cols-3">
                  {TIER_TONES.map((tier) => {
                    const Icon = tier.icon
                    return (
                      <div
                        key={tier.id}
                        className="flex items-center justify-between rounded-lg border p-4"
                        style={{
                          backgroundColor: `var(${tier.bgVar})`,
                          color: `var(${tier.fgVar})`,
                          borderColor: `var(${tier.bdVar})`,
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="size-4 shrink-0" aria-hidden="true" />
                          <div>
                            <p className="font-display text-base font-semibold">
                              {isAr ? tier.labelAr : tier.label}
                            </p>
                            <p className="font-mono text-xs opacity-80" dir="ltr">
                              {tier.tokenPrefix}
                            </p>
                          </div>
                        </div>
                        {tier.focusVar && (
                          <span
                            title={`Focus ring ${tier.focusVar}`}
                            className="size-5 shrink-0 rounded-full border-2 border-white/60"
                            style={{ backgroundColor: `var(${tier.focusVar})` }}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* 4 Study Statuses & Feedback */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-3">
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {isAr ? "حالات الدراسة الأربع" : "4 Study Statuses"}
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {STUDY_STATUS_TONES.map((st) => {
                      const Icon = st.icon
                      return (
                        <div
                          key={st.id}
                          className="flex items-center gap-2.5 rounded-lg border p-3"
                          style={{
                            backgroundColor: `var(${st.bgVar})`,
                            color: `var(${st.fgVar})`,
                            borderColor: `var(${st.bdVar})`,
                          }}
                        >
                          <Icon className="size-4 shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold">
                              {isAr ? st.labelAr : st.label}
                            </p>
                            <p className="truncate font-mono text-xs" dir="ltr">
                              {st.tokenPrefix}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {isAr ? "رسائل النظام والتنبيهات" : "Feedback Tokens & Alerts"}
                  </h3>
                  <div className="space-y-2.5">
                    {FEEDBACK_TONES.map((fb) => {
                      const Icon = fb.icon
                      return (
                        <Alert
                          key={fb.id}
                          className="py-2.5"
                          style={{
                            backgroundColor: `var(${fb.bgVar})`,
                            color: `var(${fb.fgVar})`,
                            borderColor: `var(${fb.bdVar})`,
                          }}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                          <AlertTitle className="text-sm font-semibold">
                            {isAr ? fb.labelAr : fb.label}
                          </AlertTitle>
                          <AlertDescription
                            className="font-mono text-xs opacity-85"
                            dir="ltr"
                            style={{ color: `var(${fb.fgVar})` }}
                          >
                            {fb.tokenPrefix}
                          </AlertDescription>
                        </Alert>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* 12-kind Resource Taxonomy */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {isAr ? "تصنيف المصادر الـ 12" : "12-Kind Resource Badges"}
                  </h3>
                  <InfoPopover label="Resource badge contrast">
                    Light tints are calibrated for #eeedf3 canvas contrast; Dark washes are opaque harmonized tones calibrated for #11111a.
                  </InfoPopover>
                </div>
                <div className="flex flex-wrap gap-2">
                  {RESOURCE_KINDS.map((res) => {
                    const Icon = res.icon
                    return (
                      <Badge
                        key={res.kind}
                        className="gap-1.5 px-2.5 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: `var(${res.bgVar})`,
                          color: `var(${res.fgVar})`,
                        }}
                      >
                        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>{isAr ? res.labelAr : res.label}</span>
                      </Badge>
                    )
                  })}
                </div>
              </div>
            </section>

            <Separator />

            {/* 3. Typography, Directionality & Visual Scale (Radii / Paddings / Margins) */}
            <section className="space-y-6">
              <SectionHeading
                id="typography"
                eyebrow="Section 3 / Type, RTL & Live Scale"
                title={
                  isAr
                    ? "الخطوط، الاتجاه، ومقياس الزوايا والمسافات"
                    : "Typography, RTL & Live Radii / Spacing"
                }
                description={
                  isAr
                    ? "DM Sans + Alan Sans للنصوص، Fredoka + Rubik للعناوين، IBM Plex Mono للأرقام والشيفرة، مع عرض مباشر لقيم الزوايا والحواف الافتراضية من shadcn/ui."
                    : "DM Sans + Alan Sans (body), Fredoka + Rubik (display), IBM Plex Mono (tabular/code), plus a live visual readout of stock radix-nova radii, paddings, and gaps."
                }
              />

              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">Font Pairings</CardTitle>
                    <CardDescription>
                      Minimum legibility floor: <span className="font-mono">12px</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div>
                      <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                        --font-display · Fredoka + Rubik
                      </p>
                      <p className="font-display text-2xl font-bold text-foreground">
                        Data Structures &amp; Algorithms
                      </p>
                      <p
                        dir="rtl"
                        lang="ar"
                        className="font-display text-xl font-bold text-foreground"
                      >
                        هياكل البيانات والخوارزميات
                      </p>
                    </div>

                    <Separator />

                    <div>
                      <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                        --font-sans · DM Sans + Alan Sans
                      </p>
                      <p className="text-sm leading-relaxed text-foreground">
                        Balanced binary search trees maintain logarithmic height across insertions and deletions, keeping lookups predictable as the syllabus grows.
                      </p>
                      <p
                        dir="rtl"
                        lang="ar"
                        className="mt-2 text-sm text-foreground"
                      >
                        تحافظ أشجار البحث الثنائية المتوازنة على ارتفاع لوغاريتمي عند الإدراج والحذف، مما يجعل زمن الاستعلام ثابتًا وقابلًا للتنبؤ.
                      </p>
                    </div>

                    <Separator />

                    <div>
                      <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                        --font-mono · IBM Plex Mono (tabular-nums)
                      </p>
                      <p className="font-mono text-sm font-medium text-foreground tabular-nums" dir="ltr">
                        CS 204 · Year 2 · Term 1 · 14/24 (58%) · O(n log n)
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">
                      {isAr ? "عزل الاتجاه المختلط" : "Bidi & LTR Isolation"}
                    </CardTitle>
                    <CardDescription>
                      <code className="font-mono text-xs">dir="auto"</code> user prose ·{" "}
                      <code className="font-mono text-xs">dir="ltr"</code> dates, keycaps, sliders &amp; codes
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        User-authored note (<code className="font-mono">dir="auto"</code>)
                      </Label>
                      <div
                        dir="auto"
                        className="rounded-lg border border-border bg-muted/50 p-3 text-sm leading-relaxed"
                      >
                        مراجعة درس <strong>Binary Heaps</strong> قبل اختبار الأسبوع السادس، والتركيز على تعقيد البناء الخطي O(n).
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        Consistent <code className="font-mono">&lt;Badge&gt;</code> metadata pills &amp; <code className="font-mono">&lt;kbd&gt;</code>
                      </Label>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          className="bg-[var(--solid-bg)] font-mono text-[var(--on-ink)] hover:bg-[var(--solid-bg)]"
                          dir="ltr"
                        >
                          CS 204
                        </Badge>
                        <Badge variant="outline" className="font-mono tabular-nums" dir="ltr">
                          14 / 05 / 2026
                        </Badge>
                        <Badge variant="outline" className="gap-1">
                          <span>{isAr ? "الأسبوع 1" : "Week 1"}</span>
                          <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
                          <span>{isAr ? "الأسبوع 12" : "Week 12"}</span>
                        </Badge>
                        <Badge variant="secondary" className="font-mono">
                          {isAr ? "السنة 2 · الفصل 1" : "Year 2 · Term 1"}
                        </Badge>
                        <kbd
                          dir="ltr"
                          className="inline-flex items-center gap-0.5 rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground"
                        >
                          <CommandIcon className="size-3" aria-hidden="true" />
                          <span>k</span>
                        </kbd>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Media Seek Slider (<code className="font-mono">dir="ltr"</code>)</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          {sliderVal[0]}%
                        </span>
                      </div>
                      <div dir="ltr" className="rounded-lg border border-border bg-muted/50 px-3 py-3">
                        <Slider
                          value={sliderVal}
                          onValueChange={setSliderVal}
                          max={100}
                          step={1}
                          aria-label="Playback position"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Live Visual Radii, Paddings & Margins Reference (driven by shadcn/ui defaults) */}
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">
                      {isAr ? "مقياس الزوايا المستخدم (shadcn/ui)" : "Used Border Radii (Live shadcn/ui)"}
                    </CardTitle>
                    <CardDescription>
                      Derived directly from stock <code className="font-mono">--radius</code>—visual reference only, never hardcoded.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {RADIUS_SAMPLES.map((item) => (
                      <div
                        key={item.token}
                        className="flex items-center gap-3 rounded-lg border border-border bg-muted/35 p-2.5"
                      >
                        <div
                          className={`flex size-10 shrink-0 items-center justify-center border-2 border-[var(--brand)] bg-card font-mono text-xs font-semibold text-foreground ${item.className}`}
                        >
                          Aa
                        </div>
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-semibold text-foreground" dir="ltr">
                            {item.token}{" "}
                            <span className="font-normal text-muted-foreground">
                              ({item.cssVar})
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground">{item.usage}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">
                      {isAr ? "الهوامش والحشوات المستخدمة" : "Used Paddings & Spacing Rhythm"}
                    </CardTitle>
                    <CardDescription>
                      Where Tailwind &amp; <code className="font-mono">radix-nova</code> spacing utilities appear across the kit.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {SPACING_SAMPLES.map((sample) => (
                      <div
                        key={sample.label}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/35 p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground">
                            {sample.label}{" "}
                            <code className="font-mono font-normal text-[var(--brand)]" dir="ltr">
                              {sample.classes}
                            </code>
                          </p>
                          <p className="text-xs text-muted-foreground">{sample.where}</p>
                        </div>
                        <div className="shrink-0 rounded-md border border-dashed border-[var(--brand)] bg-[var(--accent)]">
                          <div className={`${sample.boxClass} flex items-center`}>
                            <span className="block h-4 w-7 rounded-sm bg-[var(--brand)]/80" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </section>

            <Separator />

            {/* 4. Atomic Building Blocks */}
            <section className="space-y-6">
              <SectionHeading
                id="atoms"
                eyebrow="Section 4 / Atomic Building Blocks"
                title={
                  isAr
                    ? "العناصر الأولية وامتدادات تريليس"
                    : "Atomic Building Blocks"
                }
                description={
                  isAr
                    ? "أزرار، حقول إدخال، شريط تقدم الفصول المقسّم، وأدوات تراكب الوسائط."
                    : "Stock radix-nova buttons & form controls paired with Trillis solid-ink actions, dashed creation triggers, slimmer segmented chapter progress, and dark-stage overlay HUD."
                }
              />

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Buttons & InfoPopover */}
                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">Buttons &amp; Triggers</CardTitle>
                    <CardDescription>
                      Stock variants + Trillis <code className="font-mono">solid</code>,{" "}
                      <code className="font-mono">danger-outline</code>, and dashed triggers
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button>
                        <Plus className="size-3.5" aria-hidden="true" />
                        Primary CTA
                      </Button>
                      <Button className="bg-[var(--solid-bg)] text-[var(--on-ink)] hover:bg-[var(--solid-bg)]/90">
                        <Download className="size-3.5" aria-hidden="true" />
                        Solid Ink
                      </Button>
                      <Button variant="secondary">Secondary</Button>
                      <Button variant="outline">Outline</Button>
                      <Button variant="destructive">Delete</Button>
                      <Button
                        variant="outline"
                        className="border-[var(--feedback-danger-bd)] bg-[var(--feedback-danger-bg)] text-[var(--feedback-danger-fg)] hover:bg-[var(--feedback-danger-bg)]/80 hover:text-[var(--feedback-danger-fg)] dark:border-[var(--feedback-danger-bd)] dark:bg-[var(--feedback-danger-bg)] dark:hover:bg-[var(--feedback-danger-bg)]/80"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Danger Outline
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Bookmark course">
                        <Bookmark aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Go back">
                        <ArrowLeft className="rtl:rotate-180" aria-hidden="true" />
                      </Button>
                    </div>

                    {/* Dashed creation triggers */}
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">
                        Dashed inline creation triggers
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-[1.5px] border-dashed border-[var(--line-strong)] bg-transparent"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          Add Item
                        </Button>
                        {TIER_TONES.map((tier) => (
                          <Button
                            key={tier.id}
                            variant="outline"
                            size="sm"
                            className="border-[1.5px] border-dashed bg-transparent"
                            style={{
                              borderColor: `var(${tier.bdVar})`,
                              color: `var(${tier.fgVar})`,
                              backgroundColor: `color-mix(in srgb, var(${tier.bgVar}) 35%, transparent)`,
                            }}
                          >
                            <Plus className="size-3.5" aria-hidden="true" />
                            {isAr ? `إضافة ${tier.labelAr}` : `Add ${tier.label}`}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Stock InfoPopover */}
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-3">
                      <span className="text-sm font-medium">
                        {isAr ? "تثبيت المساق كمقترح" : "Pin as Recommended"}
                      </span>
                      <InfoPopover label="About pinning courses">
                        Composed from stock shadcn/ui <strong>Popover</strong> +{" "}
                        <strong>Button variant="ghost" size="icon-xs"</strong> + Lucide{" "}
                        <strong>Info</strong>.
                      </InfoPopover>
                      <span className="ms-auto text-xs text-muted-foreground">
                        Click icon to test
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Form Controls */}
                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">Form Controls</CardTitle>
                    <CardDescription>
                      Stock <code className="font-mono">Input</code>,{" "}
                      <code className="font-mono">Textarea</code>,{" "}
                      <code className="font-mono">Select</code> (Year / Term),{" "}
                      <code className="font-mono">Checkbox</code>,{" "}
                      <code className="font-mono">RadioGroup</code>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="course-title">Course title</Label>
                        <Input
                          id="course-title"
                          dir="auto"
                          placeholder={isAr ? "تحليل الخوارزميات" : "Algorithms & Complexity"}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="term-select">
                          {isAr ? "الفصل الدراسي" : "Academic Term"}
                        </Label>
                        <Select defaultValue="term-1">
                          <SelectTrigger id="term-select" className="w-full">
                            <SelectValue placeholder="Choose term" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="term-1">
                              {isAr ? "السنة 1 · الفصل 1" : "Year 1 · Term 1"}
                            </SelectItem>
                            <SelectItem value="term-2">
                              {isAr ? "السنة 1 · الفصل 2" : "Year 1 · Term 2"}
                            </SelectItem>
                            <SelectItem value="term-3">
                              {isAr ? "السنة 2 · الفصل 1" : "Year 2 · Term 1"}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="study-note">Study note</Label>
                      <Textarea
                        id="study-note"
                        dir="auto"
                        rows={2}
                        placeholder={
                          isAr
                            ? "اكتب ملاحظاتك هنا بالعربية أو الإنجليزية..."
                            : "Write syllabus notes here in English or Arabic..."
                        }
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <div className="flex flex-col gap-2">
                        <label className="flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={checkedA}
                            onCheckedChange={(v) => setCheckedA(Boolean(v))}
                          />
                          <span>Include supplements</span>
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={checkedB}
                            onCheckedChange={(v) => setCheckedB(Boolean(v))}
                          />
                          <span>Lock prerequisites</span>
                        </label>
                      </div>

                      <RadioGroup
                        value={tierChoice}
                        onValueChange={setTierChoice}
                        className="flex flex-wrap gap-3"
                      >
                        {["chapter", "lesson", "supplement"].map((item) => (
                          <label
                            key={item}
                            className="flex items-center gap-1.5 text-sm capitalize"
                          >
                            <RadioGroupItem value={item} />
                            <span>{item}</span>
                          </label>
                        ))}
                      </RadioGroup>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Slimmer Segmented Chapter Progress Bar & Dark-Stage Media Overlay */}
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">
                      {isAr ? "شريط تقدم الفصول المقسّم" : "Segmented Chapter Progress Bar"}
                    </CardTitle>
                    <CardDescription>
                      Slimmer <code className="font-mono">h-1.5</code> segments: <code className="font-mono">--brand</code> (done),{" "}
                      <code className="font-mono">--progress-learning</code> (active),{" "}
                      <code className="font-mono">--muted</code> (untouched), and{" "}
                      <code className="font-mono">--progress-done</code> (100%)
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span>In Progress Course</span>
                        <span className="font-mono tabular-nums">5 / 8 chapters</span>
                      </div>
                      <div className="flex h-1.5 gap-1">
                        {[
                          "var(--brand)",
                          "var(--brand)",
                          "var(--brand)",
                          "var(--brand)",
                          "var(--brand)",
                          "var(--progress-learning)",
                          "var(--muted)",
                          "var(--muted)",
                        ].map((bg, idx) => (
                          <span
                            key={idx}
                            className="h-full flex-1 rounded-full"
                            style={{ backgroundColor: bg }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span>100% Complete</span>
                        <span className="font-mono tabular-nums">8 / 8 chapters</span>
                      </div>
                      <div className="flex h-1.5 gap-1">
                        {Array.from({ length: 8 }).map((_, idx) => (
                          <span
                            key={idx}
                            className="h-full flex-1 rounded-full bg-[var(--progress-done)]"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Stock shadcn Progress (ZIP / backup)</span>
                        <span className="font-mono tabular-nums">62%</span>
                      </div>
                      <Progress value={62} aria-label="Backup progress" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">
                      Dark-Stage <code className="font-mono text-base">--overlay-*</code> HUD
                    </CardTitle>
                    <CardDescription>
                      Elevated HUD over <code className="font-mono">--stage</code> with crisp border, shadow lift, and legible tonal hover in Dark mode
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex h-32 flex-col items-center justify-end rounded-lg border border-border bg-[var(--stage)] p-3">
                      <div
                        className="flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-1.5 backdrop-blur-md"
                        style={{
                          backgroundColor: "var(--overlay-bg)",
                          borderColor: "var(--overlay-bd)",
                          color: "var(--overlay-fg)",
                          boxShadow: "var(--overlay-shadow)",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setCoursePlaying((p) => !p)}
                          aria-label={coursePlaying ? "Pause" : "Play"}
                          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-[var(--overlay-bd)] bg-transparent text-[var(--overlay-fg)] transition-colors hover:border-[var(--overlay-bd-hover)] hover:bg-[var(--overlay-bg-hover)] focus-visible:ring-2 focus-visible:ring-[var(--overlay-ring)] focus-visible:outline-none"
                        >
                          {coursePlaying ? (
                            <Pause className="size-3.5" aria-hidden="true" />
                          ) : (
                            <Play className="size-3.5" aria-hidden="true" />
                          )}
                        </button>
                        <span className="font-mono text-xs tabular-nums" dir="ltr">
                          04:12
                        </span>
                        <div dir="ltr" className="flex-1 px-1">
                          <Slider
                            value={volumeVal}
                            onValueChange={setVolumeVal}
                            max={100}
                            step={1}
                            aria-label="Volume"
                          />
                        </div>
                        <Volume2 className="size-4 shrink-0 opacity-85" aria-hidden="true" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </section>

            <Separator />

            {/* 5. Composite Controls */}
            <section className="space-y-6">
              <SectionHeading
                id="composites"
                eyebrow="Section 5 / Composite Controls"
                title={isAr ? "المكونات المركبة وأشرطة التصفية" : "Composite Controls & Filter Trays"}
                description={
                  isAr
                    ? "شريط التصفية المنزلق بارتفاع مدمج، وتبويبات shadcn/ui الأصلية بعد تفعيل shadcn/tailwind.css، والعمود الجانبي المنزلق."
                    : "Compact RTL-safe sliding segmented filter tray, stock radix-nova Tabs (crisp h-8), and vertical rail."
                }
                info="Toggle EN (LTR) / العربية (RTL) in the header and click between items to verify the sliding indicator tracks physical viewport bounds accurately."
              />

              <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">Horizontal Filter Tray &amp; Tabs</CardTitle>
                    <CardDescription>
                      Active filter:{" "}
                      <Badge variant="secondary" className="font-mono">
                        {statusFilter}
                      </Badge>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="overflow-x-auto pb-1">
                      <SlidingSegmentedTray
                        ariaLabel="Study status filter"
                        options={statusOptions}
                        value={statusFilter}
                        onValueChange={setStatusFilter}
                      />
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">
                        Stock shadcn/ui <code className="font-mono">Tabs</code>
                      </p>
                      <Tabs defaultValue="overview" className="w-full">
                        <TabsList>
                          <TabsTrigger value="overview">
                            {isAr ? "نظرة عامة" : "Overview"}
                          </TabsTrigger>
                          <TabsTrigger value="resources">
                            {isAr ? "المصادر" : "Resources"}
                          </TabsTrigger>
                          <TabsTrigger value="notes">
                            {isAr ? "الملاحظات" : "Notes"}
                          </TabsTrigger>
                        </TabsList>
                        <TabsContent
                          value="overview"
                          className="mt-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground"
                        >
                          {isAr
                            ? "نظرة عامة على أهداف الفصل ومتطلباته المسبقة."
                            : "Chapter overview, prerequisites, and completion criteria."}
                        </TabsContent>
                        <TabsContent
                          value="resources"
                          className="mt-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground"
                        >
                          {isAr
                            ? "12 نوعًا من المصادر التعليمية المحلية والروابط الخارجية."
                            : "12-kind resource taxonomy covering slides, labs, textbooks, and exams."}
                        </TabsContent>
                        <TabsContent
                          value="notes"
                          className="mt-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground"
                        >
                          {isAr
                            ? "ملاحظات الطالب مع دعم Markdown و KaTeX وعزل dir=\"auto\"."
                            : "Student notes with Markdown, KaTeX math, and dir=\"auto\" support."}
                        </TabsContent>
                      </Tabs>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-display">Vertical Rail</CardTitle>
                    <CardDescription>
                      Active: <span className="font-mono">{deptFilter}</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <SlidingSegmentedTray
                      ariaLabel="Department rail"
                      orientation="vertical"
                      options={deptOptions}
                      value={deptFilter}
                      onValueChange={setDeptFilter}
                    />
                  </CardContent>
                </Card>
              </div>
            </section>

            <Separator />

            {/* 6. Real Overlays, Menus & Disclosure */}
            <section className="space-y-6">
              <SectionHeading
                id="overlays"
                eyebrow="Section 6 / Overlays, Menus & Disclosure"
                title={isAr ? "النوافذ المنبثقة والقوائم" : "Real Overlays & Menus"}
                description={
                  isAr
                    ? "مكونات Dialog و AlertDialog و Sheet (تنزلق بسلاسة من النهاية المنطقية) و DropdownMenu و Collapsible."
                    : "Stock radix-nova Dialog, AlertDialog, logical inline-end Sheet, DropdownMenu, and smoothly animated Collapsible."
                }
              />

              <Card>
                <CardContent className="flex flex-wrap items-center gap-3 pt-6">
                  {/* Dialog */}
                  <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline">Open Dialog</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle className="font-display">
                          {isAr ? "إضافة فصل جديد" : "Add New Chapter"}
                        </DialogTitle>
                        <DialogDescription>
                          {isAr
                            ? "أدخل عنوان الفصل الجديد ليظهر على العمود الفقري لخارطة المساق."
                            : "Enter a chapter title to append to the central syllabus spine."}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-1.5">
                        <Label htmlFor="dlg-title">Title</Label>
                        <Input
                          id="dlg-title"
                          dir="auto"
                          placeholder={isAr ? "الأشجار والرسوم البيانية" : "Graphs & Shortest Paths"}
                        />
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button onClick={() => setDialogOpen(false)}>Save Chapter</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  {/* AlertDialog */}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="border-[var(--feedback-danger-bd)] bg-[var(--feedback-danger-bg)] text-[var(--feedback-danger-fg)] hover:bg-[var(--feedback-danger-bg)]/80 hover:text-[var(--feedback-danger-fg)] dark:border-[var(--feedback-danger-bd)] dark:bg-[var(--feedback-danger-bg)] dark:hover:bg-[var(--feedback-danger-bg)]/80"
                      >
                        Open AlertDialog
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="font-display">
                          {isAr ? "إعادة ضبط التقدم؟" : "Reset course progress?"}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {isAr
                            ? "سيتم مسح جميع حالات الإكمال المسجلة محليًا لهذا المساق."
                            : "This clears all locally stored study statuses for this course. You can export a backup first."}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          Reset Progress
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  {/* Sheet from logical end */}
                  <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                    <SheetTrigger asChild>
                      <Button className="bg-[var(--solid-bg)] text-[var(--on-ink)] hover:bg-[var(--solid-bg)]/90">
                        Open Sheet (logical end)
                      </Button>
                    </SheetTrigger>
                    <SheetContent side={dir === "rtl" ? "left" : "right"}>
                      <SheetHeader>
                        <SheetTitle className="font-display">
                          {isAr ? "تفاصيل الفصل" : "Chapter Inspector"}
                        </SheetTitle>
                        <SheetDescription>
                          Slides from physical{" "}
                          <code className="font-mono">{dir === "rtl" ? "left" : "right"}</code>{" "}
                          (logical <code className="font-mono">inline-end</code>).
                        </SheetDescription>
                      </SheetHeader>
                      <div className="space-y-3 px-4 text-sm text-muted-foreground">
                        <p>
                          {isAr
                            ? "تعرض هذه اللوحة الجانبية الملخصات، المصادر المرتبطة، وأدوات التعديل السريع دون مغادرة خارطة المساق."
                            : "Side drawers show node summaries, linked materials, and quick status controls without leaving the roadmap."}
                        </p>
                      </div>
                      <SheetFooter>
                        <Button onClick={() => setSheetOpen(false)}>Done</Button>
                      </SheetFooter>
                    </SheetContent>
                  </Sheet>

                  {/* DropdownMenu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline">
                        <Menu className="size-3.5" aria-hidden="true" />
                        <span>Actions Menu</span>
                        <ChevronDown className="size-3.5" aria-hidden="true" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuLabel>Course Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>
                        <Download className="size-4" aria-hidden="true" />
                        <span>Export JSON</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <ExternalLink className="size-4" aria-hidden="true" />
                        <span>Open Viewer</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive focus:text-destructive">
                        <Trash2 className="size-4" aria-hidden="true" />
                        <span>Delete Course</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardContent>
              </Card>

              {/* Smoothly animated Collapsible chapter preview */}
              <Collapsible
                open={chapterOpen}
                onOpenChange={setChapterOpen}
                className="rounded-xl border border-border bg-card"
              >
                <CollapsibleTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 rounded-xl p-4 text-start transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-[var(--focus-chapter)] focus-visible:outline-none"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-flex size-8 items-center justify-center rounded-md border"
                        style={{
                          backgroundColor: "var(--tier-chapter-bg)",
                          color: "var(--tier-chapter-fg)",
                          borderColor: "var(--tier-chapter-bd)",
                        }}
                      >
                        <Library className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-display text-base font-semibold text-foreground">
                          {isAr
                            ? "الفصل الثالث: هياكل الأشجار"
                            : "Chapter 3: Trees & Priority Queues"}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground tabular-nums">
                          3 lessons · 1 supplement
                        </p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                        chapterOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="border-t border-border">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted-foreground">
                    <span>
                      {isAr
                        ? "تغطي هذه الوحدة الأشجار الثنائية، الكومات الثنائية، والتكاليف المقاربة لعمليات الإدراج والاستخراج."
                        : "Covers binary trees, binary heaps, and amortized costs of insert and extract-min operations."}
                    </span>
                    <Badge
                      variant="outline"
                      style={{
                        backgroundColor: "var(--status-learning-bg)",
                        color: "var(--status-learning-fg)",
                        borderColor: "var(--status-learning-bd)",
                      }}
                    >
                      {isAr ? "قيد الدراسة" : "Learning"}
                    </Badge>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </section>
          </main>
        </div>

        <footer className="mt-8 border-t border-border bg-card py-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:px-6">
            <span>
              Trillis Live UI Kit · Visual mirror of{" "}
              <code className="font-mono" dir="ltr">
                UI-Component-Checklist.md
              </code>
            </span>
            <span className="font-mono" dir="ltr">
              docs/UI-UX rebuild/kit/
            </span>
          </div>
        </footer>
      </div>
    </Direction.DirectionProvider>
  )
}
