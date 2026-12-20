import { Toaster as Sonner, toast } from "sonner"

export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      offset={{ bottom: "var(--toast-bottom, 24px)" }}
      mobileOffset={{ bottom: "var(--toast-bottom, 16px)" }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-(--width) items-center gap-3 rounded-card border border-line-hover bg-raised py-3 pr-3 pl-4 font-sans shadow-overlay",
          content: "min-w-0 flex-1",
          title: "text-sm font-medium text-ink",
          description: "text-xs text-ink-secondary",
          actionButton:
            "focus-ring h-8 shrink-0 rounded-control border border-line bg-overlay px-3 text-sm font-medium text-ink transition duration-150 ease-out hover:border-line-hover hover:bg-surface active:scale-[0.98] pointer-coarse:h-11",
        },
      }}
    />
  )
}

/** Confirms a change and offers to reverse it. Stays 8 seconds so Undo is reachable. */
export function toastWithUndo(title: string, onUndo: () => void, description?: string) {
  toast(title, { description, duration: 8000, action: { label: "Undo", onClick: onUndo } })
}
