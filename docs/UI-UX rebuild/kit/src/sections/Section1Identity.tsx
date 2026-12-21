import {
  TrillisLogoDarkTile,
  TrillisLogoLightTile,
  TrillisWordmarkDark,
  TrillisWordmarkLight,
} from "@/components/BrandMarks"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { SectionHeader } from "@/sections/SectionHeader"

const BACKBONE_ROWS = [
  {
    scope: "UI Foundation",
    scopeAr: "الأساس التقني",
    decision:
      "shadcn/ui (Radix base, radix-nova preset), Tailwind CSS v4, lucide-react, rtl: true, DirectionProvider",
  },
  {
    scope: "Language & Direction",
    scopeAr: "اللغة والاتجاه",
    decision:
      'English default (lang="en", dir="ltr"), Arabic/RTL ready (Rubik display + Alan Sans body, dir="auto" prose, dir="ltr" literals)',
  },
  {
    scope: "Typography",
    scopeAr: "الطباعة والخطوط",
    decision:
      "DM Sans + Alan Sans (UI/body), Fredoka + Rubik (display), Cascadia Mono (tabular/code), KaTeX (math); 12px floor",
  },
  {
    scope: "Border Radii",
    scopeAr: "حواف العناصر",
    decision:
      "Stock radix-nova defaults (--radius: 0.625rem / 10px), squircley rounded-sm Badges (6px at 20px height, no full-pill tags)",
  },
  {
    scope: "Academic Cadence",
    scopeAr: "التقويم الأكاديمي",
    decision:
      "Independent Year (1–6) and Term (1–4) selectors — no Cartesian dropdowns or seasonal Fall/Spring labels",
  },
  {
    scope: "Signature Patterns",
    scopeAr: "الأنماط المميزة",
    decision:
      "Solid theme-adaptive sticky --card top bar, stock Tabs variant=\"solid\" filter trays/rails (no count clutter), dashed creation triggers, dashed hover links, unified h-1.5 progress bars",
  },
] as const

export function Section1Identity({ isAr }: { isAr: boolean }) {
  return (
    <section id="section-1" className="scroll-mt-20 space-y-6">
      <SectionHeader
        eyebrow="Section 1 / Locked Architecture & Identity Backbone"
        title={isAr ? "1. الهوية والبنية الأساسية" : "1. Architecture & Brand Identity"}
        description={
          isAr
            ? "الأساس المعماري المعتمد والأصول الأربعة الرسمية لشعار تريليس المطابقة للتباين على الأسطح الفاتحة والداكنة."
            : "Locked architectural backbone (1.1) and the four canonical surface-matched brand SVG assets (1.2)."
        }
        info="Always pair Dark-Tile Logo + Dark Wordmark on Light surfaces, and White-Tile Logo + Light Wordmark on Dark surfaces."
      />

      {/* 1.1 Architectural & Identity Backbone using stock @shadcn/table */}
      <Card>
        <CardHeader>
          <CardTitle dir="auto" className="font-display text-lg">
            {isAr ? "1.1 الركائز المعمارية المعتمدة" : "1.1 Architectural & Identity Backbone"}
          </CardTitle>
          <CardDescription dir="auto">
            {isAr
              ? "جدول shadcn/ui الأصلي يوضح القرارات المعمارية المعتمدة دون تجاوز الإعدادات الافتراضية."
              : "Rendered with stock shadcn/ui Table — stock radix-nova defaults are documented rather than overridden."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-44">
                    {isAr ? "النطاق" : "Scope"}
                  </TableHead>
                  <TableHead>{isAr ? "القرار المعتمد" : "Locked Decision"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {BACKBONE_ROWS.map((row) => (
                  <TableRow key={row.scope}>
                    <TableCell className="align-top font-medium text-foreground">
                      {isAr ? row.scopeAr : row.scope}
                    </TableCell>
                    <TableCell
                      dir="ltr"
                      className="text-start whitespace-normal text-muted-foreground"
                    >
                      {row.decision}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* 1.2 Brand Logo & Wordmark SVGs */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 dir="auto" className="font-display text-lg font-semibold text-foreground">
            {isAr
              ? "1.2 أصول الشعار الرسمية الأربعة (مطابقة للتباين)"
              : "1.2 Canonical Brand SVGs (4 Surface-Matched Assets)"}
          </h3>
          <Badge variant="secondary" className="font-mono" dir="ltr">
            Preserved Verbatim
          </Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#d2cfe0] bg-[#fbfbfd] p-6 text-[#18171f]">
            <div className="flex flex-wrap items-center gap-4" dir="ltr">
              <TrillisLogoDarkTile className="size-14" />
              <TrillisWordmarkDark className="h-11 w-auto" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d2cfe0] pt-3 text-xs text-[#545063]">
              <span className="font-semibold">
                {isAr ? "للأسطح الفاتحة" : "Light Surface Lockup"}
              </span>
              <span className="font-mono" dir="ltr">
                #fbfbfd · dark-tile + dark-wordmark
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#3a374b] bg-[#191924] p-6 text-[#f5f3fa]">
            <div className="flex flex-wrap items-center gap-4" dir="ltr">
              <TrillisLogoLightTile className="size-14" />
              <TrillisWordmarkLight className="h-11 w-auto" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3a374b] pt-3 text-xs text-[#c4bfd3]">
              <span className="font-semibold">
                {isAr ? "للأسطح الداكنة" : "Dark Surface Lockup"}
              </span>
              <span className="font-mono" dir="ltr">
                #191924 · light-tile + light-wordmark
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
