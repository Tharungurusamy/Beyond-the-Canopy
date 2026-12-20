import type { ComponentProps } from "react"
import { cn } from "cn"

/** Light sweep shared by every loading shape. */
export const shimmer =
  "relative overflow-hidden after:absolute after:inset-0 after:animate-shimmer after:bg-linear-to-r after:from-transparent after:via-line-hover after:to-transparent"

function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="skeleton" aria-hidden className={cn("rounded-tag bg-overlay", shimmer, className)} {...props} />
}

export { Skeleton }
