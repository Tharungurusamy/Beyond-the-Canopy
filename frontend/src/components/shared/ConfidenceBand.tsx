import { useState } from "react"
import { cn } from "cn"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { confidenceBand } from "@/lib/confidence"

const FILLED = { High: 3, Medium: 2, Low: 1 }

/** Band first, exact number on hover, focus or tap. Stays neutral because colour means outcome. */
export function ConfidenceBand({ value, className }: { value: number; className?: string }) {
  const [open, setOpen] = useState(false)
  const band = confidenceBand(value)
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        type="button"
        aria-label={`${band} confidence, ${value.toFixed(2)}`}
        // Radix closes on click, which would leave touch users with no way to see the number.
        onClick={(event) => {
          event.preventDefault()
          setOpen(true)
        }}
        className={cn(
          "focus-ring inline-flex h-6 items-center gap-2 rounded-tag px-1.5 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-overlay active:bg-raised",
          className
        )}
      >
        <span aria-hidden className="flex gap-0.5">
          {[1, 2, 3].map((step) => (
            <span key={step} className={cn("h-1.5 w-3 rounded-full", step <= FILLED[band] ? "bg-ink" : "bg-line-hover")} />
          ))}
        </span>
        {band}
      </TooltipTrigger>
      <TooltipContent>
        Confidence <span className="num">{value.toFixed(2)}</span>
      </TooltipContent>
    </Tooltip>
  )
}
