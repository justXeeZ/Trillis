import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  count?: number
  icon?: ReactNode
}

interface SlidingSegmentedTrayProps<T extends string> {
  options: SegmentedOption<T>[]
  value: T
  onValueChange: (value: T) => void
  orientation?: "horizontal" | "vertical"
  ariaLabel: string
  className?: string
}

interface IndicatorRect {
  left: number
  top: number
  width: number
  height: number
  ready: boolean
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  return reduced
}

/**
 * Signature Trillis Segmented Filter Tray & Vertical Rail.
 * Built on real shadcn/ui ToggleGroup with an RTL-safe sliding --solid-bg
 * indicator driven by ResizeObserver + getBoundingClientRect().
 * Uses transform translate3d() relative to the tray's physical left/top so it
 * slides accurately in both LTR and RTL without layout thrash.
 */
export function SlidingSegmentedTray<T extends string>({
  options,
  value,
  onValueChange,
  orientation = "horizontal",
  ariaLabel,
  className,
}: SlidingSegmentedTrayProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map())
  const reducedMotion = usePrefersReducedMotion()
  const [rect, setRect] = useState<IndicatorRect>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  })
  const [shouldAnimate, setShouldAnimate] = useState(false)

  const measure = useCallback(() => {
    const container = containerRef.current
    const activeEl = itemRefs.current.get(value)
    if (!container || !activeEl) return

    const cRect = container.getBoundingClientRect()
    const aRect = activeEl.getBoundingClientRect()

    // Account for container border so left/top match the padding-box origin.
    const left = aRect.left - cRect.left - container.clientLeft
    const top = aRect.top - cRect.top - container.clientTop

    setRect((prev) => {
      if (
        prev.ready &&
        Math.abs(prev.left - left) < 0.25 &&
        Math.abs(prev.top - top) < 0.25 &&
        Math.abs(prev.width - aRect.width) < 0.25 &&
        Math.abs(prev.height - aRect.height) < 0.25
      ) {
        return prev
      }
      return {
        left,
        top,
        width: aRect.width,
        height: aRect.height,
        ready: true,
      }
    })
  }, [value])

  // Re-measure whenever value, options, orientation, or dir changes.
  useLayoutEffect(() => {
    measure()
    // Enable animation strictly after the first settled measurement.
    const id = requestAnimationFrame(() => setShouldAnimate(true))
    return () => cancelAnimationFrame(id)
  }, [measure, options, orientation])

  // Track container/item resizes (including font swaps and LTR↔RTL flips).
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const ro = new ResizeObserver(() => measure())
    ro.observe(container)
    itemRefs.current.forEach((el) => {
      if (el) ro.observe(el)
    })

    const mo = new MutationObserver(() => {
      setShouldAnimate(false)
      measure()
      requestAnimationFrame(() => setShouldAnimate(true))
    })
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dir", "lang"],
    })

    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [measure, options])

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative inline-flex rounded-lg border border-border bg-muted p-[3px]",
        orientation === "vertical" && "flex w-full flex-col items-stretch",
        className
      )}
    >
      {/* Sliding --solid-bg indicator positioned in physical viewport coords */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-0 left-0 rounded-md bg-[var(--solid-bg)] shadow-sm",
          !rect.ready && "opacity-0",
          shouldAnimate && !reducedMotion
            ? "transition-[transform,width,height,opacity] duration-[220ms] [transition-timing-function:var(--ease-trillis)]"
            : "transition-none"
        )}
        style={{
          transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
        }}
      />

      <ToggleGroup
        type="single"
        orientation={orientation}
        value={value}
        aria-label={ariaLabel}
        spacing={0}
        onValueChange={(next) => {
          // Keep one option active like a true segmented control.
          if (next) onValueChange(next as T)
        }}
        className={cn(
          "relative z-10 w-full gap-0.5 bg-transparent",
          orientation === "vertical" ? "flex-col items-stretch" : "flex-row items-center"
        )}
      >
        {options.map((option) => {
          const isActive = option.value === value
          return (
            <ToggleGroupItem
              key={option.value}
              value={option.value}
              ref={(el) => {
                itemRefs.current.set(option.value, el)
              }}
              className={cn(
                "h-7 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors duration-[140ms] [transition-timing-function:var(--ease-trillis)] hover:bg-transparent aria-pressed:bg-transparent data-[state=on]:bg-transparent",
                orientation === "vertical" && "h-8 w-full justify-between px-3",
                isActive
                  ? "text-[var(--on-ink)] hover:text-[var(--on-ink)] data-[state=on]:text-[var(--on-ink)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                {option.icon}
                <span>{option.label}</span>
              </span>
              {typeof option.count === "number" && (
                <span
                  className={cn(
                    "font-mono text-[12px] tabular-nums",
                    orientation === "horizontal" && "ms-1",
                    isActive ? "opacity-90" : "opacity-100"
                  )}
                >
                  {option.count}
                </span>
              )}
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </div>
  )
}
