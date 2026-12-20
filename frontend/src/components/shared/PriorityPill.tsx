import { cn } from "cn"
import { ChevronDown, ChevronsUp, ChevronUp } from "lucide-react"
import type { Priority } from "@/api/types"

const PRIORITIES = {
  high: { label: "High priority", Icon: ChevronsUp, className: "border-transparent bg-ink text-canvas" },
  medium: { label: "Medium priority", Icon: ChevronUp, className: "border-line-hover bg-overlay text-ink" },
  low: { label: "Low priority", Icon: ChevronDown, className: "border-line text-ink-secondary" },
}

/** Weight carries urgency, not hue, so priority never reads as an outcome. */
export function PriorityPill({ priority, className }: { priority: Priority; className?: string }) {
  const { label, Icon, className: tone } = PRIORITIES[priority]
  return (
    <span
      className={cn(
        "inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-full border pr-2.5 pl-1.5 text-xs font-medium whitespace-nowrap",
        tone,
        className
      )}
    >
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  )
}
