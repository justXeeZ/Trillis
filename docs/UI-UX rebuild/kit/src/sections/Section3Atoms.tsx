import { useState } from "react"
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Command as CommandIcon,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  FolderOpen,
  GripVertical,
  Info,
  Library,
  Maximize2,
  Minus,
  MoreHorizontal,
  OctagonAlert,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Timer,
  Trash2,
  Upload,
  Volume2,
  WrapText,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { InfoPopover } from "@/components/InfoPopover"
import { RESOURCE_KINDS, STUDY_STATUS_TONES, TIER_TONES } from "@/data/tokens"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Calendar } from "@/components/ui/calendar"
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Kbd } from "@/components/ui/kbd"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SectionHeader } from "@/sections/SectionHeader"

function formatDateDdMmYyyy(date: Date | undefined): string {
  if (!date) return "DD / MM / YYYY"
  const dd = String(date.getDate()).padStart(2, "0")
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const yyyy = date.getFullYear()
  return `${dd} / ${mm} / ${yyyy}`
}

/** Isolated range slider demo so pointer drags never re-render sibling cards. */
function MediaSlidersDemo({ isAr }: { isAr: boolean }) {
  const [seek, setSeek] = useState<number[]>([42])
  const [volume, setVolume] = useState<number[]>([80])

  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">
            {isAr ? "شريط التقديم (مع مسار التحميل)" : "Media Seek (with buffered track)"}
          </span>
          <span className="font-mono text-muted-foreground tabular-nums" dir="ltr">
            {Math.round(seek[0] ?? 0)}% / 74%
          </span>
        </div>
        <div dir="ltr" className="relative flex items-center py-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full w-[74%] bg-foreground/20" />
          </div>
          <Slider
            value={seek}
            onValueChange={setSeek}
            max={100}
            step={0.5}
            aria-label="Media seek slider"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Volume2 className="size-3.5" aria-hidden="true" />
            <span>{isAr ? "مستوى الصوت" : "Volume"}</span>
          </span>
          <span className="font-mono text-muted-foreground tabular-nums" dir="ltr">
            {volume[0]}%
          </span>
        </div>
        <div dir="ltr">
          <Slider
            value={volume}
            onValueChange={setVolume}
            max={100}
            step={1}
            aria-label="Volume slider"
          />
        </div>
      </div>
    </div>
  )
}

export function Section3Atoms({ isAr }: { isAr: boolean }) {
  const [disclosureOpen, setDisclosureOpen] = useState(true)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [pinned, setPinned] = useState(true)
  const [flagged, setFlagged] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const [timerMode, setTimerMode] = useState<"elapsed" | "remaining">("remaining")
  const [searchQuery, setSearchQuery] = useState("AVL")
  const [academicYear, setAcademicYear] = useState<string>("2")
  const [academicTerm, setAcademicTerm] = useState<string>("1")
  const [resourceKind, setResourceKind] = useState("slides")
  const [resourcePopoverOpen, setResourcePopoverOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date(2026, 11, 21)
  )
  const [weekStart, setWeekStart] = useState(1)
  const [weekEnd, setWeekEnd] = useState(4)
  const [termToggle, setTermToggle] = useState<string>("term-1")
  const [requiredChoice, setRequiredChoice] = useState("chapter")
  const [selectedOption, setSelectedOption] = useState<string>("B")
  const [checkedA, setCheckedA] = useState(true)
  const [checkedB, setCheckedB] = useState(false)
  const [activeQuestion, setActiveQuestion] = useState<number>(6)

  const activeResource =
    RESOURCE_KINDS.find((r) => r.kind === resourceKind) ?? RESOURCE_KINDS[0]
  const ActiveResourceIcon = activeResource.icon

  return (
    <section id="section-3" className="scroll-mt-20 space-y-8">
      <SectionHeader
        eyebrow="Section 3 / Atomic Building Blocks"
        title={isAr ? "3. العناصر الأولية" : "3. Atomic Building Blocks"}
        description={
          isAr
            ? "تغطية كاملة لكل عنصر أولي باستخدام مكونات shadcn/ui الرسمية: الأزرار (3.1)، الروابط والتنقل (3.2)، حقول النماذج والاختيار (3.3)، والشارات والمؤشرات (3.4)."
            : "Complete 1:1 visual parity built on official stock shadcn/ui v4 primitives across 3.1 (Buttons), 3.2 (Links & Navigation), 3.3 (Form Fields & Selection), and 3.4 (Badges, Tags & Indicators)."
        }
      />

      {/* ================================================================= */}
      {/* 3.1 Buttons & Interactive Triggers                                */}
      {/* ================================================================= */}
      <Card>
        <CardHeader>
          <CardTitle dir="auto" className="font-display text-lg">
            {isAr ? "3.1 الأزرار وعناصر التفاعل" : "3.1 Buttons & Interactive Triggers"}
          </CardTitle>
          <CardDescription dir="auto">
            {isAr
              ? "أزرار shadcn/ui الأصلية، مجموعات الأزرار ButtonGroup، القوائم المنسدلة، أزرار التبديل الواضحة، وشرائح الامتدادات التفاعلية."
              : "Stock Button, ButtonGroup, relaxed single-line DropdownMenu, accent Toggle states, and Popover extension chip."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Core CTA & semantic buttons */}
          <div className="space-y-2">
            <p dir="auto" className="text-xs font-medium text-muted-foreground">
              {isAr ? "الأزرار الأساسية والدلالية" : "Core Actions & Semantic Extensions"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button>
                <Plus className="size-4" aria-hidden="true" />
                <span>{isAr ? "حفظ المساق" : "Save Course"}</span>
              </Button>
              <Button className="bg-[var(--solid-bg)] text-[var(--on-ink)] hover:bg-[var(--solid-bg)]/90">
                <Download className="size-4" aria-hidden="true" />
                <span>{isAr ? "تصدير نسخة" : "Export Backup"}</span>
              </Button>
              <Button variant="outline">{isAr ? "إلغاء" : "Cancel"}</Button>
              <Button variant="secondary">{isAr ? "استيراد" : "Import"}</Button>
              <Button variant="destructive">
                <Trash2 className="size-4" aria-hidden="true" />
                <span>{isAr ? "حذف المساق" : "Delete Course"}</span>
              </Button>
              <Button
                variant="outline"
                className="border-[var(--feedback-danger-bd)] bg-[var(--feedback-danger-bg)] text-[var(--feedback-danger-fg)] hover:bg-[var(--feedback-danger-bg)]/80 hover:text-[var(--feedback-danger-fg)] dark:border-[var(--feedback-danger-bd)] dark:bg-[var(--feedback-danger-bg)]"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                <span>{isAr ? "إزالة العنصر" : "Remove Item"}</span>
              </Button>
              <Button variant="outline">
                <Upload className="size-4" aria-hidden="true" />
                <span>{isAr ? "اختر ملفًا" : "Choose File"}</span>
              </Button>
            </div>
          </div>

          {/* Dashed Inline Creation Triggers (neutral + 3 tier-scoped) */}
          <div className="space-y-2">
            <p dir="auto" className="text-xs font-medium text-muted-foreground">
              {isAr
                ? "أزرار الإضافة المتقطعة (محايدة وحسب المستوى)"
                : "Inline Creation / Add Triggers (dashed --line-strong & tier-scoped)"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                className="border-dashed border-[var(--line-strong)] bg-transparent text-foreground hover:bg-muted"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>{isAr ? "إضافة عنصر" : "Add Item"}</span>
              </Button>
              {TIER_TONES.map((tier) => (
                <Button
                  key={tier.id}
                  variant="outline"
                  size="sm"
                  className="border-dashed"
                  style={{
                    borderColor: `var(${tier.bdVar})`,
                    color: `var(${tier.fgVar})`,
                    backgroundColor: `var(${tier.bgVar})`,
                  }}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>
                    {isAr ? `إضافة ${tier.labelAr}` : `Add ${tier.label}`}
                  </span>
                </Button>
              ))}
            </div>
          </div>

          {/* Ghost Icons, Stock ButtonGroup Reorder, Relaxed DropdownMenu, Smooth Collapsible */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-border p-3">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr
                  ? "أيقونات الإجراءات، إعادة الترتيب (ButtonGroup)، وقائمة المساق"
                  : "Ghost Icons, ButtonGroup Reorder & Course Action Menu"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-0.5">
                  <Button variant="ghost" size="icon-sm" aria-label="Edit">
                    <Pencil className="size-4" aria-hidden="true" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Bookmark">
                    <Bookmark className="size-4" aria-hidden="true" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Duplicate">
                    <Copy className="size-4" aria-hidden="true" />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Close">
                    <X className="size-4" aria-hidden="true" />
                  </Button>
                </div>

                {/* Stock @shadcn/button-group Reorder Controls */}
                <ButtonGroup aria-label="Reorder controls">
                  <Button variant="outline" size="icon-sm" aria-label="Drag handle">
                    <GripVertical className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  </Button>
                  <Button variant="outline" size="icon-sm" aria-label="Move up">
                    <ArrowUp className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button variant="outline" size="icon-sm" aria-label="Move down">
                    <ArrowDown className="size-3.5" aria-hidden="true" />
                  </Button>
                </ButtonGroup>

                {/* Responsive Course Action Group (relaxed single-line DropdownMenu) */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon-sm" aria-label="More course actions">
                      <MoreHorizontal className="size-4" aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Bookmark className="size-4" aria-hidden="true" />
                      <span>{isAr ? "حفظ المساق" : "Bookmark Course"}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Pencil className="size-4" aria-hidden="true" />
                      <span>{isAr ? "تعديل المنهج" : "Edit Syllabus"}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Download className="size-4" aria-hidden="true" />
                      <span>{isAr ? "تصدير المساق" : "Export Course"}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <InfoPopover label="About action buttons">
                  <span dir="ltr" className="block">
                    Stock <strong>Popover</strong> + <strong>Button (ghost, icon-xs)</strong> +
                    Lucide <strong>Info</strong>.
                  </span>
                </InfoPopover>
              </div>

              {/* Smooth Disclosure / Collapse Toggle (inner div holds padding so close never snaps) */}
              <Collapsible open={disclosureOpen} onOpenChange={setDisclosureOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1.5 px-2">
                    <ChevronDown
                      className={`size-4 transition-transform duration-150 ${
                        disclosureOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {isAr ? "زر الطي والفتح" : "Disclosure / Collapse Toggle"}
                    </span>
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div dir="auto" className="ps-7 pt-1.5 text-xs text-muted-foreground">
                    {isAr
                      ? "محتوى قابل للطي بسلاسة عبر مكون Collapsible الأصلي."
                      : "Expanded section content powered by stock Radix Collapsible."}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>

            {/* Viewer ButtonGroup + Audio Play + Accent Toggles + Popover "+3 more" Chip */}
            <div className="space-y-3 rounded-lg border border-border p-3">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr
                  ? "شريط العارض (ButtonGroup)، أزرار التبديل، وشريحة الامتدادات (+3)"
                  : "Viewer ButtonGroup, Accent Toggles & Extension Popover Chip"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="icon"
                  onClick={() => setAudioPlaying((p) => !p)}
                  aria-label={audioPlaying ? "Pause audio" : "Play audio"}
                  className="rounded-full"
                >
                  {audioPlaying ? (
                    <Pause className="size-4" aria-hidden="true" />
                  ) : (
                    <Play className="size-4" aria-hidden="true" />
                  )}
                </Button>

                {/* Stock @shadcn/button-group Viewer Toolbar */}
                <ButtonGroup aria-label="Viewer toolbar controls">
                  <Button variant="outline" size="icon-sm" aria-label="Zoom out">
                    <ZoomOut className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button variant="outline" size="icon-sm" aria-label="Zoom in">
                    <ZoomIn className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button variant="outline" size="icon-sm" aria-label="Rotate 90 degrees">
                    <RotateCw className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button variant="outline" size="icon-sm" aria-label="Toggle word wrap">
                    <WrapText className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button variant="outline" size="icon-sm" aria-label="Expand fullscreen">
                    <Maximize2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </ButtonGroup>
              </div>

              {/* Toggle Action Chips & Micro-Triggers */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Toggle
                  size="sm"
                  variant="outline"
                  pressed={pinned}
                  onPressedChange={setPinned}
                  aria-label="Pin as Recommended"
                >
                  <Pin className="size-3.5" aria-hidden="true" />
                  <span>{isAr ? "تثبيت" : "Pin"}</span>
                </Toggle>
                <Toggle
                  size="sm"
                  variant="outline"
                  pressed={flagged}
                  onPressedChange={setFlagged}
                  aria-label="Flag Question"
                >
                  <Flag className="size-3.5" aria-hidden="true" />
                  <span>{isAr ? "مراجعة" : "Flag"}</span>
                </Toggle>
                <Toggle
                  size="sm"
                  variant="outline"
                  pressed={showKey}
                  onPressedChange={setShowKey}
                  aria-label="Toggle Answer Key"
                >
                  {showKey ? (
                    <Eye className="size-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="size-3.5" aria-hidden="true" />
                  )}
                  <span>{isAr ? "مفتاح الإجابة" : "Answer Key"}</span>
                </Toggle>
                <Button
                  variant="outline"
                  size="xs"
                  dir="ltr"
                  onClick={() =>
                    setTimerMode((m) => (m === "remaining" ? "elapsed" : "remaining"))
                  }
                  className="font-mono tabular-nums"
                >
                  <Timer className="size-3" aria-hidden="true" />
                  <span>{timerMode === "remaining" ? "14:20 left" : "05:40 elapsed"}</span>
                </Button>
                <Button variant="ghost" size="xs" className="gap-1">
                  <span>{isAr ? "ترتيب" : "Sort"}</span>
                  <ArrowUpDown className="size-3" aria-hidden="true" />
                </Button>

                {/* "+3 more" interactive Badge + Popover (works on mouse, touch & keyboard) */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Badge
                      variant="secondary"
                      asChild
                      className="cursor-pointer font-mono hover:bg-muted/80"
                    >
                      <button type="button" dir="ltr" aria-label="Show 3 more supported formats">
                        +3 more
                      </button>
                    </Badge>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-56 space-y-2 p-3">
                    <p className="text-xs font-medium text-foreground">
                      {isAr ? "امتدادات إضافية مدعومة" : "Additional Supported Formats"}
                    </p>
                    <div className="flex flex-wrap gap-1.5" dir="ltr">
                      <Badge variant="outline" className="font-mono">
                        .epub
                      </Badge>
                      <Badge variant="outline" className="font-mono">
                        .pptx
                      </Badge>
                      <Badge variant="outline" className="font-mono">
                        .ipynb
                      </Badge>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* 3.2 Links & Navigation Items                                      */}
      {/* ================================================================= */}
      <Card>
        <CardHeader>
          <CardTitle dir="auto" className="font-display text-lg">
            {isAr ? "3.2 الروابط وعناصر التنقل" : "3.2 Links & Navigation Items"}
          </CardTitle>
          <CardDescription dir="auto">
            {isAr
              ? "روابط التنقل مع خط سفلي متقطع موحد عند التمرير، مسار Breadcrumb الأصلي، وصفوف المصادر بمكون Item."
              : "Unified dashed-underline text links (back link, Breadcrumb, prose, external/footer) and stock Item rows."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Top-Nav + Semantic <a> Back Link */}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm">
              {isAr ? "المساقات" : "Courses"}
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <span>{isAr ? "المحفوظة" : "Bookmarked"}</span>
              <Badge variant="secondary" className="font-mono" dir="ltr">
                4
              </Badge>
            </Button>
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <a
              href="#section-3"
              onClick={(e) => e.preventDefault()}
              className="group inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              <span className="group-hover:underline group-hover:decoration-dashed group-hover:decoration-1 underline-offset-4">
                {isAr ? "العودة للمساقات" : "Back to Courses"}
              </span>
            </a>
          </div>

          {/* Stock shadcn Breadcrumb (no double rtl:rotate-180; dashed hover underline built into BreadcrumbLink) */}
          <div className="rounded-lg border border-border bg-muted/30 px-3 py-2">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink
                    href="#section-3"
                    dir="ltr"
                    onClick={(e) => e.preventDefault()}
                  >
                    CS 204
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="#section-3" onClick={(e) => e.preventDefault()}>
                    {isAr ? "الفصل 3" : "Chapter 3"}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage dir="auto">
                    {isAr ? "الأشجار المتوازنة" : "AVL Rotations"}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          {/* 4 Resource / Material Row Target Types using stock @shadcn/item */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {[
              {
                type: "Interactive Assessment",
                title: isAr ? "اختبار منتصف الفصل التدريبي" : "Midterm Practice Quiz",
                meta: "Best: 92%",
                icon: ClipboardCheck,
                badge: isAr ? "اختبار" : "Exam",
              },
              {
                type: "Stored Local File",
                title: "lecture-06-heaps.pdf",
                meta: "2.4 MB · PDF",
                icon: FileText,
                badge: isAr ? "مستند" : "Document",
              },
              {
                type: "Embeddable External URL",
                title: "MIT 6.006 — Balanced BSTs",
                meta: "YouTube Embed",
                icon: Play,
                badge: isAr ? "فيديو" : "Video",
              },
              {
                type: "External Web URL",
                title: "Visualgo Tree Visualizer",
                meta: "visualgo.net",
                icon: ExternalLink,
                badge: isAr ? "مرجع رسمي" : "Official",
              },
            ].map((row) => {
              const Icon = row.icon
              return (
                <Item key={row.type} variant="outline" size="xs" asChild className="bg-card">
                  <a href="#section-3" onClick={(e) => e.preventDefault()}>
                    <ItemMedia variant="icon" className="text-muted-foreground">
                      <Icon aria-hidden="true" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle dir="auto">{row.title}</ItemTitle>
                      <ItemDescription className="font-mono text-xs" dir="ltr">
                        {row.meta}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Badge variant="secondary">{row.badge}</Badge>
                    </ItemActions>
                  </a>
                </Item>
              )
            })}
          </div>

          {/* Neutral Clickable Card Anatomy + Unified Dashed Hover Links */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="relative rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/30 has-[>div>a:focus-visible]:border-ring has-[>div>a:focus-visible]:ring-3 has-[>div>a:focus-visible]:ring-ring/50">
              <div className="flex items-start justify-between gap-2">
                <a
                  href="#section-3"
                  onClick={(e) => e.preventDefault()}
                  className="space-y-1 after:absolute after:inset-0 focus-visible:outline-none"
                >
                  <p dir="auto" className="font-display text-base font-semibold text-foreground">
                    {isAr
                      ? "نموذج بطاقة قابلة للنقر بالكامل"
                      : "Clickable Card Link Anatomy"}
                  </p>
                  <p dir="auto" className="text-xs text-muted-foreground">
                    {isAr
                      ? "تحتفظ بالأزرار الفرعية المستقلة مع حلقة تركيز --ring قياسية."
                      : "Stretched anchor overlay preserving nested action triggers and standard --ring focus."}
                  </p>
                </a>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Bookmark card"
                  className="relative z-10"
                >
                  <Bookmark className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 text-sm">
              <p dir="auto" className="text-muted-foreground">
                {isAr ? (
                  <>
                    رابط نصي مضمّن:{" "}
                    <a
                      href="#section-3"
                      onClick={(e) => e.preventDefault()}
                      className="trillis-prose-link font-medium text-[var(--brand)]"
                    >
                      راجع خصائص دوران أشجار AVL
                    </a>{" "}
                    قبل بدء المختبر.
                  </>
                ) : (
                  <>
                    Inline prose link:{" "}
                    <a
                      href="#section-3"
                      onClick={(e) => e.preventDefault()}
                      className="trillis-prose-link font-medium text-[var(--brand)]"
                    >
                      review AVL rotation invariants
                    </a>{" "}
                    before starting Lab 4.
                  </>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-4 border-t border-border pt-2.5">
                <Button variant="link" size="sm" className="h-auto p-0">
                  <span>{isAr ? "فتح في لسان جديد" : "Open in New Tab"}</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </Button>
                <Button variant="link" size="sm" className="h-auto p-0 text-muted-foreground">
                  {isAr ? "البدء السريع" : "Quick Start"}
                </Button>
                <Button variant="link" size="sm" className="h-auto p-0 text-muted-foreground">
                  {isAr ? "صيغ البيانات" : "Data Formats"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* 3.3 Form Fields & Selection Controls                              */}
      {/* ================================================================= */}
      <Card>
        <CardHeader>
          <CardTitle dir="auto" className="font-display text-lg">
            {isAr ? "3.3 حقول النماذج وأدوات الاختيار" : "3.3 Form Fields & Selection Controls"}
          </CardTitle>
          <CardDescription dir="auto">
            {isAr
              ? "مكونات Field و InputGroup و Calendar الأصلية، اختيار السنة والفصل بشكل مستقل، وشبكة اختيار نوع المصدر (3×4)."
              : "Stock Field, InputGroup, Calendar Date Picker, independent Year & Term Selects, 3×4 Resource Kind Grid Popover, and accessible RadioGroup Choice Cards."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Row 1: Stock Field + Independent Year/Term Selects + 3x4 Grid Resource Selector */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="atom-course-title">
                  {isAr ? "عنوان المساق" : "Course title"}
                </FieldLabel>
                <span className="ms-auto text-xs text-muted-foreground">
                  {isAr ? "مطلوب" : "Required"}
                </span>
              </div>
              <Input
                id="atom-course-title"
                dir="auto"
                placeholder={isAr ? "تحليل الخوارزميات" : "Algorithms & Complexity"}
              />
              <FieldDescription className="text-xs">
                {isAr ? "يدعم اتجاه النص التلقائي dir=\"auto\"." : 'Supports dir="auto" prose.'}
              </FieldDescription>
            </Field>

            {/* Two independent side-by-side Selects for Academic Year & Term */}
            <Field>
              <FieldLabel>
                {isAr ? "السنة والفصل الدراسي (مستقلان)" : "Academic Year & Term"}
              </FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                <Select value={academicYear} onValueChange={setAcademicYear}>
                  <SelectTrigger id="atom-year-select" aria-label="Academic year" className="w-full">
                    <SelectValue placeholder={isAr ? "السنة" : "Year"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{isAr ? "بدون سنة" : "No Year"}</SelectItem>
                    {[1, 2, 3, 4, 5, 6].map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {isAr ? `السنة ${y}` : `Year ${y}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={academicTerm} onValueChange={setAcademicTerm}>
                  <SelectTrigger id="atom-term-select" aria-label="Academic term" className="w-full">
                    <SelectValue placeholder={isAr ? "الفصل" : "Term"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{isAr ? "بدون فصل" : "No Term"}</SelectItem>
                    {[1, 2, 3, 4].map((t) => (
                      <SelectItem key={t} value={String(t)}>
                        {isAr ? `الفصل ${t}` : `Term ${t}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <FieldDescription className="text-xs">
                {isAr
                  ? "اختيار مستقل للسنة والفصل بمحاذاة عرض مطابقة."
                  : "Independent optional Year (1–6) and Term (1–4) poppers."}
              </FieldDescription>
            </Field>

            {/* 12-Kind Resource Selector in a 3x4 Grid Popover */}
            <Field>
              <FieldLabel htmlFor="atom-resource-grid-trigger">
                {isAr ? "محدد نوع المصدر (شبكة 3×4)" : "12-Kind Resource Selector (3×4 Grid)"}
              </FieldLabel>
              <Popover open={resourcePopoverOpen} onOpenChange={setResourcePopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="atom-resource-grid-trigger"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={resourcePopoverOpen}
                    className="w-full justify-between border-input font-normal"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="inline-flex size-4 items-center justify-center rounded-sm"
                        style={{
                          backgroundColor: `var(${activeResource.bgVar})`,
                          color: `var(${activeResource.fgVar})`,
                        }}
                      >
                        <ActiveResourceIcon className="size-3" aria-hidden="true" />
                      </span>
                      <span>{isAr ? activeResource.labelAr : activeResource.label}</span>
                    </span>
                    <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-80 p-2">
                  <div className="grid grid-cols-3 gap-1.5" role="listbox" aria-label="Resource kinds">
                    {RESOURCE_KINDS.map((res) => {
                      const Icon = res.icon
                      const isSelected = res.kind === resourceKind
                      return (
                        <button
                          key={res.kind}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setResourceKind(res.kind)
                            setResourcePopoverOpen(false)
                          }}
                          className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-start text-xs font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${
                            isSelected
                              ? "border-[var(--brand)] bg-accent text-accent-foreground"
                              : "border-transparent hover:bg-muted"
                          }`}
                        >
                          <span
                            className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm"
                            style={{
                              backgroundColor: `var(${res.bgVar})`,
                              color: `var(${res.fgVar})`,
                            }}
                          >
                            <Icon className="size-3" aria-hidden="true" />
                          </span>
                          <span className="truncate">
                            {isAr ? res.labelAr : res.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            </Field>
          </div>

          {/* Row 2: URL Field (Error State) + Stock InputGroup Search Input */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid="true">
              <FieldLabel htmlFor="atom-url">
                {isAr ? "رابط المصدر (حالة خطأ)" : "Resource URL (Error State)"}
              </FieldLabel>
              <Input
                id="atom-url"
                type="url"
                dir="ltr"
                aria-invalid="true"
                defaultValue="htp://invalid-url"
              />
              <FieldError>
                {isAr ? "أدخل رابطًا صالحًا يبدأ بـ https://" : "Enter a valid https:// URL."}
              </FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="atom-inputgroup-search">
                {isAr ? "حقل البحث المدمج (InputGroup)" : "Inline Search Input (InputGroup)"}
              </FieldLabel>
              <InputGroup>
                <InputGroupAddon align="inline-start">
                  <Search className="size-4" aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="atom-inputgroup-search"
                  dir="auto"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? "ابحث داخل العارض..." : "Filter in viewer..."}
                />
                {searchQuery && (
                  <InputGroupAddon align="inline-end" className="gap-1">
                    <InputGroupText className="font-mono text-xs whitespace-nowrap tabular-nums" dir="ltr">
                      2 / 14
                    </InputGroupText>
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery("")}
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                )}
              </InputGroup>
            </Field>
          </div>

          {/* Row 3: Stock Calendar Date Picker + InputGroup Week Range Steppers + Textarea */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Stock @shadcn/calendar + Popover Date Picker */}
            <Field>
              <FieldLabel htmlFor="atom-date-picker">
                {isAr ? "التاريخ (Calendar Popover)" : "Date Picker (Calendar Popover)"}
              </FieldLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    id="atom-date-picker"
                    type="button"
                    variant="outline"
                    className="w-full justify-between border-input font-normal"
                  >
                    <span className="font-mono text-xs tabular-nums" dir="ltr">
                      {formatDateDdMmYyyy(selectedDate)}
                    </span>
                    <CalendarIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                  />
                </PopoverContent>
              </Popover>
            </Field>

            {/* Dual Week Range with clean InputGroup steppers (zero native browser spin buttons) */}
            <Field>
              <FieldLabel>
                {isAr ? "نطاق الأسابيع (من → إلى)" : "Dual Week Range (From → To)"}
              </FieldLabel>
              <div className="flex items-center gap-2">
                <InputGroup className="w-24">
                  <InputGroupAddon align="inline-start" className="ps-1">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Decrease start week"
                      onClick={() => setWeekStart((w) => Math.max(1, w - 1))}
                    >
                      <Minus className="size-3" aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                  <InputGroupInput
                    aria-label="Start week"
                    type="number"
                    dir="ltr"
                    value={weekStart}
                    onChange={(e) => setWeekStart(Math.max(1, Number(e.target.value) || 1))}
                    className="px-1 text-center font-mono tabular-nums"
                  />
                  <InputGroupAddon align="inline-end" className="pe-1">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Increase start week"
                      onClick={() => setWeekStart((w) => w + 1)}
                    >
                      <Plus className="size-3" aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>

                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
                  aria-hidden="true"
                />

                <InputGroup className="w-24">
                  <InputGroupAddon align="inline-start" className="ps-1">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Decrease end week"
                      onClick={() => setWeekEnd((w) => Math.max(weekStart, w - 1))}
                    >
                      <Minus className="size-3" aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                  <InputGroupInput
                    aria-label="End week"
                    type="number"
                    dir="ltr"
                    value={weekEnd}
                    onChange={(e) =>
                      setWeekEnd(Math.max(weekStart, Number(e.target.value) || weekStart))
                    }
                    className="px-1 text-center font-mono tabular-nums"
                  />
                  <InputGroupAddon align="inline-end" className="pe-1">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Increase end week"
                      onClick={() => setWeekEnd((w) => w + 1)}
                    >
                      <Plus className="size-3" aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
              </div>
            </Field>

            <Field>
              <FieldLabel htmlFor="atom-notes">
                {isAr ? "حقل نص متعدد الأسطر" : "Multi-Line Textarea"}
              </FieldLabel>
              <Textarea
                id="atom-notes"
                dir="auto"
                rows={2}
                placeholder={
                  isAr
                    ? "اكتب ملاحظاتك هنا بالعربية أو الإنجليزية..."
                    : "Write syllabus notes in English or Arabic..."
                }
              />
            </Field>
          </div>

          {/* Row 4: RadioGroup + Accent ToggleGroup + Checkboxes */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-2.5 rounded-lg border border-border p-3">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr ? "اختيار إلزامي (RadioGroup)" : "Required Single-Choice (RadioGroup)"}
              </p>
              <RadioGroup
                value={requiredChoice}
                onValueChange={setRequiredChoice}
                className="flex flex-wrap gap-4"
              >
                {[
                  { id: "chapter", en: "Chapter", ar: "فصل" },
                  { id: "lesson", en: "Lesson", ar: "درس" },
                  { id: "supplement", en: "Supplement", ar: "ملحق" },
                ].map((item) => (
                  <label key={item.id} className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value={item.id} />
                    <span>{isAr ? item.ar : item.en}</span>
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-2.5 rounded-lg border border-border p-3">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr ? "اختيار قابل للإلغاء (ToggleGroup)" : "Optional Clearable (ToggleGroup)"}
              </p>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={termToggle}
                onValueChange={setTermToggle}
                aria-label="Optional term filter"
              >
                <ToggleGroupItem value="term-1">
                  {isAr ? "الفصل 1" : "Term 1"}
                </ToggleGroupItem>
                <ToggleGroupItem value="term-2">
                  {isAr ? "الفصل 2" : "Term 2"}
                </ToggleGroupItem>
                <ToggleGroupItem value="term-3">
                  {isAr ? "الفصل 3" : "Term 3"}
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            <div className="space-y-2.5 rounded-lg border border-border p-3">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr ? "مربعات الاختيار (Checkboxes)" : "Checkboxes"}
              </p>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={checkedA}
                    onCheckedChange={(v) => setCheckedA(Boolean(v))}
                  />
                  <span>{isAr ? "تضمين الملفات المرفوعة" : "Include uploaded files"}</span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={checkedB}
                    onCheckedChange={(v) => setCheckedB(Boolean(v))}
                  />
                  <span>{isAr ? "خلط ترتيب الأسئلة" : "Shuffle question order"}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Row 5: Accessible Stock Field + RadioGroup Choice Cards (A / B / C) + Media Sliders */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr
                  ? "بطاقات الإجابة للاختبارات (Field + RadioGroup + Kbd)"
                  : "Assessment Choice Cards (Stock Field + RadioGroup + Kbd)"}
              </p>
              <RadioGroup
                value={selectedOption}
                onValueChange={setSelectedOption}
                aria-label="Assessment answer choices"
                className="gap-2"
              >
                {[
                  {
                    key: "A",
                    text: isAr
                      ? "تعقيد O(n) في أسوأ حالة للبحث في شجرة AVL متوازنة"
                      : "O(n) worst-case lookup in a balanced AVL tree",
                  },
                  {
                    key: "B",
                    text: isAr
                      ? "تعقيد O(log n) في أسوأ حالة للبحث والإدراج والحذف"
                      : "O(log n) worst-case lookup, insert, and delete",
                  },
                  {
                    key: "C",
                    text: isAr
                      ? "تعقيد O(1) مضمون دون استخدام دوال التجزئة"
                      : "O(1) guaranteed without hashing",
                  },
                ].map((opt) => (
                  <FieldLabel key={opt.key} htmlFor={`choice-${opt.key}`}>
                    <Field orientation="horizontal" className="items-center">
                      <RadioGroupItem
                        id={`choice-${opt.key}`}
                        value={opt.key}
                        aria-labelledby={`choice-title-${opt.key}`}
                      />
                      <Kbd dir="ltr">{opt.key}</Kbd>
                      <FieldContent>
                        <FieldTitle
                          id={`choice-title-${opt.key}`}
                          dir="auto"
                          className="font-normal"
                        >
                          {opt.text}
                        </FieldTitle>
                      </FieldContent>
                    </Field>
                  </FieldLabel>
                ))}
              </RadioGroup>
            </div>

            <MediaSlidersDemo isAr={isAr} />
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* 3.4 Badges, Tags, Pills & Indicators                              */}
      {/* ================================================================= */}
      <Card>
        <CardHeader>
          <CardTitle dir="auto" className="font-display text-lg">
            {isAr ? "3.4 الشارات والوسوم والمؤشرات" : "3.4 Badges, Tags, Pills & Indicators"}
          </CardTitle>
          <CardDescription dir="auto">
            {isAr
              ? "شارات rounded-sm متناسقة، مفاتيح Kbd الأصلية، أزرار تنقل الأسئلة الدلالية، وشرائح المتطلبات المسبقة."
              : "Squircley rounded-sm (6px) Badges, stock Kbd, accessible Question Navigator buttons, and 24×24-target Prerequisite Chips."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Study Status & Syllabus Position/Tier Tags */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr
                  ? "شارات حالة الدراسة ومواقع المنهج"
                  : "Study Status Badges & Syllabus Position Tags"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {STUDY_STATUS_TONES.map((st) => {
                  const Icon = st.icon
                  return (
                    <Badge
                      key={st.id}
                      variant="outline"
                      style={{
                        backgroundColor: `var(${st.bgVar})`,
                        color: `var(${st.fgVar})`,
                        borderColor: `var(${st.bdVar})`,
                      }}
                    >
                      <Icon className="size-3" aria-hidden="true" />
                      <span>{isAr ? st.labelAr : st.label}</span>
                    </Badge>
                  )
                })}
                <Badge
                  variant="outline"
                  className="font-mono"
                  dir="ltr"
                  style={{
                    backgroundColor: "var(--tier-chapter-bg)",
                    color: "var(--tier-chapter-fg)",
                    borderColor: "var(--tier-chapter-bd)",
                  }}
                >
                  Ch1
                </Badge>
                <Badge
                  variant="outline"
                  className="font-mono"
                  dir="ltr"
                  style={{
                    backgroundColor: "var(--tier-lesson-bg)",
                    color: "var(--tier-lesson-fg)",
                    borderColor: "var(--tier-lesson-bd)",
                  }}
                >
                  Ch1 / L2
                </Badge>
                <Badge
                  variant="outline"
                  className="font-mono"
                  dir="ltr"
                  style={{
                    backgroundColor: "var(--tier-supplement-bg)",
                    color: "var(--tier-supplement-fg)",
                    borderColor: "var(--tier-supplement-bd)",
                  }}
                >
                  S1.1
                </Badge>
                <Badge variant="secondary" className="font-mono" dir="ltr">
                  W1–W3
                </Badge>
                <Badge variant="outline">
                  {isAr ? "إرشادي" : "Informational"}
                </Badge>
              </div>
            </div>

            <div className="space-y-2">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr
                  ? "شارات البيانات الوصفية والنتائج والمؤقت ومفاتيح الاختصار"
                  : "Metadata, Viewer Tags, Score / Timer & Kbd"}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  className="bg-[var(--solid-bg)] font-mono text-[var(--on-ink)]"
                  dir="ltr"
                >
                  CS 204
                </Badge>
                <Badge variant="secondary" className="font-mono" dir="ltr">
                  EDIT
                </Badge>
                <Badge variant="outline" className="font-mono" dir="ltr">
                  Year 2 · Term 1
                </Badge>
                <Badge variant="secondary" className="font-mono" dir="ltr">
                  2.4 MB
                </Badge>
                <Badge variant="outline" className="font-mono" dir="ltr">
                  Sandboxed
                </Badge>
                <Badge variant="secondary" className="font-mono" dir="ltr">
                  [In 4]
                </Badge>
                <Badge
                  variant="outline"
                  className="font-mono tabular-nums"
                  dir="ltr"
                  style={{
                    backgroundColor: "var(--status-done-bg)",
                    color: "var(--status-done-fg)",
                    borderColor: "var(--status-done-bd)",
                  }}
                >
                  Best: 94%
                </Badge>
                <Badge
                  variant="outline"
                  className="font-mono tabular-nums"
                  dir="ltr"
                  style={{
                    backgroundColor: "var(--feedback-danger-bg)",
                    color: "var(--feedback-danger-fg)",
                    borderColor: "var(--feedback-danger-bd)",
                  }}
                >
                  <Clock className="size-3" aria-hidden="true" />
                  <span>01:12</span>
                </Badge>
                <Kbd dir="ltr">
                  <CommandIcon className="size-3" aria-hidden="true" />
                  <span>k</span>
                </Kbd>
              </div>
            </div>
          </div>

          {/* Accessible Question Navigator Buttons + 24px-Target Prerequisite Chips + Dialog Icon Badges */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-2 rounded-lg border border-border p-3">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr ? "مؤشرات التنقل بين الأسئلة" : "Question Navigator Tiles"}
              </p>
              <div
                className="flex flex-wrap gap-1.5 font-mono text-xs tabular-nums"
                dir="ltr"
                role="group"
                aria-label="Question navigator"
              >
                {[
                  {
                    n: 1,
                    label: "Question 1: Unanswered",
                    className: "border border-border bg-card text-muted-foreground hover:bg-muted",
                    marker: null,
                  },
                  {
                    n: 2,
                    label: "Question 2: Answered",
                    className: "bg-[var(--solid-bg)] font-semibold text-[var(--on-ink)]",
                    marker: null,
                  },
                  {
                    n: 3,
                    label: "Question 3: Flagged",
                    className:
                      "border border-[var(--feedback-warning-bd)] bg-[var(--feedback-warning-bg)] text-[var(--feedback-warning-fg)]",
                    marker: "⚑",
                  },
                  {
                    n: 4,
                    label: "Question 4: Correct",
                    className:
                      "border border-[var(--status-done-bd)] bg-[var(--status-done-bg)] text-[var(--status-done-fg)]",
                    marker: "✓",
                  },
                  {
                    n: 5,
                    label: "Question 5: Incorrect",
                    className:
                      "border border-[var(--feedback-danger-bd)] bg-[var(--feedback-danger-bg)] text-[var(--feedback-danger-fg)]",
                    marker: "!",
                  },
                  {
                    n: 6,
                    label: "Question 6: Current",
                    className:
                      "border-2 border-[var(--ring)] bg-accent font-semibold text-accent-foreground",
                    marker: null,
                  },
                ].map((q) => (
                  <button
                    key={q.n}
                    type="button"
                    aria-label={q.label}
                    aria-current={activeQuestion === q.n ? "step" : undefined}
                    onClick={() => setActiveQuestion(q.n)}
                    className={`relative inline-flex size-8 items-center justify-center rounded-md transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${q.className}`}
                  >
                    <span>{q.n}</span>
                    {q.marker && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -end-1 inline-flex size-3.5 items-center justify-center rounded-full bg-card text-[9px] leading-none font-bold ring-1 ring-border"
                      >
                        {q.marker}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-border p-3">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr
                  ? "شرائح المتطلبات المسبقة (تحرير وانتقال)"
                  : "Prerequisite Chips (Editor & Study Jump)"}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="inline-flex h-7 items-center gap-1.5 rounded-sm border ps-2 pe-0.5 text-xs font-medium"
                  style={{
                    backgroundColor: "var(--tier-chapter-bg)",
                    color: "var(--tier-chapter-fg)",
                    borderColor: "var(--tier-chapter-bd)",
                  }}
                >
                  <Library className="size-3 shrink-0" aria-hidden="true" />
                  <span dir="auto">{isAr ? "ف1: العودية" : "Ch1: Recursion"}</span>
                  <button
                    type="button"
                    aria-label="Remove prerequisite Ch1: Recursion"
                    className="inline-flex size-6 items-center justify-center rounded-sm transition-colors hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:bg-white/10"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </span>
                <a
                  href="#section-3"
                  onClick={(e) => e.preventDefault()}
                  className="inline-flex h-7 items-center gap-1.5 rounded-sm border px-2 text-xs font-medium transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  style={{
                    backgroundColor: "var(--status-done-bg)",
                    color: "var(--status-done-fg)",
                    borderColor: "var(--status-done-bd)",
                  }}
                >
                  <Check className="size-3 shrink-0" aria-hidden="true" />
                  <span dir="auto">{isAr ? "ف2: الكومات" : "Ch2: Heaps"}</span>
                </a>
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-border p-3">
              <p dir="auto" className="text-xs font-medium text-muted-foreground">
                {isAr ? "أيقونات النوافذ والحالات البديلة" : "Dialog & Fallback Icon Badges"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  {
                    label: "Info",
                    icon: Info,
                    bg: "var(--feedback-info-bg)",
                    fg: "var(--feedback-info-fg)",
                  },
                  {
                    label: "Warning",
                    icon: AlertTriangle,
                    bg: "var(--feedback-warning-bg)",
                    fg: "var(--feedback-warning-fg)",
                  },
                  {
                    label: "Danger",
                    icon: OctagonAlert,
                    bg: "var(--feedback-danger-bg)",
                    fg: "var(--feedback-danger-fg)",
                  },
                  {
                    label: "Brand",
                    icon: Sparkles,
                    bg: "var(--accent)",
                    fg: "var(--accent-foreground)",
                  },
                  {
                    label: "Neutral",
                    icon: FolderOpen,
                    bg: "var(--muted)",
                    fg: "var(--muted-foreground)",
                  },
                ].map((b) => {
                  const Icon = b.icon
                  return (
                    <span
                      key={b.label}
                      role="img"
                      aria-label={`${b.label} icon badge`}
                      className="inline-flex size-9 items-center justify-center rounded-lg"
                      style={{ backgroundColor: b.bg, color: b.fg }}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                  )
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
