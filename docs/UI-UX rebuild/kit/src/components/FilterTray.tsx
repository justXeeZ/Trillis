import { RadioGroup as RadioGroupPrimitive } from "radix-ui"
import {
  tabsListVariants,
  tabsTriggerVariants,
} from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export interface FilterOption<T extends string> {
  value: T
  label: string
}

interface FilterTrayProps<T extends string> {
  options: FilterOption<T>[]
  value: T
  onValueChange: (value: T) => void
  orientation?: "horizontal" | "vertical"
  ariaLabel: string
  className?: string
}

/**
 * Accessible Horizontal Filter Tray & Vertical Filter Rail.
 * Shares tabsListVariants({ variant: "solid" }) & tabsTriggerVariants() directly
 * from stock shadcn/ui tabs.tsx so geometry, padding (px-3), and radii are 100%
 * identical to stock Tabs, while using Radix RadioGroup semantics so filter controls
 * never emit broken aria-controls references to non-existent tabpanels.
 */
export function FilterTray<T extends string>({
  options,
  value,
  onValueChange,
  orientation = "horizontal",
  ariaLabel,
  className,
}: FilterTrayProps<T>) {
  return (
    <div
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex",
        orientation === "vertical" ? "w-full flex-col" : "w-fit",
        className
      )}
    >
      <RadioGroupPrimitive.Root
        aria-label={ariaLabel}
        orientation={orientation}
        value={value}
        onValueChange={(next) => onValueChange(next as T)}
        data-slot="tabs-list"
        data-variant="solid"
        className={cn(tabsListVariants({ variant: "solid" }))}
      >
        {options.map((opt) => {
          const isActive = opt.value === value
          return (
            <RadioGroupPrimitive.Item
              key={opt.value}
              value={opt.value}
              data-slot="tabs-trigger"
              data-state={isActive ? "active" : "inactive"}
              data-active={isActive ? "true" : undefined}
              className={cn(
                tabsTriggerVariants(),
                isActive &&
                  "bg-[var(--solid-bg)] text-[var(--on-ink)] shadow-sm hover:text-[var(--on-ink)] dark:border-transparent dark:bg-[var(--solid-bg)] dark:text-[var(--on-ink)] dark:hover:text-[var(--on-ink)]"
              )}
            >
              {opt.label}
            </RadioGroupPrimitive.Item>
          )
        })}
      </RadioGroupPrimitive.Root>
    </div>
  )
}
