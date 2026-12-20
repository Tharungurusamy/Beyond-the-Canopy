import type { ComponentProps } from "react"
import { cn } from "cn"
import { Slot } from "radix-ui"

/** `interactive` adds hover, focus and active states. Pair it with `asChild` and a link or button. */
function Card({
  className,
  interactive = false,
  asChild = false,
  ...props
}: ComponentProps<"div"> & { interactive?: boolean; asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div"
  return (
    <Comp
      data-slot="card"
      className={cn(
        "block min-w-0 rounded-card border border-line bg-surface p-5 text-left shadow-edge",
        interactive &&
          "focus-ring transition duration-150 ease-out hover:border-line-hover hover:bg-raised active:scale-[0.99] active:bg-surface",
        className
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("mb-4 flex flex-col gap-1", className)} {...props} />
}

function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 data-slot="card-title" className={cn("text-lg text-ink", className)} {...props} />
}

function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("text-sm text-ink-secondary", className)} {...props} />
}

function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("mt-5 flex items-center gap-2", className)} {...props} />
}

export { Card, CardHeader, CardTitle, CardDescription, CardFooter }
