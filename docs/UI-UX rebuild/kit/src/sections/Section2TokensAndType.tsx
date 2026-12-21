import { useState } from "react"
import { ArrowRight, Command as CommandIcon, Pause, Play, Volume2 } from "lucide-react"
import {
  CORE_SHADCN_SWATCHES,
  FEEDBACK_TONES,
  RESOURCE_KINDS,
  STUDY_STATUS_TONES,
  TIER_TONES,
} from "@/data/tokens"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Kbd } from "@/components/ui/kbd"
import { Progress } from "@/components/ui/progress"
import { Slider } from "@/components/ui/slider"
import { SectionHeader } from "@/sections/SectionHeader"

const RADIUS_AUDIT = [
  {
    token: "rounded-sm",
    cssVar: "--radius-sm (6px)",
    usage: "Badges/tags (squircley at h-5 / 20px, no full-pill), Kbd keycaps, inline code chips",
    className: "rounded-sm",
  },
  {
    token: "rounded-md",
    cssVar: "--radius-md (8px)",
    usage: "TabsTrigger (default & solid), SelectItem, DropdownMenuItem, Tooltip, sm/xs Buttons",
    className: "rounded-md",
  },
  {
    token: "rounded-lg",
    cssVar: "--radius-lg (10px)",
    usage: "Buttons, Inputs, InputGroup, Textarea, Select, TabsList, Alerts, Popovers, Item rows",
    className: "rounded-lg",
  },
  {
    token: "rounded-xl",
    cssVar: "--radius-xl (14px)",
    usage: "Cards, Dialogs, AlertDialogs, CommandDialog, Collapsible shells",
    className: "rounded-xl",
  },
  {
    token: "rounded-full",
    cssVar: "9999px (circular/track only)",
    usage: "Inherently circular/linear primitives only: RadioGroup circle, Slider track & thumb, Progress bar, Audio Play button",
    className: "rounded-full",
  },
] as const

const FONT_ROLES = [
  {
    role: "Page / Hero Display",
    enFont: "Fredoka",
    arFont: "Rubik",
    weight: "700 (Bold)",
    size: "text-3xl / text-4xl",
    sampleEn: "Algorithms & Data Structures",
    sampleAr: "الخوارزميات وهياكل البيانات",
    className: "font-display text-2xl font-bold tracking-tight",
  },
  {
    role: "Section & Card Titles",
    enFont: "Fredoka",
    arFont: "Rubik",
    weight: "600 (Semibold)",
    size: "text-lg / text-2xl",
    sampleEn: "Chapter 3: Balanced Search Trees",
    sampleAr: "الفصل الثالث: أشجار البحث المتوازنة",
    className: "font-display text-lg font-semibold tracking-tight",
  },
  {
    role: "Body & Reading Prose",
    enFont: "DM Sans",
    arFont: "Alan Sans",
    weight: "400 (Regular)",
    size: "text-sm / text-base (RTL lh 1.6)",
    sampleEn: "Calm academic typography built for multi-hour syllabus study.",
    sampleAr: "طباعة أكاديمية هادئة ومريحة لجلسات الدراسة الطويلة مع تباعد أسطر متوازن.",
    className: "font-sans text-sm font-normal",
  },
  {
    role: "Controls, Tabs & Labels",
    enFont: "DM Sans",
    arFont: "Alan Sans",
    weight: "500 (Medium)",
    size: "text-sm / text-xs",
    sampleEn: "Save Chapter · Year 1 · Term 2",
    sampleAr: "حفظ الفصل · السنة 1 · الفصل 2",
    className: "font-sans text-sm font-medium",
  },
  {
    role: "Monospace, Codes & Tabular",
    enFont: "Cascadia Mono",
    arFont: "Cascadia Mono",
    weight: "400 (Code) / 500 (Meta)",
    size: "text-xs (12px floor, tabular-nums)",
    sampleEn: "CS 204 · 04:12 / 18:30 · O(n log n)",
    sampleAr: "CS 204 · 04:12 / 18:30 · O(n log n)",
    className: "font-mono text-xs font-medium tabular-nums",
  },
] as const

/** Isolated media HUD preview with data-overlay-hud so tracks stay dark-contrast in Light & Dark. */
function MediaOverlayPreview() {
  const [playing, setPlaying] = useState(false)
  const [seek, setSeek] = useState<number[]>([34])
  const [volume, setVolume] = useState<number[]>([78])

  return (
    <div className="flex h-36 flex-col items-center justify-end rounded-lg border border-border bg-[var(--stage)] p-3">
      <div
        data-overlay-hud=""
        className="flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-1.5"
        style={{
          backgroundColor: "var(--overlay-bg)",
          borderColor: "var(--overlay-bd)",
          color: "var(--overlay-fg)",
          boxShadow: "var(--overlay-shadow)",
        }}
      >
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause preview" : "Play preview"}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-[var(--overlay-bd)] bg-transparent text-[var(--overlay-fg)] transition-colors hover:border-[var(--overlay-bd-hover)] hover:bg-[var(--overlay-bg-hover)] focus-visible:ring-2 focus-visible:ring-[var(--overlay-ring)] focus-visible:outline-none"
        >
          {playing ? (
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
            value={seek}
            onValueChange={setSeek}
            max={100}
            step={0.5}
            aria-label="Media seek preview"
          />
        </div>
        <Volume2 className="size-4 shrink-0 opacity-85" aria-hidden="true" />
        <div dir="ltr" className="w-16">
          <Slider
            value={volume}
            onValueChange={setVolume}
            max={100}
            step={1}
            aria-label="Media volume preview"
          />
        </div>
      </div>
    </div>
  )
}

export function Section2TokensAndType({ isAr }: { isAr: boolean }) {
  return (
    <section id="section-2" className="scroll-mt-20 space-y-8">
      <SectionHeader
        eyebrow="Section 2 / Token Contract, Typography & Directionality"
        title={isAr ? "2. الرموز اللونية والطباعة والاتجاه" : "2. Tokens, Typography & Directionality"}
        description={
          isAr
            ? "مقارنة رموز الوضع الفاتح والداكن مع ضمان تباين واضح بين الأسطح، امتدادات تريليس الدلالية، أوزان الخطوط، ومقياس الحواف المعتمد."
            : "Core shadcn/ui palette with distinct surface luminance steps (2.1), Trillis semantic extensions (2.2), and verbose typography, RTL isolation, and squircley border-radius contract (2.3)."
        }
        info="Light & Dark token boards are pinned to their native #eeedf3 / #11111a canvases so contrast is always accurate regardless of the active page theme."
      />

      {/* 2.1 Core shadcn/ui CSS Variables */}
      <div className="space-y-3">
        <h3 dir="auto" className="font-display text-lg font-semibold text-foreground">
          {isAr ? "2.1 متغيرات shadcn/ui الأساسية" : "2.1 Core shadcn/ui Variables"}
        </h3>
        <div className="grid gap-4 xl:grid-cols-2">
          {/* Forced Light Board */}
          <div className="space-y-3 rounded-xl border border-[#d2cfe0] bg-[#eeedf3] p-4 text-[#18171f]">
            <div className="flex items-center justify-between" dir="ltr">
              <span className="font-display text-sm font-semibold">
                Light Palette (<code className="font-mono text-xs">:root</code>)
              </span>
              <span className="font-mono text-xs text-[#545063]">canvas #eeedf3</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CORE_SHADCN_SWATCHES.map((swatch) => (
                <div
                  key={`light-${swatch.name}`}
                  className="overflow-hidden rounded-lg border border-[#d2cfe0] bg-[#fbfbfd]"
                >
                  <div
                    className="flex h-11 items-end justify-between border-b border-[#d2cfe0] px-2 py-1.5"
                    style={{ backgroundColor: swatch.lightHex, color: swatch.lightFg }}
                  >
                    {swatch.lightFg && (
                      <span className="font-mono text-xs font-medium" dir="ltr">
                        Aa
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5 p-2" dir="ltr">
                    <p className="truncate font-mono text-xs font-medium text-[#18171f]">
                      {swatch.name}
                    </p>
                    <p className="font-mono text-xs text-[#545063]">{swatch.lightHex}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Forced Dark Board */}
          <div className="space-y-3 rounded-xl border border-[#3a374b] bg-[#11111a] p-4 text-[#f5f3fa]">
            <div className="flex items-center justify-between" dir="ltr">
              <span className="font-display text-sm font-semibold">
                Dark Palette (<code className="font-mono text-xs">.dark</code>)
              </span>
              <span className="font-mono text-xs text-[#c4bfd3]">canvas #11111a</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CORE_SHADCN_SWATCHES.map((swatch) => (
                <div
                  key={`dark-${swatch.name}`}
                  className="overflow-hidden rounded-lg border border-[#3a374b] bg-[#191924]"
                >
                  <div
                    className="flex h-11 items-end justify-between border-b border-[#3a374b] px-2 py-1.5"
                    style={{ backgroundColor: swatch.darkHex, color: swatch.darkFg }}
                  >
                    {swatch.darkFg && (
                      <span className="font-mono text-xs font-medium" dir="ltr">
                        Aa
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5 p-2" dir="ltr">
                    <p className="truncate font-mono text-xs font-medium text-[#f5f3fa]">
                      {swatch.name}
                    </p>
                    <p className="font-mono text-xs text-[#c4bfd3]">{swatch.darkHex}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2.2 Trillis Extension Tokens */}
      <div className="space-y-6">
        <h3 dir="auto" className="font-display text-lg font-semibold text-foreground">
          {isAr ? "2.2 رموز تريليس الدلالية الإضافية" : "2.2 Trillis Extension Tokens"}
        </h3>

        {/* 3-Tier Syllabus Accents (focus rings unified on standard --ring) */}
        <div className="grid gap-3 md:grid-cols-3">
          {TIER_TONES.map((tier) => {
            const Icon = tier.icon
            return (
              <div
                key={tier.id}
                className="flex items-center gap-2.5 rounded-lg border p-4"
                style={{
                  backgroundColor: `var(${tier.bgVar})`,
                  color: `var(${tier.fgVar})`,
                  borderColor: `var(${tier.bdVar})`,
                }}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-display text-base font-semibold">
                    {isAr ? tier.labelAr : tier.label}
                  </p>
                  <p className="font-mono text-xs" dir="ltr">
                    {tier.tokenPrefix}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* 4 Study Statuses + 4 Feedback Tones */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle dir="auto" className="font-display text-base">
                {isAr ? "حالات الدراسة الأربع" : "4 Study Statuses"}
              </CardTitle>
              <CardDescription dir="ltr">
                <code className="font-mono">--status-&#123;todo,learning,done,skipped&#125;-*</code>
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5">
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
                      <p className="text-sm font-medium">{isAr ? st.labelAr : st.label}</p>
                      <p className="truncate font-mono text-xs" dir="ltr">
                        {st.id}
                      </p>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle dir="auto" className="font-display text-base">
                {isAr ? "تنبيهات التغذية الراجعة" : "Feedback Banners & Aliases"}
              </CardTitle>
              <CardDescription dir="auto">
                {isAr
                  ? "تعيد المعلومة استخدام رموز التعلم، ويعيد النجاح استخدام رموز الإكمال."
                  : "Info reuses --status-learning-*; Success reuses --status-done-*."}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5">
              {FEEDBACK_TONES.map((fb) => {
                const Icon = fb.icon
                return (
                  <div
                    key={fb.id}
                    className="flex items-center gap-2.5 rounded-lg border p-3"
                    style={{
                      backgroundColor: `var(${fb.bgVar})`,
                      color: `var(${fb.fgVar})`,
                      borderColor: `var(${fb.bdVar})`,
                    }}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{isAr ? fb.labelAr : fb.label}</p>
                      <p className="truncate font-mono text-xs" dir="ltr">
                        {fb.id}
                      </p>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>

        {/* Unified Progress Bars (Segmented & Continuous) + Dark-Stage Media HUD */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle dir="auto" className="font-display text-base">
                {isAr
                  ? "أشرطة التقدم الموحدة (h-1.5 · --primary)"
                  : "Unified Progress Bars (h-1.5 · --primary)"}
              </CardTitle>
              <CardDescription dir="auto">
                {isAr
                  ? "يتشارك الشريط المقسّم والمستمر نفس الارتفاع h-1.5 واللون --primary، مع أخضر متوازن للإكمال (#16a34a فاتح / #22c55e داكن)."
                  : "Segmented chapter progress and stock Progress share h-1.5, bg-muted, and --primary (#7c3aed), plus balanced --progress-done (#16a34a Light / #22c55e Dark)."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>{isAr ? "مساق قيد الدراسة (مقسّم)" : "In-Progress Course (Segmented)"}</span>
                  <span className="font-mono tabular-nums" dir="ltr">
                    5 / 8
                  </span>
                </div>
                <div className="flex h-1.5 gap-1">
                  {[
                    "var(--primary)",
                    "var(--primary)",
                    "var(--primary)",
                    "var(--primary)",
                    "var(--primary)",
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
                  <span>{isAr ? "مكتمل 100% (مقسّم)" : "100% Complete (Segmented)"}</span>
                  <span className="font-mono tabular-nums" dir="ltr">
                    8 / 8
                  </span>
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

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>{isAr ? "تقدم مستمر (نسخ احتياطي)" : "Continuous Progress (ZIP / Backup)"}</span>
                  <span className="font-mono tabular-nums" dir="ltr">
                    62%
                  </span>
                </div>
                <Progress value={62} aria-label="Backup progress" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle dir="auto" className="font-display text-base">
                {isAr ? "شريط تحكم الوسائط الداكن (--overlay-*)" : "Dark-Stage --overlay-* HUD"}
              </CardTitle>
              <CardDescription dir="auto">
                {isAr
                  ? "مسار التمرير المعزول يحافظ على تباينه الداكن في الوضعين الفاتح والداكن دون أي تأخير."
                  : "Isolated slider state with dark-HUD track contrast in both Light and Dark themes."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MediaOverlayPreview />
            </CardContent>
          </Card>
        </div>

        {/* 12-Kind Resource Taxonomy */}
        <Card>
          <CardHeader>
            <CardTitle dir="auto" className="font-display text-base">
              {isAr ? "تصنيف المصادر الاثني عشر (--res-*)" : "12-Kind Resource Taxonomy (--res-*)"}
            </CardTitle>
            <CardDescription dir="auto">
              {isAr
                ? "شارات rounded-sm متناسقة مع أيقونات Lucide."
                : "Squircley rounded-sm (6px) badges paired with Lucide icons."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {RESOURCE_KINDS.map((res) => {
              const Icon = res.icon
              return (
                <Badge
                  key={res.kind}
                  className="gap-1.5 border-transparent px-2 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor: `var(${res.bgVar})`,
                    color: `var(${res.fgVar})`,
                  }}
                >
                  <Icon className="size-3" aria-hidden="true" />
                  <span>{isAr ? res.labelAr : res.label}</span>
                </Badge>
              )
            })}
          </CardContent>
        </Card>
      </div>

      {/* 2.3 Typography, Directionality & Radii */}
      <div className="space-y-6">
        <h3 dir="auto" className="font-display text-lg font-semibold text-foreground">
          {isAr
            ? "2.3 الطباعة والاتجاه وعقد الحواف"
            : "2.3 Typography, Directionality & Border-Radius Contract"}
        </h3>

        {/* Font Role & Weight Parity Matrix */}
        <Card>
          <CardHeader>
            <CardTitle dir="auto" className="font-display text-base">
              {isAr
                ? "سلم الخطوط وتكافؤ الأوزان بين الإنجليزية والعربية"
                : "Type Scale & English ↔ Arabic Weight Parity"}
            </CardTitle>
            <CardDescription dir="ltr">
              <code className="font-mono">DM Sans</code> ↔{" "}
              <code className="font-mono">Alan Sans</code> ·{" "}
              <code className="font-mono">Fredoka</code> ↔{" "}
              <code className="font-mono">Rubik</code> ·{" "}
              <code className="font-mono">Cascadia Mono</code> (12px floor)
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {FONT_ROLES.map((row) => (
              <div key={row.role} className="space-y-2 py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground" dir="ltr">
                  <span className="font-medium text-foreground">{row.role}</span>
                  <Badge variant="secondary" className="font-mono">
                    {row.enFont} / {row.arFont}
                  </Badge>
                  <Badge variant="outline" className="font-mono">
                    {row.weight}
                  </Badge>
                  <span className="font-mono">{row.size}</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <p className={row.className} dir="ltr" lang="en">
                    {row.sampleEn}
                  </p>
                  <p className={row.className} dir="rtl" lang="ar">
                    {row.sampleAr}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Mixed-Direction Isolation + Border Radius Scale */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle dir="auto" className="font-display text-base">
                {isAr ? "عزل الاتجاه المختلط وعكس الأيقونات" : "Mixed-Direction Isolation & Icon Mirroring"}
              </CardTitle>
              <CardDescription dir="auto">
                {isAr
                  ? "عزل النصوص البرمجية والتواريخ بـ dir=\"ltr\" والنصوص الحرة بـ dir=\"auto\"."
                  : 'dir="auto" user prose, dir="ltr" technical literals, rtl:rotate-180 directional icons.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="space-y-2.5 rounded-lg border border-border bg-muted/40 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className="bg-[var(--solid-bg)] font-mono text-[var(--on-ink)]"
                    dir="ltr"
                  >
                    CS 204
                  </Badge>
                  <span dir="auto" className="font-medium text-foreground">
                    {isAr
                      ? "خوارزميات الأشجار الثنائية (AVL Trees)"
                      : "Balanced Trees & Asymptotic Bounds"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span dir="ltr" className="font-mono">
                    21 / 12 / 2026
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <span dir="ltr">W1</span>
                    <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                    <span dir="ltr">W4</span>
                  </span>
                  <Kbd dir="ltr">
                    <CommandIcon className="size-3" aria-hidden="true" />
                    <span>k</span>
                  </Kbd>
                  <a
                    href="#section-2"
                    onClick={(e) => e.preventDefault()}
                    className="trillis-prose-link font-medium text-[var(--brand)]"
                  >
                    {isAr ? "رابط نصي متقطع" : "Prose dashed link"}
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle dir="auto" className="font-display text-base">
                {isAr ? "مقياس الحواف (radix-nova)" : "Border-Radius Contract (radix-nova)"}
              </CardTitle>
              <CardDescription dir="auto">
                {isAr
                  ? "اعتماد حواف radix-nova الأصلية مع rounded-sm للشارات."
                  : "Stock --radius: 0.625rem scale with squircley rounded-sm (6px) badges."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {RADIUS_AUDIT.map((r) => (
                <div
                  key={r.token}
                  dir="ltr"
                  className="flex items-center gap-3 rounded-lg border border-border/70 p-2 text-start"
                >
                  <span
                    className={`size-8 shrink-0 border border-border bg-muted ${r.className}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="font-mono text-xs font-medium text-foreground">
                        {r.token}
                      </code>
                      <span className="font-mono text-xs text-muted-foreground">
                        {r.cssVar}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.usage}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}
