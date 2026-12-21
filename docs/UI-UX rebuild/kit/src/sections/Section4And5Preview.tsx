import { useState } from "react"
import {
  ChevronDown,
  Download,
  ExternalLink,
  Library,
  Menu,
  Trash2,
} from "lucide-react"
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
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
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
import { FilterTray } from "@/components/FilterTray"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SectionHeader } from "@/sections/SectionHeader"

type StatusFilter = "all" | "todo" | "learning" | "done" | "skipped"
type DeptFilter = "cs" | "math" | "phys" | "eng"

export function Section4And5Preview({
  isAr,
  dir,
}: {
  isAr: boolean
  dir: "ltr" | "rtl"
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("learning")
  const [deptFilter, setDeptFilter] = useState<DeptFilter>("cs")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [chapterOpen, setChapterOpen] = useState(true)

  const statusOptions: { value: StatusFilter; label: string }[] = isAr
    ? [
        { value: "all", label: "الكل" },
        { value: "todo", label: "قيد الانتظار" },
        { value: "learning", label: "قيد الدراسة" },
        { value: "done", label: "مكتمل" },
        { value: "skipped", label: "متجاوز" },
      ]
    : [
        { value: "all", label: "All" },
        { value: "todo", label: "Todo" },
        { value: "learning", label: "Learning" },
        { value: "done", label: "Done" },
        { value: "skipped", label: "Skipped" },
      ]

  const deptOptions: { value: DeptFilter; label: string }[] = isAr
    ? [
        { value: "cs", label: "علوم الحاسوب" },
        { value: "math", label: "الرياضيات" },
        { value: "phys", label: "الفيزياء" },
        { value: "eng", label: "الهندسة" },
      ]
    : [
        { value: "cs", label: "Computer Science" },
        { value: "math", label: "Mathematics" },
        { value: "phys", label: "Physics" },
        { value: "eng", label: "Engineering" },
      ]

  return (
    <>
      <Separator />

      {/* Section 4 Preview: Composite Controls */}
      <section id="section-4" className="scroll-mt-20 space-y-6">
        <SectionHeader
          eyebrow="Section 4 / Composite Controls (Next Pass)"
          title={isAr ? "4. المكونات المركبة وأشرطة التصفية" : "4. Composite Controls & Filter Trays"}
          description={
            isAr
              ? "شريط التصفية الأفقي والعمود الجانبي مبنيان مباشرة على مكون Tabs الأصلي (variant=\"solid\") بحشوة موحدة ودون أرقام مزدحمة."
              : 'Horizontal filter tray and vertical filter rail built directly on stock shadcn Tabs (variant="solid") with uniform px-3 padding and zero count clutter, alongside default Tabs.'
          }
        />

        <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
          <Card>
            <CardHeader>
              <CardTitle dir="auto" className="font-display text-base">
                {isAr
                  ? "شريط التصفية الأفقي مقابل تبويبات shadcn الأصلية"
                  : "Horizontal Filter Tray vs. Stock Tabs"}
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5">
                <span>{isAr ? "المرشح النشط:" : "Active filter:"}</span>
                <Badge variant="secondary" className="font-mono" dir="ltr">
                  {statusFilter}
                </Badge>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="overflow-x-auto pb-1">
                <FilterTray
                  ariaLabel="Study status filter"
                  options={statusOptions}
                  value={statusFilter}
                  onValueChange={setStatusFilter}
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <p dir="auto" className="text-xs font-medium text-muted-foreground">
                  {isAr
                    ? "تبويبات shadcn/ui الأصلية (variant=\"default\" مع تباين bg-card واضح)"
                    : 'Stock shadcn/ui Tabs (variant="default" with crisp bg-card active pill)'}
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
                    dir="auto"
                    className="mt-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground"
                  >
                    {isAr
                      ? "نظرة عامة على أهداف الفصل ومتطلباته المسبقة."
                      : "Chapter overview, prerequisites, and completion criteria."}
                  </TabsContent>
                  <TabsContent
                    value="resources"
                    dir="auto"
                    className="mt-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground"
                  >
                    {isAr
                      ? "12 نوعًا من المصادر التعليمية المحلية والروابط الخارجية."
                      : "12-kind resource taxonomy covering slides, labs, textbooks, and exams."}
                  </TabsContent>
                  <TabsContent
                    value="notes"
                    dir="auto"
                    className="mt-2 rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground"
                  >
                    {isAr
                      ? "ملاحظات الطالب مع دعم Markdown و KaTeX."
                      : 'Student notes with Markdown, KaTeX math, and dir="auto" support.'}
                  </TabsContent>
                </Tabs>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle dir="auto" className="font-display text-base">
                {isAr ? "عمود التصفية الجانبي" : "Vertical Filter Rail"}
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5">
                <span>{isAr ? "القسم:" : "Active:"}</span>
                <span className="font-mono" dir="ltr">
                  {deptFilter}
                </span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FilterTray
                orientation="vertical"
                ariaLabel="Department rail"
                options={deptOptions}
                value={deptFilter}
                onValueChange={setDeptFilter}
              />
            </CardContent>
          </Card>
        </div>
      </section>

      <Separator />

      {/* Section 5 Preview: Surfaces, Overlays & Menus */}
      <section id="section-5" className="scroll-mt-20 space-y-6">
        <SectionHeader
          eyebrow="Section 5 / Surfaces, Overlays & Menus (Next Pass)"
          title={isAr ? "5. النوافذ والقوائم والأسطح" : "5. Surfaces, Overlays & Menus"}
          description={
            isAr
              ? "معاينة حية لمكونات Dialog و AlertDialog و Sheet (مع تعتيم --scrim بدون ضبابية) و DropdownMenu و Collapsible."
              : "Live preview of stock radix-nova Dialog, AlertDialog, logical inline-end Sheet (--scrim backdrop without blur), DropdownMenu, and Collapsible."
          }
        />

        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 pt-6">
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  {isAr ? "فتح نافذة Dialog" : "Open Dialog"}
                </Button>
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
                <Field>
                  <FieldLabel htmlFor="dlg-title">
                    {isAr ? "العنوان" : "Title"}
                  </FieldLabel>
                  <Input
                    id="dlg-title"
                    dir="auto"
                    placeholder={
                      isAr ? "الأشجار والرسوم البيانية" : "Graphs & Shortest Paths"
                    }
                  />
                </Field>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    {isAr ? "إلغاء" : "Cancel"}
                  </Button>
                  <Button onClick={() => setDialogOpen(false)}>
                    {isAr ? "حفظ الفصل" : "Save Chapter"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  className="border-[var(--feedback-danger-bd)] bg-[var(--feedback-danger-bg)] text-[var(--feedback-danger-fg)] hover:bg-[var(--feedback-danger-bg)]/80 hover:text-[var(--feedback-danger-fg)] dark:border-[var(--feedback-danger-bd)] dark:bg-[var(--feedback-danger-bg)]"
                >
                  {isAr ? "فتح تأكيد AlertDialog" : "Open AlertDialog"}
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
                  <AlertDialogCancel>{isAr ? "إلغاء" : "Cancel"}</AlertDialogCancel>
                  <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    {isAr ? "إعادة الضبط" : "Reset Progress"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetTrigger asChild>
                <Button className="bg-[var(--solid-bg)] text-[var(--on-ink)] hover:bg-[var(--solid-bg)]/90">
                  {isAr ? "فتح اللوحة الجانبية (Sheet)" : "Open Sheet (logical end)"}
                </Button>
              </SheetTrigger>
              <SheetContent side={dir === "rtl" ? "left" : "right"}>
                <SheetHeader>
                  <SheetTitle className="font-display">
                    {isAr ? "تفاصيل الفصل" : "Chapter Inspector"}
                  </SheetTitle>
                  <SheetDescription dir="ltr">
                    Slides from physical{" "}
                    <code className="font-mono">{dir === "rtl" ? "left" : "right"}</code>{" "}
                    (logical <code className="font-mono">inline-end</code>).
                  </SheetDescription>
                </SheetHeader>
                <div className="space-y-3 px-4 text-sm text-muted-foreground">
                  <p dir="auto">
                    {isAr
                      ? "تعرض هذه اللوحة الجانبية الملخصات، المصادر المرتبطة، وأدوات التعديل السريع دون مغادرة خارطة المساق."
                      : "Side drawers show node summaries, linked materials, and quick status controls without leaving the roadmap."}
                  </p>
                </div>
                <SheetFooter>
                  <Button onClick={() => setSheetOpen(false)}>
                    {isAr ? "تم" : "Done"}
                  </Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Menu className="size-3.5" aria-hidden="true" />
                  <span>{isAr ? "قائمة الإجراءات" : "Actions Menu"}</span>
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  {isAr ? "إجراءات المساق" : "Course Actions"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <Download className="size-4" aria-hidden="true" />
                  <span>{isAr ? "تصدير JSON" : "Export JSON"}</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <ExternalLink className="size-4" aria-hidden="true" />
                  <span>{isAr ? "فتح العارض" : "Open Viewer"}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">
                  <Trash2 className="size-4" aria-hidden="true" />
                  <span>{isAr ? "حذف المساق" : "Delete Course"}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardContent>
        </Card>

        <Collapsible
          open={chapterOpen}
          onOpenChange={setChapterOpen}
          className="rounded-xl border border-border bg-card"
        >
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-3 rounded-xl p-4 text-start transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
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
                  <p className="font-mono text-xs text-muted-foreground tabular-nums" dir="ltr">
                    3 lessons · 1 supplement
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`size-4 shrink-0 text-muted-foreground transition-transform duration-150 ${
                  chapterOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm text-muted-foreground">
              <span dir="auto">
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
    </>
  )
}
