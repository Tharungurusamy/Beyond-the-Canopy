import { useEffect, useEffectEvent } from "react"
import { cn } from "cn"
import { CircleCheck, CircleSlash, GraduationCap, ScanSearch, Sparkles, type LucideIcon } from "lucide-react"
import { toast } from "sonner"
import type { Observation, ReviewStatus } from "@/api/types"
import { REVIEWS } from "@/components/shared/ReviewChip"
import { toastWithUndo } from "@/components/ui/sonner"
import { hasSpecies } from "@/lib/reasoning"
import { setReview } from "@/lib/reviews"

type Action = { key: string; label: string; short: string; Icon: LucideIcon; status?: ReviewStatus }

const ACTIONS: Action[] = [
  { key: "C", label: "Confirm species", short: "Confirm", Icon: CircleCheck, status: "confirmed" },
  { key: "S", label: "Mark new sonotype", short: "Sonotype", Icon: Sparkles, status: "new_sonotype" },
  { key: "N", label: "Noise", short: "Noise", Icon: CircleSlash, status: "noise" },
  { key: "E", label: "Needs expert", short: "Expert", Icon: GraduationCap, status: "needs_expert" },
  { key: "F", label: "Find similar", short: "Similar", Icon: ScanSearch },
]

/** Places where a letter key already means something else. */
const BUSY = "input:not([type=range]), textarea, select, [contenteditable], [role=dialog], [role=menu]"

export function ActionBar({ observation, status, onFindSimilar }: { observation: Observation; status: ReviewStatus; onFindSimilar: () => void }) {
  const { id } = observation
  const confirmable = hasSpecies(observation)

  const run = (action: Action) => {
    if (!action.status) return onFindSimilar()
    if (action.status === "confirmed" && !confirmable) {
      toast("There is no species to confirm", { description: "Mark it as a new sonotype or as noise instead." })
      return
    }
    const { label } = REVIEWS[action.status]
    if (action.status === status) {
      toast(`Already set to ${label.toLowerCase()}`, { description: id })
      return
    }
    setReview(id, action.status)
    toastWithUndo(action.status === "confirmed" ? "Species confirmed" : label, () => setReview(id, status), id)
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
    if (event.target instanceof Element && event.target.closest(BUSY)) return
    const action = ACTIONS.find(({ key }) => key === event.key.toUpperCase())
    if (!action) return
    event.preventDefault()
    run(action)
  })
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    // Sized by its own width, because the sidebar changes how much room there is.
    <div data-action-bar className="pointer-events-none @container sticky bottom-4 z-20 mt-auto">
      <div
        role="group"
        aria-label="Review this observation"
        className="pointer-events-auto mx-auto flex gap-1 rounded-card border border-line-hover bg-raised/80 p-1.5 shadow-overlay backdrop-blur-md @min-[40rem]:w-fit"
      >
        {ACTIONS.map((action) => {
          const { key, label, short, Icon } = action
          const unavailable = action.status === "confirmed" && !confirmable
          return (
            <button
              key={key}
              type="button"
              aria-keyshortcuts={key}
              aria-pressed={action.status && action.status === status}
              aria-disabled={unavailable || undefined}
              onClick={() => run(action)}
              className={cn(
                "focus-ring flex min-h-11 flex-1 items-center justify-center gap-2 rounded-control border border-transparent px-3 text-sm font-medium whitespace-nowrap text-ink transition duration-150 ease-out select-none hover:border-line-hover hover:bg-overlay active:scale-[0.98] active:bg-surface aria-pressed:border-line-hover aria-pressed:bg-overlay @max-[40rem]:flex-col @max-[40rem]:gap-1 @max-[40rem]:px-0 @max-[40rem]:py-1.5 @max-[40rem]:text-xs [&_svg]:size-4 [&_svg]:shrink-0",
                unavailable && "text-ink-muted"
              )}
            >
              <Icon aria-hidden />
              <span className="@max-[54rem]:hidden">{label}</span>
              <span className="@min-[54rem]:hidden">{short}</span>
              <kbd
                aria-hidden
                className="num grid size-5 place-items-center rounded-tag border border-line-hover text-[11px] text-ink-secondary pointer-coarse:hidden @max-[40rem]:hidden"
              >
                {key}
              </kbd>
            </button>
          )
        })}
      </div>
    </div>
  )
}
