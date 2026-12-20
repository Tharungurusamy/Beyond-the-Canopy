import type { ReactNode } from "react"
import { cn } from "cn"

/** A name and a value over a thin bar. `value` is 0 to 1, or null when there is nothing to measure. */
export function Meter({ label, aside, value, fill = "bg-ink-secondary", children }: { label: ReactNode; aside: ReactNode; value: number | null; fill?: string; children?: ReactNode }) {
  return (
    <li>
      <div className="flex min-h-6 items-center justify-between gap-3 text-sm">
        <span className="min-w-0 text-ink">{label}</span>
        <span className="shrink-0">{aside}</span>
      </div>
      <div className={cn("relative mt-1.5 h-2 overflow-hidden rounded-full", value === null ? "border border-dashed border-line-hover" : "bg-overlay")}>
        {value !== null && (
          <div className={cn("h-full origin-left animate-grow rounded-full", fill)} style={{ width: `${Math.max(value * 100, 1)}%` }} />
        )}
        {children}
      </div>
    </li>
  )
}
