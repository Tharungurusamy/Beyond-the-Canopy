import type { ComponentProps } from "react"
import { cn } from "cn"
import { Check } from "lucide-react"
import { DropdownMenu as MenuPrimitive } from "radix-ui"

/** Not modal, so the page stays scrollable and visible to screen readers while a menu is open. */
function DropdownMenu(props: ComponentProps<typeof MenuPrimitive.Root>) {
  return <MenuPrimitive.Root modal={false} {...props} />
}
const DropdownMenuTrigger = MenuPrimitive.Trigger
const DropdownMenuRadioGroup = MenuPrimitive.RadioGroup

function DropdownMenuContent({ className, ...props }: ComponentProps<typeof MenuPrimitive.Content>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={8}
        align="start"
        collisionPadding={12}
        className={cn(
          "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-52 overflow-y-auto rounded-card border border-line-hover bg-raised p-1 shadow-overlay data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in",
          className
        )}
        {...props}
      />
    </MenuPrimitive.Portal>
  )
}

const item =
  "flex min-h-9 cursor-pointer items-center gap-3 rounded-control px-3 text-sm text-ink outline-none select-none focus:bg-overlay active:bg-surface data-disabled:pointer-events-none data-disabled:text-ink-secondary pointer-coarse:min-h-11"

function DropdownMenuItem({ className, ...props }: ComponentProps<typeof MenuPrimitive.Item>) {
  return <MenuPrimitive.Item data-slot="dropdown-menu-item" className={cn(item, className)} {...props} />
}

function DropdownMenuRadioItem({ className, children, ...props }: ComponentProps<typeof MenuPrimitive.RadioItem>) {
  return (
    <MenuPrimitive.RadioItem data-slot="dropdown-menu-radio-item" className={cn(item, className)} {...props}>
      <span className="mr-auto">{children}</span>
      <MenuPrimitive.ItemIndicator>
        <Check aria-hidden className="size-4 text-ink" />
      </MenuPrimitive.ItemIndicator>
    </MenuPrimitive.RadioItem>
  )
}

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
}
