import type { ComponentProps } from "react"
import { cn } from "cn"
import { Tabs as TabsPrimitive } from "radix-ui"

const Tabs = TabsPrimitive.Root

function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn("flex gap-1 overflow-x-auto border-b border-line", className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "focus-ring relative inline-flex h-10 shrink-0 items-center gap-2 rounded-control px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 ease-out focus-visible:-outline-offset-2 pointer-coarse:h-11",
        "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:scale-x-0 after:rounded-full after:bg-ink after:transition-transform after:duration-200 after:ease-out",
        "hover:text-ink active:bg-raised data-[state=active]:text-ink data-[state=active]:after:scale-x-100",
        "disabled:pointer-events-none disabled:text-ink-muted [&_svg]:size-4",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("focus-ring animate-fade-in rounded-control pt-4", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
