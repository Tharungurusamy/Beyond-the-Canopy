import type { ComponentProps } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-control border text-sm font-medium whitespace-nowrap transition duration-150 ease-out select-none active:scale-[0.98] disabled:pointer-events-none disabled:border-line disabled:bg-raised disabled:text-ink-muted disabled:shadow-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "border-transparent bg-moss text-on-moss shadow-edge [--edge:var(--line-hover)] hover:bg-moss-hover active:bg-moss-active",
        secondary:
          "border-line bg-raised text-ink shadow-edge hover:border-line-hover hover:bg-overlay active:bg-surface",
        toggle:
          "border-line bg-transparent text-ink-secondary hover:border-line-hover hover:text-ink active:bg-raised aria-pressed:border-line-hover aria-pressed:bg-overlay aria-pressed:text-ink",
        ghost:
          "border-transparent text-ink-secondary hover:bg-overlay hover:text-ink active:bg-raised",
      },
      size: {
        sm: "h-8 px-3 pointer-coarse:min-h-11",
        md: "h-9 px-4 pointer-coarse:min-h-11",
        lg: "h-11 px-5",
        icon: "size-9 pointer-coarse:size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button"
  return (
    <Comp
      data-slot="button"
      {...(asChild ? {} : { type: "button" as const })}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
