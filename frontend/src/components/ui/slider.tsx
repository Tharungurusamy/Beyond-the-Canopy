import type { ComponentProps } from "react"
import { cn } from "cn"
import { Slider as SliderPrimitive } from "radix-ui"

/** One thumb. `aria-label` names it. */
function Slider({ className, "aria-label": label, ...props }: ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn("relative flex h-6 w-full touch-none items-center select-none data-disabled:opacity-50 pointer-coarse:h-11", className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1 w-full grow cursor-pointer overflow-hidden rounded-full bg-overlay">
        <SliderPrimitive.Range className="absolute h-full bg-ink-secondary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={label}
        className="focus-ring block size-4 cursor-grab rounded-full border border-line-hover bg-ink transition-transform duration-150 ease-out hover:scale-110 active:scale-95 active:cursor-grabbing"
      />
    </SliderPrimitive.Root>
  )
}

export { Slider }
