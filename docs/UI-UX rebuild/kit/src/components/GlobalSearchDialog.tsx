import { useState } from "react"
import {
  ArrowRight,
  BookMarked,
  Clock,
  CornerDownLeft,
  FileText,
  FlaskConical,
  Languages,
  Library,
  Moon,
  NotebookText,
  Paperclip,
  Sun,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import { FilterTray } from "@/components/FilterTray"
import { Kbd } from "@/components/ui/kbd"

export interface SearchSectionTarget<T extends string> {
  id: T
  label: string
  keywords: string
}

type SearchScope = "all" | "sections" | "courses" | "materials"

interface RecentTarget<T extends string> {
  label: string
  sectionId: T
}

interface GlobalSearchDialogProps<T extends string> {
  open: boolean
  onOpenChange: (open: boolean) => void
  isAr: boolean
  dark: boolean
  sections: SearchSectionTarget<T>[]
  onJumpToSection: (id: T) => void
  onToggleTheme: () => void
  onToggleDirection: () => void
}

const SAMPLE_COURSES = [
  {
    code: "CS 204",
    title: "Algorithms & Data Structures",
    titleAr: "الخوارزميات وهياكل البيانات",
    term: "Y2 · T1",
    tier: "chapter" as const,
  },
  {
    code: "MATH 102",
    title: "Linear Algebra & Matrices",
    titleAr: "الجبر الخطي والمصفوفات",
    term: "Y1 · T2",
    tier: "lesson" as const,
  },
  {
    code: "PHYS 110",
    title: "Classical Mechanics Lab",
    titleAr: "مختبر الميكانيكا الكلاسيكية",
    term: "Y1 · T1",
    tier: "supplement" as const,
  },
] as const

const SAMPLE_MATERIALS = [
  {
    title: "Ch3: Red-Black Trees Lecture Slides",
    titleAr: "الفصل 3: شرائح الأشجار الحمراء والسوداء",
    kind: "Slides",
    kindAr: "شرائح",
    icon: FileText,
    course: "CS 204",
  },
  {
    title: "Lab 04: Dijkstra Priority Queue",
    titleAr: "المختبر 04: خوارزمية ديكسترا",
    kind: "Lab",
    kindAr: "مختبر",
    icon: FlaskConical,
    course: "CS 204",
  },
  {
    title: "CLRS Chapter 6 — Heapsort Reference",
    titleAr: "مرجع الفصل 6 — الترتيب بالكومة",
    kind: "Textbook",
    kindAr: "كتاب دراسي",
    icon: BookMarked,
    course: "CS 204",
  },
] as const

export function GlobalSearchDialog<T extends string>({
  open,
  onOpenChange,
  isAr,
  dark,
  sections,
  onJumpToSection,
  onToggleTheme,
  onToggleDirection,
}: GlobalSearchDialogProps<T>) {
  const [scope, setScope] = useState<SearchScope>("all")
  const [query, setQuery] = useState("")
  const [recent, setRecent] = useState<RecentTarget<T>[]>([
    {
      label: "2. Tokens, Typography & Directionality",
      sectionId: ("section-2" as unknown) as T,
    },
    {
      label: "3. Atomic Building Blocks",
      sectionId: ("section-3" as unknown) as T,
    },
  ])

  const recordRecent = (label: string, sectionId: T) => {
    setRecent((prev) =>
      [{ label, sectionId }, ...prev.filter((item) => item.label !== label)].slice(0, 3)
    )
  }

  const isFiltering = query.trim().length > 0
  const showRecent = scope === "all" && !isFiltering && recent.length > 0
  const showSections = scope === "all" || scope === "sections"
  const showCourses = scope === "all" || scope === "courses"
  const showMaterials = scope === "all" || scope === "materials"

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) setQuery("")
      }}
      title={isAr ? "البحث الشامل في تريليس" : "Global Search & Command Palette"}
      description="Search checklist sections, courses, chapters, materials, and quick actions."
      className="sm:max-w-lg"
    >
      {/* Scope Filter Strip placed outside <Command> to avoid combobox arrow-key conflicts */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-card/50 px-3 py-2">
        <FilterTray
          ariaLabel={isAr ? "نطاق البحث" : "Search scope"}
          value={scope}
          onValueChange={setScope}
          options={[
            { value: "all", label: isAr ? "الكل" : "All" },
            { value: "sections", label: isAr ? "الأقسام" : "Sections" },
            { value: "courses", label: isAr ? "المساقات" : "Courses" },
            { value: "materials", label: isAr ? "المصادر" : "Materials" },
          ]}
        />
      </div>

      <Command>
        <CommandInput
          value={query}
          onValueChange={setQuery}
          showClear={isFiltering}
          onClear={() => setQuery("")}
          placeholder={
            isAr
              ? "ابحث في الأقسام، المساقات، الفصول، أو المصادر..."
              : "Search sections, courses, lessons, materials, or actions..."
          }
        />

        <CommandList className="max-h-72 pb-2">
          <CommandEmpty>
            {isAr
              ? "لا توجد نتائج مطابقة لهذا البحث."
              : "No matching sections, courses, or materials found."}
          </CommandEmpty>

          {showRecent && (
            <>
              <CommandGroup heading={isAr ? "عمليات بحث أخيرة" : "Recent"}>
                {recent.map((entry) => (
                  <CommandItem
                    key={entry.label}
                    value={`recent ${entry.label}`}
                    onSelect={() => {
                      onOpenChange(false)
                      setQuery("")
                      onJumpToSection(entry.sectionId)
                    }}
                  >
                    <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate" dir="auto">
                      <bdi>{entry.label}</bdi>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
            </>
          )}

          {showSections && (
            <CommandGroup heading={isAr ? "أقسام قائمة التحقق" : "Checklist Sections"}>
              {sections.map((item) => (
                <CommandItem
                  key={item.id}
                  value={`${item.id} ${item.label} ${item.keywords}`}
                  onSelect={() => {
                    recordRecent(item.label, item.id)
                    onOpenChange(false)
                    setQuery("")
                    onJumpToSection(item.id)
                  }}
                >
                  <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span className="truncate" dir="auto">
                    {item.label}
                  </span>
                  <CommandShortcut>{isAr ? "انتقال" : "Jump"}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {showCourses && (
            <>
              {!isFiltering && showSections && <CommandSeparator />}
              <CommandGroup heading={isAr ? "المساقات والفصول" : "Courses & Syllabus"}>
                {SAMPLE_COURSES.map((course) => {
                  const Icon =
                    course.tier === "chapter"
                      ? Library
                      : course.tier === "lesson"
                        ? NotebookText
                        : Paperclip
                  const label = isAr ? course.titleAr : course.title
                  return (
                    <CommandItem
                      key={course.code}
                      value={`${course.code} ${course.title} ${course.titleAr} ${course.term}`}
                      onSelect={() => {
                        onOpenChange(false)
                        setQuery("")
                      }}
                    >
                      <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      <Badge
                        className="bg-[var(--solid-bg)] font-mono text-xs text-[var(--on-ink)]"
                        dir="ltr"
                      >
                        {course.code}
                      </Badge>
                      <span className="truncate" dir="auto">
                        {label}
                      </span>
                      <span
                        className="ms-auto font-mono text-xs text-muted-foreground"
                        dir="ltr"
                      >
                        {course.term}
                      </span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </>
          )}

          {showMaterials && (
            <>
              {!isFiltering && (showSections || showCourses) && <CommandSeparator />}
              <CommandGroup heading={isAr ? "المصادر التعليمية" : "Materials"}>
                {SAMPLE_MATERIALS.map((mat) => {
                  const Icon = mat.icon
                  const label = isAr ? mat.titleAr : mat.title
                  return (
                    <CommandItem
                      key={mat.title}
                      value={`${mat.title} ${mat.titleAr} ${mat.kind} ${mat.course}`}
                      onSelect={() => {
                        onOpenChange(false)
                        setQuery("")
                      }}
                    >
                      <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      <span className="truncate" dir="auto">
                        {label}
                      </span>
                      <div className="ms-auto flex shrink-0 items-center gap-1.5">
                        <Badge variant="outline" className="font-mono text-xs" dir="ltr">
                          {mat.course}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {isAr ? mat.kindAr : mat.kind}
                        </Badge>
                      </div>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </>
          )}

          {!isFiltering && <CommandSeparator />}

          <CommandGroup heading={isAr ? "إجراءات سريعة" : "Quick Actions"}>
            <CommandItem
              value="toggle theme light dark"
              onSelect={() => {
                onToggleTheme()
                onOpenChange(false)
                setQuery("")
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
                onToggleDirection()
                onOpenChange(false)
                setQuery("")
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

        {/* Flush edge-to-edge keyboard navigation legend footer */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground"
          dir="ltr"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <Kbd dir="ltr">↑↓</Kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Kbd dir="ltr">
                <CornerDownLeft className="size-3" aria-hidden="true" />
              </Kbd>
              <span>Select</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5">
            <Kbd dir="ltr">Esc</Kbd>
            <span>Close</span>
          </span>
        </div>
      </Command>
    </CommandDialog>
  )
}
