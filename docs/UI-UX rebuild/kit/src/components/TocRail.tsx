import { cn } from "@/lib/utils"

export interface TocItem<T extends string> {
  id: T
  label: string
}

interface TocRailProps<T extends string> {
  items: TocItem<T>[]
  activeId: T
  onSelect: (id: T) => void
  ariaLabel: string
  className?: string
}

/**
 * Accessible Vertical Documentation TOC Rail.
 * Semantic <nav> + <a href="#..."> links with aria-current="location",
 * matching stock shadcn vertical Tabs (variant="solid") geometry without count clutter.
 */
export function TocRail<T extends string>({
  items,
  activeId,
  onSelect,
  ariaLabel,
  className,
}: TocRailProps<T>) {
  return (
    <nav aria-label={ariaLabel} className={className}>
      <ul className="flex h-fit w-full flex-col items-stretch rounded-lg bg-muted p-[3px] text-muted-foreground">
        {items.map((item) => {
          const isActive = item.id === activeId
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  onSelect(item.id)
                }}
                className={cn(
                  "flex h-8 w-full items-center justify-start rounded-md px-3 py-1 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                  isActive
                    ? "bg-[var(--solid-bg)] text-[var(--on-ink)] shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="truncate">{item.label}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
