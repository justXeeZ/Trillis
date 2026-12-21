import type { LucideIcon } from "lucide-react"
import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  FileText,
  FlaskConical,
  GraduationCap,
  Headphones,
  Image,
  Info,
  Library,
  ListVideo,
  NotebookText,
  OctagonAlert,
  Paperclip,
  Presentation,
  ShieldCheck,
  Square,
  SquareCheck,
  SquareSlash,
  Video,
} from "lucide-react"

export interface SwatchToken {
  name: string
  role: string
  cssVar: string
  fgVar?: string
  lightHex: string
  darkHex: string
  lightFg?: string
  darkFg?: string
}

export const CORE_SHADCN_SWATCHES: SwatchToken[] = [
  { name: "--background", role: "App canvas", cssVar: "--background", fgVar: "--foreground", lightHex: "#eeedf3", darkHex: "#11111a", lightFg: "#18171f", darkFg: "#f5f3fa" },
  { name: "--card", role: "Cards & top bar", cssVar: "--card", fgVar: "--card-foreground", lightHex: "#fbfbfd", darkHex: "#191924", lightFg: "#18171f", darkFg: "#f5f3fa" },
  { name: "--popover", role: "Floating menus & dialogs", cssVar: "--popover", fgVar: "--popover-foreground", lightHex: "#ffffff", darkHex: "#20202e", lightFg: "#18171f", darkFg: "#f5f3fa" },
  { name: "--secondary / --muted", role: "Inset tray surface", cssVar: "--muted", fgVar: "--muted-foreground", lightHex: "#e2e0eb", darkHex: "#2d2c3f", lightFg: "#545063", darkFg: "#c4bfd3" },
  { name: "--primary", role: "Signature purple CTA", cssVar: "--primary", fgVar: "--primary-foreground", lightHex: "#7c3aed", darkHex: "#7c3aed", lightFg: "#ffffff", darkFg: "#ffffff" },
  { name: "--accent", role: "Soft violet wash", cssVar: "--accent", fgVar: "--accent-foreground", lightHex: "#f5f3ff", darkHex: "#302448", lightFg: "#5b21b6", darkFg: "#c4b5fd" },
  { name: "--destructive", role: "Solid destructive CTA", cssVar: "--destructive", fgVar: "--destructive-foreground", lightHex: "#dc2626", darkHex: "#dc2626", lightFg: "#ffffff", darkFg: "#ffffff" },
  { name: "--solid-bg", role: "Inverted solid ink", cssVar: "--solid-bg", fgVar: "--on-ink", lightHex: "#18171f", darkHex: "#f5f3fa", lightFg: "#ffffff", darkFg: "#191923" },
  { name: "--hero", role: "Hero brand wash", cssVar: "--hero", fgVar: "--foreground", lightHex: "#f5f3ff", darkHex: "#251d36", lightFg: "#18171f", darkFg: "#f5f3fa" },
  { name: "--stage", role: "Media viewer stage", cssVar: "--stage", fgVar: "--foreground", lightHex: "#e4e3ec", darkHex: "#0c0c13", lightFg: "#18171f", darkFg: "#f5f3fa" },
  { name: "--border", role: "Structural hairline", cssVar: "--border", lightHex: "#d2cfe0", darkHex: "#3a374b" },
  { name: "--input", role: "Form control border (>=3:1)", cssVar: "--input", lightHex: "#8f89a1", darkHex: "#6e6985" },
  { name: "--ring", role: "Keyboard focus ring", cssVar: "--ring", lightHex: "#7c3aed", darkHex: "#a78bfa" },
]

export interface SemanticTone {
  id: string
  label: string
  labelAr: string
  tokenPrefix: string
  bgVar: string
  fgVar: string
  bdVar: string
  focusVar?: string
  icon: LucideIcon
}

export const TIER_TONES: SemanticTone[] = [
  {
    id: "chapter",
    label: "Chapter",
    labelAr: "فصل",
    tokenPrefix: "--tier-chapter-*",
    bgVar: "--tier-chapter-bg",
    fgVar: "--tier-chapter-fg",
    bdVar: "--tier-chapter-bd",
    icon: Library,
  },
  {
    id: "lesson",
    label: "Lesson",
    labelAr: "درس",
    tokenPrefix: "--tier-lesson-*",
    bgVar: "--tier-lesson-bg",
    fgVar: "--tier-lesson-fg",
    bdVar: "--tier-lesson-bd",
    icon: NotebookText,
  },
  {
    id: "supplement",
    label: "Supplement",
    labelAr: "ملحق",
    tokenPrefix: "--tier-supplement-*",
    bgVar: "--tier-supplement-bg",
    fgVar: "--tier-supplement-fg",
    bdVar: "--tier-supplement-bd",
    icon: Paperclip,
  },
]

export const STUDY_STATUS_TONES: SemanticTone[] = [
  {
    id: "todo",
    label: "Todo",
    labelAr: "قيد الانتظار",
    tokenPrefix: "--status-todo-*",
    bgVar: "--status-todo-bg",
    fgVar: "--status-todo-fg",
    bdVar: "--status-todo-bd",
    icon: Square,
  },
  {
    id: "learning",
    label: "Learning",
    labelAr: "قيد الدراسة",
    tokenPrefix: "--status-learning-*",
    bgVar: "--status-learning-bg",
    fgVar: "--status-learning-fg",
    bdVar: "--status-learning-bd",
    icon: BookOpen,
  },
  {
    id: "done",
    label: "Done",
    labelAr: "مكتمل",
    tokenPrefix: "--status-done-*",
    bgVar: "--status-done-bg",
    fgVar: "--status-done-fg",
    bdVar: "--status-done-bd",
    icon: SquareCheck,
  },
  {
    id: "skipped",
    label: "Skipped",
    labelAr: "متجاوز",
    tokenPrefix: "--status-skipped-*",
    bgVar: "--status-skipped-bg",
    fgVar: "--status-skipped-fg",
    bdVar: "--status-skipped-bd",
    icon: SquareSlash,
  },
]

export const FEEDBACK_TONES: SemanticTone[] = [
  {
    id: "info",
    label: "Info",
    labelAr: "معلومة",
    tokenPrefix: "--feedback-info-* (→ learning)",
    bgVar: "--feedback-info-bg",
    fgVar: "--feedback-info-fg",
    bdVar: "--feedback-info-bd",
    icon: Info,
  },
  {
    id: "warning",
    label: "Warning",
    labelAr: "تنبيه",
    tokenPrefix: "--feedback-warning-*",
    bgVar: "--feedback-warning-bg",
    fgVar: "--feedback-warning-fg",
    bdVar: "--feedback-warning-bd",
    icon: AlertTriangle,
  },
  {
    id: "danger",
    label: "Danger",
    labelAr: "خطر",
    tokenPrefix: "--feedback-danger-*",
    bgVar: "--feedback-danger-bg",
    fgVar: "--feedback-danger-fg",
    bdVar: "--feedback-danger-bd",
    icon: OctagonAlert,
  },
  {
    id: "success",
    label: "Success",
    labelAr: "نجاح",
    tokenPrefix: "--feedback-success-* (→ done)",
    bgVar: "--feedback-success-bg",
    fgVar: "--feedback-success-fg",
    bdVar: "--feedback-success-bd",
    icon: SquareCheck,
  },
]

export interface ResourceKindMeta {
  kind: string
  label: string
  labelAr: string
  bgVar: string
  fgVar: string
  icon: LucideIcon
}

export const RESOURCE_KINDS: ResourceKindMeta[] = [
  { kind: "slides", label: "Slides", labelAr: "شرائح", bgVar: "--res-slides-bg", fgVar: "--res-slides-fg", icon: Presentation },
  { kind: "video", label: "Video", labelAr: "فيديو", bgVar: "--res-video-bg", fgVar: "--res-video-fg", icon: Video },
  { kind: "audio", label: "Audio", labelAr: "صوت", bgVar: "--res-audio-bg", fgVar: "--res-audio-fg", icon: Headphones },
  { kind: "image", label: "Image", labelAr: "صورة", bgVar: "--res-image-bg", fgVar: "--res-image-fg", icon: Image },
  { kind: "playlist", label: "Playlist", labelAr: "قائمة تشغيل", bgVar: "--res-playlist-bg", fgVar: "--res-playlist-fg", icon: ListVideo },
  { kind: "lab", label: "Lab", labelAr: "مختبر", bgVar: "--res-lab-bg", fgVar: "--res-lab-fg", icon: FlaskConical },
  { kind: "document", label: "Document", labelAr: "مستند", bgVar: "--res-document-bg", fgVar: "--res-document-fg", icon: FileText },
  { kind: "textbook", label: "Textbook", labelAr: "كتاب دراسي", bgVar: "--res-textbook-bg", fgVar: "--res-textbook-fg", icon: BookMarked },
  { kind: "course", label: "Course", labelAr: "مساق", bgVar: "--res-course-bg", fgVar: "--res-course-fg", icon: GraduationCap },
  { kind: "official", label: "Official", labelAr: "مرجع رسمي", bgVar: "--res-official-bg", fgVar: "--res-official-fg", icon: ShieldCheck },
  { kind: "exam", label: "Exam", labelAr: "اختبار", bgVar: "--res-exam-bg", fgVar: "--res-exam-fg", icon: ClipboardCheck },
  { kind: "assignment", label: "Assignment", labelAr: "واجب", bgVar: "--res-assignment-bg", fgVar: "--res-assignment-fg", icon: ClipboardList },
]
