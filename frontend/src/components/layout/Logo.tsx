import { cn } from "cn"
import { Leaf } from "lucide-react"

/** The leaf sits in a 40px box so it lines up with the sidebar icons. */
export function Logo({ collapsed = false, className }: { collapsed?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center text-lg font-semibold tracking-[-0.02em] text-ink", className)}>
      <span className="grid size-10 shrink-0 place-items-center">
        <Leaf aria-hidden className="size-5 text-moss" />
      </span>
      <span className={cn("transition-opacity duration-150 ease-out", collapsed && "opacity-0")}>CanopyIQ</span>
    </span>
  )
}
