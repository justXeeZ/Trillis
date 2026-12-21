import type { ReactNode } from "react"
import { Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface InfoPopoverProps {
  /** Accessible label for the icon trigger button */
  label: string
  /** Clarification content rendered inside the popover */
  children: ReactNode
  /** Preferred alignment relative to the trigger */
  align?: "start" | "center" | "end"
  className?: string
  contentClassName?: string
}

/**
 * Canonical Trillis <InfoPopover> wrapper.
 * Strictly composed from stock shadcn/ui Popover + Button (ghost, icon-xs)
 * + lucide-react Info icon — zero custom 14px circle or baseline hack.
 */
export function InfoPopover({
  label,
  children,
  align = "center",
  className,
  contentClassName,
}: InfoPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={label}
          className={cn(
            "text-muted-foreground hover:text-foreground",
            className
          )}
        >
          <Info aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className={cn("w-64 text-xs leading-relaxed", contentClassName)}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
