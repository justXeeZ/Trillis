import { InfoPopover } from "@/components/InfoPopover"

export type SectionId =
  | "section-1"
  | "section-2"
  | "section-3"
  | "section-4"
  | "section-5"

interface SectionHeaderProps {
  eyebrow: string
  title: string
  description: string
  info?: string
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  info,
}: SectionHeaderProps) {
  return (
    <div className="space-y-1.5">
      <p
        dir="ltr"
        className="w-fit font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase"
      >
        {eyebrow}
      </p>
      <div className="flex items-center gap-1.5">
        <h2
          dir="auto"
          className="font-display text-2xl font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        {info && <InfoPopover label={`${title} details`}>{info}</InfoPopover>}
      </div>
      <p dir="auto" className="max-w-2xl text-sm text-muted-foreground">
        {description}
      </p>
    </div>
  )
}
