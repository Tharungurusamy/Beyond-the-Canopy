import type { ComponentProps } from "react"
import { cn } from "cn"
import { Command as CommandPrimitive } from "cmdk"
import { Search } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

function Command({ className, ...props }: ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive data-slot="command" className={cn("flex min-h-0 flex-col", className)} {...props} />
}

function CommandDialog({
  title,
  description,
  open,
  onOpenChange,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  title: string
  description: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-scrim data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          data-slot="command-dialog"
          className="fixed inset-x-4 top-4 z-50 mx-auto flex max-h-[min(32rem,calc(100dvh-2rem))] max-w-160 flex-col overflow-hidden rounded-card border border-line-hover bg-raised shadow-overlay outline-none data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in sm:top-[14vh]"
          {...props}
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">{description}</DialogPrimitive.Description>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function CommandInput({ className, ...props }: ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div className="flex h-13 shrink-0 items-center gap-3 border-b border-line px-4">
      <Search aria-hidden className="size-4 shrink-0 text-ink-secondary" />
      <CommandPrimitive.Input
        data-slot="command-input"
        // 16px on phones stops iOS zooming in when the field takes focus.
        className={cn(
          "h-full w-full bg-transparent text-lg text-ink outline-none placeholder:text-ink-secondary sm:text-base",
          className
        )}
        {...props}
      />
    </div>
  )
}

function CommandList({ className, ...props }: ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn("min-h-0 scroll-py-2 overflow-x-hidden overflow-y-auto p-2", className)}
      {...props}
    />
  )
}

function CommandGroup({ className, ...props }: ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn("[&_[cmdk-group-heading]]:section-label [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-2", className)}
      {...props}
    />
  )
}

function CommandItem({ className, ...props }: ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        "flex min-h-10 cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-sm text-ink select-none active:bg-surface data-[selected=true]:bg-overlay pointer-coarse:min-h-11 [&_svg]:size-4 [&_svg]:shrink-0",
        className
      )}
      {...props}
    />
  )
}

export { Command, CommandDialog, CommandInput, CommandList, CommandGroup, CommandItem }
